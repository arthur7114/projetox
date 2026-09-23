import { useContext } from "react"

import { PlaybooksContext } from "@/app/playbooks-context"

/** Acesso ao progresso dos playbooks da empresa ativa (ver `src/app/playbooks.tsx`). */
export function usePlaybooks() {
  const ctx = useContext(PlaybooksContext)
  if (!ctx) throw new Error("usePlaybooks precisa do PlaybooksProvider")
  return ctx
}
