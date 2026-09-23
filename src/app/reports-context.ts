import { createContext } from "react"

import type { Report, ReportRun } from "@/mocks/misc"

// Relatórios e execuções. O contrato 08 promete "report criado / gerado (local)" — local quer dizer
// sem backend, não "some ao trocar de rota". Antes disso tudo vivia em `useState` da tela e o
// relatório criado evaporava (critique 08 · 2026-09-21).
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

export type ReportsValue = {
  reports: Report[]
  runs: ReportRun[]
  addReport: (r: Omit<Report, "id" | "lastRun">) => void
  updateReport: (id: string, patch: Partial<Omit<Report, "id">>) => void
  /** Excluir é imediato e reversível por `undo` enquanto o aviso estiver na tela (DESIGN.md › Row actions). */
  removeReport: (id: string) => void
  /** Gera agora: registra a execução, atualiza a última execução do relatório e devolve a execução criada. */
  runNow: (id: string) => ReportRun | null
  /** Liga/desliga a agenda; pausada sai do cálculo da próxima execução. */
  togglePaused: (id: string) => void
  isPaused: (id: string) => boolean
  lastChange: string | null
  undo: (() => void) | null
  clearLastChange: () => void
}

export const ReportsContext = createContext<ReportsValue | null>(null)
