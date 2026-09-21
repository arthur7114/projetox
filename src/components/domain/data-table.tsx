import { flexRender, type Row, type Table as TanTable } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

// Chrome comum das tabelas de exploração (Desempenho · detalhe da campanha · E-commerce), PD-017.
// A tabela vive num cartão do painel: header em Cloud/40, linhas divididas por hairline, rodapé
// de totais. Dentro do cartão a superfície continua contínua — sem moldura por célula.
// Acessibilidade em um lugar só: scope, aria-sort, aria-level e a primeira coluna fixa na rolagem.

export type SortState = false | "asc" | "desc"

export function SortHeader({ label, sorted, onClick }: { label: string; sorted: SortState; onClick: () => void }) {
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown
  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={onClick}
      className={cn("group/sort -mr-2 h-6 gap-1 px-2 font-medium", sorted ? "text-foreground" : "text-muted-foreground")}
      aria-label={`Ordenar por ${label}`}
    >
      {label}
      <Icon aria-hidden className={cn("size-3", !sorted && "opacity-0 group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60")} />
    </Button>
  )
}

const ariaSort = (s: SortState) => (s === "asc" ? "ascending" : s === "desc" ? "descending" : "none")

/** Primeira coluna fixa: a tabela rola na horizontal sem perder o nome da linha. */
const STICKY = "sticky left-0 z-10 bg-card"
const STICKY_FOOT = "sticky left-0 z-10 bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]"

export function DataTable<T>({
  table,
  label,
  firstColumnId = "name",
  numericColumnIds,
  sortableColumnIds,
  footer,
}: {
  table: TanTable<T>
  /** Nome acessível da tabela. */
  label: string
  firstColumnId?: string
  numericColumnIds: string[]
  sortableColumnIds: string[]
  /** Células do rodapé de totais, na ordem das colunas. A primeira já vem fixa. */
  footer?: ReactNode[]
}) {
  const numeric = new Set(numericColumnIds)
  const sortable = new Set(sortableColumnIds)
  const nameCell = (row: Row<T>) =>
    cn(STICKY, "group-hover/row:bg-muted", row.depth > 0 && "bg-[color-mix(in_oklab,var(--muted)_30%,var(--background))]")

  return (
    <Card className="min-w-0 gap-0 py-0">
      <Table className="text-sm" aria-label={label}>
        <TableHeader className="bg-muted/40">
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id} className="hover:bg-transparent">
              {hg.headers.map((h) => (
                <TableHead
                  key={h.id}
                  scope="col"
                  aria-sort={sortable.has(h.column.id) ? ariaSort(h.column.getIsSorted()) : undefined}
                  className={cn("h-9 text-xs", numeric.has(h.column.id) && "text-right", h.column.id === firstColumnId && "sticky left-0 z-10 bg-[color-mix(in_oklab,var(--muted)_40%,var(--card))]")}
                >
                  {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id} data-depth={row.depth} aria-level={row.depth + 1} className={cn("group/row", row.depth > 0 && "bg-muted/30")}>
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className={cn("py-1.5", cell.column.id === firstColumnId && nameCell(row))}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
        {footer && (
          <TableFooter>
            <TableRow className="bg-transparent hover:bg-transparent">
              {footer.map((cell, i) => (
                <TableCell
                  key={i}
                  className={cn(
                    "px-3 py-2.5 text-xs tabular-nums",
                    i === 0 ? cn("text-muted-foreground", STICKY_FOOT) : "text-right font-medium"
                  )}
                >
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </Card>
  )
}
