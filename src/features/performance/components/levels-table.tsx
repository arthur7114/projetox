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
import { useMemo, useState, type ReactNode } from "react"
import { Link } from "react-router"

import { DataTable, SortHeader } from "@/components/domain/data-table"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatFrequency, formatMetric } from "@/features/performance/format-metric"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { aggregate, frequencyOf, hasMetric, metricMeta, type Campaign, type Level, type LevelWithAds } from "@/mocks/performance"

// Sem receita (empresa sem loja) a coluna de ROAS some: 0,0x em todas as linhas seria um número falso (PD-040).
const COM_ROAS = hasMetric("roas")

/** Alcance e frequência só existem na Meta Ads (Q36 A): no Google Ads a célula diz por quê, em vez de um zero. */
const SEM_ALCANCE = "O Google Ads não informa alcance nem frequência desta campanha."

type NumericKey = "spend" | "conversions" | "cpl" | "ctr" | "cpm" | "reach" | "frequency"

type LevelRow = {
  id: string
  name: string
  kind: "level" | "ad"
  spend: number
  conversions: number
  cpl: number
  roas?: number
  ctr: number
  cpm: number
  reach?: number
  frequency?: number
  attention?: LevelWithAds["attention"]
  subRows?: LevelRow[]
}

function toRow(l: Level, kind: LevelRow["kind"]): LevelRow {
  const t = aggregate([l])
  // ROAS por anúncio fica "—", como no contrato 02.3.
  return { id: l.id, name: l.name, kind, spend: t.spend, conversions: t.conversions, cpl: t.cpl, roas: kind === "level" ? t.roas : undefined, ctr: t.ctr, cpm: t.cpm, reach: l.reach, frequency: frequencyOf(l) }
}

function toRows(levels: LevelWithAds[]): LevelRow[] {
  return levels.map((l) => ({ ...toRow(l, "level"), attention: l.attention, subRows: l.ads.map((a) => toRow(a, "ad")) }))
}

const num = (v: number | undefined, f: (v: number) => string) => (v === undefined ? <span className="text-muted-foreground">—</span> : f(v))
const semAlcance = (
  <span title={SEM_ALCANCE} className="text-muted-foreground">
    <span aria-hidden>—</span>
    <span className="sr-only">{SEM_ALCANCE}</span>
  </span>
)

// Níveis da campanha (conjuntos · grupos de anúncios) → anúncios, inline. Sem rotas para esses níveis (PD-015).
// Totais no rodapé dão a referência que falta para julgar um nível (o custo do nível contra o da campanha). CTR,
// CPM, alcance e frequência (Q36 A) ficam aqui porque é no conjunto que aparecem saturação e cansaço do criativo.
export function LevelsTable({ campaign }: { campaign: Campaign }) {
  const rows = useMemo(() => toRows(campaign.children), [campaign])
  const totals = useMemo(() => aggregate([campaign]), [campaign])
  const [sorting, setSorting] = useState<SortingState>([{ id: "spend", desc: true }])
  const [expanded, setExpanded] = useState<ExpandedState>({})
  const unit = campaign.childLabel === "Conjuntos de anúncios" ? "Conjunto de anúncios" : "Grupo de anúncios"
  const comAlcance = campaign.platform === "Meta Ads"

  const columns = useMemo<ColumnDef<LevelRow>[]>(() => {
    // Custo ordena do menor para o maior no primeiro clique; volume e taxa, do maior para o menor.
    const sortable = (id: NumericKey, label: string, render: (r: LevelRow) => ReactNode, custo = false): ColumnDef<LevelRow> => ({
      id,
      accessorFn: (r) => r[id] ?? -1,
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortHeader label={label} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(custo ? column.getIsSorted() === "asc" : column.getIsSorted() !== "desc")} />
        </div>
      ),
      cell: ({ row }) => <span className="block text-right tabular-nums">{render(row.original)}</span>,
    })
    const plain = (id: string, label: string, render: (r: LevelRow) => ReactNode): ColumnDef<LevelRow> => ({
      id,
      header: () => <span className="block text-right text-muted-foreground">{label}</span>,
      cell: ({ row }) => <span className="block text-right tabular-nums">{render(row.original)}</span>,
    })
    return [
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
      sortable("spend", metricMeta.spend.label, (r) => formatMetric("spend", r.spend)),
      sortable("conversions", metricMeta.conversions.label, (r) => formatMetric("conversions", r.conversions)),
      sortable("cpl", metricMeta.cpl.label, (r) => formatMetric("cpl", r.cpl), true),
      ...(COM_ROAS ? [plain("roas", metricMeta.roas.label, (r) => num(r.roas, (v) => formatMetric("roas", v)))] : []),
      sortable("ctr", metricMeta.ctr.label, (r) => formatMetric("ctr", r.ctr)),
      sortable("cpm", metricMeta.cpm.label, (r) => formatMetric("cpm", r.cpm), true),
      comAlcance ? sortable("reach", "Alcance", (r) => num(r.reach, fmt.int)) : plain("reach", "Alcance", () => semAlcance),
      comAlcance ? sortable("frequency", "Frequência", (r) => num(r.frequency, formatFrequency)) : plain("frequency", "Frequência", () => semAlcance),
    ]
  }, [unit, comAlcance])

  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const table = useReactTable({
    data: rows, columns, state: { sorting, expanded }, onSortingChange: setSorting, onExpandedChange: setExpanded,
    getRowId: (r) => r.id, getSubRows: (r) => r.subRows, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getExpandedRowModel: getExpandedRowModel(),
  })
  const adCount = campaign.children.reduce((a, l) => a + l.ads.length, 0)
  const frequencia = frequencyOf(campaign)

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
          numericColumnIds={["spend", "conversions", "cpl", ...(COM_ROAS ? ["roas"] : []), "ctr", "cpm", "reach", "frequency"]}
          sortableColumnIds={["spend", "conversions", "cpl", "ctr", "cpm", ...(comAlcance ? ["reach", "frequency"] : [])]}
          footer={[
            "Campanha",
            formatMetric("spend", totals.spend),
            formatMetric("conversions", totals.conversions),
            formatMetric("cpl", totals.cpl),
            ...(COM_ROAS ? [formatMetric("roas", totals.roas)] : []),
            formatMetric("ctr", totals.ctr),
            formatMetric("cpm", totals.cpm),
            // A campanha alcança menos gente que a soma dos conjuntos: o alcance dela é o próprio, sem soma.
            campaign.reach ? fmt.int(campaign.reach) : "",
            frequencia ? formatFrequency(frequencia) : "",
          ]}
        />
      )}
    </section>
  )
}
