import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai"
import { z } from "zod"

import { motivoDoOpenRouter, ONDE_RESOLVER_A_IA, TEXTO_DO_OPENROUTER } from "../ia/modelo.js"

// As conversas curtas das telas de Inteligência (PD-147 · PD-150): criar relatório conversando e metas por conversa.
// A tela fala pelo `DefaultChatTransport` (useChat) e manda as últimas trocas; a resposta é um stream de UIMessage com
// o texto da IA e as partes de dado de cada tela (o rascunho do relatório, as metas propostas, as sugestões). O mesmo
// formato da conversa de Criar dashboard (server/rotas/dashboards.ts › compor).

const Mensagem = z.object({ id: z.string().max(80), role: z.enum(["user", "assistant", "system"]), parts: z.array(z.any()).max(60), metadata: z.any().optional() }).passthrough()
export const PedidoDeConversa = z.object({ id: z.string().max(80).optional(), messages: z.array(Mensagem).min(1).max(40) })
export type MensagemDaConversa = z.infer<typeof Mensagem>

/** O tamanho de um pedido; cada turno do histórico é cortado nele. */
export const TAMANHO_DO_PEDIDO = 2000

type Parte = { type?: string; text?: string; data?: unknown }

export const textoDe = (m: { parts: unknown[] }) =>
  (m.parts as Parte[])
    .map((p) => (p.type === "text" && typeof p.text === "string" ? p.text : ""))
    .join(" ")
    .trim()

/**
 * O histórico em texto (o que veio da tela não é confiável: cada turno cortado no tamanho do pedido). `resumir` diz em
 * texto o que uma parte de dado entregou ("Rascunho entregue: …"), para a IA saber onde a conversa está.
 */
export function historicoEmTexto(mensagens: MensagemDaConversa[], resumir: (p: Parte) => string | null): { role: "user" | "assistant"; content: string }[] {
  const corte = (t: string) => (t.length > TAMANHO_DO_PEDIDO ? `${t.slice(0, TAMANHO_DO_PEDIDO)}…` : t)
  return mensagens
    .slice(-12)
    .map((m) => {
      if (m.role === "user") {
        const t = textoDe(m)
        return t ? { role: "user" as const, content: corte(t) } : null
      }
      if (m.role !== "assistant") return null
      const partes = (m.parts as Parte[]).map((p) => (p.type === "text" && typeof p.text === "string" ? p.text : p.type?.startsWith("data-") ? resumir(p) : null)).filter((x): x is string => !!x)
      return partes.length ? { role: "assistant" as const, content: corte(partes.join("\n")) } : null
    })
    .filter((t): t is { role: "user" | "assistant"; content: string } => !!t)
}

type Escrita = { texto?: string; partes?: { tipo: string; dado: unknown }[] }

/**
 * Responde em stream: o texto e as partes de dado que `executar` devolve; a conta do OpenRouter recusada vira o aviso
 * do que fazer (data-notice); outra falha, "tente de novo". `aoFim` roda sempre (a medição do uso).
 */
export function respostaEmStream(mensagens: MensagemDaConversa[], sinal: AbortSignal, executar: () => Promise<Escrita | null>, aoFim: () => void): Response {
  const at = new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })
  const ui = createUIMessageStream<UIMessage<{ at?: string }>>({
    originalMessages: mensagens as unknown as UIMessage<{ at?: string }>[],
    execute: async ({ writer }) => {
      try {
        writer.write({ type: "start", messageMetadata: { at } })
        const escrever = (t: string) => {
          const id = `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
          writer.write({ type: "text-start", id })
          writer.write({ type: "text-delta", id, delta: t })
          writer.write({ type: "text-end", id })
        }
        let r: Escrita | null = null
        let motivo: ReturnType<typeof motivoDoOpenRouter> = null
        try {
          r = await executar()
        } catch (e) {
          if (!sinal.aborted) console.error("conversa:", e)
          motivo = motivoDoOpenRouter(e)
        }
        if (sinal.aborted) return
        if (r?.texto) escrever(r.texto.length > 1500 ? `${r.texto.slice(0, 1500)}…` : r.texto)
        for (const p of r?.partes ?? []) writer.write({ type: `data-${p.tipo}`, data: p.dado } as never)
        if (!r?.texto && !r?.partes?.length)
          writer.write({ type: "data-notice", data: motivo ? { texto: TEXTO_DO_OPENROUTER[motivo], to: ONDE_RESOLVER_A_IA, rotulo: "Abrir Integrações" } : { texto: "Não consegui responder agora. Tente de novo em instantes." } } as never)
        writer.write({ type: "finish", finishReason: "stop", messageMetadata: { at } })
      } finally {
        aoFim()
      }
    },
  })
  return createUIMessageStreamResponse({ stream: ui })
}
