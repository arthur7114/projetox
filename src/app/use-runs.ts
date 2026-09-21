import { useContext } from "react"

import { RunsContext } from "@/app/runs-context"

/** Acesso às execuções de Agents salvas (ver `src/app/runs.tsx`). */
export function useRuns() {
  const ctx = useContext(RunsContext)
  if (!ctx) throw new Error("useRuns precisa do RunsProvider")
  return ctx
}
