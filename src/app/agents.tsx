import { useCallback, useMemo, type ReactNode } from "react"

import { AgentsContext, type AgentThread, type AgentsValue, type CreditEntry } from "@/app/agents-context"
import { seedThreads } from "@/features/agents/runtime/seed"
import { usePersistentState } from "@/lib/persist"
import { CATALOG_META } from "@/mocks/agent-catalog"
import { recentRunsFor, type AgentId } from "@/mocks/agents"
import type { Feedback } from "@/mocks/ask"
import { activeCompanyId, COMPANIES } from "@/mocks/companies"
import { PLANO } from "@/mocks/team"

/** Consumo do mês antes das conversas do seed (hipótese): somado às conversas das duas empresas, a conta chega
 *  com 142 dos 300 créditos do Performance. */
const USADO_ANTES = 145
const RENOVA = "1 out"

/** O plano é da conta (PD-053): o seed conta o que as conversas de exemplo das duas empresas gastaram. */
function seedCredits(): CreditEntry[] {
  return [
    ...COMPANIES.flatMap((c) => recentRunsFor(c.id).map((r, i) => ({ id: `c-${c.id}-${r.id}`, agentId: r.agent, company: c.id, credits: CATALOG_META[r.agent].credits, at: new Date(Date.UTC(2026, 8, 19 - i, 12)).toISOString(), threadId: r.id }))),
    { id: "c-anterior", label: "Uso anterior no mês", credits: USADO_ANTES, at: "2026-09-05T12:00:00.000Z" },
  ]
}

export function AgentsProvider({ children }: { children: ReactNode }) {
  const [threads, setThreads] = usePersistentState<AgentThread[]>("agentes:conversas", seedThreads)
  const [history, setHistory] = usePersistentState<CreditEntry[]>("agentes:creditos", seedCredits, "pessoa")
  const [favorites, setFavorites] = usePersistentState<AgentId[]>("agentes:favoritos", ["media-plan", "offer-review"], "pessoa")

  const saveThread = useCallback(
    (t: AgentThread) => setThreads((list) => [t, ...list.filter((x) => x.id !== t.id)].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))),
    [setThreads]
  )
  const removeThread = useCallback((id: string) => setThreads((list) => list.filter((x) => x.id !== id)), [setThreads])
  const duplicateThread = useCallback(
    (id: string) => {
      const src = threads.find((t) => t.id === id)
      if (!src) return null
      const cut = src.messages.findIndex((m) => m.role === "assistant" && m.parts.some((p) => p.type === "data-deliverable"))
      const copy: AgentThread = { ...src, id: `t-${Date.now().toString(36)}`, title: `Cópia · ${src.title}`, updatedAt: new Date().toISOString(), when: undefined, messages: src.messages.slice(0, cut >= 0 ? cut + 1 : undefined), credits: 0, saved: false, feedback: {} }
      setThreads((list) => [copy, ...list])
      return copy.id
    },
    [threads, setThreads]
  )
  const setFeedback = useCallback(
    // A mesma escolha de novo retira a avaliação (AnswerFeedback · PD-056).
    (threadId: string, messageId: string, v: Feedback | undefined) =>
      setThreads((list) =>
        list.map((t) => {
          if (t.id !== threadId) return t
          const rest = Object.fromEntries(Object.entries(t.feedback ?? {}).filter(([k]) => k !== messageId)) as Record<string, Feedback>
          return { ...t, feedback: v ? { ...rest, [messageId]: v } : rest }
        })
      ),
    [setThreads]
  )
  const debit = useCallback(
    (agentId: AgentId, credits: number, threadId: string) => setHistory((h) => [{ id: `c-${Date.now().toString(36)}`, agentId, company: activeCompanyId, credits, at: new Date().toISOString(), threadId }, ...h]),
    [setHistory]
  )
  const toggleFavorite = useCallback((id: AgentId) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])), [setFavorites])

  const credits = useMemo(() => {
    const franchise = PLANO.creditosIA
    const used = history.reduce((a, e) => a + e.credits, 0)
    return { franchise, used, balance: Math.max(0, franchise - used), history, renews: RENOVA }
  }, [history])

  const value = useMemo<AgentsValue>(
    () => ({ threads, saveThread, removeThread, duplicateThread, setFeedback, credits, debit, favorites, toggleFavorite }),
    [threads, saveThread, removeThread, duplicateThread, setFeedback, credits, debit, favorites, toggleFavorite]
  )
  return <AgentsContext.Provider value={value}>{children}</AgentsContext.Provider>
}
