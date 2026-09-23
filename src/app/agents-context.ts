import { createContext } from "react"

import type { AgentUIMessage } from "@/features/agents/runtime/types"
import type { AgentId } from "@/mocks/agents"

// Marketing OS (PD-046): conversas com os agentes, créditos de IA e favoritos.
// Conversas e créditos são da empresa; favoritos são da pessoa (PD-042 · `lib/persist.ts`).
// Fase de mockup: persistido neste navegador (PD-036), sem backend. Com Mastra (ADR-001) as conversas
// viram threads da Memory (`thread` = conversa · `resource` = empresa) e o saldo vem do servidor.

export type AgentThread = {
  id: string
  agentId: AgentId
  /** Primeira pergunta ou o resumo da entrega. */
  title: string
  /** Contexto fixado ao abrir (campaign= · product= · achado=), para retomar no mesmo lugar. */
  query: string
  updatedAt: string
  /** Rótulo do seed ("hoje, 09:20"); conversas novas mostram a hora. */
  when?: string
  messages: AgentUIMessage[]
  /** Créditos consumidos nesta conversa. */
  credits: number
  /** Entrega salva no espaço de trabalho (PRD § 21 "resultado salvo"). */
  saved?: boolean
  /** Avaliação por mensagem (PRD § 21 "feedback"). */
  feedback?: Record<string, "util" | "nao-util">
}

/** Sem `agentId` é consumo agregado do seed ("Uso anterior no mês"). */
export type CreditEntry = { id: string; agentId?: AgentId; label?: string; credits: number; at: string; threadId?: string }

export type AgentsValue = {
  threads: AgentThread[]
  saveThread: (t: AgentThread) => void
  removeThread: (id: string) => void
  /** Duplica a conversa até a primeira entrega, para refazer com outro rumo (PRD § 21 "duplicação"). */
  duplicateThread: (id: string) => string | null
  setFeedback: (threadId: string, messageId: string, v: "util" | "nao-util") => void
  /** Franquia do plano, consumo e saldo (PRD § 22 · valores em hipótese). */
  credits: { franchise: number; used: number; balance: number; history: CreditEntry[]; renews: string }
  debit: (agentId: AgentId, credits: number, threadId: string) => void
  favorites: AgentId[]
  toggleFavorite: (id: AgentId) => void
}

export const AgentsContext = createContext<AgentsValue | null>(null)
