import { useCallback, useMemo, type ReactNode } from "react"

import { AgentsContext, type AgentThread, type AgentsValue } from "@/app/agents-context"
import { seedThreads } from "@/features/agents/runtime/seed"
import { usePersistentState } from "@/lib/persist"
import type { AgentId } from "@/mocks/agents"
import type { Feedback } from "@/lib/ia/resposta"

export function AgentsProvider({ children }: { children: ReactNode }) {
  const [threads, setThreads] = usePersistentState<AgentThread[]>("agentes:conversas", seedThreads)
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
  const toggleFavorite = useCallback((id: AgentId) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])), [setFavorites])

  const value = useMemo<AgentsValue>(
    () => ({ threads, saveThread, removeThread, duplicateThread, setFeedback, favorites, toggleFavorite }),
    [threads, saveThread, removeThread, duplicateThread, setFeedback, favorites, toggleFavorite]
  )
  return <AgentsContext.Provider value={value}>{children}</AgentsContext.Provider>
}
