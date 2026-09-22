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
      // Alvo de 24px (WCAG 2.5.8): o cabeçalho ordenável media 16,7px de altura no celular.
      className={cn("group/sort -mr-2 h-6 min-h-6 gap-1 px-2 font-medium", sorted ? "text-foreground" : "text-muted-foreground")}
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
  const headers = table.getFlatHeaders()
  const headerOf = (id: string) => {
    const h = headers.find((x) => x.column.id === id)
    return h && !h.isPlaceholder ? flexRender(h.column.columnDef.header, h.getContext()) : null
  }
  const leafCols = table.getVisibleLeafColumns()

  return (
    <Card className="min-w-0 gap-0 py-0">
      {/* Abaixo de `sm` a linha vira bloco: nome + estado em cima, métricas em 2 colunas embaixo.
          A tabela com rolagem horizontal escondia justamente a coluna que motivou a visita
          (critique 2026-09-22 · P1). */}
      <ul className="divide-y divide-border/70 sm:hidden" aria-label={label}>
        {table.getRowModel().rows.map((row) => {
          const cells = row.getVisibleCells()
          const first = cells.find((c) => c.column.id === firstColumnId)
          const rest = cells.filter((c) => c !== first)
          return (
            <li key={row.id} data-depth={row.depth} className={cn("flex flex-col gap-2 px-4 py-3", row.depth > 0 && "bg-muted/30 pl-8")}>
              {first && <div className="text-sm">{flexRender(first.column.columnDef.cell, first.getContext())}</div>}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                {rest.map((cell) => (
                  <div key={cell.id} className={cn("flex min-w-0 flex-col gap-0.5", numeric.has(cell.column.id) && "items-end text-right")}>
                    <dt className="text-[11px] text-muted-foreground [&_button]:h-auto [&_button]:p-0 [&_button]:text-[11px] [&_button]:font-normal [&_button]:text-muted-foreground">{headerOf(cell.column.id)}</dt>
                    <dd className="text-sm tabular-nums">{flexRender(cell.column.columnDef.cell, cell.getContext())}</dd>
                  </div>
                ))}
              </dl>
            </li>
          )
        })}
        {footer && (
          <li className="flex flex-col gap-2 bg-muted/50 px-4 py-3">
            <div className="text-xs text-muted-foreground">{footer[0]}</div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
              {footer.slice(1).map((cell, i) => {
                const col = leafCols[i + 1]
                if (!col || cell === null || cell === undefined || cell === "") return null
                return (
                  <div key={col.id} className="flex min-w-0 flex-col gap-0.5 items-end text-right">
                    <dt className="text-[11px] text-muted-foreground [&_button]:h-auto [&_button]:p-0 [&_button]:text-[11px] [&_button]:font-normal [&_button]:text-muted-foreground">{headerOf(col.id)}</dt>
                    <dd className="text-sm font-medium tabular-nums">{cell}</dd>
                  </div>
                )
              })}
            </dl>
          </li>
        )}
      </ul>
      <Table className="hidden text-sm sm:table" aria-label={label}>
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
