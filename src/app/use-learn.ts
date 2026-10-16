import { useContext } from "react"

import { LearnContext } from "@/app/learn-context"

/** A nota da última ação em Formações e Processos (ver `src/app/learn.tsx`). */
export function useLearn() {
  const ctx = useContext(LearnContext)
  if (!ctx) throw new Error("useLearn precisa do LearnProvider")
  return ctx
}
