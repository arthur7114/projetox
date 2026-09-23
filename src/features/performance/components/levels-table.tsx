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
import { useMemo, useState } from "react"
import { Link } from "react-router"

import { DataTable, SortHeader } from "@/components/domain/data-table"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatMetric } from "@/features/performance/format-metric"
import { cn } from "@/lib/utils"
import { aggregate, hasMetric, metricMeta, type Campaign, type LevelWithAds } from "@/mocks/performance"

// Sem receita (empresa sem loja) a coluna de ROAS some: 0,0x em todas as linhas seria um número falso (PD-040).
const COM_ROAS = hasMetric("roas")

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

const num = (v: number | undefined, f: (v: number) => string) => (v === undefined ? <span className="text-muted-foreground">—</span> : f(v))

// Níveis da campanha (conjuntos · grupos de anúncios) → anúncios, inline. Sem rotas para esses níveis (PD-015).
// Totais no rodapé dão a referência que falta para julgar um nível (CPL do nível vs CPL da campanha).
export function LevelsTable({ campaign }: { campaign: Campaign }) {
  const rows = useMemo(() => toRows(campaign.children), [campaign])
  const totals = useMemo(() => aggregate([campaign]), [campaign])
  const [sorting, setSorting] = useState<SortingState>([{ id: "spend", desc: true }])
  const [expanded, setExpanded] = useState<ExpandedState>({})
  const unit = campaign.childLabel === "Conjuntos de anúncios" ? "Conjunto de anúncios" : "Grupo de anúncios"

  const columns = useMemo<ColumnDef<LevelRow>[]>(() => [
    {
      id: "name",
      header: () => <span>{unit}</span>,
      cell: ({ row }) => {
        const r = row.original
        return (
          <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: row.depth * 20 }}>
            {row.getCanExpand() ? (
              <Button variant="ghost" size="icon-xs" onClick={row.getToggleExpandedHandler()} aria-expanded={row.getIsExpanded()} aria-label={row.getIsExpanded() ? `Recolher ${r.name}` : `Expandir ${r.name} (anúncios)`} className="-ml-1 text-muted-foreground">
                {row.getIsExpanded() ? <ChevronDown /> : <ChevronRight />}
              </Button>
            ) : (
              <span className="size-6 shrink-0" aria-hidden />
            )}
            {/* O recuo já diz que é anúncio: o selo "ad" repetia isso em inglês. */}
            <span title={r.name} className={cn("max-w-[36ch] truncate", r.kind === "ad" ? "text-foreground/80" : "font-medium")}>{r.name}</span>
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
          </div>
        )
      },
    },
    { id: "spend", accessorKey: "spend", header: ({ column }) => <div className="flex justify-end"><SortHeader label="Investimento" sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() !== "desc")} /></div>, cell: ({ getValue }) => <span className="block text-right tabular-nums">{formatMetric("spend", getValue<number>())}</span> },
    { id: "conversions", accessorKey: "conversions", header: ({ column }) => <div className="flex justify-end"><SortHeader label={metricMeta.conversions.label} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() !== "desc")} /></div>, cell: ({ getValue }) => <span className="block text-right tabular-nums">{formatMetric("conversions", getValue<number>())}</span> },
    { id: "cpl", accessorKey: "cpl", header: ({ column }) => <div className="flex justify-end"><SortHeader label="CPL" sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} /></div>, cell: ({ getValue }) => <span className="block text-right tabular-nums">{formatMetric("cpl", getValue<number>())}</span> },
    ...(COM_ROAS ? [{ id: "roas", accessorFn: (r: LevelRow) => r.roas ?? -1, header: () => <span className="block text-right text-muted-foreground">ROAS</span>, cell: ({ row }: { row: { original: LevelRow } }) => <span className="block text-right tabular-nums">{num(row.original.roas, (v) => formatMetric("roas", v))}</span> } satisfies ColumnDef<LevelRow>] : []),
    { id: "ctr", accessorFn: (r) => r.ctr ?? -1, header: () => <span className="block text-right text-muted-foreground">CTR</span>, cell: ({ row }) => <span className="block text-right tabular-nums">{num(row.original.ctr, (v) => `${v.toFixed(1).replace(".", ",")}%`)}</span> },
  ], [unit])

  // CTR só existe no anúncio: a coluna aparece quando algum nível está aberto, em vez de uma coluna de "—".
  const comAnuncios = expanded === true || Object.values(expanded).some(Boolean)

  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const table = useReactTable({
    data: rows, columns, state: { sorting, expanded, columnVisibility: { ctr: comAnuncios } }, onSortingChange: setSorting, onExpandedChange: setExpanded,
    getRowId: (r) => r.id, getSubRows: (r) => r.subRows, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getExpandedRowModel: getExpandedRowModel(),
  })
  const adCount = campaign.children.reduce((a, l) => a + l.ads.length, 0)

  return (
    <section aria-labelledby="campaign-levels" className="flex min-w-0 flex-col gap-2">
      <h2 id="campaign-levels" className="font-sans text-sm font-medium text-muted-foreground">
        {campaign.childLabel} <span className="tabular-nums">{campaign.children.length}</span> · Anúncios <span className="tabular-nums">{adCount}</span>
      </h2>
      {rows.length === 0 ? (
        <p className="border-t py-6 text-sm text-muted-foreground">Esta campanha não tem {campaign.childLabel.toLowerCase()} no período.</p>
      ) : (
        <DataTable
          table={table}
          label={`${campaign.childLabel} de ${campaign.name}`}
          numericColumnIds={COM_ROAS ? ["spend", "conversions", "cpl", "roas", "ctr"] : ["spend", "conversions", "cpl", "ctr"]}
          sortableColumnIds={["spend", "conversions", "cpl"]}
          footer={[
            "Campanha",
            formatMetric("spend", totals.spend),
            formatMetric("conversions", totals.conversions),
            formatMetric("cpl", totals.cpl),
            ...(COM_ROAS ? [formatMetric("roas", totals.roas)] : []),
            ...(comAnuncios ? [""] : []),
          ]}
        />
      )}
    </section>
  )
}
