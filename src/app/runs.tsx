import { useCallback, useMemo, useState, type ReactNode } from "react"

import { RunsContext, type Run } from "@/app/runs-context"
import { recentRuns } from "@/mocks/agents"
import { usePersistentState } from "@/lib/persist"

// Execuções de Agents — ver `runs-context.ts` para o contrato do valor.
export function RunsProvider({ children }: { children: ReactNode }) {
  const [runs, setRuns] = usePersistentState<Run[]>("agentes:execucoes", recentRuns)
  const [lastSaved, setLastSaved] = useState<string | null>(null)

  const addRun = useCallback((r: Omit<Run, "id" | "when">) => {
    setRuns((list) => [{ ...r, id: `r${list.length + 1}`, when: "agora" }, ...list])
    setLastSaved(`Execução salva: ${r.entity}`)
  }, [setRuns])

  const clearLastSaved = useCallback(() => setLastSaved(null), [])

  const value = useMemo(() => ({ runs, addRun, lastSaved, clearLastSaved }), [runs, addRun, lastSaved, clearLastSaved])
  return <RunsContext.Provider value={value}>{children}</RunsContext.Provider>
}
