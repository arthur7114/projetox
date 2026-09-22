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
export function StatusNote({ message, action, inline, focusAfterAction, className }: { message: string | null | undefined; action?: { label: string; onClick: () => void; icon?: React.ReactNode } | null; inline?: boolean; focusAfterAction?: React.RefObject<HTMLElement | null>; className?: string }) {
  return (
    // Em lista, o slot fica reservado (min-h-9) mesmo vazio: aparecer e sumir deslocava a página
    // 36–60px e o clique seguinte caía em outra linha (critique 2026-09-22). O texto entra por
    // opacidade. Em tela de detalhe (`inline`), onde nada depende de posição estável abaixo, o slot
    // não é reservado — reservar criava 84px de buraco sob o cabeçalho.
    <div data-slot="status-note" className={cn("flex items-center gap-3 text-sm text-foreground transition-opacity duration-200", inline ? (message ? "rounded-xl bg-card px-3 py-1.5 opacity-100 shadow-sm ring-1 ring-foreground/5" : "hidden") : "min-h-9", !inline && (message ? "rounded-xl bg-card px-3 py-1.5 opacity-100 shadow-sm ring-1 ring-foreground/5" : "opacity-0"), className)} aria-hidden={message ? undefined : true}>
      <p role="status" aria-live="polite" className="flex min-w-0 flex-1 items-center gap-2 py-0.5">
        {message && <Check aria-hidden className="size-4 shrink-0 text-emerald-700" />}
        {message ?? ""}
      </p>
      {message && action && (
        // O botão some junto com a nota: sem devolver o foco, o usuário volta ao topo do documento.
        <Button
          variant="ghost"
          size="xs"
          onClick={() => {
            action.onClick()
            requestAnimationFrame(() => focusAfterAction?.current?.focus())
          }}
        >
          {action.icon ?? <Undo2 data-icon="inline-start" />}
          {action.label}
        </Button>
      )}
    </div>
  )
}
