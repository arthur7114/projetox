import type { UIMessage } from "ai"

import type { AgentId, RunOutput } from "@/mocks/agents"
import type { Answer } from "@/mocks/ask"

/**
 * Sugestão na conversa (PD-060): o que ela faz decide o preço que mostra.
 * - `pedir`: monta o pedido ou responde a uma pergunta do agente; não gasta.
 * - `perguntar`: pergunta sobre a entrega; custa 1 crédito e não refaz o documento.
 * - `gerar`: gera (ou gera de novo, com `ajuste`); custa o do agente e mostra o preço no próprio chip.
 */
export type SuggestionItem = { text: string; acao: "pedir" | "perguntar" | "gerar"; ajuste?: string }

/** Partes de dado que o agente manda além de texto e ferramentas (`data-*` no stream do AI SDK). */
export type AgentDataParts = {
  /** O entregável da execução: renderizado como artefato na própria conversa. */
  deliverable: { agentId: AgentId; output: RunOutput; credits: number }
  /** Próximos passos sugeridos pelo agente. Conversas salvas antes da PD-060 guardam só o texto. */
  suggestions: { items: (string | SuggestionItem)[] }
  /** Aviso do sistema na conversa: saldo, plano, fonte ausente, ação enviada para a prévia. */
  notice: { tone: "info" | "warn"; icone?: "plano" | "fonte"; text: string; to?: string; toLabel?: string }
  /** A ação que gasta (PD-060): o agente disse o que vai fazer e só este botão gera ("Gerar plano · 8 créditos"). */
  gerar: { rotulo: string; credits: number; ajuste?: string }
  /** Resposta de dado a uma pergunta depois da entrega, no padrão de evidência do Perguntar à IA. */
  answer: Answer
}

export type AgentMessageMeta = {
  at?: string
  /** Créditos consumidos por esta resposta: o do agente na entrega, 1 na pergunta sobre ela (PD-060). */
  credits?: number
  /** Mensagem da pessoa que pede a geração por um gesto com preço (botão ou sugestão `gerar`). */
  gerar?: boolean
  /** "botao": o texto é o rótulo do botão e o pedido é a mensagem anterior; "sugestao": o texto é o pedido. */
  via?: "botao" | "sugestao"
  /** Ajuste pedido para a nova entrega ("Deixar em 5 slides"). */
  ajuste?: string
  /** A pergunta respondida, para o histórico de Créditos de IA. */
  pergunta?: string
}

export type AgentUIMessage = UIMessage<AgentMessageMeta, AgentDataParts>

/** O contexto fixado ao abrir o agente: de onde veio e sobre o quê (PD-018 · contrato 05 "pinned"). */
export type PinnedContext = {
  campaign?: string
  product?: string
  /** Achado de origem: o resultado volta para o histórico dele. */
  achado?: { id: string; title: string; goal?: string }
  material?: string
}
