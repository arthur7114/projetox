import type { ReactNode } from "react"

import { RoutinesContext, type RoutinesValue } from "@/app/routines-context"

const VAZIO: RoutinesValue = { routines: [], runs: [] }

// Ver `routines-context.ts`: os resumos da IA vêm da API; o contexto fica vazio para o sino antigo.
export function RoutinesProvider({ children }: { children: ReactNode }) {
  return <RoutinesContext.Provider value={VAZIO}>{children}</RoutinesContext.Provider>
}
