import type { SupabaseClient } from "@supabase/supabase-js"

import { criarCopiloto, Resposta, type RespostaDoCopiloto } from "../ia/copiloto.js"
import { OPCOES, somarUso, usoVazio, type IaPronta, type PassoDoModelo, type Uso } from "../ia/modelo.js"
import { faixa } from "../ia/textos.js"
import type { Answer, ContextoDaExecucao } from "./tipos.js"

// O Resumo da IA (PD-066 · PD-092): a instrução da pessoa vai ao Copiloto do servidor (o mesmo do Perguntar à IA), sem
// tela, com o período do resumo. A resposta sai pela ferramenta `responder`, no padrão de evidência, e fica gravada
// como o corpo da execução. Lê com a sessão de quem gerou ou, na agenda, em nome de quem criou (leitor.ts).

export type ResumoEscrito = {
  /** A resposta entregue pela ferramenta (a que pode gastar crédito); nula quando o modelo não a chamou. */
  resposta: RespostaDoCopiloto | null
  /** O que vai para o corpo: a resposta ou, sem ela, o texto livre do modelo. Nula quando nada veio. */
  answer: Answer | null
  uso: Uso
}

function paraAnswer(r: RespostaDoCopiloto, conta: string | null, periodo: string): Answer {
  return {
    ...(r.nota ? { note: r.nota } : {}),
    evidence: { dado: r.dado, ...(r.interpretacao ? { interpretacao: r.interpretacao } : {}), ...(r.hipotese ? { hipotese: r.hipotese } : {}), ...(r.recomendacao ? { recomendacao: r.recomendacao } : {}) },
    ...(r.kpis?.length ? { kpis: r.kpis.map((k) => ({ label: k.rotulo, value: k.valor, ...(k.variacao ? { delta: k.variacao } : {}) })) } : {}),
    ...(r.tabela?.linhas.length ? { table: { columns: r.tabela.colunas, rows: r.tabela.linhas } } : {}),
    sources: ["Meta Ads", conta, r.periodo || periodo].filter(Boolean).join(" · "),
    ...(r.semDado ? { semDado: true as const } : {}),
  }
}

export async function escreverResumo(ia: IaPronta, leitor: SupabaseClient, ctx: ContextoDaExecucao, abortSignal?: AbortSignal): Promise<ResumoEscrito> {
  const { de, ate } = ctx.periodo
  const conta = ctx.conta!
  const { agente } = criarCopiloto(ia, leitor, {
    empresa: ctx.empresa.id,
    nome: ctx.empresa.nome,
    segmento: ctx.empresa.segmento,
    vocabulario: ctx.empresa.vocabulario,
    conta: { nome: conta.nome, moeda: conta.moeda, atualizadaEm: conta.atualizadaEm, sincronizadaAte: conta.sincronizadaAte },
  })
  const entrega = ctx.teste || ctx.relatorio.emails.length ? "no histórico de Relatórios e por e-mail" : "no histórico de Relatórios"
  const pedido = [
    `Contexto: Resumo da IA "${ctx.relatorio.nome}", pedido em Relatórios. Não há tela aberta: a resposta fica ${entrega}, para ler depois.`,
    `Período do resumo: ${faixa(de, ate)} (${de} a ${ate}), vs período anterior.`,
    "",
    `Pedido: ${ctx.relatorio.instrucao ?? ""}`,
  ].join("\n")

  const uso = usoVazio()
  let resposta: RespostaDoCopiloto | null = null
  const saida = await agente.generate(pedido, {
    maxSteps: 8,
    providerOptions: OPCOES,
    modelSettings: { maxOutputTokens: 16000 },
    ...(abortSignal ? { abortSignal } : {}),
    onStepFinish: (passo: PassoDoModelo & { toolCalls?: unknown[] }) => {
      somarUso(uso, passo)
      for (const t of passo.toolCalls ?? []) {
        const c = t as { toolName?: string; args?: unknown; input?: unknown; payload?: { toolName?: string; args?: unknown } }
        if ((c.toolName ?? c.payload?.toolName) !== "responder") continue
        const lido = Resposta.safeParse(c.args ?? c.input ?? c.payload?.args)
        if (lido.success) resposta = lido.data
      }
    },
    // Entregue a resposta, para (sem uma chamada a mais ao modelo).
    stopWhen: (({ steps }: { steps: { toolCalls?: { toolName?: string; payload?: { toolName?: string } }[] }[] }) =>
      steps.some((s) => (s.toolCalls ?? []).some((t) => (t.toolName ?? t.payload?.toolName) === "responder"))) as never,
  })

  const r = resposta as RespostaDoCopiloto | null
  if (r) return { resposta: r, answer: paraAnswer(r, conta.nome, faixa(de, ate)), uso }
  const texto = (saida as { text?: string }).text?.trim() ?? ""
  return { resposta: null, answer: texto ? { evidence: { dado: texto.slice(0, 700) }, sources: ["Meta Ads", conta.nome].filter(Boolean).join(" · ") } : null, uso }
}
