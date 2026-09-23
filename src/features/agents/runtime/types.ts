import type { UIMessage } from "ai"

import type { AgentId, RunOutput } from "@/mocks/agents"

/** Partes de dado que o agente manda além de texto e ferramentas (`data-*` no stream do AI SDK). */
export type AgentDataParts = {
  /** O entregável da execução: renderizado como artefato na própria conversa. */
  deliverable: { agentId: AgentId; output: RunOutput; credits: number }
  /** Próximos passos sugeridos pelo agente. */
  suggestions: { items: string[] }
  /** Aviso do sistema na conversa: saldo, plano, fonte ausente, ação enviada para a prévia. */
  notice: { tone: "info" | "warn"; text: string; to?: string; toLabel?: string }
}

export type AgentMessageMeta = {
  at?: string
  /** Créditos consumidos por esta resposta (só quando entregou algo). */
  credits?: number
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
