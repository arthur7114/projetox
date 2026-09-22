import { useContext } from "react"

import { RoutinesContext } from "@/app/routines-context"

/** Acesso às rotinas (ver `src/app/routines.tsx`). */
export function useRoutines() {
  const ctx = useContext(RoutinesContext)
  if (!ctx) throw new Error("useRoutines precisa do RoutinesProvider")
  return ctx
}
