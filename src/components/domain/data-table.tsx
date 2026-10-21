import { flexRender, type Row, type Table as TanTable } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

// Chrome comum das tabelas de exploração (Desempenho · detalhe da campanha · E-commerce), PD-017, na tabela densa da
// direção visual (› 3.6 · PD-162): dentro do cartão, sem padding vertical; cabeçalho de 32px em 12/500 sobre muted a 60%,
// fixo ao rolar quando a tabela é longa; linhas de 36px por hairline, sem zebra, hover em muted a 60%; número à direita
// e tabular; a primeira coluna fixa ganha sombra quando a tabela rola para o lado; total no rodapé em 600.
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

/** Primeira coluna fixa: a tabela rola na horizontal sem perder o nome da linha (e ganha sombra quando rola). */
const STICKY = "coluna-fixa sticky left-0 z-10 bg-card"
/** O fundo do cabeçalho (muted a 60% sobre o papel): opaco, porque ele gruda por cima das linhas. */
const FUNDO_DO_CABECALHO = "bg-[color-mix(in_oklab,var(--muted)_60%,var(--card))]"
/** Acima disto, a tabela rola dentro do cartão e o cabeçalho fica fixo. */
const LINHAS_SEM_ROLAGEM = 14
/** Rótulo da métrica na linha do celular: o cabeçalho ordenável perde a cara de botão. */
const MOBILE_LABEL = "text-xs text-muted-foreground [&_button]:m-0 [&_button]:h-auto [&_button]:min-h-0 [&_button]:p-0 [&_button]:text-xs [&_button]:font-normal [&_button]:text-muted-foreground [&_svg]:hidden [&>div]:justify-start"
const STICKY_FOOT = "coluna-fixa sticky left-0 z-10 bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]"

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
    cn(STICKY, "group-hover/row:bg-[color-mix(in_oklab,var(--muted)_60%,var(--card))]", row.depth > 0 && "bg-[color-mix(in_oklab,var(--muted)_30%,var(--background))]")
  const longa = table.getRowModel().rows.length > LINHAS_SEM_ROLAGEM
  const headers = table.getFlatHeaders()
  const headerOf = (id: string) => {
    const h = headers.find((x) => x.column.id === id)
    return h && !h.isPlaceholder ? flexRender(h.column.columnDef.header, h.getContext()) : null
  }
  const leafCols = table.getVisibleLeafColumns()

  return (
    <Card className="min-w-0 gap-0 py-0">
      {/* Abaixo de `sm` cada linha ocupa duas linhas de texto: nome e estado em cima, métricas numa linha
          corrida embaixo ("Investimento R$ 12.000 · Conversões 180 · CPA R$ 67"). A tabela com rolagem
          horizontal escondia a coluna que motivou a visita (critique 2026-09-22 · P1), e o bloco de
          ~210px por linha com rótulos ora à esquerda, ora à direita somava 1.700px para oito campanhas. */}
      <ul className="divide-y divide-border/70 sm:hidden" aria-label={label}>
        {table.getRowModel().rows.map((row) => {
          const cells = row.getVisibleCells()
          const first = cells.find((c) => c.column.id === firstColumnId)
          const rest = cells.filter((c) => c !== first)
          const texto = rest.filter((c) => !numeric.has(c.column.id))
          const numeros = rest.filter((c) => numeric.has(c.column.id))
          return (
            <li key={row.id} data-depth={row.depth} className={cn("flex flex-col gap-1.5 px-4 py-3", row.depth > 0 && "bg-muted/30 pl-8")}>
              <div className="flex min-w-0 items-start justify-between gap-3">
                {/* O nome quebra linha em vez de cortar: no celular ele é o que identifica a linha. */}
                {first && <div className="min-w-0 text-sm [&_.truncate]:overflow-visible [&_.truncate]:whitespace-normal">{flexRender(first.column.columnDef.cell, first.getContext())}</div>}
                {texto.length > 0 && (
                  <div className="flex shrink-0 items-center gap-2 text-xs">
                    {texto.map((cell) => (
                      <span key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</span>
                    ))}
                  </div>
                )}
              </div>
              <dl className="flex flex-wrap gap-x-4 gap-y-1">
                {numeros.map((cell) => (
                  <div key={cell.id} className="flex min-w-0 items-baseline gap-1.5">
                    <dt className={MOBILE_LABEL}>{headerOf(cell.column.id)}</dt>
                    <dd className="text-sm tabular-nums [&_*]:text-left">{flexRender(cell.column.columnDef.cell, cell.getContext())}</dd>
                  </div>
                ))}
              </dl>
            </li>
          )
        })}
        {footer && (
          <li className="flex flex-col gap-1.5 bg-muted/50 px-4 py-3">
            <div className="text-xs text-muted-foreground">{footer[0]}</div>
            <dl className="flex flex-wrap gap-x-4 gap-y-1">
              {footer.slice(1).map((cell, i) => {
                const col = leafCols[i + 1]
                if (!col || cell === null || cell === undefined || cell === "") return null
                return (
                  <div key={col.id} className="flex min-w-0 items-baseline gap-1.5">
                    <dt className={MOBILE_LABEL}>{headerOf(col.id)}</dt>
                    <dd className="text-sm font-medium tabular-nums">{cell}</dd>
                  </div>
                )
              })}
            </dl>
          </li>
        )}
      </ul>
      <div className={cn("hidden sm:block", longa && "[&>[data-slot=table-container]]:max-h-[min(70vh,40rem)] [&>[data-slot=table-container]]:overscroll-x-contain")}>
      <Table className="text-sm" aria-label={label}>
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id} className="border-b hover:bg-transparent">
              {hg.headers.map((h) => (
                <TableHead
                  key={h.id}
                  scope="col"
                  aria-sort={sortable.has(h.column.id) ? ariaSort(h.column.getIsSorted()) : undefined}
                  className={cn(
                    "sticky top-0 z-20 h-8 text-xs font-medium",
                    FUNDO_DO_CABECALHO,
                    numeric.has(h.column.id) && "text-right",
                    h.column.id === firstColumnId && "coluna-fixa left-0 z-30",
                  )}
                >
                  {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id} data-depth={row.depth} aria-level={row.depth + 1} className={cn("group/row h-9 border-border/70 hover:bg-muted/60", row.depth > 0 && "bg-muted/30")}>
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className={cn("py-1.5", numeric.has(cell.column.id) && "text-right tabular-nums", cell.column.id === firstColumnId && nameCell(row))}>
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
                    i === 0 ? cn("text-muted-foreground", STICKY_FOOT) : "text-right font-semibold"
                  )}
                >
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
      </div>
    </Card>
  )
}
