import { ArrowRight, ChevronDown, ChevronRight, FilePlus2, Sparkles, Waypoints } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router"

import { KpiStrip } from "@/components/domain/kpi-strip"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { CommerceChart } from "@/features/commerce/components/commerce-chart"
import { IntelligenceRail } from "@/features/performance/components/intelligence-rail"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { aggregateProducts, campaignsForProduct, commerceDeltasFromSeries, commerceSeries, findProduct, period, storeCvr, storeFunnelRates, type CommerceMetric } from "@/mocks/commerce"
import { agentQuery, agents } from "@/mocks/agents"
import { items as intel } from "@/mocks/intelligence"

const CHART: CommerceMetric[] = ["sessions", "orders", "cvr", "revenue"]

type Step = { key: "sessions" | "addToCart" | "checkout" | "orders"; label: string; value: number }

// A maior queda bruta é quase sempre a primeira etapa (sessão → carrinho) e não diagnostica nada.
// A etapa "fora do padrão" é a que mais fica abaixo da taxa média do e-commerce para aquela etapa.
function weakestStep(steps: Step[]) {
  let worst: { key: string; gapPct: number } | null = null
  for (let i = 1; i < steps.length; i++) {
    const prev = steps[i - 1].value
    const key = steps[i].key as "addToCart" | "checkout" | "orders"
    const benchmark = storeFunnelRates[key]
    if (!prev || !benchmark) continue
    const rate = steps[i].value / prev
    const gap = (1 - rate / benchmark) * 100
    if (!worst || gap > worst.gapPct) worst = { key, gapPct: gap }
  }
  // Só chama de queda quando está pelo menos 20% abaixo do e-commerce; senão a tela diz que está no padrão.
  return worst && worst.gapPct >= 20 ? worst : null
}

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
  const insights = useMemo(
    () =>
      intel
        .filter((i) => product && i.entity.to === `/commerce/products/${product.id}` && i.status === "open")
        .map((i) => ({ id: i.id, severity: i.severity, title: i.title, since: i.since, dado: i.evidence.dado, interpretacao: i.evidence.interpretacao, hipotese: i.evidence.hipotese })),
    [product]
  )
  const promoting = product ? campaignsForProduct(product.id) : []
  useAskScreenContext(
    "E-commerce",
    product
      ? [
          `Produto: ${product.name} · ${product.sku}`,
          `Store: ${product.store} · GA4`,
          `Funil: ${fmt.int(product.funnel.sessions)} → ${fmt.int(product.funnel.addToCart)} → ${fmt.int(product.funnel.checkout)} → ${fmt.int(product.funnel.orders)}`,
          `${insights.length} insight${insights.length === 1 ? "" : "s"} ativo${insights.length === 1 ? "" : "s"}`,
        ]
      : ["Produto: não encontrado"]
  )

  if (!product || !totals) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Produto não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          Nenhum produto com id <span className="font-mono">{productId}</span>.{" "}
          <Link to="/commerce" className="font-medium underline">Voltar ao Commerce</Link>
        </p>
      </div>
    )
  }

  const f = product.funnel
  const steps: Step[] = [
    { key: "sessions", label: "Sessões", value: f.sessions },
    { key: "addToCart", label: "Carrinho", value: f.addToCart },
    { key: "checkout", label: "Pagamento", value: f.checkout },
    { key: "orders", label: "Pedidos", value: f.orders },
  ]
  const weakest = weakestStep(steps)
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
          <h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1>
          <Badge variant={product.status === "Ativo" ? "outline" : "secondary"} className="font-normal">{product.status}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="text-foreground">{product.store}</span> · {product.category} · {fmt.brl(product.price)} ·{" "}
          <span className="font-mono text-[13px]">{product.sku}</span> · dados até {period.dataUntil}
        </p>
      </header>

      <Separator />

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

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 lg:col-span-8">
          <CommerceChart days={days} metric={metric} metrics={CHART} viz="line" onMetric={setMetric} periodLabel={period.label} showGoal={false} />
        </div>
        <div className="min-w-0 lg:col-span-4">
          <IntelligenceRail items={insights} emptyLabel="este produto" id="product-intelligence" />
        </div>
      </div>

      <section aria-labelledby="funnel" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="funnel" className="font-sans text-sm font-medium text-muted-foreground">Funil (GA4)</h2>
          <span className="text-xs text-muted-foreground">
            {weakest ? "cada etapa sobre a anterior · destaque = abaixo da média do e-commerce" : "cada etapa sobre a anterior · nenhuma abaixo da média do e-commerce"}
          </span>
        </div>
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4" data-slot="funnel">
          {steps.map((s, i) => {
            const prev = i > 0 ? steps[i - 1].value : 0
            const rate = i === 0 ? null : prev ? (s.value / prev) * 100 : null
            const isWeak = weakest?.key === s.key
            const benchmark = i === 0 ? null : storeFunnelRates[s.key as "addToCart" | "checkout" | "orders"]
            return (
              <li key={s.key} className={cn("flex flex-col gap-0.5 border-t pt-2", isWeak ? "border-destructive" : "border-border")}>
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <span className="text-lg font-semibold tracking-tight tabular-nums">{fmt.int(s.value)}</span>
                <span className={cn("text-xs tabular-nums", isWeak ? "text-destructive" : "text-muted-foreground")}>
                  {rate === null ? "início do funil" : fmt.pct(rate, 1)}
                  {benchmark ? <span className={isWeak ? "" : "text-muted-foreground"}> · e-commerce {fmt.pct(benchmark * 100, 1)}</span> : null}
                </span>
              </li>
            )
          })}
        </ol>
      </section>

      <section aria-labelledby="promoting" className="flex flex-col gap-2">
        <h2 id="promoting" className="font-sans text-sm font-medium text-muted-foreground">Campanhas que promovem (UTM / página de destino)</h2>
        {promoting.length ? (
          <ul className="divide-y divide-border/70 border-t text-sm">
            {promoting.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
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
                    Abrir campanha
                    <ArrowRight aria-hidden className="size-3" />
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
              Melhorar tracking
            </Button>
          </div>
        )}
        <p className="text-xs text-muted-foreground">Relação por página de destino e UTM. Não é atribuição.</p>
      </section>

      <Separator />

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
        <Button variant="ghost" size="sm" onClick={() => navigate("/reports")}>
          <FilePlus2 data-icon="inline-start" />
          Relatório
        </Button>
      </div>
    </div>
  )
}
