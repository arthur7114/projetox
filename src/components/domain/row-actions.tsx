import { Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { useRef } from "react"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

/**
 * Ações de linha do padrão de CRUD (DESIGN.md › Row actions): um "⋯" no fim da linha com
 * Editar · Duplicar · Excluir. Editar e Duplicar reabrem o diálogo de criação preenchido; Excluir é
 * imediato e reversível pelo "Desfazer" da `StatusNote` — sem diálogo de confirmação para o que
 * volta em um clique (o contrário de desconectar uma fonte, que derruba dados).
 */
export function RowActions({ subject, onEdit, onDuplicate, onDelete, focusAfterDelete }: { subject: string; onEdit: (from: HTMLElement | null) => void; onDuplicate?: (from: HTMLElement | null) => void; onDelete: () => void; focusAfterDelete?: React.RefObject<HTMLElement | null> }) {
  // O diálogo que a ação abre devolve o foco a este "⋯" ao fechar — o item do menu já não existe.
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger ref={trigger} render={<Button variant="ghost" size="icon-sm" aria-label={`Mais ações: ${subject}`} />}>
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEdit(trigger.current)}>
          <Pencil />
          Editar
        </DropdownMenuItem>
        {onDuplicate && (
          <DropdownMenuItem onClick={() => onDuplicate(trigger.current)}>
            <Copy />
            Duplicar
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        {/* Excluir remove a linha e o próprio gatilho: sem isto o foco cai no <body> (critique geral). */}
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            onDelete()
            requestAnimationFrame(() => focusAfterDelete?.current?.focus())
          }}
        >
          <Trash2 />
          Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
