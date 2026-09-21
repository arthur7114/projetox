import { useContext } from "react"

import { LearnContext } from "@/app/learn-context"

/** Acesso a progresso de curso e materiais baixados (ver `src/app/learn.tsx`). */
export function useLearn() {
  const ctx = useContext(LearnContext)
  if (!ctx) throw new Error("useLearn precisa do LearnProvider")
  return ctx
}
