import {
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ExpandedState,
  type SortingState,
} from "@tanstack/react-table"
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Dimension } from "@/features/performance/explorer-state"
import { formatMetric } from "@/features/performance/format-metric"
import { cn } from "@/lib/utils"
import { type PerfRow } from "@/features/performance/build-rows"
import { metricMeta, type MetricKey, type Totals } from "@/mocks/performance"

const NUMERIC: MetricKey[] = ["spend", "conversions", "cpl", "roas"]

function SortHeader({ label, sorted, onClick }: { label: string; sorted: false | "asc" | "desc"; onClick: () => void }) {
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown
  return (
    <Button variant="ghost" size="xs" onClick={onClick} className={cn("group/sort -mr-2 h-6 gap-1 px-2 font-medium", sorted ? "text-foreground" : "text-muted-foreground")} aria-label={`Ordenar por ${label}`}>
      {label}
      <Icon aria-hidden className={cn("size-3", !sorted && "opacity-0 group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60")} />
    </Button>
  )
}

const ariaSort = (s: false | "asc" | "desc") => (s === "asc" ? "ascending" : s === "desc" ? "descending" : "none")

// Tabela do Explorer: shadcn Table + TanStack (sorting · expand inline · colunas = métricas selecionadas).
// Primeira coluna sticky: em largura estreita a tabela rola na horizontal sem perder o nome da linha.
export function CampaignTable({
  rows, metrics, sortBy, totals, dimension, campaignCount,
}: { rows: PerfRow[]; metrics: MetricKey[]; sortBy: MetricKey; totals: Totals; dimension: Dimension; campaignCount: number }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: sortBy, desc: metricMeta[sortBy].higherIsBetter || sortBy === "spend" || sortBy === "conversions" }])
  const [expanded, setExpanded] = useState<ExpandedState>({})
  useEffect(() => {
    setSorting([{ id: sortBy, desc: sortBy !== "cpl" }])
  }, [sortBy])

  const nameHeader = dimension === "platform" ? "Platform › Campaign" : "Campaign"

  const columns = useMemo<ColumnDef<PerfRow>[]>(() => {
    const name: ColumnDef<PerfRow> = {
      id: "name",
      header: () => <span className="text-muted-foreground">{nameHeader}</span>,
      cell: ({ row }) => {
        const r = row.original
        return (
          <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: row.depth * 20 }}>
            {row.getCanExpand() ? (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={row.getToggleExpandedHandler()}
                aria-expanded={row.getIsExpanded()}
                aria-label={row.getIsExpanded() ? `Recolher ${r.name}` : `Expandir ${r.name} (${r.childLabel})`}
                className="-ml-1 text-muted-foreground"
              >
                {row.getIsExpanded() ? <ChevronDown /> : <ChevronRight />}
              </Button>
            ) : (
              <span className="size-6 shrink-0" aria-hidden />
            )}
            {r.kind === "campaign" ? (
              <Link
                to={`/performance/campaigns/${r.id}`}
                title={r.name}
                className="-my-1 max-w-[40ch] truncate rounded-sm py-1 font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {r.name}
              </Link>
            ) : (
              <span title={r.name} className={cn("max-w-[40ch] truncate", r.kind === "child" ? "text-foreground/80" : "font-medium")}>{r.name}</span>
            )}
            {r.attention && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Link
                      to={`/intelligence/${r.attention.id}`}
                      aria-label={`${r.attention.label} · ver insight`}
                      className="ml-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  }
                >
                  <AlertTriangle aria-hidden className="size-3.5 text-destructive" />
                </TooltipTrigger>
                <TooltipContent>{r.attention.label} · ver insight</TooltipContent>
              </Tooltip>
            )}
            {row.getIsExpanded() && r.childLabel && (
              <span className="ml-2 shrink-0 text-[11px] text-muted-foreground uppercase tracking-wide">{r.childLabel}</span>
            )}
          </div>
        )
      },
    }
    const platform: ColumnDef<PerfRow> = {
      id: "platform",
      header: () => <span className="text-muted-foreground">Platform</span>,
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.kind === "platform" ? "" : row.original.platform}</span>,
    }
    const status: ColumnDef<PerfRow> = {
      id: "status",
      header: () => <span className="text-muted-foreground">Status</span>,
      // Status não é semântica de risco: Paused/Learning em muted, não em amber.
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.status ?? ""}</span>,
    }
    const nums: ColumnDef<PerfRow>[] = NUMERIC.filter((m) => metrics.includes(m)).map((m) => ({
      id: m,
      accessorFn: (r) => r[m],
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortHeader label={metricMeta[m].label} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "desc" ? false : true)} />
        </div>
      ),
      cell: ({ getValue }) => <span className="block text-right tabular-nums">{formatMetric(m, getValue<number>())}</span>,
    }))
    return [name, platform, status, ...nums]
  }, [metrics, nameHeader])

  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, expanded },
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    getRowId: (r) => r.id,
    getSubRows: (r) => r.subRows,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  })

  const sticky = "sticky left-0 z-10 bg-background"
  const stickyFoot = "sticky left-0 z-10 bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]"

  return (
    <div className="border-t">
      <Table className="text-sm" aria-label={`Campanhas por ${dimension === "platform" ? "plataforma" : "campanha"}`}>
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id} className="hover:bg-transparent">
              {hg.headers.map((h) => {
                const isNum = NUMERIC.includes(h.column.id as MetricKey)
                return (
                  <TableHead
                    key={h.id}
                    scope="col"
                    aria-sort={isNum ? ariaSort(h.column.getIsSorted()) : undefined}
                    className={cn("h-9 text-xs", isNum && "text-right", h.column.id === "name" && sticky)}
                  >
                    {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id} data-depth={row.depth} aria-level={row.depth + 1} className={cn("group/row", row.depth > 0 && "bg-muted/30")}>
              {row.getVisibleCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={cn("py-1.5", cell.column.id === "name" && cn(sticky, "group-hover/row:bg-muted", row.depth > 0 && "bg-[color-mix(in_oklab,var(--muted)_30%,var(--background))]"))}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow className="bg-transparent hover:bg-transparent">
            <TableCell className={cn("px-3 py-2.5 text-xs text-muted-foreground", stickyFoot)}>
              Total · {campaignCount} {campaignCount === 1 ? "campanha" : "campanhas"}
            </TableCell>
            <TableCell />
            <TableCell />
            {NUMERIC.filter((m) => metrics.includes(m)).map((m) => (
              <TableCell key={m} className="px-3 py-2.5 text-right text-xs font-medium tabular-nums">{formatMetric(m, totals[m])}</TableCell>
            ))}
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}
