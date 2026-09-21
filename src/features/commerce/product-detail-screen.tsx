import { ArrowRight, Bot, ChevronDown, ChevronRight, FilePlus2, Sparkles } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router"

import { KpiCell } from "@/components/domain/kpi-cell"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { CommerceChart } from "@/features/commerce/components/commerce-chart"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { IntelligenceRail } from "@/features/performance/components/intelligence-rail"
import { fmt } from "@/lib/format"
import { aggregateProducts, campaignsForProduct, commerceSeries, findProduct, period, type CommerceMetric } from "@/mocks/commerce"
import { items as intel } from "@/mocks/intelligence"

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
  const insights = useMemo(() => intel.filter((i) => product && i.entity.to === `/commerce/products/${product.id}` && i.status === "open").map((i) => ({ id: i.id, severity: i.severity, title: i.title, since: i.since, dado: i.evidence.dado, interpretacao: i.evidence.interpretacao, hipotese: i.evidence.hipotese })), [product])
  const promoting = product ? campaignsForProduct(product.id) : []
  useAskScreenContext("Commerce", product ? [`Product: ${product.name} · ${product.sku}`, `Store: Shopify · GA4`, `Funil: ${fmt.int(product.funnel.sessions)} → ${fmt.int(product.funnel.addToCart)} → ${fmt.int(product.funnel.checkout)} → ${fmt.int(product.funnel.orders)}`, `${insights.length} insight${insights.length === 1 ? "" : "s"} ativo${insights.length === 1 ? "" : "s"}`] : ["Product: não encontrado"])

  if (!product || !totals) {
    return <div className="mx-auto flex w-full max-w-6xl flex-col gap-2"><h1 className="text-2xl font-semibold tracking-tight">Produto não encontrado</h1><p className="text-sm text-muted-foreground">Nenhum produto com id <span className="font-mono">{productId}</span>. <Link to="/commerce" className="font-medium underline">Voltar ao Commerce</Link></p></div>
  }
  const d = product.deltas ?? {}
  const f = product.funnel
  const stage = (n: number) => `${((n / f.sessions) * 100).toFixed(1).replace(".", ",")}%`
  const weakest = f.checkout / f.addToCart < 0.3 ? "checkout" : f.addToCart / f.sessions < 0.08 ? "addToCart" : "none"

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground"><Link to="/commerce" className="hover:text-foreground hover:underline">Commerce</Link><ChevronRight aria-hidden className="size-3" /><Link to="/commerce" className="hover:text-foreground hover:underline">Products</Link><ChevronRight aria-hidden className="size-3" /><span className="text-foreground">{product.name}</span></nav>
        <div className="flex items-center gap-3"><h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1><Badge variant={product.status === "Ativo" ? "outline" : "secondary"} className="font-normal">{product.status}</Badge></div>
        <p className="text-sm text-muted-foreground"><span className="text-foreground">{product.store}</span> · {product.category} · {fmt.brl(product.price)} · <span className="font-mono text-[13px]">{product.sku}</span></p>
      </header>
      <Separator />
      <section aria-label="Indicadores" className="grid grid-cols-6 gap-6">
        <KpiCell label="Revenue" value={fmt.brl(totals.revenue)} delta={d.revenue?.delta ?? product.delta} deltaTone={d.revenue?.tone ?? product.deltaTone} />
        <KpiCell label="Units" value={fmt.int(totals.units)} delta={d.orders?.delta ?? product.delta} deltaTone={d.orders?.tone ?? product.deltaTone} />
        <KpiCell label="Orders" value={fmt.int(totals.orders)} delta={d.orders?.delta ?? product.delta} deltaTone={d.orders?.tone ?? product.deltaTone} />
        <KpiCell label="Sessions" value={fmt.int(totals.sessions)} delta={d.sessions?.delta ?? "+8%"} deltaTone={d.sessions?.tone ?? "neutral"} />
        <KpiCell label="CVR" value={fmt.pct(totals.cvr)} delta={d.cvr?.delta ?? "—"} deltaTone={d.cvr?.tone ?? "neutral"} goal={{ label: "meta 2,0%", status: totals.cvr >= 2 ? "on-track" : totals.cvr >= 1.8 ? "at-risk" : "below" }} />
        <KpiCell label="AOV" value={fmt.brl(totals.aov)} delta={d.aov?.delta ?? "—"} deltaTone={d.aov?.tone ?? "neutral"} />
      </section>
      <div className="grid grid-cols-12 gap-10">
        <div className="col-span-8"><CommerceChart days={days} metric={metric} metrics={CHART} viz="line" onMetric={setMetric} periodLabel={period.label} showGoal={false} /></div>
        <div className="col-span-4"><IntelligenceRail items={insights} /></div>
      </div>
      <section aria-labelledby="funnel" className="flex flex-col gap-2">
        <h2 id="funnel" className="text-sm font-medium text-muted-foreground">Funil (GA4)</h2>
        <ol className="grid grid-cols-4 gap-4" data-slot="funnel">
          {[["Sessions", f.sessions, "sessions"], ["Add to cart", f.addToCart, "addToCart"], ["Checkout", f.checkout, "checkout"], ["Orders", f.orders, "orders"]].map(([label, n, key]) => (
            <li key={label as string} className={`flex flex-col gap-0.5 border-t pt-2 ${weakest === key ? "border-destructive" : "border-border"}`}>
              <span className="text-xs text-muted-foreground">{label}</span>
              <span className="text-lg font-semibold tabular-nums tracking-tight">{fmt.int(n as number)}</span>
              <span className={`text-xs tabular-nums ${weakest === key ? "text-destructive" : "text-muted-foreground"}`}>{stage(n as number)}{weakest === key ? " · queda concentrada aqui" : ""}</span>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="promoting" className="flex flex-col gap-2">
        <h2 id="promoting" className="text-sm font-medium text-muted-foreground">Campanhas que promovem (UTM / landing)</h2>
        {promoting.length ? (
          <ul className="divide-y divide-border/70 border-t text-sm">
            {promoting.map((c) => (
              <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-6 py-2">
                <span><span className="font-medium">{c.name}</span> <span className="text-muted-foreground">· {c.platform}</span></span>
                <span className="tabular-nums text-muted-foreground">Spend <span className="text-foreground">{fmt.brl(c.spend)}</span></span>
                <span className="tabular-nums text-muted-foreground">Conversions <span className="text-foreground">{fmt.int(c.conversions)}</span></span>
                <Link to={`/performance/campaigns/${c.id}`} className="inline-flex items-center gap-1 text-xs font-medium hover:underline">Campaign Detail<ArrowRight aria-hidden className="size-3" /></Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-4 py-3" data-state="tracking-insufficient"><span className="text-sm text-muted-foreground">Nenhuma campanha relacionada com tracking confiável.</span><Button variant="outline" size="sm" onClick={() => navigate(`/agents/tracking?product=${product.id}`)}>Melhorar tracking</Button></div>
        )}
        <p className="text-xs text-muted-foreground">Relação por landing / tracking. Não é atribuição.</p>
      </section>
      <Separator />
      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Ações do produto">
        <Button variant="outline" size="sm" onClick={() => openAsk(true)}><Sparkles data-icon="inline-start" />Ask AI sobre este produto</Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" aria-label="Agent" />}><Bot data-icon="inline-start" />Agent<ChevronDown data-icon="inline-end" /></DropdownMenuTrigger>
          <DropdownMenuContent align="start"><DropdownMenuItem onClick={() => navigate(`/agents/landing?product=${product.id}`)}>Landing Page</DropdownMenuItem><DropdownMenuItem onClick={() => navigate(`/agents/content?product=${product.id}`)}>Copy</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="sm" onClick={() => navigate("/reports")}><FilePlus2 data-icon="inline-start" />Report</Button>
        <span className="ml-auto text-xs text-muted-foreground">{formatCommerce("cvr", totals.cvr)} vs média da loja 2,1%</span>
      </div>
    </div>
  )
}
