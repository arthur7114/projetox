import { Check, Undo2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Confirmação visível de uma ação (criar, executar, conectar, excluir…). O mesmo texto que o leitor
 * de tela recebe via `aria-live` aparece por alguns segundos — antes a confirmação era só `sr-only`, e
 * quem vê não recebia sinal nenhum (critique 13/14 · 2026-09-22). Sempre montado para o `role="status"`
 * existir antes da mudança.
 *
 * Vai **dentro do cabeçalho da tela** (que precisa ser `relative`) e flutua logo abaixo dele, à direita,
 * sobre o conteúdo: não ocupa altura, então aparecer e sumir não desloca nada (o clique seguinte caía em
 * outra linha) e a lista não começa com a faixa vazia de 84px que o espaço reservado criava.
 *
 * `action` é o "Desfazer" do padrão de CRUD (DESIGN.md › Row actions): excluir não pede confirmação,
 * porque a volta está a um clique enquanto a nota estiver na tela.
 */
export function StatusNote({ message, action, focusAfterAction, className }: { message: string | null | undefined; action?: { label: string; onClick: () => void; icon?: React.ReactNode } | null; focusAfterAction?: React.RefObject<HTMLElement | null>; className?: string }) {
  return (
    <div data-slot="status-note" className={cn("pointer-events-none absolute inset-x-0 top-full z-20 mt-2 flex justify-end", className)}>
      <div
        className={cn(
          "flex max-w-full items-center gap-3 rounded-xl bg-card px-3 py-1.5 text-sm text-foreground shadow-md ring-1 ring-foreground/5 transition-opacity duration-200",
          message ? "pointer-events-auto opacity-100" : "opacity-0"
        )}
      >
        <p role="status" aria-live="polite" className="flex min-w-0 items-center gap-2 py-0.5">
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
    </div>
  )
}
