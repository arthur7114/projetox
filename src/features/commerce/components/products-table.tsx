import { getCoreRowModel, getExpandedRowModel, getSortedRowModel, useReactTable, type ColumnDef, type ExpandedState, type SortingState } from "@tanstack/react-table"
import { AlertTriangle, ChevronDown, ChevronRight, Star } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router"

import { DataTable, SortHeader } from "@/components/domain/data-table"
import { StatusBadge } from "@/components/domain/status-badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { useComparison } from "@/components/shell/use-comparison"
import { cn } from "@/lib/utils"
import { COMMERCE_DIMENSION_LABEL, type CommerceDimension, type Row } from "@/features/commerce/build-rows"
import { commerceMetricMeta, type CommerceMetric, type CommerceTotals } from "@/mocks/commerce"

const NUM: CommerceMetric[] = ["revenue", "orders", "sessions", "aov", "cvr"]

// Tabela do Explorer de Commerce sobre o chrome compartilhado (PD-017).
// `sortBy` segue o preset; a ordenação cai na primeira métrica visível quando a coluna sai da visão.
export function ProductsTable({
  rows,
  metrics,
  totals,
  dimension,
  sortBy,
}: {
  rows: Row[]
  metrics: CommerceMetric[]
  totals: CommerceTotals
  dimension: CommerceDimension
  sortBy: CommerceMetric
}) {
  const visible = useMemo(() => NUM.filter((m) => metrics.includes(m)), [metrics])
  const effectiveSort = visible.includes(sortBy) ? sortBy : (visible[0] ?? "revenue")
  const [sorting, setSorting] = useState<SortingState>([{ id: effectiveSort, desc: true }])
  // Mesma proteção do Explorer de Desempenho: trocar de preset muda as colunas antes do efeito.
  const safeSorting = useMemo<SortingState>(() => {
    const ok = sorting.filter((s) => s.id === "name" || visible.includes(s.id as CommerceMetric))
    return ok.length ? ok : [{ id: effectiveSort, desc: true }]
  }, [sorting, visible, effectiveSort])
  const [expanded, setExpanded] = useState<ExpandedState>({})
  useEffect(() => {
    setSorting([{ id: effectiveSort, desc: true }])
  }, [effectiveSort])

  const { comparando } = useComparison()
  const columns = useMemo<ColumnDef<Row>[]>(() => [
    {
      id: "name",
      header: () => <span>{COMMERCE_DIMENSION_LABEL[dimension]}</span>,
      cell: ({ row }) => {
        const r = row.original
        const productId = r.id.replace(/^(Loja online|Marketplace|Social)-/, "")
        return (
          <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: row.depth * 20 }}>
            {row.getCanExpand() ? (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={row.getToggleExpandedHandler()}
                aria-expanded={row.getIsExpanded()}
                aria-label={`${row.getIsExpanded() ? "Recolher" : "Expandir"} ${r.name}`}
                className="-ml-1 text-muted-foreground"
              >
                {row.getIsExpanded() ? <ChevronDown /> : <ChevronRight />}
              </Button>
            ) : (
              <span className="size-6 shrink-0" aria-hidden />
            )}
            {r.kind === "product" ? (
              <Link
                to={`/commerce/products/${productId}`}
                title={r.name}
                className="-my-1 max-w-[36ch] truncate rounded-sm py-1 font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {r.name}
              </Link>
            ) : (
              <span title={r.name} className="max-w-[36ch] truncate font-medium">{r.name}</span>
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
                  {r.attention.kind === "alert" ? (
                    <AlertTriangle aria-hidden className="size-3.5 text-destructive" />
                  ) : (
                    <Star aria-hidden className="size-3.5 text-muted-foreground" />
                  )}
                </TooltipTrigger>
                <TooltipContent>Investigar: {r.attention.label}</TooltipContent>
              </Tooltip>
            )}
          </div>
        )
      },
    },
    {
      id: "status",
      header: () => <span>Status</span>,
      // Status não é semântica de risco (DESIGN.md › Data Semantics): ponto + texto, sem amber/emerald de meta.
      cell: ({ row }) => (row.original.status ? <StatusBadge status={row.original.status} /> : null),
    },
    ...visible.map<ColumnDef<Row>>((m) => ({
      id: m,
      accessorFn: (r) => r[m],
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortHeader label={commerceMetricMeta[m].label} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() !== "desc")} />
        </div>
      ),
      cell: ({ getValue }) => <span className="block text-right tabular-nums">{formatCommerce(m, getValue<number>())}</span>,
    })),
    // "sem comparação" no header (PD-033): a coluna de variação sai da tabela.
    ...(comparando ? [{
      id: "delta",
      header: () => <span className="block text-right text-muted-foreground">Receita vs anterior</span>,
      cell: ({ row }) => (
        <span
          className={cn(
            "block text-right text-xs tabular-nums",
            row.original.deltaTone === "bad" ? "text-destructive" : row.original.deltaTone === "good" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"
          )}
        >
          {row.original.delta ?? "—"}
        </span>
      ),
    } as ColumnDef<Row>] : []),
  ], [visible, dimension, comparando])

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

  const unit = dimension === "product" ? "produto" : dimension === "category" ? "categoria" : "canal"
  const plural = dimension === "product" ? "produtos" : dimension === "category" ? "categorias" : "canais"

  return (
    <DataTable
      table={table}
      label={`E-commerce por ${unit}`}
      numericColumnIds={[...NUM, "delta"]}
      sortableColumnIds={visible}
      footer={[
        `Total · ${rows.length} ${rows.length === 1 ? unit : plural}`,
        "",
        ...visible.map((m) => formatCommerce(m, totals[m])),
        // A coluna de variação só existe comparando: sem ela, a célula a mais deslocava o rodapé.
        ...(comparando ? [""] : []),
      ]}
    />
  )
}
