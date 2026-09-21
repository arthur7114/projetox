import { useCallback, useMemo, useState, type ReactNode } from "react"

import { ReportsContext } from "@/app/reports-context"
import { reportRuns, reports as reportSeed, type Report, type ReportRun } from "@/mocks/misc"
import { period } from "@/mocks/seed"

// Relatórios e execuções — ver `reports-context.ts` para o contrato do valor.
export function ReportsProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>(reportSeed)
  const [runs, setRuns] = useState<ReportRun[]>(reportRuns)
  const [paused, setPaused] = useState<Record<string, boolean>>({})
  const [lastChange, setLastChange] = useState<string | null>(null)

  const addReport = useCallback((r: Omit<Report, "id" | "lastRun">) => {
    setReports((list) => [{ ...r, id: `r${list.length + 1}`, lastRun: "—" }, ...list])
    setLastChange(`Relatório criado: ${r.name}`)
  }, [])

  // "Gerar agora" precisa deixar rastro: antes o botão só reabria a mesma visualização e nada
  // entrava no histórico (critique 08 · 2026-09-21).
  const runNow = useCallback(
    (id: string) => {
      setReports((list) => list.map((r) => (r.id === id ? { ...r, lastRun: period.dataUntil } : r)))
      setRuns((list) => {
        const r = reports.find((x) => x.id === id)
        if (!r) return list
        return [{ id: `run${list.length + 1}`, reportId: id, when: `${period.dataUntil} · agora`, format: r.format, by: "manual · Arthur", note: `Gerado com dados até ${period.dataUntil}` }, ...list]
      })
      setLastChange(`Relatório gerado: ${reports.find((x) => x.id === id)?.name ?? id}`)
    },
    [reports]
  )

  const togglePaused = useCallback(
    (id: string) => {
      setPaused((m) => {
        const next = !m[id]
        setLastChange(`Agenda ${next ? "pausada" : "retomada"}: ${reports.find((x) => x.id === id)?.name ?? id}`)
        return { ...m, [id]: next }
      })
    },
    [reports]
  )

  const isPaused = useCallback((id: string) => paused[id] ?? false, [paused])
  const clearLastChange = useCallback(() => setLastChange(null), [])

  const value = useMemo(
    () => ({ reports, runs, addReport, runNow, togglePaused, isPaused, lastChange, clearLastChange }),
    [reports, runs, addReport, runNow, togglePaused, isPaused, lastChange, clearLastChange]
  )
  return <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>
}
