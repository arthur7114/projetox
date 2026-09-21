import { useContext } from "react"

import { GoalsContext } from "@/app/goals-context"

/** Acesso às metas e regras de detecção (ver `src/app/goals.tsx`). */
export function useGoals() {
  const ctx = useContext(GoalsContext)
  if (!ctx) throw new Error("useGoals precisa do GoalsProvider")
  return ctx
}
