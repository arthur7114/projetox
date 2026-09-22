import { ChevronDown, ChevronRight, FilePlus2, Sparkles, Waypoints } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router"

import { useTriage } from "@/app/use-triage"
import { KpiStrip } from "@/components/domain/kpi-strip"
import { Panel } from "@/components/domain/panel"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { CommerceChart } from "@/features/commerce/components/commerce-chart"
import { IntelligenceRail } from "@/features/performance/components/intelligence-rail"
import { fmt } from "@/lib/format"
import { reportLink } from "@/lib/report-link"
import { cn } from "@/lib/utils"
import { aggregateProducts, campaignsForProduct, commerceDeltasFromSeries, commerceSeries, findProduct, funnelDiagnosis, period, storeCvr, type CommerceMetric } from "@/mocks/commerce"
import { agentQuery, agents } from "@/mocks/agents"

const CHART: CommerceMetric[] = ["sessions", "orders", "cvr", "revenue"]

// 03.2 Product Detail (screen-contracts.md › 03.2 · PD-006 · PD-009 · PD-016 · PD-018 · PD-019): venda × tráfego × mídia.
export function ProductDetailScreen() {
  const { productId } = useParams()
  const product = findProduct(productId)
  const navigate = useNavigate()
  const { setOpen: openAsk } = useAskContext()
  const [metric, setMetric] = useState<CommerceMetric>("sessions")
  const totals = useMemo(() => (product ? aggregateProducts([product]) : undefined), [product])
  const days = useMemo(() => (product ? commerceSeries([product]) : []), [product])
  // Δ da série do próprio produto — nunca herdado do Δ de Revenue nem inventado.
  const deltas = useMemo(() => commerceDeltasFromSeries(days), [days])
  const { allItems, statusOf } = useTriage()
  const insights = allItems.filter((i) => product && i.entity.to === `/commerce/products/${product.id}` && statusOf(i.id) === "open")
  const promoting = product ? campaignsForProduct(product.id) : []
  useAskScreenContext(
    "E-commerce",
    product
      ? [
          `Produto: ${product.name} · ${product.sku}`,
          `Loja: ${product.store} · GA4`,
          `Funil: ${fmt.int(product.funnel.sessions)} → ${fmt.int(product.funnel.addToCart)} → ${fmt.int(product.funnel.checkout)} → ${fmt.int(product.funnel.orders)}`,
          `${insights.length} achado${insights.length === 1 ? "" : "s"} aberto${insights.length === 1 ? "" : "s"}`,
        ]
      : ["Produto: não encontrado"],
    product ? { kind: "product", id: product.id } : undefined
  )

  if (!product || !totals) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Produto não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          Nenhum produto com id <span className="font-mono">{productId}</span>.{" "}
          <Link to="/commerce" className="font-medium underline">Voltar ao E-commerce</Link>
        </p>
      </div>
    )
  }

  // Mesmo diagnóstico do Perguntar à IA: a etapa destacada é a que mais caiu contra o período anterior
  // (a comparação da detecção); sem histórico, a que mais fica abaixo da loja.
  const { steps, weakest } = funnelDiagnosis(product)
  const funnelMeta = weakest
    ? `cada etapa sobre a anterior · destaque: ${weakest.label} ${fmt.delta(weakest.pct)} ${weakest.basis === "anterior" ? "vs período anterior" : "vs média do e-commerce"}`
    : `cada etapa sobre a anterior · nenhuma queda ≥ 20%${product.prevFunnel ? " vs período anterior nem" : ""} vs média do e-commerce`
  const cvrVsStore = totals.cvr - storeCvr

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/commerce" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">E-commerce</Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">{product.name}</span>
        </nav>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{product.name}</h1>
          <Badge variant={product.status === "Ativo" ? "outline" : "secondary"} className="font-normal">{product.status}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="text-foreground">{product.store}</span> · {product.category} · {fmt.brl(product.price)} ·{" "}
          <span className="font-mono text-[13px]">{product.sku}</span> · dados até {period.dataUntil}
        </p>
      </header>

      <KpiStrip
        items={[
          { id: "revenue", label: "Receita", value: fmt.brl(totals.revenue), delta: deltas?.revenue?.delta ?? "—", deltaTone: deltas?.revenue?.tone ?? "neutral" },
          { id: "units", label: "Unidades", value: fmt.int(totals.units), delta: deltas?.orders?.delta ?? "—", deltaTone: deltas?.orders?.tone ?? "neutral" },
          { id: "orders", label: "Pedidos", value: fmt.int(totals.orders), delta: deltas?.orders?.delta ?? "—", deltaTone: deltas?.orders?.tone ?? "neutral" },
          { id: "sessions", label: "Sessões", value: fmt.int(totals.sessions), delta: deltas?.sessions?.delta ?? "—", deltaTone: deltas?.sessions?.tone ?? "neutral" },
          { id: "cvr", label: "Taxa de conversão", value: fmt.pct(totals.cvr), delta: deltas?.cvr?.delta ?? "—", deltaTone: deltas?.cvr?.tone ?? "neutral" },
          { id: "aov", label: "Ticket médio", value: fmt.brl(totals.aov), delta: deltas?.aov?.delta ?? "—", deltaTone: deltas?.aov?.tone ?? "neutral" },
        ]}
        note={{
          // A meta de CVR do mock é da loja: não vale como meta deste produto (mesma regra de 02.3).
          // A referência útil aqui é a média da loja, e ela fica ao lado do número, não no rodapé.
          text: `CVR ${fmt.pct(totals.cvr)} · ${cvrVsStore >= 0 ? "acima" : "abaixo"} da média do e-commerce (${fmt.pct(storeCvr)}). Sem meta própria deste produto.`,
          link: { label: "Definir meta do produto", to: "/goals" },
        }}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <CommerceChart days={days} metric={metric} metrics={CHART} viz="line" onMetric={setMetric} periodLabel={period.label} showGoal={false} className="h-full" />
        </div>
        <div className="min-w-0 lg:col-span-4">
          <IntelligenceRail entityTo={`/commerce/products/${product.id}`} emptyLabel="este produto" id="product-intelligence" />
        </div>
      </div>

      <Panel title="Funil (GA4)" titleId="funnel" meta={funnelMeta}>
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4" data-slot="funnel">
          {steps.map((s) => {
            const isWeak = weakest?.key === s.key
            return (
              <li key={s.key} className={cn("flex flex-col gap-0.5 border-t pt-2", isWeak ? "border-destructive" : "border-border")}>
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <span className="text-lg font-semibold tracking-tight tabular-nums">{fmt.int(s.value)}</span>
                <span className={cn("text-xs tabular-nums", isWeak ? "text-destructive" : "text-muted-foreground")}>
                  {s.rate === null ? "início do funil" : fmt.pct(s.rate * 100, 1)}
                  {s.vsPrev !== null && <span className={cn(isWeak && weakest?.basis === "anterior" ? "font-medium" : "")}> · {fmt.delta(s.vsPrev)} vs anterior</span>}
                </span>
                {s.storeRate !== null && <span className="text-xs text-muted-foreground tabular-nums">e-commerce {fmt.pct(s.storeRate * 100, 1)}</span>}
              </li>
            )
          })}
        </ol>
      </Panel>

      <Panel flat title="Campanhas que promovem (UTM / página de destino)" titleId="promoting" contentClassName="flex flex-col gap-2">
        {promoting.length ? (
          <ul className="divide-y divide-border/70 text-sm">
            {promoting.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2 first:pt-0">
                <span className="min-w-0">
                  <span className="font-medium">{c.name}</span> <span className="text-muted-foreground">· {c.platform}</span>
                </span>
                <span className="flex flex-wrap items-center gap-x-6 gap-y-1">
                  <span className="text-muted-foreground tabular-nums">Investimento <span className="text-foreground">{fmt.brl(c.spend)}</span></span>
                  <span className="text-muted-foreground tabular-nums">Conversões <span className="text-foreground">{fmt.int(c.conversions)}</span></span>
                  <Link
                    to={`/performance/campaigns/${c.id}`}
                    className="inline-flex items-center gap-1 rounded-sm text-xs font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Abrir
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          // PD-019: sem campanha com tracking confiável, a relação Growth × Commerce fica indisponível.
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 px-4 py-3" data-state="tracking-insufficient">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium">Relação indisponível</span>
              <span className="text-sm text-muted-foreground">
                Nenhuma campanha com tracking confiável aponta para este produto.
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate(`/agents/tracking${agentQuery("tracking", { product }) ? `?${agentQuery("tracking", { product })}` : ""}`)}>
              Melhorar rastreamento
            </Button>
          </div>
        )}
        <p className="text-xs text-muted-foreground">Relação por página de destino e UTM. Não é atribuição.</p>
      </Panel>

      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Ações do produto">
        <Button variant="outline" size="sm" onClick={() => openAsk(true)}>
          <Sparkles data-icon="inline-start" />
          Perguntar à IA sobre este produto
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
            <Waypoints data-icon="inline-start" />
            Agente
            <ChevronDown data-icon="inline-end" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {agents
              .filter((a) => a.id === "landing" || a.id === "content")
              .map((a) => (
                <DropdownMenuItem key={a.id} onClick={() => navigate(`/agents/${a.id}${agentQuery(a.id, { product }) ? `?${agentQuery(a.id, { product })}` : ""}`)}>
                  {a.shortName}
                </DropdownMenuItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="sm" onClick={() => navigate(reportLink({ name: `${product.name} · ${period.label}`, scope: "E-commerce · semanal", sections: ["Resumo executivo", "KPIs vs meta", "Funil", "Precisa de ação", "Próximas ações"], entity: { kind: "product", id: product.id } }))}>
          <FilePlus2 data-icon="inline-start" />
          Relatório
        </Button>
      </div>
    </div>
  )
}
