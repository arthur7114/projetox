import { createContext } from "react"

import type { Answer } from "@/lib/ia/resposta"
import type { Routine, RoutineRun } from "@/mocks/routines"

// Rotinas (PD-027) e execuções. Vive acima das rotas: criar, editar, pausar e executar precisam
// sobreviver à navegação — antes o estado era local da tela (critique 13 · 2026-09-22).
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

export type RoutinesValue = {
  routines: Routine[]
  runs: RoutineRun[]
  addRoutine: (r: Omit<Routine, "id">) => void
  updateRoutine: (id: string, patch: Partial<Omit<Routine, "id">>) => void
  /** Excluir é imediato e reversível por `undo` enquanto o aviso estiver na tela. */
  removeRoutine: (id: string) => void
  toggleRoutine: (id: string) => void
  /** Executa agora com a leitura já montada pela tela; uma rotina pausada é reativada. Devolve o id da execução. */
  runNow: (id: string, result: Answer) => string | null
  lastChange: string | null
  undo: (() => void) | null
  clearLastChange: () => void
}

export const RoutinesContext = createContext<RoutinesValue | null>(null)
