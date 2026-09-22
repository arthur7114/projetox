import { Check, Undo2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Confirmação visível de uma ação (criar, executar, conectar, excluir…). O mesmo texto que o leitor
 * de tela recebe via `aria-live` aparece por alguns segundos sob o cabeçalho — antes a confirmação
 * era só `sr-only`, e quem vê não recebia sinal nenhum (critique 13/14 · 2026-09-22). Sempre montado
 * para o `role="status"` existir antes da mudança; vazio ocupa zero altura.
 *
 * `action` é o "Desfazer" do padrão de CRUD (DESIGN.md › Row actions): excluir não pede confirmação,
 * porque a volta está a um clique enquanto a nota estiver na tela.
 */
export function StatusNote({ message, action, className }: { message: string | null | undefined; action?: { label: string; onClick: () => void } | null; className?: string }) {
  return (
    // O slot fica reservado (min-h-9) mesmo vazio: aparecer e sumir deslocava a página 36–60px e o
    // clique seguinte caía em outra linha (critique 2026-09-22). O texto entra por opacidade.
    <div className={cn("flex min-h-9 items-center gap-3 text-sm text-foreground transition-opacity duration-200", message ? "rounded-xl bg-card px-3 py-1.5 opacity-100 shadow-sm ring-1 ring-foreground/5" : "opacity-0", className)} aria-hidden={message ? undefined : true}>
      <p role="status" aria-live="polite" className="flex min-w-0 flex-1 items-center gap-2 py-0.5">
        {message && <Check aria-hidden className="size-4 shrink-0 text-emerald-700" />}
        {message ?? ""}
      </p>
      {message && action && (
        <Button variant="ghost" size="xs" onClick={action.onClick}>
          <Undo2 data-icon="inline-start" />
          {action.label}
        </Button>
      )}
    </div>
  )
}
