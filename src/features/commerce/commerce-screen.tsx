import { Plug, Store } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, NavLink } from "react-router"

import { useConnections } from "@/app/use-connections"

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
import { activeCompany } from "@/mocks/companies"
import { companyContext } from "@/mocks/misc"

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

// 03 Commerce (screen-contracts.md › 03 · PD-006 · PD-009 · PD-017 · PD-040). Empresa sem loja não tem o
// que explorar: a tela diz isso e aponta para onde a conversão dela está (Desempenho), em vez de montar
// um explorador de zeros.
export function CommerceScreen() {
  return activeCompany.hasStore ? <CommerceExplorer /> : <CommerceNoStore />
}

function CommerceNoStore() {
  const { connections } = useConnections()
  // Conectar uma loja numa empresa que não tinha é a primeira sincronização, não dado pronto (Q33 A).
  const loja = connections.find((c) => c.domain === "E-commerce" && (c.status === "Sincronizando" || c.status === "Ativa"))
  useAskScreenContext("E-commerce", [loja ? `Loja: ${loja.name} conectada · primeira sincronização` : "Loja: nenhuma conectada"])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">E-commerce</h1>
        <p className="text-sm text-muted-foreground">
          {activeCompany.name} · {loja ? `${loja.name} em primeira sincronização` : "nenhuma loja conectada"}
        </p>
      </header>
      <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-brand-slate bg-card/60 px-5 py-6" role="status">
        <span className="inline-flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Store aria-hidden className="size-4" />
        </span>
        <div className="flex max-w-prose flex-col gap-1">
          <h2 className="text-base font-semibold tracking-tight">
            {loja ? `${loja.name} conectada: primeira sincronização em andamento` : `Nenhuma loja conectada na ${activeCompany.name}`}
          </h2>
          <p className="text-sm text-muted-foreground">
            {loja
              ? "Receita, pedidos e produtos aparecem aqui quando a sincronização terminar. Até lá, nada da loja entra nas metas nem nos achados."
              : `E-commerce lê receita, pedidos e produtos de Shopify ou Nuvemshop. A ${activeCompany.name} trabalha com ${companyContext.model.charAt(0).toLowerCase()}${companyContext.model.slice(1)}: o que ela converte está em Desempenho, pela campanha e pela página de destino.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" nativeButton={false} render={<Link to="/performance" />}>
            Ver Desempenho
          </Button>
          {!loja && (
            <Button variant="outline" size="sm" nativeButton={false} render={<Link to="/integrations?categoria=ecommerce" />}>
              <Plug data-icon="inline-start" />
              Conectar loja
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

// Mesma mecânica do Explorer de Performance, com métricas de loja. Controles, faixa de KPI, chart e
// tabela vêm dos componentes compartilhados — as duas telas ensinam a mesma gramática.
function CommerceExplorer() {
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
        <PeriodGap comparison />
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
