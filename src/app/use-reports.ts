import { useContext } from "react"

import { ReportsContext } from "@/app/reports-context"

/** Acesso aos relatórios e execuções (ver `src/app/reports.tsx`). */
export function useReports() {
  const ctx = useContext(ReportsContext)
  if (!ctx) throw new Error("useReports precisa do ReportsProvider")
  return ctx
}
