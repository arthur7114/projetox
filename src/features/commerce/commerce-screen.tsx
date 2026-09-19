import { ChevronDown, FilePlus2, RotateCcw } from "lucide-react"
import { useMemo, useState } from "react"
import { NavLink, useNavigate } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { CommerceChart } from "@/features/commerce/components/commerce-chart"
import { CommerceStrip } from "@/features/commerce/components/commerce-strip"
import { COMMERCE_DIMENSION_LABEL, buildCommerceRows, type CommerceDimension } from "@/features/commerce/build-rows"
import { ProductsTable } from "@/features/commerce/components/products-table"
import { CATEGORIES, COMMERCE_METRICS, aggregateProducts, commerceMetricMeta, commerceSeries, period, products, store, type Category, type CommerceMetric, type ProductStatus } from "@/mocks/commerce"

type PresetId = "visao-geral" | "produtos" | "conversao" | "canais"
type State = { preset: PresetId | "custom"; base: PresetId; metrics: CommerceMetric[]; dimension: CommerceDimension; categories: Category[]; statuses: ProductStatus[]; viz: "line" | "bar"; chartMetric: CommerceMetric }
const STATUSES: ProductStatus[] = ["Ativo", "Esgotado", "Inativo"]
const PRESETS: Record<PresetId, { label: string; apply: (s: State) => State }> = {
  "visao-geral": { label: "Visão geral", apply: (s) => ({ ...s, metrics: ["revenue", "orders", "aov", "cvr"], dimension: "product", categories: [...CATEGORIES], statuses: [...STATUSES], viz: "line", chartMetric: "revenue" }) },
  produtos: { label: "Produtos", apply: (s) => ({ ...s, metrics: ["revenue", "orders", "sessions", "cvr"], dimension: "product", categories: [...CATEGORIES], statuses: ["Ativo", "Esgotado"], viz: "bar", chartMetric: "orders" }) },
  conversao: { label: "Conversão", apply: (s) => ({ ...s, metrics: ["sessions", "cvr", "aov"], dimension: "product", categories: [...CATEGORIES], statuses: [...STATUSES], viz: "line", chartMetric: "cvr" }) },
  canais: { label: "Canais", apply: (s) => ({ ...s, metrics: ["revenue", "orders", "aov"], dimension: "channel", categories: [...CATEGORIES], statuses: [...STATUSES], viz: "bar", chartMetric: "revenue" }) },
}
const apply = (id: PresetId, s?: State): State => ({ ...PRESETS[id].apply(s ?? { preset: id, base: id, metrics: ["revenue", "orders", "aov", "cvr"], dimension: "product", categories: [...CATEGORIES], statuses: [...STATUSES], viz: "line", chartMetric: "revenue" }), preset: id, base: id })

function Control({ label, value, ariaLabel, children }: { label: string; value: string; ariaLabel: string; children: React.ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={ariaLabel} className="gap-1 px-2" />}><span className="text-muted-foreground">{label}</span><span className="max-w-64 truncate">{value}</span><ChevronDown data-icon="inline-end" /></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52">{children}</DropdownMenuContent>
    </DropdownMenu>
  )
}
const toggle = <T,>(l: T[], v: T) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v])

// 03 Commerce (screen-contracts.md › 03 · PD-006 · PD-009 · PD-017): mesma mecânica do Explorer com métricas de loja.
export function CommerceScreen() {
  const navigate = useNavigate()
  const [s, setS] = useState<State>(() => apply("visao-geral"))
  const change = (patch: Partial<State>) => setS((cur) => { const n = { ...cur, ...patch, preset: "custom" as const }; if (!n.metrics.includes(n.chartMetric) && n.metrics.length) n.chartMetric = n.metrics[0]; return n })
  const filtered = useMemo(() => products.filter((p) => s.categories.includes(p.category) && s.statuses.includes(p.status)), [s.categories, s.statuses])
  const totals = useMemo(() => aggregateProducts(filtered), [filtered])
  const days = useMemo(() => commerceSeries(filtered), [filtered])
  const rows = useMemo(() => buildCommerceRows(filtered, s.dimension), [filtered, s.dimension])
  const activeFilters = (CATEGORIES.length - s.categories.length) + (STATUSES.length - s.statuses.length)
  useAskScreenContext("Commerce", [`Dimension: ${COMMERCE_DIMENSION_LABEL[s.dimension]}`, `Store: ${store.name} · ${store.connections.join(" · ")}`, `Metrics: ${s.metrics.map((m) => commerceMetricMeta[m].label).join(" · ")}`, ...(s.preset !== "custom" ? [`Preset: ${PRESETS[s.preset].label}`] : [])])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Commerce</h1>
            <p className="text-sm text-muted-foreground">{store.name} · Shopify · GA4 · dados até {period.dataUntil}</p>
          </div>
          <nav aria-label="Commerce" className="flex items-center gap-1 text-sm">
            <NavLink to="/commerce" end className="rounded-md bg-muted px-2.5 py-1 font-medium">Explorer</NavLink>
            <span className="rounded-md px-2.5 py-1 text-muted-foreground" title="Lista completa em rodada futura">Products</span>
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Controles do Explorer">
          <Control label="Preset" value={s.preset === "custom" ? "Personalizado" : PRESETS[s.preset].label} ariaLabel="Preset">
            <DropdownMenuRadioGroup value={s.preset} onValueChange={(v) => setS((cur) => apply(v as PresetId, cur))}>{(Object.keys(PRESETS) as PresetId[]).map((id) => <DropdownMenuRadioItem key={id} value={id} closeOnClick>{PRESETS[id].label}</DropdownMenuRadioItem>)}</DropdownMenuRadioGroup>
          </Control>
          {s.preset === "custom" && <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={() => setS((cur) => apply(cur.base, cur))} aria-label="Voltar ao preset"><RotateCcw data-icon="inline-start" />voltar</Button>}
          <Separator orientation="vertical" className="mx-1 h-4" />
          <Control label="Metrics" value={s.metrics.map((m) => commerceMetricMeta[m].label).join(" · ")} ariaLabel="Metrics">
            {COMMERCE_METRICS.map((m) => <DropdownMenuCheckboxItem key={m} checked={s.metrics.includes(m)} onCheckedChange={() => { const n = COMMERCE_METRICS.filter((k) => toggle(s.metrics, m).includes(k)); if (n.length) change({ metrics: n }) }}>{commerceMetricMeta[m].label}</DropdownMenuCheckboxItem>)}
          </Control>
          <Control label="Dimension" value={COMMERCE_DIMENSION_LABEL[s.dimension]} ariaLabel="Dimension">
            <DropdownMenuRadioGroup value={s.dimension} onValueChange={(v) => change({ dimension: v as CommerceDimension })}>{(Object.keys(COMMERCE_DIMENSION_LABEL) as CommerceDimension[]).map((d) => <DropdownMenuRadioItem key={d} value={d} closeOnClick>{COMMERCE_DIMENSION_LABEL[d]}</DropdownMenuRadioItem>)}</DropdownMenuRadioGroup>
          </Control>
          <Control label="Filters" value={activeFilters ? `${activeFilters} ativo${activeFilters > 1 ? "s" : ""}` : "Todos"} ariaLabel="Filters">
            <DropdownMenuGroup><DropdownMenuLabel>Category</DropdownMenuLabel>{CATEGORIES.map((c) => <DropdownMenuCheckboxItem key={c} checked={s.categories.includes(c)} onCheckedChange={() => change({ categories: toggle(s.categories, c) })}>{c}</DropdownMenuCheckboxItem>)}</DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup><DropdownMenuLabel>Status</DropdownMenuLabel>{STATUSES.map((st) => <DropdownMenuCheckboxItem key={st} checked={s.statuses.includes(st)} onCheckedChange={() => change({ statuses: toggle(s.statuses, st) })}>{st}</DropdownMenuCheckboxItem>)}</DropdownMenuGroup>
          </Control>
          <Control label="Viz" value={s.viz === "line" ? "Line" : "Bar"} ariaLabel="Visualization">
            <DropdownMenuRadioGroup value={s.viz} onValueChange={(v) => change({ viz: v as "line" | "bar" })}><DropdownMenuRadioItem value="line" closeOnClick>Line</DropdownMenuRadioItem><DropdownMenuRadioItem value="bar" closeOnClick>Bar</DropdownMenuRadioItem></DropdownMenuRadioGroup>
          </Control>
          <div className="ml-auto"><Button variant="outline" size="sm" onClick={() => navigate("/reports")}><FilePlus2 data-icon="inline-start" />Report</Button></div>
        </div>
      </header>
      <Separator />
      <CommerceStrip metrics={s.metrics} totals={totals} />
      <p className="-mt-2 text-xs text-muted-foreground">Sessions {Math.round(totals.sessions / 1000)}k · New {Math.round(store.newCustomers * 100)}% / Returning {100 - Math.round(store.newCustomers * 100)}% · Refunds {store.refundRate.toFixed(1).replace(".", ",")}%</p>
      <CommerceChart days={days} metric={s.chartMetric} metrics={s.metrics} viz={s.viz} onMetric={(m) => change({ chartMetric: m })} />
      <ProductsTable rows={rows} metrics={s.metrics} totals={totals} dimension={s.dimension} />
      <p className="text-xs text-muted-foreground">{period.comparison} · fonte: Shopify · GA4</p>
    </div>
  )
}
