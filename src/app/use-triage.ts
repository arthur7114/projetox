import { useContext } from "react"

import { TriageContext } from "@/app/triage-context"

/** Acesso à fila de triagem de Intelligence (ver `src/app/triage.tsx`). */
export function useTriage() {
  const ctx = useContext(TriageContext)
  if (!ctx) throw new Error("useTriage precisa do TriageProvider")
  return ctx
}
