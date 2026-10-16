import type { ReactNode } from "react"

import { ReportsContext, type ReportsValue } from "@/app/reports-context"

const VAZIO: ReportsValue = { reports: [], runs: [] }

// Ver `reports-context.ts`: os relatórios vêm da API; o contexto fica vazio para o sino antigo.
export function ReportsProvider({ children }: { children: ReactNode }) {
  return <ReportsContext.Provider value={VAZIO}>{children}</ReportsContext.Provider>
}
