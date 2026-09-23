import { createContext } from "react"

import type { AgentId } from "@/mocks/agents"
import type { Feedback } from "@/mocks/ask"

// Execuções de Agents salvas na sessão. O contrato 06 promete "retomar execuções" e o 06.1 promete
// "salvo"; antes disso Salvar só mudava um booleano local e o Hub, a um clique, mostrava as mesmas
// três execuções do seed (critique 06.1 · 2026-09-21).
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

/** `feedback`: Útil / Não útil dado ao resultado (Q44 A), salvo com a execução. */
export type Run = { id: string; agent: AgentId; entity: string; query: string; when: string; summary: string; feedback?: Feedback }

export type RunsValue = {
  runs: Run[]
  /** Salva a execução e devolve o id dela, para a avaliação dada depois de salvar chegar à mesma execução. */
  addRun: (r: Omit<Run, "id" | "when">) => string
  /** Troca ou retira a avaliação de uma execução salva. */
  setRunFeedback: (id: string, feedback: Feedback | undefined) => void
  /** Aviso ao vivo da última gravação. */
  lastSaved: string | null
  clearLastSaved: () => void
}

export const RunsContext = createContext<RunsValue | null>(null)
