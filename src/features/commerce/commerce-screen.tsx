import { useMemo, useState } from "react"
import { NavLink } from "react-router"

import { ExplorerControl, ExplorerSubNav, ExplorerSubNavPending, ExplorerToolbarShell } from "@/components/domain/explorer-controls"
import { PeriodGap } from "@/components/domain/period-gap"
import { useComparison } from "@/components/shell/use-comparison"
import { SourceGap } from "@/components/domain/source-gap"
import { SUBNAV_ACTIVE } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { DropdownMenuCheckboxItem, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { CommerceChart } from "@/features/commerce/components/commerce-chart"
import { CommerceStrip } from "@/features/commerce/components/commerce-strip"
import { COMMERCE_DIMENSION_LABEL, buildCommerceRows, type CommerceDimension } from "@/features/commerce/build-rows"
import { ProductsTable } from "@/features/commerce/components/products-table"
import {
  CATEGORIES,
  COMMERCE_METRICS,
  aggregateProducts,
  commerceDeltasFromSeries,
  commerceMetricMeta,
  commerceSeries,
  period,
  products,
  store,
  type Category,
  type CommerceMetric,
  type ProductStatus,
} from "@/mocks/commerce"

type PresetId = "visao-geral" | "produtos" | "conversao" | "canais"
type State = {
  preset: PresetId | "custom"
  base: PresetId
  metrics: CommerceMetric[]
  dimension: CommerceDimension
  categories: Category[]
  statuses: ProductStatus[]
  viz: "line" | "bar"
  chartMetric: CommerceMetric
  sortBy: CommerceMetric
}
const STATUSES: ProductStatus[] = ["Ativo", "Esgotado", "Inativo"]
const PRESETS: Record<PresetId, { label: string; apply: (s: State) => State }> = {
  "visao-geral": { label: "Visão geral", apply: (s) => ({ ...s, metrics: ["revenue", "orders", "aov", "cvr"], dimension: "product", categories: [...CATEGORIES], statuses: [...STATUSES], viz: "line", chartMetric: "revenue", sortBy: "revenue" }) },
  produtos: { label: "Produtos", apply: (s) => ({ ...s, metrics: ["revenue", "orders", "sessions", "cvr"], dimension: "product", categories: [...CATEGORIES], statuses: ["Ativo", "Esgotado"], viz: "bar", chartMetric: "orders", sortBy: "orders" }) },
  conversao: { label: "Conversão", apply: (s) => ({ ...s, metrics: ["sessions", "cvr", "aov"], dimension: "product", categories: [...CATEGORIES], statuses: [...STATUSES], viz: "line", chartMetric: "cvr", sortBy: "cvr" }) },
  canais: { label: "Canais", apply: (s) => ({ ...s, metrics: ["revenue", "orders", "aov"], dimension: "channel", categories: [...CATEGORIES], statuses: [...STATUSES], viz: "bar", chartMetric: "revenue", sortBy: "revenue" }) },
}
const apply = (id: PresetId, s?: State): State => ({
  ...PRESETS[id].apply(
    s ?? { preset: id, base: id, metrics: ["revenue", "orders", "aov", "cvr"], dimension: "product", categories: [...CATEGORIES], statuses: [...STATUSES], viz: "line", chartMetric: "revenue", sortBy: "revenue" }
  ),
  preset: id,
  base: id,
})
const toggle = <T,>(l: T[], v: T) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v])

// 03 Commerce (screen-contracts.md › 03 · PD-006 · PD-009 · PD-017): mesma mecânica do Explorer de
// Performance, com métricas de loja. Controles, faixa de KPI, chart e tabela vêm dos componentes
// compartilhados — as duas telas ensinam a mesma gramática.
export function CommerceScreen() {
  const { comparando, label: comparisonLabel } = useComparison()
  const [s, setS] = useState<State>(() => apply("visao-geral"))
  const change = (patch: Partial<State>) =>
    setS((cur) => {
      const n = { ...cur, ...patch, preset: "custom" as const }
      if (!n.metrics.includes(n.chartMetric) && n.metrics.length) n.chartMetric = n.metrics[0]
      return n
    })
  const filtered = useMemo(() => products.filter((p) => s.categories.includes(p.category) && s.statuses.includes(p.status)), [s.categories, s.statuses])
  const totals = useMemo(() => aggregateProducts(filtered), [filtered])
  const days = useMemo(() => commerceSeries(filtered), [filtered])
  const deltas = useMemo(() => commerceDeltasFromSeries(days), [days])
  const rows = useMemo(() => buildCommerceRows(filtered, s.dimension), [filtered, s.dimension])
  const activeFilters = CATEGORIES.length - s.categories.length + (STATUSES.length - s.statuses.length)
  const filterParts = [
    ...(s.categories.length < CATEGORIES.length ? [s.categories.join(" · ") || "sem categoria"] : []),
    ...(s.statuses.length < STATUSES.length ? [s.statuses.join(" · ") || "sem status"] : []),
  ]
  const isEmpty = filtered.length === 0
  useAskScreenContext("E-commerce", [
    `Dimensão: ${COMMERCE_DIMENSION_LABEL[s.dimension]}`,
    `Loja: ${store.name} · ${store.connections.join(" · ")}`,
    `Métricas: ${s.metrics.map((m) => commerceMetricMeta[m].label).join(" · ")}`,
    ...(activeFilters ? [`Filtro: ${filterParts.join(" · ")}`] : []),
    ...(s.preset !== "custom" ? [`Visão: ${PRESETS[s.preset].label}`] : []),
  ])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">E-commerce</h1>
            <p className="text-sm text-muted-foreground">
              {store.name} · {store.connections.join(" · ")} · dados até {period.dataUntil}
            </p>
          </div>
          <ExplorerSubNav label="E-commerce">
            <NavLink to="/commerce" end className={SUBNAV_ACTIVE}>
              Explorador
            </NavLink>
            <ExplorerSubNavPending>Produtos</ExplorerSubNavPending>
          </ExplorerSubNav>
        </div>
        <PeriodGap />
        <SourceGap sources={["shopify", "ga4"]} />
        <ExplorerToolbarShell
          presetControl={
            <ExplorerControl label="Visão" value={s.preset === "custom" ? "Personalizado" : PRESETS[s.preset].label}>
              <DropdownMenuRadioGroup value={s.preset} onValueChange={(v) => setS((cur) => apply(v as PresetId, cur))}>
                {(Object.keys(PRESETS) as PresetId[]).map((id) => (
                  <DropdownMenuRadioItem key={id} value={id} closeOnClick>
                    {PRESETS[id].label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </ExplorerControl>
          }
          onBackToPreset={s.preset === "custom" ? () => setS((cur) => apply(cur.base, cur)) : undefined}
          backLabel={PRESETS[s.base].label}
        >
          <ExplorerControl label="Métricas" value={s.metrics.map((m) => commerceMetricMeta[m].label).join(" · ")}>
            {COMMERCE_METRICS.map((m) => (
              <DropdownMenuCheckboxItem
                key={m}
                checked={s.metrics.includes(m)}
                onCheckedChange={() => {
                  const n = COMMERCE_METRICS.filter((k) => toggle(s.metrics, m).includes(k))
                  if (n.length) change({ metrics: n })
                }}
              >
                {commerceMetricMeta[m].label}
              </DropdownMenuCheckboxItem>
            ))}
          </ExplorerControl>
          <ExplorerControl label="Dimensão" value={COMMERCE_DIMENSION_LABEL[s.dimension]}>
            <DropdownMenuRadioGroup value={s.dimension} onValueChange={(v) => change({ dimension: v as CommerceDimension })}>
              {(Object.keys(COMMERCE_DIMENSION_LABEL) as CommerceDimension[]).map((d) => (
                <DropdownMenuRadioItem key={d} value={d} closeOnClick>
                  {COMMERCE_DIMENSION_LABEL[d]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </ExplorerControl>
          <ExplorerControl label="Filtros" value={activeFilters ? filterParts.join(" · ") : "Todos"}>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Categoria</DropdownMenuLabel>
              {CATEGORIES.map((c) => (
                <DropdownMenuCheckboxItem key={c} checked={s.categories.includes(c)} onCheckedChange={() => change({ categories: toggle(s.categories, c) })}>
                  {c}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Status</DropdownMenuLabel>
              {STATUSES.map((st) => (
                <DropdownMenuCheckboxItem key={st} checked={s.statuses.includes(st)} onCheckedChange={() => change({ statuses: toggle(s.statuses, st) })}>
                  {st}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          </ExplorerControl>
          <ExplorerControl label="Gráfico" value={s.viz === "line" ? "Linha" : "Barra"}>
            <DropdownMenuRadioGroup value={s.viz} onValueChange={(v) => change({ viz: v as "line" | "bar" })}>
              <DropdownMenuRadioItem value="line" closeOnClick>Linha</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="bar" closeOnClick>Barra</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </ExplorerControl>
        </ExplorerToolbarShell>
      </header>

      <CommerceStrip metrics={s.metrics} totals={totals} deltas={deltas} filtered={activeFilters > 0} />

      {isEmpty ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-brand-slate bg-card/60 px-5 py-6">
          <p className="text-sm font-medium">Nenhum produto com os filtros atuais.</p>
          <p className="text-sm text-muted-foreground">Os filtros de categoria ou status excluíram todos os produtos do período.</p>
          <Button variant="outline" size="sm" onClick={() => setS((cur) => apply(cur.base, cur))}>
            Limpar filtros
          </Button>
        </div>
      ) : (
        <>
          {/* Contexto da loja que não reage a filtro: fica fora da faixa e diz isso. */}
          <p className="text-xs text-muted-foreground">
            Do e-commerce todo: novos {Math.round(store.newCustomers * 100)}% / recorrentes {100 - Math.round(store.newCustomers * 100)}% · devoluções{" "}
            {store.refundRate.toFixed(1).replace(".", ",")}%
          </p>
          <CommerceChart
            days={days}
            metric={s.chartMetric}
            metrics={s.metrics}
            viz={s.viz}
            onMetric={(m) => change({ chartMetric: m })}
            periodLabel={period.label}
            showGoal={activeFilters === 0}
          />
          <ProductsTable rows={rows} metrics={s.metrics} totals={totals} dimension={s.dimension} sortBy={s.sortBy} />
        </>
      )}
      <p className="text-xs text-muted-foreground">
        {comparando ? `${comparisonLabel} · ` : ""}fonte: {store.connections.join(" · ")}
      </p>
    </div>
  )
}
