import { useContext } from "react"

import { CreditsContext } from "@/app/credits-context"

/** Saldo e consumo de créditos de IA (ver `src/app/credits.tsx`). */
export function useCredits() {
  const ctx = useContext(CreditsContext)
  if (!ctx) throw new Error("useCredits precisa do CreditsProvider")
  return ctx
}
