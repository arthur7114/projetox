import { Plug, SlidersHorizontal } from "lucide-react"
import { createElement, useState } from "react"
import { Area, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts"
import { Link } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useGoals } from "@/app/use-goals"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { PeriodGap } from "@/components/domain/period-gap"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { Panel } from "@/components/domain/panel"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { GoalRing } from "@/features/home/components/goal-ring"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { useComparison } from "@/components/shell/use-comparison"
import { GOALABLE, HOME_VIEWS, type HomeData, type HomeView, type HomeViewId } from "@/features/home/home-data"
import type { HomePrefs } from "@/features/home/home-screen"
import { effectiveTarget, formatGoalDistance, formatGoalValue, goalStatus, goalStatusLabel } from "@/lib/goal-status"
import { fmt } from "@/lib/format"
import { goalTargetLabel } from "@/lib/kpi-goal"
import { useMql } from "@/lib/mql"
import { formatProjected, goalProjection, projectLinear } from "@/lib/projection"
import { KPI_SOURCES, connectHref, connectLabel, gapDetail, gapTitle, missingSources, sourcesFromItem } from "@/lib/sources"
import { cn } from "@/lib/utils"
import { activeCompany, vocab } from "@/mocks/companies"
import { products } from "@/mocks/commerce"
import { crmFunnel } from "@/mocks/crm"
import { SEVERITY_LABEL } from "@/mocks/intelligence"
import { PERIOD_ELAPSED } from "@/mocks/misc"
import { PLATFORMS, campaigns } from "@/mocks/performance"
import { canais, organico, period, type Kpi } from "@/mocks/seed"

const tone = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const

// A série `leads` é o resultado da mídia no nome da empresa (Q35 A): conversões na Norte, leads na Aurora.
const chartConfig = { real: { label: "Acumulado", color: "var(--brand-aqua)" }, proj: { label: "No ritmo atual", color: "var(--brand-aqua)" } } satisfies ChartConfig
const heroTone = { good: "text-emerald-300", bad: "text-red-300", neutral: "text-white/80" } as const
/** Número acumulado da série do hero, na unidade da métrica. */
const fmtSerie = (series: HomeData["view"]["hero"]["series"], v: number) => (series === "revenue" || series === "spend" ? fmt.brl(Math.round(v)) : fmt.int(Math.round(v)))

/** Onde definir a meta que falta: Metas abre o diálogo já com a métrica quando ela existe lá. */
const definirMeta = (label: string) => `/goals?nova=1&metrica=${encodeURIComponent(label)}`
/** Nome da tela que o cartão abre, para o nome acessível do link ("Receita R$ 180.000: abrir E-commerce").
 *  Pelo caminho sem a busca: CTR e CPM abrem a visão Mídia do Desempenho (`?visao=midia`). */
const DESTINO: Record<string, string> = { "/commerce": "E-commerce", "/performance": "Desempenho", "/dashboards/pago-organico": "o dashboard Pago vs orgânico", "/dashboards/vendas": "o dashboard Vendas" }
const abrir = (to: string) => `abrir ${DESTINO[to.split("?")[0]] ?? "a tela de origem"}`
// Link real dentro de um cartão que é link: o principal se estende por `after:` sobre o cartão e o
// secundário fica acima em `relative z-10` — nunca <a> dentro de <a>.
const STRETCH = "after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-muted"

/**
 * Cartão de métrica com meta: rótulo, número grande, Δ, status + distância ao alvo (métrica de taxa) ou projeção
 * do mês (cumulativa), e o anel à direita com a marca do status no centro. O cartão inteiro é link para a visão
 * de origem.
 */
function MetricCard({ k }: { k: Kpi }) {
  const { goals } = useGoals()
  const { connections } = useConnections()
  const { comparando, label: comparisonLabel } = useComparison()
  const faltam = missingSources(connections, KPI_SOURCES[k.id] ?? [])
  const g = goals.find((x) => x.kpi === k.id && x.current !== null)
  // Mesma conta de Metas: o status vem do alvo no ponto do período (o ritmo, nas cumulativas).
  const status = g && g.current !== null ? goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter) : null
  const rotulo = status && g ? goalStatusLabel(status, g.higherIsBetter, g.cumulative) : null
  // Cumulativa (Q34 B · Q42 B): anel e linha leem a projeção do mês. A distância ao alvo cheio dizia "−R$ 3.000"
  // ao lado de "acima do ritmo"; a projeção diz onde o mês fecha. Métrica de taxa segue com a distância.
  const projecao = g ? goalProjection(g) : null
  const razao = g && g.current !== null && g.target ? (projecao ? projecao.value : g.current) / g.target : null
  const alvo = g ? goalTargetLabel(g) : null
  const leitura = !g || g.current === null ? null : projecao ? `projeção ${formatProjected(projecao.value, g.unit)}` : formatGoalDistance(g.current, g.target, g.unit)
  const nomeAnel =
    g && rotulo && leitura
      ? projecao
        ? `${k.label}: ${rotulo}, ${leitura} para ${g.metric === "Orçamento" ? "o orçamento" : "a meta"} de ${formatGoalValue(g.target, g.unit)}`
        : `${k.label}: ${rotulo}, ${leitura} em relação à ${alvo}`
      : ""
  // Fonte fora do ar (PD-030): o cartão vira chamada para conectar em vez de mostrar o último número como se fosse de hoje.
  if (faltam.length > 0) {
    return (
      <Card size="sm" className="h-full border-dashed border-brand-slate/60 bg-card/60 shadow-none ring-0">
        <CardContent className="flex h-full flex-col gap-2">
          <span className="text-sm text-muted-foreground">{k.label}</span>
          <span className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
            <Plug aria-hidden className="size-4 text-muted-foreground" />
            {gapTitle(faltam)}
          </span>
          <span className="text-xs text-muted-foreground">{gapDetail(faltam, period.dataUntil)}</span>
          <Link to={connectHref(faltam)} className="mt-auto text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {connectLabel(faltam)}
          </Link>
        </CardContent>
      </Card>
    )
  }
  return (
    <div className="group relative h-full">
      <Card size="sm" className="h-full transition-shadow group-hover:shadow-md">
        <CardContent className="@container flex h-full flex-col gap-3">
          <Link to={k.to} className={cn("text-sm text-muted-foreground", STRETCH)} aria-label={`${k.label} ${k.value}: ${abrir(k.to)}`}>
            {k.label}
          </Link>
          <div className="flex items-end justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="font-heading text-[28px] leading-none font-semibold tracking-tight whitespace-nowrap tabular-nums @max-xs:text-2xl @max-[15rem]:text-xl">{k.value}</span>
              {comparando && (
                <span className="flex flex-wrap items-baseline gap-x-2 text-xs">
                  <span className={cn("font-medium tabular-nums", tone[k.deltaTone])}>{k.delta}</span>
                  <span className="text-muted-foreground">{comparisonLabel}</span>
                </span>
              )}
              {status && g && rotulo ? (
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <GoalStatusPill status={status} label={rotulo} />
                  {/* "+R$ 5 · meta R$ 45" ou "projeção R$ 66.300 · orçamento R$ 45.000": dois segmentos, com o alvo da meta
                      viva. Em cartão estreito a linha quebra no "·", nunca entre "R$" e o número. */}
                  <span className="text-muted-foreground tabular-nums">
                    <span className="whitespace-nowrap">{leitura}</span> · <span className="whitespace-nowrap">{alvo}</span>
                  </span>
                </span>
              ) : GOALABLE.has(k.id) ? (
                <span className="text-xs">
                  <Link to={definirMeta(k.label)} className="relative z-10 font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                    Definir meta
                  </Link>
                </span>
              ) : null}
            </div>
            {status && razao !== null && <GoalRing ratio={razao} status={status} className="@max-xs:size-12" label={nomeAnel} />}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


/** Cartão de MQL sem número (PD-065): sem critério, diz onde definir; com critério novo, que conta daqui em diante. */
function MqlCard() {
  const { criterio } = useMql()
  return (
    <Card size="sm" className="h-full">
      <CardContent className="flex h-full flex-col gap-2">
        <span className="text-sm text-muted-foreground">MQL</span>
        <span className="font-heading text-base leading-snug font-semibold tracking-tight">{criterio ? "Critério definido" : "Defina o que é um lead qualificado"}</span>
        <span className="text-xs text-muted-foreground">{criterio ? "Conta a partir do próximo lead." : "Pelo formulário do site ou pela etapa do CRM."}</span>
        <Link to="/settings?secao=context" className="mt-auto text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          {criterio ? "Ver critério" : "Definir MQL"}
        </Link>
      </CardContent>
    </Card>
  )
}

/** Cartão da visão: o KPI com meta, ou o MQL sem número quando a empresa não tem critério. */
function ViewCard({ id, kpis }: { id: string; kpis: Kpi[] }) {
  const { mql } = useMql()
  const k = kpis.find((x) => x.id === id)
  if (id === "mql" && (!k || mql === null)) return <MqlCard />
  if (!k) return null
  if (id === "mql") return <MetricCard k={{ ...k, value: `${k.value}`, label: `MQL · ${Math.round((100 * mql!) / (crmFunnel?.leads ?? mql!))}% dos leads` }} />
  return <MetricCard k={k} />
}

/** Destaque navy da visão: número, secundário, meta e a série do mês com a projeção pontilhada até o dia 30 (PD-063). */
function Hero({ d }: { d: HomeData }) {
  const { view } = d
  const { comparando, label: comparisonLabel } = useComparison()
  const { goals } = useGoals()
  const { connections } = useConnections()
  const hero = d.kpis.find((k) => k.id === view.hero.kpi)
  if (!hero) return null
  const heroFaltam = missingSources(connections, KPI_SOURCES[hero.id] ?? [])
  const secundario = view.hero.secondary ? d.kpis.find((k) => k.id === view.hero.secondary) : undefined
  const serie = d.trend.points.map((p) => p[view.hero.series])
  const acumulado = serie[serie.length - 1]
  const gHero = goals.find((x) => x.kpi === hero.id && x.current !== null)
  const goal = gHero?.target ?? null
  const atingido = goal ? Math.round((acumulado / goal) * 100) : null
  const dia = serie.length
  const custo = gHero ? !gHero.higherIsBetter : false
  const statusHero = gHero && gHero.current !== null ? goalStatus(gHero.current, effectiveTarget(gHero.target, gHero.cumulative, PERIOD_ELAPSED), gHero.higherIsBetter) : null
  const rotuloHero = statusHero && gHero ? goalStatusLabel(statusHero, gHero.higherIsBetter, gHero.cumulative) : null
  // Tendência sempre visível (call de 24/09: "se continuarmos assim, o que vai acontecer"): a projeção do mês, a
  // mesma de Metas quando há meta (PD-054), senão o ritmo do mês.
  const projecao = gHero ? goalProjection(gHero) : null
  const fim = projecao ? projecao.value * (acumulado / (gHero?.current || acumulado)) : projectLinear(acumulado)
  const dados = Array.from({ length: 30 }, (_, i) => ({
    day: `${i + 1} set`,
    real: i < dia ? serie[i] : undefined,
    proj: i >= dia - 1 ? acumulado + ((fim - acumulado) * (i - (dia - 1))) / (30 - dia) : undefined,
  }))
  const descChart = `${view.hero.title}: ${fmtSerie(view.hero.series, acumulado)} no acumulado até ${d.dataUntil}${goal ? `, ${atingido}% ${custo ? "do orçamento" : "da meta"} de ${fmtSerie(view.hero.series, goal)}` : ", sem meta definida"}; no ritmo atual, ${fmtSerie(view.hero.series, fim)} em 30 set.`

  if (heroFaltam.length > 0)
    return (
      <Card className="h-full bg-brand-navy text-white ring-0 [--card-spacing:--spacing(6)]">
        <CardContent className="flex h-full flex-col gap-5">
          <span className="flex items-center gap-2 text-sm font-medium text-white/70">
            <span className="inline-flex size-8 items-center justify-center rounded-xl bg-white/10 text-white">{createElement(view.hero.icon, { "aria-hidden": true, className: "size-4" })}</span>
            {view.hero.title}
          </span>
          <div className="flex flex-col gap-2">
            <span className="font-heading text-2xl leading-tight font-semibold tracking-tight">{gapTitle(heroFaltam)}</span>
            <span className="max-w-[36ch] text-sm text-white/70">
              {heroFaltam.every((c) => c.status === "Sincronizando")
                ? `Importando o histórico da conta. ${view.hero.title} e a meta aparecem ao fim da sincronização.`
                : `Os dados param em ${d.dataUntil}. Reconecte para voltar a acompanhar ${view.hero.title.toLowerCase()} e a meta.`}
            </span>
          </div>
          <Button variant="outline" size="sm" className="mt-auto w-fit border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white" nativeButton={false} render={<Link to={connectHref(heroFaltam)} />}>
            <Plug data-icon="inline-start" />
            {connectLabel(heroFaltam)}
          </Button>
        </CardContent>
      </Card>
    )

  return (
    <div className="group relative h-full">
      <Card className="h-full bg-brand-navy text-white ring-0 transition-shadow group-hover:shadow-md [--card-spacing:--spacing(6)]">
        <CardContent className="flex h-full flex-col gap-5">
          <Link to={hero.to} className={cn("flex items-center gap-2 text-sm font-medium text-white/70", STRETCH, "focus-visible:after:ring-white")} aria-label={`${view.hero.title} ${hero.value}: ${abrir(hero.to)}`}>
            <span className="inline-flex size-8 items-center justify-center rounded-xl bg-white/10 text-white">{createElement(view.hero.icon, { "aria-hidden": true, className: "size-4" })}</span>
            {view.hero.title}
          </Link>
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="flex flex-col gap-2">
              <span className="font-heading text-4xl leading-none font-semibold tracking-tight tabular-nums">{hero.value}</span>
              {comparando && (
                <span className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className={cn("font-medium tabular-nums", heroTone[hero.deltaTone])}>{hero.delta}</span>
                  <span className="text-white/60">{comparisonLabel}</span>
                </span>
              )}
            </div>
            {secundario && (
              <div className="flex flex-col items-start gap-1 text-left text-sm sm:items-end sm:text-right">
                <span className="font-medium tabular-nums">
                  {secundario.value} {secundario.label === secundario.label.toUpperCase() ? secundario.label : secundario.label.toLowerCase()}
                </span>
                {comparando && (
                  <span className="text-xs text-white/60">
                    <span className={cn("tabular-nums", heroTone[secundario.deltaTone])}>{secundario.delta}</span> {comparisonLabel}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="mt-auto flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-xs text-white/70">
              {goal ? (
                <span>
                  <span className="text-white tabular-nums">{atingido}%</span> {custo ? "do orçamento" : "da meta"} de {fmtSerie(view.hero.series, goal)} · <span className="whitespace-nowrap">dia {dia} de 30</span>
                </span>
              ) : (
                <span>
                  Dia {dia} de 30
                  {GOALABLE.has(hero.id) && (
                    <>
                      {" · "}
                      <Link to={definirMeta(hero.label)} className="relative z-10 font-medium text-white underline underline-offset-4 hover:text-white/80 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none">
                        Definir meta
                      </Link>
                    </>
                  )}
                </span>
              )}
              {statusHero && <span className={cn("font-medium whitespace-nowrap", statusHero === "on-track" ? "text-emerald-300" : statusHero === "at-risk" ? "text-amber-300" : "text-red-300")}>{rotuloHero}</span>}
            </div>
            <p className="sr-only">{descChart}</p>
            <ChartContainer config={chartConfig} className="h-24 w-full [&_.recharts-surface]:overflow-visible">
              {/* Estático dentro de um cartão-link: sem `role="application"` nem tabIndex; a descrição vai no sr-only acima.
                  Preenchimento chapado, sem degradê (call de 24/09); a projeção é a linha pontilhada até o dia 30. */}
              <ComposedChart data={dados} margin={{ top: 6, right: 0, left: 0, bottom: 0 }} title={`${view.hero.title} no mês, com a projeção`} desc={descChart} accessibilityLayer={false}>
                <XAxis dataKey="day" hide />
                <YAxis hide domain={[0, Math.max(goal ?? 0, fim, acumulado) * 1.08]} />
                {goal && <ReferenceLine y={goal} stroke="rgb(255 255 255 / 0.35)" strokeDasharray="2 4" />}
                <Area type="monotone" dataKey="real" stroke="var(--brand-aqua)" strokeWidth={2} fill="var(--brand-aqua)" fillOpacity={0.18} dot={false} activeDot={false} isAnimationActive={false} connectNulls={false} />
                <Line type="linear" dataKey="proj" stroke="var(--brand-aqua)" strokeWidth={2} strokeDasharray="3 4" dot={false} activeDot={false} isAnimationActive={false} connectNulls={false} />
              </ComposedChart>
            </ChartContainer>
            <span className="text-xs text-white/70">
              No ritmo atual, <span className="font-medium text-white tabular-nums">{fmtSerie(view.hero.series, fim)}</span> em 30 set
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/** Funil desenhado sem número (lacuna de dado · PD-046: tracejado), para a visão cujo conector falta. */
const FUNIL_VAZIO = ["Leads", "Leads qualificados", "Reuniões", "Vendas"]

/** A visão escolhida sem o conector (PD-063 · PD-070): o que ela lê, e Conectar; sincronizando, esperar. */
function MissingView({ view, missing }: { view: HomeView; missing: NonNullable<HomeData["missing"]> }) {
  const nome = missing.kind === "crm" ? "CRM" : "loja"
  return (
    <Card className="order-1 lg:order-none lg:col-span-12">
      <CardContent className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex max-w-xl flex-col gap-2">
          <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            {createElement(view.hero.icon, { "aria-hidden": true, className: "size-4" })}
            {view.label}
          </span>
          <span className="font-heading text-2xl leading-tight font-semibold tracking-tight">
            {missing.syncing ? `${missing.syncing} sincronizando` : `${view.label} precisa de ${nome} (adicional)`}
          </span>
          <span className="text-sm text-muted-foreground">
            {missing.syncing ? `Importando o histórico da conta. ${view.label} aparece ao fim da sincronização.` : `Esta visão lê ${view.le}.`}
          </span>
          {!missing.syncing && (
            <Button size="sm" className="mt-1 w-fit" nativeButton={false} render={<Link to={`/integrations?categoria=${missing.kind === "crm" ? "crm" : "ecommerce"}`} />}>
              <Plug data-icon="inline-start" />
              Conectar {nome}
            </Button>
          )}
        </div>
        {missing.kind === "crm" && (
          <ol aria-label="Etapas do funil de vendas, sem dado" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[28rem]">
            {FUNIL_VAZIO.map((e, i) => (
              <li key={e} className="flex flex-col gap-1 rounded-xl border border-dashed border-brand-slate/60 px-3 py-2.5">
                <span className="text-xs text-muted-foreground">{i + 1}. {e}</span>
                <span className="font-heading text-lg font-semibold text-muted-foreground">—</span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

const pct = (n: number, d = 0) => `${(n * 100).toFixed(d).replace(".", ",")}%`

/** Barra proporcional de uma linha do painel: trilho muted, faixa primária. */
function Barra({ valor, total, label }: { valor: number; total: number; label: string }) {
  return (
    <div role="img" aria-label={label} className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, Math.round((100 * valor) / (total || 1)))}%` }} />
    </div>
  )
}

/** Painel da visão, ao lado dos Insights (PD-063). */
function ViewPanel({ d }: { d: HomeData }) {
  if (d.missing) return null
  const { panel } = d.view
  if (panel === "origem") {
    const pago = PLATFORMS.map((p) => ({ canal: p, valor: campaigns.filter((c) => c.platform === p).reduce((a, c) => a + c.conversions, 0) }))
    const totalPago = pago.reduce((a, x) => a + x.valor, 0)
    const totalOrg = organico?.reduce((a, x) => a + x.valor, 0) ?? 0
    const total = totalPago + totalOrg
    return (
      <Panel title="De onde vem" titleId="painel-visao" meta={organico ? `${fmt.int(total)} ${vocab.resultados === "leads" ? "leads" : "pedidos"}` : undefined}>
        <div className="flex flex-col gap-4 text-sm">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium">Pago</span>
              <span className="tabular-nums">
                {fmt.int(totalPago)} {organico && <span className="text-muted-foreground">· {pct(totalPago / total)}</span>}
              </span>
            </div>
            <Barra valor={totalPago} total={organico ? total : totalPago} label={`Pago: ${fmt.int(totalPago)}`} />
            <span className="text-xs text-muted-foreground">{pago.map((p) => `${p.canal} ${fmt.int(p.valor)}`).join(", ")}</span>
          </div>
          {organico ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">Orgânico</span>
                <span className="tabular-nums">
                  {fmt.int(totalOrg)} <span className="text-muted-foreground">· {pct(totalOrg / total)}</span>
                </span>
              </div>
              <Barra valor={totalOrg} total={total} label={`Orgânico: ${fmt.int(totalOrg)}`} />
              <span className="text-xs text-muted-foreground">{organico.map((o) => `${o.canal} ${fmt.int(o.valor)}`).join(", ")}</span>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Orgânico não medido: contatos por WhatsApp e ligação não viram evento no GA4.{" "}
              <Link to="/intelligence/aurora-whatsapp" className="font-medium text-foreground underline-offset-2 hover:underline">
                Ver achado
              </Link>
            </p>
          )}
        </div>
      </Panel>
    )
  }
  if (panel === "canais") {
    const total = canais.reduce((a, c) => a + c.sessoes, 0)
    return (
      <Panel title="Tráfego por canal" titleId="painel-visao" meta={`${fmt.int(total)} sessões`}>
        <ul className="flex flex-col gap-3 text-sm">
          {canais.map((c) => (
            <li key={c.canal} className="flex flex-col gap-1">
              <span className="flex items-baseline justify-between gap-3">
                <span>{c.canal}</span>
                <span className="tabular-nums">
                  {fmt.int(c.sessoes)} <span className="text-muted-foreground">· {pct(c.sessoes / total)}</span>
                </span>
              </span>
              <Barra valor={c.sessoes} total={total} label={`${c.canal}: ${fmt.int(c.sessoes)} sessões`} />
            </li>
          ))}
        </ul>
      </Panel>
    )
  }
  if (panel === "funil" && crmFunnel) {
    const f = crmFunnel
    const etapas = [
      { nome: "Leads", v: f.leads, a: f.anterior?.leads },
      { nome: "MQL", v: f.mql, a: f.anterior?.mql },
      { nome: f.nomes.reunioes, v: f.reunioes, a: f.anterior?.reunioes },
      { nome: f.nomes.vendas, v: f.vendas, a: f.anterior?.vendas },
    ]
    const taxas = f.porCampanha.filter((c) => c.leads >= 20).map((c) => ({ ...c, taxa: c.reunioes / c.leads })).sort((a, b) => b.taxa - a.taxa)
    return (
      <Panel title="Funil de vendas" titleId="painel-visao" meta="RD Station CRM">
        <div className="flex flex-col gap-4 text-sm">
          <ol className="flex flex-col gap-3">
            {etapas.map((e, i) => (
              <li key={e.nome} className="flex flex-col gap-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span>{e.nome}</span>
                  <span className="tabular-nums">
                    {fmt.int(e.v)}
                    {i > 0 && <span className="text-muted-foreground"> · {pct(e.v / etapas[i - 1].v)} da etapa anterior</span>}
                  </span>
                </span>
                <Barra valor={e.v} total={f.leads} label={`${e.nome}: ${fmt.int(e.v)}`} />
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground">
            Lead que mais vira {f.nomes.reunioes.toLowerCase().replace(/s agendadas$/, " agendada")}: {taxas[0].campanha} ({pct(taxas[0].taxa)}). O que menos vira: {taxas[taxas.length - 1].campanha} ({pct(taxas[taxas.length - 1].taxa)}).
          </p>
        </div>
      </Panel>
    )
  }
  if (panel === "produtos") {
    const top = [...products].sort((a, b) => b.revenue - a.revenue).slice(0, 5)
    const oportunidades = d.opportunities.filter((o) => o.domain === "commerce")
    return (
      <Panel title="Produtos que mais vendem" titleId="painel-visao" meta="Shopify">
        <div className="flex flex-col gap-4 text-sm">
          <ol className="flex flex-col divide-y divide-border/70">
            {top.map((p, i) => (
              <li key={p.id} className="flex items-baseline justify-between gap-3 py-1.5 first:pt-0">
                <Link to={`/commerce/products/${p.id}`} className="min-w-0 truncate underline-offset-2 hover:underline">
                  {i + 1}. {p.name}
                </Link>
                <span className="shrink-0 tabular-nums">
                  {fmt.brl(p.revenue)} <span className={cn("text-xs", tone[p.deltaTone])}>{p.delta}</span>
                </span>
              </li>
            ))}
          </ol>
          {oportunidades.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">Com oportunidade</span>
              {oportunidades.map((o) => (
                <Link key={o.id} to={o.to} className="text-xs underline-offset-2 hover:underline">
                  {o.title}: {o.evidence}
                </Link>
              ))}
            </div>
          )}
        </div>
      </Panel>
    )
  }
  return null
}

/** Linha de um achado em "Precisa de ação". */
function AttentionRow({ i, dataUntil }: { i: HomeData["attention"]["items"][number]; dataUntil: string }) {
  const { connections } = useConnections()
  const fora = missingSources(connections, sourcesFromItem(i.source))
  return (
    <li>
      <Link to={i.to} className="group grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl px-2 py-2.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <SeverityMark severity={i.severity} className="h-5" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-sm font-semibold tracking-tight">{i.title}</span>
            <span aria-hidden className={cn("text-xs", i.severity === "high" ? "text-destructive" : i.severity === "medium" ? "text-amber-700" : "text-muted-foreground")}>
              {SEVERITY_LABEL[i.severity]}
            </span>
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {i.entity} · {i.evidence}
          </span>
          {fora.length > 0 && (
            <span className="text-xs text-destructive">
              {gapTitle(fora)}, sem dado novo desde {dataUntil}
            </span>
          )}
        </span>
        <span className="text-xs font-medium text-primary group-hover:underline">Investigar</span>
      </Link>
    </li>
  )
}

/** Leitura do mês no padrão de evidência compacto (PD-016): dado, e a interpretação ou a recomendação. */
function Leitura({ c }: { c: HomeData["changes"][number] }) {
  return (
    <li className="flex flex-col gap-1 px-2 py-2.5">
      <EvidenceLine layer="dado" strong compact>
        {c.dado}
      </EvidenceLine>
      {c.interpretacao && (
        <EvidenceLine layer="interpretacao" compact>
          {c.interpretacao}
        </EvidenceLine>
      )}
      {c.hipotese && (
        <EvidenceLine layer="hipotese" compact>
          {c.hipotese}
        </EvidenceLine>
      )}
      {c.recomendacao && (
        <EvidenceLine layer="recomendacao" compact>
          {c.recomendacao}
        </EvidenceLine>
      )}
    </li>
  )
}

/** Insights (PD-064): um cartão, três grupos. Grupo vazio não aparece; a contagem é a soma dos três. */
function Insights({ d }: { d: HomeData }) {
  const { connections } = useConnections()
  const melhorar = d.changes.filter((c) => c.tom === "melhorar")
  const bem = d.changes.filter((c) => c.tom === "bem")
  const total = d.attention.total + d.opportunities.length + melhorar.length + bem.length
  const foraDoAr = missingSources(connections, [...new Set(d.changes.flatMap((c) => c.sources).filter((s) => s !== "rdcrm"))])
  const h3 = "px-2 pb-1 text-xs font-medium text-muted-foreground"
  return (
    <Card className="order-2 lg:order-none">
      <CardHeader className="border-b">
        <CardTitle className="text-base font-semibold">
          Insights{total > 0 && <span className="tabular-nums"> · {total}</span>}
        </CardTitle>
        {/* Uma atribuição só (PD-046): interpretação e hipótese já dizem o que é leitura. */}
        <CardAction className="self-center text-xs text-muted-foreground">leitura por IA</CardAction>
      </CardHeader>
      <CardContent className="@container flex flex-col gap-4">
        {foraDoAr.length > 0 && (
          <p className="text-xs text-destructive">
            {gapTitle(foraDoAr)}. Dados até {d.dataUntil}.
          </p>
        )}
        <section aria-labelledby="ins-acao">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id="ins-acao" className={h3}>
              Precisa de ação{d.attention.total > 0 && ` · ${d.attention.total}`}
            </h3>
            <Button variant="ghost" size="xs" nativeButton={false} render={<Link to="/intelligence" />}>
              Ver todos
            </Button>
          </div>
          {d.attention.items.length === 0 ? (
            <p className="px-2 text-sm text-muted-foreground">Tudo dentro do esperado.</p>
          ) : (
            <ul className="-mx-2 flex flex-col divide-y divide-border/70">
              {d.attention.items.map((i) => (
                <AttentionRow key={i.id} i={i} dataUntil={d.dataUntil} />
              ))}
            </ul>
          )}
        </section>
        {d.opportunities.length + melhorar.length > 0 && (
          <section aria-labelledby="ins-melhorar">
            <h3 id="ins-melhorar" className={h3}>
              Pode melhorar · {d.opportunities.length + melhorar.length}
            </h3>
            <ul className="-mx-2 flex flex-col divide-y divide-border/70">
              {d.opportunities.map((o) => (
                <li key={o.id}>
                  <Link to={o.to} className="group flex items-baseline justify-between gap-3 rounded-xl px-2 py-2.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm font-semibold tracking-tight">{o.title}</span>
                      <span className="text-xs text-muted-foreground">dado: {o.evidence}</span>
                    </span>
                    <span className="text-xs font-medium text-primary group-hover:underline">{o.actionLabel}</span>
                  </Link>
                </li>
              ))}
              {melhorar.map((c) => (
                <Leitura key={c.id} c={c} />
              ))}
            </ul>
          </section>
        )}
        {bem.length > 0 && (
          <section aria-labelledby="ins-bem">
            <h3 id="ins-bem" className={h3}>
              Indo bem · {bem.length}
            </h3>
            <ul className="-mx-2 flex flex-col divide-y divide-border/70">
              {bem.map((c) => (
                <Leitura key={c.id} c={c} />
              ))}
            </ul>
          </section>
        )}
      </CardContent>
    </Card>
  )
}

/** Personalizar (PD-063): quais visões aparecem e qual abre primeiro. Visão sem o conector diz o que falta. */
function Personalize({ open, onOpenChange, prefs, onSave }: { open: boolean; onOpenChange: (v: boolean) => void; prefs: HomePrefs & { escolhidas: HomeViewId[] }; onSave: (p: HomePrefs) => void }) {
  const { connections } = useConnections()
  const [escolhidas, setEscolhidas] = useState<HomeViewId[]>(prefs.escolhidas)
  const [padrao, setPadrao] = useState<HomeViewId>(prefs.padrao)
  const temCrm = connections.some((c) => c.domain === "CRM" && c.status !== "Desconectada")
  const falta = (v: HomeView) => (v.precisa === "crm" && !temCrm ? "precisa de CRM (adicional)" : v.precisa === "loja" && !activeCompany.hasStore ? "precisa de loja (adicional)" : null)
  const toggle = (id: HomeViewId, on: boolean) => {
    const next = on ? HOME_VIEWS.map((v) => v.id).filter((x) => x === id || escolhidas.includes(x)) : escolhidas.filter((x) => x !== id)
    if (next.length === 0) return
    setEscolhidas(next)
    if (!next.includes(padrao)) setPadrao(next[0])
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Personalizar o Início</DialogTitle>
          <DialogDescription>Escolha as visões que aparecem e a que abre primeiro. Vale para você, nas duas empresas.</DialogDescription>
        </DialogHeader>
        <fieldset className="flex flex-col gap-1">
          <legend className="pb-1.5 text-xs text-muted-foreground">Visões</legend>
          <ul className="divide-y divide-border/70 rounded-xl border">
            {HOME_VIEWS.map((v) => {
              const id = `visao-${v.id}`
              const nota = falta(v)
              return (
                <li key={v.id} className="flex items-start gap-3 px-3 py-2.5">
                  <Checkbox id={id} checked={escolhidas.includes(v.id)} onCheckedChange={(c) => toggle(v.id, !!c)} className="mt-0.5" aria-describedby={nota ? `${id}-nota` : undefined} />
                  <span className="flex min-w-0 flex-col">
                    <Label htmlFor={id}>{v.label}</Label>
                    {nota && (
                      <span id={`${id}-nota`} className="text-xs text-muted-foreground">
                        {nota}
                      </span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <span id="abre-primeiro" className="text-xs text-muted-foreground">
            Abre primeiro
          </span>
          <RadioGroup value={padrao} onValueChange={(v) => setPadrao(v as HomeViewId)} aria-labelledby="abre-primeiro" className="gap-1.5">
            {HOME_VIEWS.filter((v) => escolhidas.includes(v.id)).map((v) => (
              <div key={v.id} className="flex items-center gap-2">
                <RadioGroupItem value={v.id} id={`padrao-${v.id}`} />
                <Label htmlFor={`padrao-${v.id}`} className="font-normal">
                  {v.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              onSave({ escolhidas, padrao })
              onOpenChange(false)
            }}
          >
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Painel do Início (contrato 01 · PD-063 · PD-064). Canvas Cloud e cartões brancos elevados (versão "H"): o destaque navy
 * da visão com a projeção, os cartões com anel, e embaixo os Insights ao lado do painel da visão. O canvas vem do shell.
 */
export function HomeDashboard({ d, onViewChange, prefs, onPrefsChange }: { d: HomeData; onViewChange: (id: HomeViewId) => void; prefs: HomePrefs & { escolhidas: HomeViewId[] }; onPrefsChange: (p: HomePrefs) => void }) {
  const { view } = d
  const [personalizar, setPersonalizar] = useState(false)
  const seis = view.cards.length > 4
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Início</h1>
          <p className="max-w-[68ch] text-sm text-muted-foreground">{d.summary}</p>
        </div>
        <div className="flex max-w-full flex-col items-start gap-2 sm:items-end">
          <div className="flex max-w-full items-end gap-2">
            {d.views.length > 1 && (
              <ExplorerSubNav label="Visão do Início">
                {d.views.map((v) => (
                  <button key={v.id} type="button" onClick={() => onViewChange(v.id)} aria-pressed={v.id === view.id} className={v.id === view.id ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
                    {v.label}
                  </button>
                ))}
              </ExplorerSubNav>
            )}
            <Button variant="ghost" size="sm" onClick={() => setPersonalizar(true)}>
              <SlidersHorizontal data-icon="inline-start" />
              Personalizar
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {period.label} · dados até {d.dataUntil}
          </p>
        </div>
      </header>

      <PeriodGap comparison />

      {/* Ordem no celular (PD-064): destaque → Insights → cartões → painel da visão → Em acompanhamento. As faixas viram
          `contents` abaixo de `lg` para os blocos entrarem num grid só pela `order`; o DOM segue a ordem de `lg`. */}
      <div className="grid grid-cols-1 gap-4 lg:flex lg:flex-col lg:gap-6">
        <div className="contents lg:grid lg:grid-cols-12 lg:gap-4">
          {d.missing ? (
            <MissingView view={view} missing={d.missing} />
          ) : (
            <>
              <div className="order-1 lg:order-none lg:col-span-5">
                <Hero d={d} />
              </div>
              <div className={cn("order-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:order-none lg:col-span-7", seis && "xl:grid-cols-3")}>
                {view.cards.map((id) => (
                  <ViewCard key={id} id={id} kpis={d.kpis} />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="contents lg:grid lg:grid-cols-12 lg:gap-4">
          <div className="contents lg:col-span-7 lg:flex lg:flex-col">
            <Insights d={d} />
          </div>
          <div className="contents lg:col-span-5 lg:flex lg:flex-col lg:gap-4">
            {!d.missing && (
              <div className="order-4 lg:order-none">
                <ViewPanel d={d} />
              </div>
            )}
            {d.decided.length > 0 && (
              // Decisão registrada continua visível (PD-031): sai da contagem de ação, não da Home.
              <Panel flat title={`Em acompanhamento · ${d.decided.length}`} titleId="acompanhamento" className="order-5 lg:order-none">
                <ul className="-mx-2 flex flex-col divide-y divide-border/70">
                  {d.decided.map((i) => (
                    <li key={i.id}>
                      <Link to={i.to} className="group flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-xl px-2 py-2.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-sm font-semibold tracking-tight">{i.title}</span>
                          <span className="text-xs text-muted-foreground">{i.entity}</span>
                          <span className="text-xs text-muted-foreground">{i.criterion ?? "Decisão registrada"}</span>
                        </span>
                        <span className="text-xs font-medium text-primary group-hover:underline">{i.followUp ? `Verificar em ${i.followUp}` : "Verificar"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        </div>
      </div>

      {personalizar && <Personalize open={personalizar} onOpenChange={setPersonalizar} prefs={prefs} onSave={onPrefsChange} />}
    </div>
  )
}
