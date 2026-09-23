import { useContext } from "react"

import { AgentsContext } from "@/app/agents-context"

/** Conversas, créditos e favoritos do Marketing OS (ver `src/app/agents.tsx`). */
export function useAgents() {
  const ctx = useContext(AgentsContext)
  if (!ctx) throw new Error("useAgents precisa do AgentsProvider")
  return ctx
}
