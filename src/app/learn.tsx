import { useCallback, useMemo, useState, type ReactNode } from "react"

import { LearnContext } from "@/app/learn-context"

// A nota da última ação em Formações e Processos (ver `learn-context.ts`). O estado de verdade vem da API.
export function LearnProvider({ children }: { children: ReactNode }) {
  const [lastChange, setLastChange] = useState<string | null>(null)
  const avisar = useCallback((texto: string) => setLastChange(texto), [])
  const clearLastChange = useCallback(() => setLastChange(null), [])
  const value = useMemo(() => ({ lastChange, avisar, clearLastChange }), [lastChange, avisar, clearLastChange])
  return <LearnContext.Provider value={value}>{children}</LearnContext.Provider>
}
