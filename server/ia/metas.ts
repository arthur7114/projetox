import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import { z } from "zod"

import type { ConteudoDoUsuario } from "./anexos.js"
import { comCache, criarModelo, OPCOES, somarUso, type IaPronta, type PassoDoModelo, type Uso } from "./modelo.js"
import { hojeEmBrasilia, VOZ, type Vocabulario } from "./textos.js"

// Metas por conversa (PD-150 · contrato 07): a pessoa diz o que quer alcançar no mês (ou pede sugestão) e a IA propõe
// as metas, com o porquê, a partir do mês corrente e do mês passado. Duas ferramentas que entregam e encerram:
// `propor_metas` e `perguntar_sobre_metas`. A IA nunca grava: a pessoa aceita cada meta (ou todas) na tela.

export const METRICAS_DE_META = ["spend", "leads", "cpl", "roas", "ctr", "cpm"] as const
export type MetricaDeMeta = (typeof METRICAS_DE_META)[number]

export type LinhaDoContexto = { metrica: MetricaDeMeta; rotulo: string; unidade: "brl" | "int" | "x" | "pct"; maiorMelhor: boolean; doMes: string; mesPassado: string; meta: string | null; sugestao: number | null
  /** A faixa que o histórico sustenta (PD-206): de 0,5× a 2× do mês passado e do mês corrente; sem histórico, livre. */
  faixa: { de: number; ate: number } | null
  faixaEmTexto: string | null
}

export type ContextoDasMetas = {
  empresa: string
  vocabulario: Vocabulario
  mes: string
  dia: number
  diasNoMes: number
  linhas: LinhaDoContexto[]
}

/** `atual`: o valor do mês até agora, já formatado, para a tela mostrar ao lado do alvo (PD-206). */
export type Proposta = { metrica: MetricaDeMeta; alvo: number; porque: string; atual: string }
export type EntregaDasMetas = { tipo: "propostas"; texto: string; metas: Proposta[] } | { tipo: "pergunta"; texto: string; sugestoes: string[] }

export type TurnoDasMetas = { role: "user" | "assistant"; content: string }

function instrucoes(c: ContextoDasMetas): string {
  return [
    `Você ajuda a definir as metas de ${c.mes} da empresa ${c.empresa} sobre a Meta Ads. Hoje é ${hojeEmBrasilia()} (dia ${c.dia} de ${c.diasNoMes}).`,
    "Toda meta é do mês corrente. Orçamento e resultado são lidos pelo ritmo do mês; custo, CTR, CPM e ROAS direto contra o alvo.",
    "",
    "As métricas (use o id), com o mês até agora, o mês passado, a meta que já existe e a sugestão pelo histórico (o mês passado com 5% de melhora; o orçamento igual):",
    ...c.linhas.map((l) => `- ${l.metrica}: ${l.rotulo} (${l.maiorMelhor ? "maior é melhor" : "menor é melhor"}) · este mês ${l.doMes} · mês passado ${l.mesPassado} · meta ${l.meta ?? "nenhuma"} · sugestão ${l.sugestao ?? "sem histórico"} · faixa ${l.faixaEmTexto ?? "livre"}`),
    "",
    "Como responder:",
    "- Quando a pessoa diz o que quer (\"300 conversas com R$ 2.000\"), proponha as metas que isso pede, coerentes entre si: o custo é o orçamento dividido pelo resultado.",
    "- Quando pede sugestão, proponha pelas sugestões do histórico, só das métricas que fazem sentido.",
    "- Alvo é o número puro: R$ 2.000 vira 2000; 3,5% vira 3.5; 2,4x vira 2.4.",
    "- Cada meta com o porquê numa frase, citando o mês passado ou o que a pessoa disse. Não invente número fora da lista.",
    "- O alvo fica dentro da faixa da métrica (de metade a o dobro do histórico). Se a pessoa pedir algo fora dela, proponha o limite da faixa e diga no porquê.",
    "- Orçamento e resultado nunca abaixo do ritmo do mês: a meta não pede menos do que já está vindo.",
    "- Faltando o essencial (o resultado ou o orçamento que ela quer), pergunte uma coisa, com 2 ou 3 respostas prontas.",
    "Entregue sempre por uma ferramenta: propor_metas ou perguntar_sobre_metas.",
    VOZ,
  ].join("\n")
}

export async function conversarSobreMetas(ia: IaPronta, c: ContextoDasMetas, historico: TurnoDasMetas[], pedido: ConteudoDoUsuario, uso: Uso, abortSignal?: AbortSignal): Promise<{ entrega: EntregaDasMetas | null; texto: string }> {
  let entrega: EntregaDasMetas | null = null
  const permitidas = new Set(c.linhas.map((l) => l.metrica))
  const linhas = new Map(c.linhas.map((l) => [l.metrica, l]))
  const propor = createTool({
    id: "propor_metas",
    description: "Propõe as metas do mês para a pessoa aceitar. Chame uma vez.",
    inputSchema: z.object({
      texto: z.string().min(1).max(500).describe("Para a pessoa: o que você propõe e por quê, em 1 ou 2 frases."),
      metas: z.array(z.object({ metrica: z.enum(METRICAS_DE_META), alvo: z.number().positive(), porque: z.string().min(1).max(200) })).min(1).max(6),
    }),
    execute: async (d) => {
      const validas = d.metas.filter((m) => permitidas.has(m.metrica) && Number.isFinite(m.alvo) && m.alvo > 0 && m.alvo <= 1e10)
      // Fora da faixa do histórico (PD-206: um CPM de R$ 1.000 numa conta de R$ 30) não chega à tela.
      const fora = validas.filter((m) => {
        const f = linhas.get(m.metrica)?.faixa
        return f ? m.alvo < f.de || m.alvo > f.ate : false
      })
      const metas = validas.filter((m) => !fora.includes(m))
      const unicas = [...new Map(metas.map((m) => [m.metrica, { metrica: m.metrica, alvo: m.alvo, porque: m.porque.trim(), atual: linhas.get(m.metrica)?.doMes ?? "sem dado" }])).values()]
      if (!unicas.length)
        return {
          erro: fora.length
            ? `Fora da faixa do histórico: ${fora.map((m) => `${m.metrica} (${linhas.get(m.metrica)?.faixaEmTexto})`).join(", ")}. Proponha de novo dentro da faixa.`
            : "Nenhuma meta válida: use as métricas da lista.",
        }
      entrega = { tipo: "propostas", texto: d.texto.trim(), metas: unicas }
      return { ok: true }
    },
  })
  const perguntar = createTool({
    id: "perguntar_sobre_metas",
    description: "Pergunta o que falta para propor as metas, com respostas prontas.",
    inputSchema: z.object({ texto: z.string().min(1).max(400), sugestoes: z.array(z.string().min(1).max(80)).min(1).max(3) }),
    execute: async (d) => {
      entrega = { tipo: "pergunta", texto: d.texto.trim(), sugestoes: d.sugestoes.map((s) => s.trim()).filter(Boolean).slice(0, 3) }
      return { ok: true }
    },
  })
  const agente = new Agent({
    id: "metas-por-conversa",
    name: "Metas por conversa",
    instructions: comCache(instrucoes(c)),
    model: criarModelo(ia),
    tools: { propor_metas: propor, perguntar_sobre_metas: perguntar },
  })
  const r = await agente.generate([...historico.slice(-10), { role: "user" as const, content: pedido }] as never, {
    maxSteps: 3,
    providerOptions: OPCOES,
    // O teto conta também o que o modelo pensa antes de escrever (o link público ficava sem resposta com 1.200).
    modelSettings: { maxOutputTokens: 6000 },
    abortSignal,
    onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
    stopWhen: (() => entrega !== null) as never,
  })
  return { entrega, texto: ((r as { text?: string }).text ?? "").trim() }
}
