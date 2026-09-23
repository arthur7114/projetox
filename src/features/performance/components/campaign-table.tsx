import {
  getCoreRowModel,
  getExpandedRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ExpandedState,
  type SortingState,
} from "@tanstack/react-table"
import { AlertTriangle, ChevronDown, ChevronRight } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router"

import { DataTable, SortHeader } from "@/components/domain/data-table"
import { StatusBadge } from "@/components/domain/status-badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Dimension } from "@/features/performance/explorer-state"
import { formatMetric } from "@/features/performance/format-metric"
import { cn } from "@/lib/utils"
import { type PerfRow } from "@/features/performance/build-rows"
import { EXPLORER_METRICS, metricMeta, type MetricKey, type Totals } from "@/mocks/performance"

/** Colunas na ordem do seletor de métricas: resultado e depois mídia. */
const NUMERIC: MetricKey[] = EXPLORER_METRICS
/** Custo (CPA ou CPL, CPM, custo por clique) ordena do menor para o maior; o resto, do maior para o menor. */
const sortsDesc = (m: MetricKey) => m === "spend" || metricMeta[m].higherIsBetter !== false

// Tabela do Explorer: shadcn Table + TanStack (sorting · expand inline · colunas = métricas selecionadas).
// Primeira coluna sticky: em largura estreita a tabela rola na horizontal sem perder o nome da linha.
export function CampaignTable({
  rows, metrics, sortBy, totals, dimension, campaignCount,
}: { rows: PerfRow[]; metrics: MetricKey[]; sortBy: MetricKey; totals: Totals; dimension: Dimension; campaignCount: number }) {
  // Trocar de preset troca as métricas: ordenar por uma que saiu das colunas fazia o TanStack
  // reclamar no console ("Column with id 'spend' does not exist") e a ordem virava indefinida.
  const sortColumn = metrics.includes(sortBy) ? sortBy : metrics[0]
  const [sorting, setSorting] = useState<SortingState>([{ id: sortColumn, desc: sortsDesc(sortColumn) }])
  const [expanded, setExpanded] = useState<ExpandedState>({})
  useEffect(() => {
    setSorting([{ id: sortColumn, desc: sortsDesc(sortColumn) }])
  }, [sortColumn])
  // No render em que as métricas mudam, o estado ainda aponta para a coluna antiga (o efeito roda
  // depois): sanear aqui evita o erro do TanStack no console e a ordem indefinida.
  const safeSorting = useMemo<SortingState>(() => {
    const ok = sorting.filter((s) => s.id === "name" || metrics.includes(s.id as MetricKey))
    return ok.length ? ok : [{ id: sortColumn, desc: sortsDesc(sortColumn) }]
  }, [sorting, metrics, sortColumn])

  const nameHeader = dimension === "platform" ? "Plataforma › Campanha" : "Campanha"

  const columns = useMemo<ColumnDef<PerfRow>[]>(() => {
    const name: ColumnDef<PerfRow> = {
      id: "name",
      header: () => <span>{nameHeader}</span>,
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
                      aria-label={`Investigar: ${r.attention.label}`}
                      className="ml-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  }
                >
                  <AlertTriangle aria-hidden className="size-3.5 text-destructive" />
                </TooltipTrigger>
                <TooltipContent>Investigar: {r.attention.label}</TooltipContent>
              </Tooltip>
            )}
            {row.getIsExpanded() && r.childLabel && <span className="ml-2 shrink-0 text-xs text-muted-foreground">{r.childLabel}</span>}
          </div>
        )
      },
    }
    const platform: ColumnDef<PerfRow> = {
      id: "platform",
      header: () => <span>Plataforma</span>,
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.kind === "platform" ? "" : row.original.platform}</span>,
    }
    const status: ColumnDef<PerfRow> = {
      id: "status",
      header: () => <span>Status</span>,
      // Status não é semântica de risco: o ponto diz ligado / em andamento / parado, o texto acompanha.
      cell: ({ row }) => (row.original.status ? <StatusBadge status={row.original.status} /> : null),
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
    state: { sorting: safeSorting, expanded },
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    getRowId: (r) => r.id,
    getSubRows: (r) => r.subRows,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  })

  return (
    <DataTable
      table={table}
      label={`Campanhas por ${dimension === "platform" ? "plataforma" : "campanha"}`}
      numericColumnIds={NUMERIC}
      sortableColumnIds={NUMERIC}
      footer={[
        `Total · ${campaignCount} ${campaignCount === 1 ? "campanha" : "campanhas"}`,
        "",
        "",
        ...NUMERIC.filter((m) => metrics.includes(m)).map((m) => formatMetric(m, totals[m])),
      ]}
    />
  )
}
