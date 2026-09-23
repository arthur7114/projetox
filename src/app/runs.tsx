import { useCallback, useMemo, useState, type ReactNode } from "react"

import { RunsContext, type Run } from "@/app/runs-context"
import { recentRuns } from "@/mocks/agents"
import type { Feedback } from "@/mocks/ask"
import { usePersistentState } from "@/lib/persist"

// Execuções de Agents — ver `runs-context.ts` para o contrato do valor.
export function RunsProvider({ children }: { children: ReactNode }) {
  const [runs, setRuns] = usePersistentState<Run[]>("agentes:execucoes", recentRuns)
  const [lastSaved, setLastSaved] = useState<string | null>(null)

  const addRun = useCallback((r: Omit<Run, "id" | "when">) => {
    // O id nasce aqui, e não da contagem da lista, para a tela poder avaliar a execução depois de salvar.
    const id = `run-${Date.now().toString(36)}`
    setRuns((list) => [{ ...r, id, when: "agora" }, ...list])
    setLastSaved(`Execução salva: ${r.entity}`)
    return id
  }, [setRuns])

  const setRunFeedback = useCallback((id: string, feedback: Feedback | undefined) => {
    setRuns((list) => list.map((r) => (r.id === id ? { ...r, feedback } : r)))
  }, [setRuns])

  const clearLastSaved = useCallback(() => setLastSaved(null), [])

  const value = useMemo(() => ({ runs, addRun, setRunFeedback, lastSaved, clearLastSaved }), [runs, addRun, setRunFeedback, lastSaved, clearLastSaved])
  return <RunsContext.Provider value={value}>{children}</RunsContext.Provider>
}
