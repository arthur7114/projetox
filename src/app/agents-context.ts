import { createContext } from "react"

import type { AgentUIMessage } from "@/features/agents/runtime/types"
import type { AgentId } from "@/mocks/agents"
import type { Feedback } from "@/lib/ia/resposta"

// Marketing OS (PD-058): conversas com os agentes e favoritos. Conversas são da empresa e favoritos, da pessoa;
// o saldo de créditos é o da conta, em `credits.tsx` (PD-057). Fase de mockup: persistido neste navegador
// (PD-036), sem backend. Com Mastra (ADR-001) as conversas viram threads da Memory (`thread` = conversa ·
// `resource` = empresa).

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
  /** Avaliação por resultado (PRD § 21 "feedback" · PD-056). */
  feedback?: Record<string, Feedback>
}

export type AgentsValue = {
  threads: AgentThread[]
  saveThread: (t: AgentThread) => void
  removeThread: (id: string) => void
  /** Duplica a conversa até a primeira entrega, para refazer com outro rumo (PRD § 21 "duplicação"). */
  duplicateThread: (id: string) => string | null
  setFeedback: (threadId: string, messageId: string, v: Feedback | undefined) => void
  favorites: AgentId[]
  toggleFavorite: (id: AgentId) => void
}

export const AgentsContext = createContext<AgentsValue | null>(null)
