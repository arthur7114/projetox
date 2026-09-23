import { useCallback, useMemo, type ReactNode } from "react"

import { AgentsContext, type AgentThread, type AgentsValue, type CreditEntry } from "@/app/agents-context"
import { seedThreads } from "@/features/agents/runtime/seed"
import { usePersistentState } from "@/lib/persist"
import type { AgentId } from "@/mocks/agents"
import { activeCompany, activeCompanyId, PLAN_CREDITS, type CompanyId } from "@/mocks/companies"

/** Consumo do mês antes das conversas do seed (hipótese): a Norte chega com 142 de 200, a clínica com 75 de 100. */
const USED_BEFORE: Record<CompanyId, number> = { norte: 50, aurora: 20 }
const RENEWS = "01 Out"

function seedCredits(threads: AgentThread[]): CreditEntry[] {
  return [
    ...threads.map((t) => ({ id: `c-${t.id}`, agentId: t.agentId, credits: t.credits, at: t.updatedAt, threadId: t.id })),
    { id: "c-anterior", label: "Uso anterior no mês", credits: USED_BEFORE[activeCompanyId], at: "2026-09-05T12:00:00.000Z" },
  ]
}

export function AgentsProvider({ children }: { children: ReactNode }) {
  const [threads, setThreads] = usePersistentState<AgentThread[]>("agentes:conversas", seedThreads)
  const [history, setHistory] = usePersistentState<CreditEntry[]>("agentes:creditos", () => seedCredits(seedThreads()))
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
    (threadId: string, messageId: string, v: "util" | "nao-util") => setThreads((list) => list.map((t) => (t.id === threadId ? { ...t, feedback: { ...t.feedback, [messageId]: v } } : t))),
    [setThreads]
  )
  const debit = useCallback(
    (agentId: AgentId, credits: number, threadId: string) => setHistory((h) => [{ id: `c-${Date.now().toString(36)}`, agentId, credits, at: new Date().toISOString(), threadId }, ...h]),
    [setHistory]
  )
  const toggleFavorite = useCallback((id: AgentId) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])), [setFavorites])

  const credits = useMemo(() => {
    const franchise = PLAN_CREDITS[activeCompany.plan]
    const used = history.reduce((a, e) => a + e.credits, 0)
    return { franchise, used, balance: Math.max(0, franchise - used), history, renews: RENEWS }
  }, [history])

  const value = useMemo<AgentsValue>(
    () => ({ threads, saveThread, removeThread, duplicateThread, setFeedback, credits, debit, favorites, toggleFavorite }),
    [threads, saveThread, removeThread, duplicateThread, setFeedback, credits, debit, favorites, toggleFavorite]
  )
  return <AgentsContext.Provider value={value}>{children}</AgentsContext.Provider>
}
