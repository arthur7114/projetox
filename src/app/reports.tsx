import { useCallback, useMemo, useState, type ReactNode } from "react"

import { ReportsContext } from "@/app/reports-context"
import { reportRuns, reports as reportSeed, type Report, type ReportRun } from "@/mocks/misc"
import { period } from "@/mocks/seed"
import { usePersistentState } from "@/lib/persist"

// Relatórios e execuções — ver `reports-context.ts` para o contrato do valor.
export function ReportsProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = usePersistentState<Report[]>("relatorios", reportSeed)
  const [runs, setRuns] = usePersistentState<ReportRun[]>("relatorios:execucoes", reportRuns)
  const [paused, setPaused] = usePersistentState<Record<string, boolean>>("relatorios:pausados", {})
  const [lastChange, setLastChange] = useState<string | null>(null)
  const [undo, setUndo] = useState<(() => void) | null>(null)

  const note = useCallback((msg: string, undoFn: (() => void) | null = null) => {
    setLastChange(msg)
    setUndo(undoFn ? () => () => { undoFn(); setLastChange(null); setUndo(null) } : null)
  }, [])

  const addReport = useCallback(
    (r: Omit<Report, "id" | "lastRun">) => {
      setReports((list) => [{ ...r, id: `r${Date.now()}`, lastRun: "—" }, ...list])
      note(`Relatório criado: ${r.name}`)
    },
    [note, setReports]
  )

  const updateReport = useCallback(
    (id: string, patch: Partial<Omit<Report, "id">>) => {
      setReports((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)))
      note(`Relatório salvo: ${patch.name ?? reports.find((x) => x.id === id)?.name ?? id}`)
    },
    [note, reports, setReports]
  )

  const removeReport = useCallback(
    (id: string) => {
      const index = reports.findIndex((x) => x.id === id)
      const removed = reports[index]
      if (!removed) return
      setReports((list) => list.filter((r) => r.id !== id))
      note(`Relatório excluído: ${removed.name}`, () => setReports((list) => [...list.slice(0, index), removed, ...list.slice(index)]))
    },
    [note, reports, setReports]
  )

  // "Gerar agora" precisa deixar rastro: antes o botão só reabria a mesma visualização e nada
  // entrava no histórico (critique 08 · 2026-09-21). Devolve a execução: o relatório salvo (sem agenda ·
  // Q39 A) abre a visualização dela logo depois de gerar.
  const runNow = useCallback(
    (id: string) => {
      const r = reports.find((x) => x.id === id)
      if (!r) return null
      // Hoje é 21 set (mesma data de Rotinas e do sino); o dado vai até 19 set.
      const run: ReportRun = { id: `run${Date.now()}`, reportId: id, when: "21 set · agora", format: r.format, by: "Arthur", note: `Gerado com dados até ${period.dataUntil}` }
      setReports((list) => list.map((x) => (x.id === id ? { ...x, lastRun: "21 set" } : x)))
      setRuns((list) => [run, ...list])
      note(`Relatório gerado: ${r.name}`)
      return run
    },
    [reports, note, setReports, setRuns]
  )

  const togglePaused = useCallback(
    (id: string) => {
      setPaused((m) => {
        const next = !m[id]
        note(`Agenda ${next ? "pausada" : "retomada"}: ${reports.find((x) => x.id === id)?.name ?? id}`)
        return { ...m, [id]: next }
      })
    },
    [reports, note, setPaused]
  )

  const isPaused = useCallback((id: string) => paused[id] ?? false, [paused])
  const clearLastChange = useCallback(() => {
    setLastChange(null)
    setUndo(null)
  }, [])

  const value = useMemo(
    () => ({ reports, runs, addReport, updateReport, removeReport, runNow, togglePaused, isPaused, lastChange, undo, clearLastChange }),
    [reports, runs, addReport, updateReport, removeReport, runNow, togglePaused, isPaused, lastChange, undo, clearLastChange]
  )
  return <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>
}
