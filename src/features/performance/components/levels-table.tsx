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
import { useMemo, useState } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatMetric } from "@/features/performance/format-metric"
import { cn } from "@/lib/utils"
import { aggregate, type Campaign, type LevelWithAds } from "@/mocks/performance"

type LevelRow = {
  id: string
  name: string
  kind: "level" | "ad"
  spend: number
  conversions: number
  cpl: number
  roas?: number
  ctr?: number
  attention?: LevelWithAds["attention"]
  subRows?: LevelRow[]
}

function toRows(levels: LevelWithAds[]): LevelRow[] {
  return levels.map((l) => {
    const t = aggregate([l])
    return {
      id: l.id, name: l.name, kind: "level", spend: t.spend, conversions: t.conversions, cpl: t.cpl, roas: t.roas, attention: l.attention,
      subRows: l.ads.map((a) => ({ id: a.id, name: a.name, kind: "ad" as const, spend: a.spend, conversions: a.conversions, cpl: a.conversions ? a.spend / a.conversions : 0, ctr: a.ctr })),
    }
  })
}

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
const num = (v: number | undefined, f: (v: number) => string) => (v === undefined ? <span className="text-muted-foreground">—</span> : f(v))

// Níveis da campanha (Ad Sets · Ad Groups) → Ads, inline. Sem rotas para esses níveis (PD-015).
// Totais no rodapé dão a referência que falta para julgar um nível (CPL do nível vs CPL da campanha).
export function LevelsTable({ campaign }: { campaign: Campaign }) {
  const rows = useMemo(() => toRows(campaign.children), [campaign])
  const totals = useMemo(() => aggregate([campaign]), [campaign])
  const [sorting, setSorting] = useState<SortingState>([{ id: "spend", desc: true }])
  const [expanded, setExpanded] = useState<ExpandedState>({})
  const unit = campaign.childLabel === "Ad Sets" ? "Ad Set" : "Ad Group"

  const columns = useMemo<ColumnDef<LevelRow>[]>(() => [
    {
      id: "name",
      header: () => <span className="text-muted-foreground">{unit}</span>,
      cell: ({ row }) => {
        const r = row.original
        return (
          <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: row.depth * 20 }}>
            {row.getCanExpand() ? (
              <Button variant="ghost" size="icon-xs" onClick={row.getToggleExpandedHandler()} aria-expanded={row.getIsExpanded()} aria-label={row.getIsExpanded() ? `Recolher ${r.name}` : `Expandir ${r.name} (Ads)`} className="-ml-1 text-muted-foreground">
                {row.getIsExpanded() ? <ChevronDown /> : <ChevronRight />}
              </Button>
            ) : (
              <span className="size-6 shrink-0" aria-hidden />
            )}
            <span title={r.name} className={cn("max-w-[36ch] truncate", r.kind === "ad" ? "text-foreground/80" : "font-medium")}>{r.name}</span>
            {r.kind === "ad" && <span className="shrink-0 text-[11px] text-muted-foreground uppercase tracking-wide">ad</span>}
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
          </div>
        )
      },
    },
    { id: "spend", accessorKey: "spend", header: ({ column }) => <div className="flex justify-end"><SortHeader label="Spend" sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() !== "desc")} /></div>, cell: ({ getValue }) => <span className="block text-right tabular-nums">{formatMetric("spend", getValue<number>())}</span> },
    { id: "conversions", accessorKey: "conversions", header: ({ column }) => <div className="flex justify-end"><SortHeader label="Conversions" sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() !== "desc")} /></div>, cell: ({ getValue }) => <span className="block text-right tabular-nums">{formatMetric("conversions", getValue<number>())}</span> },
    { id: "cpl", accessorKey: "cpl", header: ({ column }) => <div className="flex justify-end"><SortHeader label="CPL" sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} /></div>, cell: ({ getValue }) => <span className="block text-right tabular-nums">{formatMetric("cpl", getValue<number>())}</span> },
    { id: "roas", accessorFn: (r) => r.roas ?? -1, header: () => <span className="block text-right text-muted-foreground">ROAS</span>, cell: ({ row }) => <span className="block text-right tabular-nums">{num(row.original.roas, (v) => formatMetric("roas", v))}</span> },
    { id: "ctr", accessorFn: (r) => r.ctr ?? -1, header: () => <span className="block text-right text-muted-foreground">CTR</span>, cell: ({ row }) => <span className="block text-right tabular-nums">{num(row.original.ctr, (v) => `${v.toFixed(1).replace(".", ",")}%`)}</span> },
  ], [unit])

  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const table = useReactTable({
    data: rows, columns, state: { sorting, expanded }, onSortingChange: setSorting, onExpandedChange: setExpanded,
    getRowId: (r) => r.id, getSubRows: (r) => r.subRows, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getExpandedRowModel: getExpandedRowModel(),
  })
  const adCount = campaign.children.reduce((a, l) => a + l.ads.length, 0)
  const sortable = new Set(["spend", "conversions", "cpl"])
  const sticky = "sticky left-0 z-10 bg-background"
  const stickyFoot = "sticky left-0 z-10 bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]"

  return (
    <section aria-labelledby="campaign-levels" className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="campaign-levels" className="font-sans text-sm font-medium text-muted-foreground">
          {campaign.childLabel} <span className="tabular-nums">{campaign.children.length}</span> · Ads <span className="tabular-nums">{adCount}</span>
        </h2>
        <span className="text-xs text-muted-foreground">expandir para ver os ads</span>
      </div>
      {rows.length === 0 ? (
        <p className="border-t py-6 text-sm text-muted-foreground">Esta campanha não tem {campaign.childLabel.toLowerCase()} no período.</p>
      ) : (
        <div className="min-w-0 border-t">
          <Table className="text-sm" aria-label={`${campaign.childLabel} de ${campaign.name}`}>
            <TableHeader>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id} className="hover:bg-transparent">
                  {hg.headers.map((h) => (
                    <TableHead
                      key={h.id}
                      scope="col"
                      aria-sort={sortable.has(h.column.id) ? ariaSort(h.column.getIsSorted()) : undefined}
                      className={cn("h-9 text-xs", h.column.id === "name" && sticky)}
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
                <TableCell className={cn("px-3 py-2.5 text-xs text-muted-foreground", stickyFoot)}>Campanha</TableCell>
                <TableCell className="px-3 py-2.5 text-right text-xs font-medium tabular-nums">{formatMetric("spend", totals.spend)}</TableCell>
                <TableCell className="px-3 py-2.5 text-right text-xs font-medium tabular-nums">{formatMetric("conversions", totals.conversions)}</TableCell>
                <TableCell className="px-3 py-2.5 text-right text-xs font-medium tabular-nums">{formatMetric("cpl", totals.cpl)}</TableCell>
                <TableCell className="px-3 py-2.5 text-right text-xs font-medium tabular-nums">{formatMetric("roas", totals.roas)}</TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}
    </section>
  )
}
