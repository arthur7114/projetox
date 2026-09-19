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
      <Icon aria-hidden className={cn("size-3", !sorted && "opacity-0 group-hover/sort:opacity-60")} />
    </Button>
  )
}

// Tabela do Explorer: shadcn Table + TanStack (sorting · expand inline · colunas = métricas selecionadas).
export function CampaignTable({ rows, metrics, sortBy, totals }: { rows: PerfRow[]; metrics: MetricKey[]; sortBy: MetricKey; totals: Totals }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: sortBy, desc: metricMeta[sortBy].higherIsBetter || sortBy === "spend" || sortBy === "conversions" }])
  const [expanded, setExpanded] = useState<ExpandedState>({})
  useEffect(() => {
    setSorting([{ id: sortBy, desc: sortBy !== "cpl" }])
  }, [sortBy])

  const columns = useMemo<ColumnDef<PerfRow>[]>(() => {
    const name: ColumnDef<PerfRow> = {
      id: "name",
      header: () => <span className="text-muted-foreground">Campaign</span>,
      cell: ({ row }) => {
        const r = row.original
        return (
          <div className="flex items-center gap-1" style={{ paddingLeft: row.depth * 20 }}>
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
              <Link to={`/performance/campaigns/${r.id}`} className="font-medium hover:underline">{r.name}</Link>
            ) : (
              <span className={cn(r.kind === "child" ? "text-foreground/80" : "font-medium")}>{r.name}</span>
            )}
            {r.attention && (
              <Tooltip>
                <TooltipTrigger render={<span className="ml-1 inline-flex" tabIndex={0} aria-label={r.attention.label} />}>
                  <AlertTriangle className="size-3.5 text-destructive" />
                </TooltipTrigger>
                <TooltipContent>{r.attention.label}</TooltipContent>
              </Tooltip>
            )}
            {row.getIsExpanded() && r.childLabel && (
              <span className="ml-2 text-[11px] text-muted-foreground uppercase tracking-wide">{r.childLabel}</span>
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
      cell: ({ row }) => <span className={cn("text-xs", row.original.status === "Active" ? "text-muted-foreground" : "text-amber-700 dark:text-amber-400")}>{row.original.status ?? ""}</span>,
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
  }, [metrics])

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

  return (
    <div className="overflow-x-auto border-t">
      <Table className="text-sm">
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id} className="hover:bg-transparent">
              {hg.headers.map((h) => (
                <TableHead key={h.id} className={cn("h-9 text-xs", NUMERIC.includes(h.column.id as MetricKey) && "text-right")}>
                  {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-16 text-center text-muted-foreground">Nenhuma campanha com os filtros atuais.</TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} data-depth={row.depth} className={cn(row.depth > 0 && "bg-muted/30")}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="py-1.5">{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
        <TableFooter>
          <TableRow className="bg-transparent hover:bg-transparent">
            <TableCell className="px-3 py-2.5 text-xs text-muted-foreground">Total · {rows.length} {rows.length === 1 ? "linha" : "linhas"}</TableCell>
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
