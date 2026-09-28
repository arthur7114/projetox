import { ChevronRight, Plug } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, NavLink } from "react-router"

import { useConnections } from "@/app/use-connections"

import { ExplorerControl, ExplorerSubNav, ExplorerSubNavPending, ExplorerToolbarShell } from "@/components/domain/explorer-controls"
import { PeriodGap } from "@/components/domain/period-gap"
import { SourceGap } from "@/components/domain/source-gap"
import { SUBNAV_ACTIVE } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenuCheckboxItem, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { CommerceChart } from "@/features/commerce/components/commerce-chart"
import { CommerceStrip } from "@/features/commerce/components/commerce-strip"
import { COMMERCE_DIMENSION_LABEL, buildCommerceRows, type CommerceDimension } from "@/features/commerce/build-rows"
import { ProductsTable } from "@/features/commerce/components/products-table"
import { StoreFunnel } from "@/features/commerce/components/store-funnel"
import { PresetControl } from "@/features/performance/components/preset-control"
import { filterSummary, selectionSummary } from "@/features/performance/control-summary"
import { fmt } from "@/lib/format"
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
  storeFunnel,
  type Category,
  type CommerceMetric,
  type ProductStatus,
} from "@/mocks/commerce"
import { activeCompany, vocab } from "@/mocks/companies"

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

// 03 E-commerce (screen-contracts.md › 03 · PD-006 · PD-009 · PD-017 · PD-040). Empresa sem loja não tem o
// que explorar: a tela diz isso e aponta para onde a conversão dela está (Desempenho), em vez de montar
// um explorador de zeros.
export function CommerceScreen() {
  return activeCompany.hasStore ? <CommerceExplorer /> : <CommerceNoStore />
}

function CommerceNoStore() {
  const { connections } = useConnections()
  // Conectar uma loja numa empresa que não tinha é a primeira sincronização, não dado pronto (Q33 A).
  const loja = connections.find((c) => c.domain === "E-commerce" && (c.status === "Sincronizando" || c.status === "Ativa"))
  useAskScreenContext("E-commerce", [loja ? `Loja: ${loja.name} sincronizando` : "Loja: nenhuma conectada"])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header>
        {/* E-commerce saiu do menu (PD-065): é um dos Dashboards, com o caminho de volta no topo. */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/dashboards" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Dashboards
          </Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">E-commerce</span>
        </nav>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">E-commerce</h1>
      </header>
      {/* Estado vazio é texto no canvas: sem ícone em quadrado nem tracejado, que é só para lacuna de dado (PD-046). */}
      <section aria-labelledby="sem-loja" className="flex max-w-prose flex-col items-start gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="sem-loja" className="text-base font-semibold tracking-tight">
            {loja ? `${loja.name} sincronizando` : `Nenhuma loja conectada na ${activeCompany.name}`}
          </h2>
          <p className="text-sm text-muted-foreground">
            {loja
              ? "Receita, pedidos e produtos aparecem ao fim da sincronização. Até lá, a loja não entra nas metas nem nos achados."
              : `Conecte Shopify ou Nuvemshop para ver receita, pedidos e produtos. ${vocab.feminino ? "As" : "Os"} ${vocab.resultados} da ${activeCompany.name} estão em Desempenho.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/performance" className={cn(buttonVariants({ size: "sm" }))}>
            Ver Desempenho
          </Link>
          {!loja && (
            <Link to="/integrations?categoria=ecommerce" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              <Plug data-icon="inline-start" />
              Conectar loja
            </Link>
          )}
        </div>
      </section>
    </div>
  )
}

// Mesma mecânica do Explorer de Performance, com métricas de loja. Controles, faixa de KPI, chart e
// tabela vêm dos componentes compartilhados — as duas telas ensinam a mesma gramática.
function CommerceExplorer() {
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
  // Um item por filtro ativo (categoria · status). No gatilho, "e"; no contexto do Perguntar à IA, vírgula.
  const filterParts = (sep: string) => [
    ...(s.categories.length < CATEGORIES.length ? [s.categories.join(sep) || "sem categoria"] : []),
    ...(s.statuses.length < STATUSES.length ? [s.statuses.join(sep) || "sem status"] : []),
  ]
  const isEmpty = filtered.length === 0
  const fontes = store.connections.join(" e ")
  // Funil da loja do recorte (Q38 B): o mesmo agregado do painel, para o Perguntar à IA ler as etapas.
  const funil = useMemo(() => storeFunnel(filtered).funnel, [filtered])
  useAskScreenContext("E-commerce", [
    `Dimensão: ${COMMERCE_DIMENSION_LABEL[s.dimension]}`,
    `Loja: ${store.name} (${fontes})`,
    `Métricas: ${s.metrics.map((m) => commerceMetricMeta[m].label).join(", ")}`,
    ...(activeFilters ? [`Filtro: ${filterParts(", ").join(" · ")}`] : []),
    ...(s.preset !== "custom" ? [`Visão: ${PRESETS[s.preset].label}`] : []),
    ...(isEmpty ? [] : [`Funil da loja: ${fmt.int(funil.sessions)} sessões → ${fmt.int(funil.addToCart)} carrinhos → ${fmt.int(funil.checkout)} no pagamento → ${fmt.int(funil.orders)} pedidos`]),
  ])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col gap-1">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
              <Link to="/dashboards" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                Dashboards
              </Link>
              <ChevronRight aria-hidden className="size-3" />
              <span aria-current="page" className="text-foreground">E-commerce</span>
            </nav>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">E-commerce</h1>
            <p className="text-sm text-muted-foreground">
              {fontes} · dados até {period.dataUntil}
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
            <PresetControl value={s.preset === "custom" ? "Personalizado" : PRESETS[s.preset].label}>
              <DropdownMenuRadioGroup value={s.preset} onValueChange={(v) => setS((cur) => apply(v as PresetId, cur))}>
                {(Object.keys(PRESETS) as PresetId[]).map((id) => (
                  <DropdownMenuRadioItem key={id} value={id} closeOnClick>
                    {PRESETS[id].label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </PresetControl>
          }
          onBackToPreset={s.preset === "custom" ? () => setS((cur) => apply(cur.base, cur)) : undefined}
          backLabel={PRESETS[s.base].label}
        >
          <ExplorerControl label="Métricas" value={selectionSummary(s.metrics.map((m) => commerceMetricMeta[m].label), COMMERCE_METRICS.length)}>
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
          <ExplorerControl label="Filtros" value={filterSummary(filterParts(" e "))}>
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

      <div className="flex flex-col gap-3">
        <CommerceStrip metrics={s.metrics} totals={totals} deltas={deltas} filtered={activeFilters > 0} />
        {/* Números da loja inteira, que não reagem a filtro: nota da faixa, com o nome da loja. Recorrentes
            (100 − novos) saiu: repetia o mesmo número. */}
        {!isEmpty && (
          <p className="text-xs text-muted-foreground">
            {store.name}: {Math.round(store.newCustomers * 100)}% de clientes novos e {fmt.pct(store.refundRate)} de devolução.
          </p>
        )}
      </div>

      {isEmpty ? (
        // Vazio de filtro não é lacuna de dado: cartão comum, sem tracejado (PD-046).
        <Card>
          <CardContent className="flex flex-col items-start gap-3">
            <p className="text-sm font-medium">Nenhum produto com os filtros atuais.</p>
            <Button variant="outline" size="sm" onClick={() => setS((cur) => apply(cur.base, cur))}>
              Limpar filtros
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <CommerceChart
            days={days}
            metric={s.chartMetric}
            metrics={s.metrics}
            viz={s.viz}
            onMetric={(m) => change({ chartMetric: m })}
            periodLabel={period.label}
            showGoal={activeFilters === 0}
          />
          {/* Entre a tendência e os itens: onde a conversão do recorte se perde. Some com o filtro vazio, junto com o gráfico. */}
          <StoreFunnel products={filtered} recorte={filtered.length < products.length} />
          <ProductsTable rows={rows} metrics={s.metrics} totals={totals} dimension={s.dimension} sortBy={s.sortBy} />
        </>
      )}
    </div>
  )
}
