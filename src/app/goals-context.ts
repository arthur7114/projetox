import { createContext } from "react"

import type { Goal, GoalRule } from "@/mocks/misc"

// Metas e regras de detecção (PD-020: usuário controla meta e on/off; produto controla threshold).
// Vive acima das rotas: o contrato 07 promete "meta criada / regra alterada" como saída, e a meta
// criada precisa aparecer na Home e nas faixas de KPI. Antes disso o estado era local da tela e a
// meta sumia ao trocar de rota (critique 07 · 2026-09-21).
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

export type GoalsValue = {
  goals: Goal[]
  addGoal: (g: Omit<Goal, "id">) => void
  updateGoal: (id: string, patch: Partial<Omit<Goal, "id">>) => void
  /** Cria ou atualiza pela chave métrica + escopo (a configuração inicial reexecutada duplicava metas). */
  upsertGoal: (g: Omit<Goal, "id">) => void
  /** Excluir é imediato e reversível por `undo` enquanto o aviso estiver na tela (DESIGN.md › Row actions). */
  removeGoal: (id: string) => void
  rules: GoalRule[]
  toggleRule: (id: string) => void
  /** Uma regra só produz item se estiver ligada pelo usuário e não estiver suprimida pelo produto. */
  isRuleActive: (id: string) => boolean
  /** Última alteração, para o aviso ao vivo. */
  lastChange: string | null
  undo: (() => void) | null
  clearLastChange: () => void
}

export const GoalsContext = createContext<GoalsValue | null>(null)
