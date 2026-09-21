import { ArrowRight, ArrowUpRight, Coins, Percent, ShoppingBag, Sparkles, Star, Target, Wallet } from "lucide-react"
import { Area, AreaChart, ReferenceLine, XAxis, YAxis } from "recharts"
import { Link } from "react-router"

import { useGoals } from "@/app/use-goals"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { GoalMark } from "@/components/domain/goal-mark"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { GoalRing } from "@/features/home/components/goal-ring"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import type { HomeData } from "@/features/home/variants/data"
import { effectiveTarget, goalProgress, goalStatus, goalStatusLabel, type GoalStatus } from "@/lib/goal-status"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { PERIOD_ELAPSED } from "@/mocks/misc"
import { period, type Kpi } from "@/mocks/seed"

const tone = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const

const PILL: Record<GoalStatus, string> = {
  "on-track": "bg-emerald-600/10 text-emerald-700",
  "at-risk": "bg-amber-600/10 text-amber-700",
  below: "bg-destructive/10 text-destructive",
}

const ICON: Record<string, typeof Target> = { roas: Target, cpl: Coins, cvr: Percent, spend: Wallet }

const chartConfig = { revenue: { label: "Receita", color: "var(--brand-aqua)" } } satisfies ChartConfig

/** Pílula de status da meta: cor de fundo + marca + o mesmo rótulo que a tela de Metas usa. */
function StatusPill({ status, label }: { status: GoalStatus; label: string }) {
  return (
    <Badge className={cn("gap-1.5 border-0", PILL[status])}>
      <GoalMark status={status} className="size-3 [&_svg]:size-3" />
      {label}
    </Badge>
  )
}

/**
 * Cartão de métrica com meta: rótulo + ícone, número grande, Δ, e o anel de progresso da meta à
 * direita. O cartão inteiro é link para a visão de origem.
 */
function MetricCard({ k }: { k: Kpi }) {
  const { goals } = useGoals()
  const g = goals.find((x) => x.kpi === k.id && x.current !== null)
  const Icon = ICON[k.id] ?? Target
  // Mesma conta de Metas: o status vem do alvo no ponto do período, o progresso do alvo cheio.
  const status = g && g.current !== null ? goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter) : null
  const progresso = g && g.current !== null ? goalProgress(g.current, g.target, g.higherIsBetter) : null
  return (
    <Link to={k.to} className="group block h-full rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted">
      <Card size="sm" className="h-full transition-shadow group-hover:shadow-md">
        <CardContent className="@container flex h-full flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span className="inline-flex size-8 items-center justify-center rounded-xl bg-muted text-foreground">
                <Icon aria-hidden className="size-4" />
              </span>
              {k.label}
            </span>
            <ArrowUpRight aria-hidden className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <div className="flex items-end justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="font-heading text-[28px] leading-none font-semibold tracking-tight tabular-nums @max-xs:text-2xl">{k.value}</span>
              <span className="flex flex-wrap items-baseline gap-x-2 text-xs">
                <span className={cn("font-medium tabular-nums", tone[k.deltaTone])}>{k.delta}</span>
                <span className="text-muted-foreground">vs período anterior</span>
              </span>
              {status && g ? <StatusPill status={status} label={goalStatusLabel(status, g.higherIsBetter, g.cumulative)} /> : <span className="text-xs text-muted-foreground">sem meta definida</span>}
            </div>
            {status && progresso !== null && g && (
              <GoalRing
                progress={progresso}
                status={status}
                className="@max-xs:size-12"
                label={`${progresso}% da meta de ${k.label} (${k.goal?.label ?? fmt.int(g.target)}) · ${goalStatusLabel(status, g.higherIsBetter, g.cumulative)}`}
              />
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

/**
 * Versão H — o painel com profundidade.
 *
 * O que as referências têm em comum: canvas tingido e cartões brancos elevados, número grande,
 * gráfico dentro do cartão da métrica principal, ícone por métrica e status como pílula com fundo.
 * A hierarquia vem do peso, não da moldura: um cartão navy para Receita (a métrica que importa),
 * quatro cartões de meta com anel, e duas colunas de trabalho abaixo.
 */
export function HomeH({ d }: { d: HomeData }) {
  const receita = d.kpis.find((k) => k.id === "revenue")!
  const pedidos = d.kpis.find((k) => k.id === "orders")!
  const metas = ["roas", "cpl", "cvr", "spend"].map((id) => d.kpis.find((k) => k.id === id)!)
  const last = d.trend.points[d.trend.points.length - 1]
  const atingido = Math.round((last.revenue / d.trend.goal) * 100)
  const dia = d.trend.points.length
  const statusReceita = receita.goal?.status ?? "on-track"
  const rotuloReceita = goalStatusLabel(statusReceita, true, true)
  const descChart = `Receita acumulada ${fmt.brl(last.revenue)} até ${d.dataUntil}: ${atingido}% da meta de ${fmt.brl(d.trend.goal)} no dia ${dia} de 30, ${rotuloReceita}.`

  return (
    <div className="-mx-6 -mb-6 flex-1 bg-muted/70 px-6 pb-8 pt-1 md:-mx-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-2xl font-semibold tracking-tight">Início</h1>
            <p className="max-w-[64ch] text-sm text-muted-foreground">{d.summary}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            {period.label} · dados até {d.dataUntil}
          </p>
        </header>

        {/* Faixa de estado: Receita em destaque + quatro metas com anel. */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Link
            to={receita.to}
            className="group block rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted lg:col-span-5"
          >
            <Card className="h-full bg-brand-navy text-white ring-0 transition-shadow group-hover:shadow-md [--card-spacing:--spacing(6)]">
              <CardContent className="flex h-full flex-col gap-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-medium text-white/70">
                    <span className="inline-flex size-8 items-center justify-center rounded-xl bg-white/10 text-white">
                      <ShoppingBag aria-hidden className="size-4" />
                    </span>
                    Receita da loja
                  </span>
                  <ArrowUpRight aria-hidden className="size-4 text-white/70 opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                  <div className="flex flex-col gap-2">
                    <span className="font-heading text-4xl leading-none font-semibold tracking-tight tabular-nums">{receita.value}</span>
                    <span className="flex flex-wrap items-baseline gap-x-2 text-sm">
                      <span className="font-medium text-emerald-300 tabular-nums">{receita.delta}</span>
                      <span className="text-white/60">vs período anterior</span>
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-right text-sm">
                    <span className="font-medium tabular-nums">{pedidos.value} pedidos</span>
                    <span className="text-xs text-white/60">
                      <span className="text-emerald-300 tabular-nums">{pedidos.delta}</span> vs período anterior
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-xs text-white/70">
                    <span>
                      {receita.goal?.label ?? `meta ${fmt.brl(d.trend.goal)}`} · <span className="text-white tabular-nums">{atingido}% atingido</span> · dia {dia} de 30
                    </span>
                    <span className={cn("font-medium", statusReceita === "on-track" ? "text-emerald-300" : statusReceita === "at-risk" ? "text-amber-300" : "text-red-300")}>
                      {rotuloReceita}
                    </span>
                  </div>
                  <p className="sr-only">{descChart}</p>
                  <ChartContainer config={chartConfig} className="h-24 w-full [&_.recharts-surface]:overflow-visible">
                    <AreaChart data={d.trend.points} margin={{ top: 6, right: 0, left: 0, bottom: 0 }} title="Receita acumulada no mês" desc={descChart}>
                      <defs>
                        <linearGradient id="receita-fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--brand-aqua)" stopOpacity={0.45} />
                          <stop offset="100%" stopColor="var(--brand-aqua)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="day" hide />
                      <YAxis hide domain={[0, d.trend.goal * 1.08]} />
                      <ReferenceLine y={d.trend.goal} stroke="rgb(255 255 255 / 0.35)" strokeDasharray="2 4" />
                      <Area type="monotone" dataKey="revenue" stroke="var(--brand-aqua)" strokeWidth={2} fill="url(#receita-fill)" dot={false} activeDot={false} isAnimationActive={false} />
                    </AreaChart>
                  </ChartContainer>
                </div>
              </CardContent>
            </Card>
          </Link>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {metas.map((k) => (
              <MetricCard key={k.id} k={k} />
            ))}
          </div>
        </div>

        {/* Trabalho: ação + oportunidades à esquerda, o que a IA leu à direita. */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-7">
            <Card>
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  Precisa de ação
                  <Badge variant="destructive" className="tabular-nums">
                    {d.attention.total}
                  </Badge>
                </CardTitle>
                <CardDescription>Do mais grave para o menos grave. Resolver no Feed some daqui.</CardDescription>
                <CardAction>
                  <Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/intelligence" />}>
                    Ver todos
                    <ArrowRight aria-hidden data-icon="inline-end" />
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent className="@container">
                <ul className="-mx-2 flex flex-col divide-y divide-border/70">
                  {d.attention.items.map((i) => (
                    <li key={i.id}>
                      <Link
                        to={i.to}
                        className="group grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl px-2 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                      >
                        <SeverityMark severity={i.severity} className="h-5" />
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-sm font-semibold tracking-tight">{i.title}</span>
                            <Badge variant={i.severity === "high" ? "destructive" : "secondary"} className={cn(i.severity === "medium" && "bg-amber-600/10 text-amber-700")}>
                              {i.severity === "high" ? "alta" : i.severity === "medium" ? "média" : "info"}
                            </Badge>
                          </span>
                          <span className="truncate text-xs text-muted-foreground">
                            {i.entity} · {i.source} · há {i.since} · {i.evidence}
                          </span>
                        </span>
                        <span className="inline-flex h-7 items-center gap-1 rounded-lg border bg-card px-2.5 text-xs font-medium shadow-xs group-hover:bg-muted">
                          <span className="@max-md:sr-only">Investigar</span>
                          <ArrowRight aria-hidden className="size-3" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  Oportunidades
                  <Badge variant="secondary" className="tabular-nums">
                    {d.opportunities.length}
                  </Badge>
                </CardTitle>
                <CardDescription>Onde há espaço para crescer com o retorno que já existe.</CardDescription>
              </CardHeader>
              <CardContent className="@container">
                <ul className="-mx-2 grid grid-cols-1 gap-1 @xl:grid-cols-2">
                  {d.opportunities.map((o) => (
                    <li key={o.id}>
                      <Link to={o.to} className="group flex h-full items-start gap-3 rounded-xl px-2 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
                          <Star aria-hidden className="size-4" />
                        </span>
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-sm font-semibold tracking-tight">{o.title}</span>
                          <span className="text-xs text-muted-foreground">{o.evidence}</span>
                          <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                            {o.actionLabel}
                            <ArrowRight aria-hidden className="size-3" />
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <Card className="lg:col-span-5">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                O que mudou
                <Badge variant="secondary" className="gap-1">
                  <Sparkles aria-hidden />
                  IA
                </Badge>
              </CardTitle>
              <CardDescription>Dado primeiro; interpretação e hipótese vêm marcadas.</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col divide-y divide-border/70">
                {d.changes.map((c) => (
                  <li key={c.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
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
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
