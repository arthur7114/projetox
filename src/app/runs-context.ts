import { createContext } from "react"

import type { AgentId } from "@/mocks/agents"

// Execuções de Agents salvas na sessão. O contrato 06 promete "retomar execuções" e o 06.1 promete
// "salvo"; antes disso Salvar só mudava um booleano local e o Hub, a um clique, mostrava as mesmas
// três execuções do seed (critique 06.1 · 2026-09-21).
// Fase de mockup: persistido neste navegador (PD-035 · `lib/persist.ts`), sem backend.

export type Run = { id: string; agent: AgentId; entity: string; query: string; when: string; summary: string }

export type RunsValue = {
  runs: Run[]
  addRun: (r: Omit<Run, "id" | "when">) => void
  /** Aviso ao vivo da última gravação. */
  lastSaved: string | null
  clearLastSaved: () => void
}

export const RunsContext = createContext<RunsValue | null>(null)
