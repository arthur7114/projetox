import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts"

import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { formatMetric } from "@/features/performance/format-metric"
import { fmt } from "@/lib/format"
import type { Viz } from "@/features/performance/explorer-state"
import { useGoals } from "@/app/use-goals"
import { useComparison } from "@/components/shell/use-comparison"
import { goalFor } from "@/lib/kpi-goal"
import { cn } from "@/lib/utils"
import { GOAL_KPI, metricFromDay, metricMeta, type DayPoint, type MetricKey } from "@/mocks/performance"

const config = {
  current: { label: "Atual", color: "var(--chart-5)" },
  previous: { label: "Anterior", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = { day: string; current: number; previous: number }

/** Razões (custo, retorno, CTR) não partem de 0 na linha: a variação some num eixo de 0 a R$ 60. Volumes partem. */
const RATIO: MetricKey[] = ["cpl", "roas", "ctr", "cpm", "cpc"]
/** Passo do eixo por métrica; impressões e cliques usam a ordem de grandeza da série. */
const STEP: Partial<Record<MetricKey, number>> = { spend: 500, conversions: 10, cpl: 5, roas: 0.5, ctr: 0.1, cpm: 2, cpc: 0.1 }

function TooltipBody({ active, payload, metric, goal }: { active?: boolean; payload?: { payload: Row }[]; metric: MetricKey; goal?: number }) {
  const { comparando } = useComparison()
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-popover px-3 py-2 text-xs shadow-sm">
      <div className="flex justify-between gap-4 text-muted-foreground">
        <span>{row.day}</span>
        <span>{metricMeta[metric].label}</span>
      </div>
      <div className="flex justify-between gap-4"><span>Atual</span><span className="font-medium tabular-nums">{formatMetric(metric, row.current)}</span></div>
      {comparando && <div className="flex justify-between gap-4 text-muted-foreground"><span>Anterior</span><span className="tabular-nums">{formatMetric(metric, row.previous)}</span></div>}
      {goal !== undefined && (
        <div className="flex justify-between gap-4 text-muted-foreground"><span>Meta</span><span className="tabular-nums">{formatMetric(metric, goal)}</span></div>
      )}
    </div>
  )
}

function axisFormatter(m: MetricKey) {
  return (v: number) => {
    if (m === "spend" || m === "cpl" || m === "cpm" || m === "impressions" || m === "clicks") return fmt.compact(v)
    if (m === "roas") return fmt.multiple(v)
    if (m === "ctr") return fmt.pct(v, 1)
    if (m === "cpc") return v.toFixed(2).replace(".", ",")
    return `${Math.round(v)}`
  }
}

const FOCUS = "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"

// Uma superfície de chart: métrica selecionada, atual (sólida) × anterior (tracejada) × meta (pontilhada).
// Seletor de métrica = botões de alternância (aria-pressed), não tabs: não há tabpanel separado.
export function ExplorerChart({
  points, metric, viz, onMetric, metrics, periodLabel, goalLabel = "meta", className,
}: { points: DayPoint[]; metric: MetricKey; viz: Viz; metrics: MetricKey[]; onMetric: (m: MetricKey) => void; periodLabel: string; goalLabel?: string; className?: string }) {
  // "sem comparação" no header (PD-033): a série anterior e a legenda somem junto com o Δ.
  const { comparando } = useComparison()
  const rows: Row[] = points.map((p) => ({ day: p.day, current: metricFromDay(p, metric, "current"), previous: metricFromDay(p, metric, "previous") }))
  // Linha de meta = a meta de Metas (a mesma da faixa de KPIs). Só métrica de taxa: um orçamento do mês
  // não é uma linha num gráfico por dia.
  const { goals } = useGoals()
  const kpi = GOAL_KPI[metric]
  const g = kpi ? goalFor(goals, kpi) : undefined
  const goal = g && !g.cumulative ? g.target : undefined
  const last = rows[rows.length - 1]
  // Nome do gráfico em frase: "CPA por dia: atual, período anterior e meta" (só as séries que aparecem).
  const series = ["atual", ...(comparando ? ["período anterior"] : []), ...(goal !== undefined ? [goalLabel] : [])]
  const title = `${metricMeta[metric].label} por dia: ${series.length > 1 ? `${series.slice(0, -1).join(", ")} e ${series[series.length - 1]}` : series[0]}`
  const desc = last
    ? `${metricMeta[metric].label} em ${last.day}: ${formatMetric(metric, last.current)} (atual)${comparando ? ` vs ${formatMetric(metric, last.previous)} (período anterior)` : ""}${goal !== undefined ? `; ${goalLabel} ${formatMetric(metric, goal)}` : ""}.`
    : "Sem dados para o período."
  const common = { data: rows, margin: { top: 8, right: 8, left: 0, bottom: 0 }, title, desc }
  const xAxis = <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} interval={2} tickFormatter={(v: string) => v.slice(0, 2)} />
  const ratio = RATIO.includes(metric)
  // Domínio "bonito": arredonda ao passo da métrica; linha de razão não precisa partir de 0.
  const maior = Math.max(1, ...rows.map((r) => Math.max(r.current, r.previous)))
  const step = STEP[metric] ?? 10 ** Math.floor(Math.log10(maior)) / 2
  const nice = (v: number, up: boolean) => (up ? Math.ceil(v / step) * step : Math.floor(v / step) * step)
  const domain: [number | ((min: number) => number), number | ((max: number) => number)] =
    viz === "line" && ratio ? [(min) => Math.max(0, nice(min * 0.9, false)), (max) => nice(max * 1.08, true)] : [0, (max) => nice(max * 1.15, true)]
  const yAxis = <YAxis tickLine={false} axisLine={false} width={44} domain={domain} tickCount={5} allowDecimals={metric === "roas" || metric === "ctr" || metric === "cpc"} tickFormatter={axisFormatter(metric)} />
  const meta = goal !== undefined && (
    <ReferenceLine y={goal} stroke="var(--chart-1)" strokeDasharray="2 4" label={{ value: goalLabel, position: "insideTopLeft", fontSize: 11, fill: "var(--chart-1)" }} />
  )
  const tooltip = <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<TooltipBody metric={metric} goal={goal} />} />

  return (
    <Card role="region" aria-labelledby="explorer-chart" className={cn("min-w-0 gap-3", className)}>
      <CardContent className="flex h-full flex-col gap-3">
      <h2 id="explorer-chart" className="sr-only">Gráfico de {title}</h2>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {/* Quebra linha: com as métricas de mídia são até nove botões, que não cabiam a 390px. */}
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Métrica do gráfico">
          {metrics.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={m === metric}
              onClick={() => onMetric(m)}
              className={cn(
                "rounded-md px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                m === metric ? "bg-accent font-medium text-primary" : "hover:bg-muted hover:text-foreground"
              )}
            >
              {metricMeta[m].label}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 rounded-full bg-[var(--chart-5)]" />atual · {periodLabel}</span>
        {comparando && <span className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t border-dashed border-[var(--chart-2)]" />período anterior</span>}
        {goal !== undefined && <span className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t border-dotted border-[var(--chart-1)]" />{goalLabel} {formatMetric(metric, goal)}</span>}
      </div>
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("aspect-auto min-h-60 w-full flex-1", FOCUS)}>
        {viz === "bar" ? (
          // ComposedChart: Bar (atual) + Line (anterior) na mesma superfície — <Line> dentro de <BarChart> não renderiza.
          <ComposedChart {...common} barCategoryGap="30%">
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            {xAxis}
            {yAxis}
            {tooltip}
            {meta}
            <Bar dataKey="current" fill="var(--color-current)" radius={[3, 3, 0, 0]} />
            {comparando && <Line type="monotone" dataKey="previous" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 3" dot={false} />}
          </ComposedChart>
        ) : (
          // Linha com área sob a série atual: a mesma superfície do cartão da Receita no Início.
          <ComposedChart {...common}>
            <defs>
              <linearGradient id="explorer-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-current)" stopOpacity={0.18} />
                <stop offset="100%" stopColor="var(--color-current)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            {xAxis}
            {yAxis}
            {tooltip}
            {meta}
            <Area type="monotone" dataKey="current" stroke="none" fill="url(#explorer-fill)" activeDot={false} tooltipType="none" />
            <Line type="monotone" dataKey="current" stroke="var(--color-current)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            {comparando && <Line type="monotone" dataKey="previous" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 3 }} />}
          </ComposedChart>
        )}
      </ChartContainer>
      </CardContent>
    </Card>
  )
}
