import { useContext } from "react"

import { ContaContext } from "@/app/conta-context"

/** Sessão e conta da pessoa (ver `src/app/conta.tsx`). */
export function useConta() {
  const ctx = useContext(ContaContext)
  if (!ctx) throw new Error("useConta precisa do ContaProvider")
  return ctx
}
