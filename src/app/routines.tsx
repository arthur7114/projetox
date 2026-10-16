import { useCallback, useMemo, useState, type ReactNode } from "react"

import { RoutinesContext } from "@/app/routines-context"
import type { Answer } from "@/lib/ia/resposta"
import { noteOf, proximaDe } from "@/mocks/routines"
import { routineRuns as seedRuns, routines as seedRoutines, type Routine, type RoutineRun } from "@/mocks/routines"
import { usePersistentState } from "@/lib/persist"

// Rotinas e execuções — ver `routines-context.ts` para o contrato do valor.
export function RoutinesProvider({ children }: { children: ReactNode }) {
  const [routines, setRoutines] = usePersistentState<Routine[]>("rotinas", seedRoutines)
  const [runs, setRuns] = usePersistentState<RoutineRun[]>("rotinas:execucoes", seedRuns)
  const [lastChange, setLastChange] = useState<string | null>(null)
  const [undo, setUndo] = useState<(() => void) | null>(null)

  const note = useCallback((msg: string, undoFn: (() => void) | null = null) => {
    setLastChange(msg)
    setUndo(undoFn ? () => () => { undoFn(); setLastChange(null); setUndo(null) } : null)
  }, [])

  const addRoutine = useCallback(
    (r: Omit<Routine, "id">) => {
      setRoutines((rs) => [{ ...r, id: `rt${Date.now()}` }, ...rs])
      note(`Resumo da IA "${r.name}" criado. Primeira execução ${r.nextRun}.`)
    },
    [note, setRoutines]
  )

  const updateRoutine = useCallback(
    (id: string, patch: Partial<Omit<Routine, "id">>) => {
      setRoutines((rs) => rs.map((x) => (x.id === id ? { ...x, ...patch } : x)))
      note(`Resumo da IA "${patch.name ?? routines.find((x) => x.id === id)?.name ?? ""}" salvo.`)
    },
    [note, routines, setRoutines]
  )

  const removeRoutine = useCallback(
    (id: string) => {
      const index = routines.findIndex((x) => x.id === id)
      const removed = routines[index]
      if (!removed) return
      setRoutines((rs) => rs.filter((x) => x.id !== id))
      note(`Resumo da IA "${removed.name}" excluído.`, () => setRoutines((rs) => [...rs.slice(0, index), removed, ...rs.slice(index)]))
    },
    [note, routines, setRoutines]
  )

  const toggleRoutine = useCallback(
    (id: string) => {
      const r = routines.find((x) => x.id === id)
      if (!r) return
      const ativar = r.status !== "Ativa"
      setRoutines((rs) => rs.map((x) => (x.id === id ? { ...x, status: ativar ? "Ativa" : "Pausada", nextRun: ativar ? proximaDe(x.schedule) : "—" } : x)))
      note(ativar ? `"${r.name}" ativada. Próxima execução ${proximaDe(r.schedule)}.` : `"${r.name}" pausada.`)
    },
    [note, routines, setRoutines]
  )

  // Executar uma rotina pausada a reativa: rodar "por fora" deixava a dúvida "pausei mesmo?" (critique 13).
  const runNow = useCallback(
    (id: string, result: Answer) => {
      const r = routines.find((x) => x.id === id)
      if (!r) return null
      const reativa = r.status !== "Ativa"
      const runId = `rr${Date.now()}`
      setRuns((rr) => [{ id: runId, routineId: id, routineName: r.name, delivery: r.delivery, when: "21 set · agora", note: noteOf(result), result }, ...rr])
      setRoutines((rs) => rs.map((x) => (x.id === id ? { ...x, lastRun: "21 set · agora", status: "Ativa", nextRun: reativa ? proximaDe(x.schedule) : x.nextRun } : x)))
      note(reativa ? `"${r.name}" ativada e executada. Resultado no histórico.` : `"${r.name}" executada. Resultado no histórico.`)
      return runId
    },
    [note, routines, setRoutines, setRuns]
  )

  const clearLastChange = useCallback(() => {
    setLastChange(null)
    setUndo(null)
  }, [])

  const value = useMemo(
    () => ({ routines, runs, addRoutine, updateRoutine, removeRoutine, toggleRoutine, runNow, lastChange, undo, clearLastChange }),
    [routines, runs, addRoutine, updateRoutine, removeRoutine, toggleRoutine, runNow, lastChange, undo, clearLastChange]
  )
  return <RoutinesContext.Provider value={value}>{children}</RoutinesContext.Provider>
}
