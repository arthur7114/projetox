import type { UIMessage } from "ai"

import type { RedistributionModel } from "@/lib/adjust-impact"
import type { AgentId, RunOutput } from "@/mocks/agents"
import type { Answer } from "@/mocks/ask"

/**
 * Entrada da ferramenta `propor-redistribuicao` (PD-058): a proposta que o cartão mostra e que a tela leva à prévia.
 * A resposta da pessoa é gravada no próprio cartão, em qualquer mensagem da conversa, e não só na última.
 */
export type ProposalInput = {
  acao: string
  detalhe: string
  impacto: string
  /** Onde a proposta é revisada: a prévia do achado de orçamento ou, sem ele, Desempenho. */
  destino: string
  rotulo: string
  agente: string
  modelo?: RedistributionModel
  /** O que o agente oferece se a pessoa recusar: a recusa não devolve a mesma proposta (PD-061). */
  alternativa?: { texto: string; destino: string; rotulo: string }
}

/**
 * Sugestão na conversa (PD-061): o que ela faz decide o preço que mostra.
 * - `pedir`: monta o pedido ou responde a uma pergunta do agente; não gasta.
 * - `perguntar`: pergunta sobre a entrega; a resposta com dado custa 1 crédito e não refaz o documento (PD-063).
 * - `gerar`: gera (ou gera de novo, com `ajuste`); custa o do agente e mostra o preço no próprio chip.
 */
export type SuggestionItem = { text: string; acao: "pedir" | "perguntar" | "gerar"; ajuste?: string }

/** Partes de dado que o agente manda além de texto e ferramentas (`data-*` no stream do AI SDK). */
export type AgentDataParts = {
  /** O entregável da execução: renderizado como artefato na própria conversa. */
  deliverable: { agentId: AgentId; output: RunOutput; credits: number }
  /** Próximos passos sugeridos pelo agente. Conversas salvas antes da PD-061 guardam só o texto. */
  suggestions: { items: (string | SuggestionItem)[] }
  /** Aviso do sistema na conversa: saldo, plano, fonte ausente, ação enviada para a prévia. */
  notice: { tone: "info" | "warn"; icone?: "plano" | "fonte"; text: string; to?: string; toLabel?: string }
  /** A ação que gasta (PD-061): o agente disse o que vai fazer e só este botão gera ("Gerar plano · 8 créditos"). */
  gerar: { rotulo: string; credits: number; ajuste?: string }
  /** Resposta de dado a uma pergunta depois da entrega, no padrão de evidência do Perguntar à IA. */
  answer: Answer
}

export type AgentMessageMeta = {
  at?: string
  /** Créditos consumidos por esta resposta: o do agente na entrega, 1 na resposta com dado depois dela (PD-063). */
  credits?: number
  /** Mensagem da pessoa que pede a geração por um gesto com preço (botão ou sugestão `gerar`). */
  gerar?: boolean
  /** "botao": o texto é o rótulo do botão e o pedido é a mensagem anterior; "sugestao": o texto é o pedido. */
  via?: "botao" | "sugestao"
  /** Ajuste pedido para a nova entrega ("Deixar em 5 slides"). */
  ajuste?: string
  /** A pergunta respondida, para o histórico de Créditos de IA. */
  pergunta?: string
  /** A pessoa parou a resposta no meio ("Parar"): a conversa diz isso e diz se algo foi cobrado. */
  parada?: true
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
