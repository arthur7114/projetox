import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Confirmação visível de uma ação (criar, executar, conectar…). O mesmo texto que o leitor de tela
 * recebe via `aria-live` aparece por alguns segundos sob o cabeçalho — antes a confirmação era só
 * `sr-only`, e quem vê não recebia sinal nenhum (critique 13/14 · 2026-09-22). Sempre montado
 * para o `role="status"` existir antes da mudança; vazio ocupa zero altura.
 */
export function StatusNote({ message, className }: { message: string | null | undefined; className?: string }) {
  return (
    <p role="status" aria-live="polite" className={cn("flex items-center gap-2 text-sm text-foreground", message ? "rounded-xl bg-card px-3 py-2 shadow-sm ring-1 ring-foreground/5" : "sr-only", className)}>
      {message && <Check aria-hidden className="size-4 shrink-0 text-emerald-700" />}
      {message ?? ""}
    </p>
  )
}
