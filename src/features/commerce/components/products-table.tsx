import { flexRender, getCoreRowModel, getExpandedRowModel, getSortedRowModel, useReactTable, type ColumnDef, type ExpandedState, type SortingState } from "@tanstack/react-table"
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, Star } from "lucide-react"
import { useMemo, useState } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { cn } from "@/lib/utils"
import { COMMERCE_DIMENSION_LABEL, type CommerceDimension, type Row } from "@/features/commerce/build-rows"
import type { CommerceMetric, CommerceTotals } from "@/mocks/commerce"

const NUM: CommerceMetric[] = ["revenue", "orders", "sessions", "aov", "cvr"]

function SortHeader({ label, sorted, onClick }: { label: string; sorted: false | "asc" | "desc"; onClick: () => void }) {
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown
  return (
    <Button variant="ghost" size="xs" onClick={onClick} className={cn("group/sort -mr-2 h-6 gap-1 px-2 font-medium", sorted ? "text-foreground" : "text-muted-foreground")} aria-label={`Ordenar por ${label}`}>
      {label}<Icon aria-hidden className={cn("size-3", !sorted && "opacity-0 group-hover/sort:opacity-60")} />
    </Button>
  )
}

export function ProductsTable({ rows, metrics, totals, dimension }: { rows: Row[]; metrics: CommerceMetric[]; totals: CommerceTotals; dimension: CommerceDimension }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "revenue", desc: true }])
  const [expanded, setExpanded] = useState<ExpandedState>({})
  const columns = useMemo<ColumnDef<Row>[]>(() => [
    {
      id: "name", header: () => <span className="text-muted-foreground">{COMMERCE_DIMENSION_LABEL[dimension]}</span>,
      cell: ({ row }) => {
        const r = row.original
        return (
          <div className="flex items-center gap-1" style={{ paddingLeft: row.depth * 20 }}>
            {row.getCanExpand() ? <Button variant="ghost" size="icon-xs" onClick={row.getToggleExpandedHandler()} aria-expanded={row.getIsExpanded()} aria-label={`${row.getIsExpanded() ? "Recolher" : "Expandir"} ${r.name}`} className="-ml-1 text-muted-foreground">{row.getIsExpanded() ? <ChevronDown /> : <ChevronRight />}</Button> : <span className="size-6 shrink-0" aria-hidden />}
            {r.kind === "product" ? <Link to={`/commerce/products/${r.id.replace(/^(Loja online|Marketplace|Social)-/, "")}`} className="font-medium hover:underline">{r.name}</Link> : <span className="font-medium">{r.name}</span>}
            {r.attention && (
              <Tooltip>
                <TooltipTrigger render={<span className="ml-1 inline-flex" tabIndex={0} aria-label={r.attention.label} />}>{r.attention.kind === "alert" ? <AlertTriangle className="size-3.5 text-destructive" /> : <Star className="size-3.5 text-muted-foreground" />}</TooltipTrigger>
                <TooltipContent>{r.attention.label}</TooltipContent>
              </Tooltip>
            )}
          </div>
        )
      },
    },
    { id: "status", header: () => <span className="text-muted-foreground">Status</span>, cell: ({ row }) => <span className={cn("text-xs", row.original.status === "Ativo" || !row.original.status ? "text-muted-foreground" : "text-amber-700 dark:text-amber-400")}>{row.original.status ?? ""}</span> },
    ...NUM.filter((m) => metrics.includes(m)).map<ColumnDef<Row>>((m) => ({
      id: m, accessorFn: (r) => r[m],
      header: ({ column }) => <div className="flex justify-end"><SortHeader label={m === "revenue" ? "Revenue" : m === "orders" ? "Orders" : m === "sessions" ? "Sessions" : m === "aov" ? "AOV" : "CVR"} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() !== "desc")} /></div>,
      cell: ({ getValue }) => <span className="block text-right tabular-nums">{formatCommerce(m, getValue<number>())}</span>,
    })),
    { id: "delta", header: () => <span className="block text-right text-muted-foreground">Δ</span>, cell: ({ row }) => <span className={cn("block text-right text-xs tabular-nums", row.original.deltaTone === "bad" ? "text-destructive" : row.original.deltaTone === "good" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>{row.original.delta ?? ""}</span> },
  ], [metrics, dimension])
  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const table = useReactTable({ data: rows, columns, state: { sorting, expanded }, onSortingChange: setSorting, onExpandedChange: setExpanded, getRowId: (r) => r.id, getSubRows: (r) => r.subRows, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getExpandedRowModel: getExpandedRowModel() })
  const visible = NUM.filter((m) => metrics.includes(m))
  return (
    <div className="overflow-x-auto border-t">
      <Table className="text-sm">
        <TableHeader>{table.getHeaderGroups().map((hg) => <TableRow key={hg.id} className="hover:bg-transparent">{hg.headers.map((h) => <TableHead key={h.id} className="h-9 text-xs">{h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}</TableHead>)}</TableRow>)}</TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? <TableRow><TableCell colSpan={columns.length} className="h-16 text-center text-muted-foreground">Nenhum produto com os filtros atuais.</TableCell></TableRow>
            : table.getRowModel().rows.map((row) => <TableRow key={row.id} data-depth={row.depth} className={cn(row.depth > 0 && "bg-muted/30")}>{row.getVisibleCells().map((cell) => <TableCell key={cell.id} className="py-1.5">{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>)}</TableRow>)}
        </TableBody>
        <TableFooter>
          <TableRow className="bg-transparent hover:bg-transparent">
            <TableCell className="px-3 py-2.5 text-xs text-muted-foreground">Total · {rows.length} {rows.length === 1 ? "linha" : "linhas"}</TableCell>
            <TableCell />
            {visible.map((m) => <TableCell key={m} className="px-3 py-2.5 text-right text-xs font-medium tabular-nums">{formatCommerce(m, totals[m])}</TableCell>)}
            <TableCell />
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}
