import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts"

import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { fmt } from "@/lib/format"
import { useGoals } from "@/app/use-goals"
import { useComparison } from "@/components/shell/use-comparison"
import { goalFor } from "@/lib/kpi-goal"
import { cn } from "@/lib/utils"
import { commerceDayValue, commerceMetricMeta, type CommerceDay, type CommerceMetric } from "@/mocks/commerce"

const config = { current: { label: "Atual", color: "var(--chart-5)" }, previous: { label: "Anterior", color: "var(--chart-2)" } } satisfies ChartConfig
type Row = { day: string; current: number; previous: number }

function Tip({ active, payload, metric, goal, goalLabel }: { active?: boolean; payload?: { payload: Row }[]; metric: CommerceMetric; goal?: number; goalLabel: string }) {
  const { comparando } = useComparison()
  if (!active || !payload?.length) return null
  const r = payload[0].payload
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-popover px-3 py-2 text-xs shadow-sm">
      <div className="flex justify-between gap-4 text-muted-foreground"><span>{r.day}</span><span>{commerceMetricMeta[metric].label}</span></div>
      <div className="flex justify-between gap-4"><span>Atual</span><span className="font-medium tabular-nums">{formatCommerce(metric, r.current)}</span></div>
      {comparando && <div className="flex justify-between gap-4 text-muted-foreground"><span>Anterior</span><span className="tabular-nums">{formatCommerce(metric, r.previous)}</span></div>}
      {goal !== undefined && <div className="flex justify-between gap-4 text-muted-foreground"><span>{goalLabel.charAt(0).toUpperCase() + goalLabel.slice(1)}</span><span className="tabular-nums">{formatCommerce(metric, goal)}</span></div>}
    </div>
  )
}

const FOCUS = "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"

// Mesma gramática do gráfico de Desempenho (PD-017), métricas de loja.
// Meta diária derivada da meta do mês quando existe, rotulada "meta diária" para não se confundir com a
// meta do mês exibida na faixa de KPIs.
export function CommerceChart({
  days, metric, metrics, viz, onMetric, periodLabel, showGoal = true, className,
}: {
  /** `h-full` quando o grid do detalhe dá a altura (lado a lado com o rail). */
  className?: string
  days: CommerceDay[]
  metric: CommerceMetric
  metrics: CommerceMetric[]
  viz: "line" | "bar"
  onMetric: (m: CommerceMetric) => void
  periodLabel: string
  /** Com filtro ativo a meta da loja não vale para o recorte. */
  showGoal?: boolean
}) {
  // "sem comparação" no header (PD-033): a série anterior e a legenda somem junto com o Δ.
  const { comparando } = useComparison()
  const rows: Row[] = days.map((d) => ({ day: d.day, current: commerceDayValue(d, metric, "current"), previous: commerceDayValue(d, metric, "previous") }))
  const meta = commerceMetricMeta[metric]
  // Meta de Metas (a mesma da faixa de KPIs); a do mês vira meta diária no gráfico por dia.
  const { goals } = useGoals()
  const g = showGoal ? goalFor(goals, metric) : undefined
  const goal = g ? (g.cumulative ? g.target / 30 : g.target) : undefined
  const goalLabel = g?.cumulative ? "meta diária" : "meta"
  const ratio = metric === "cvr" || metric === "aov"
  const fmtAxis = (v: number) => (metric === "cvr" ? `${v.toFixed(1)}%` : fmt.compact(v))
  const domain: [number | ((n: number) => number), (n: number) => number] = viz === "line" && ratio ? [(min) => Math.max(0, min * 0.9), (max) => max * 1.1] : [0, (max) => max * 1.15]
  const last = rows[rows.length - 1]
  // Nome do gráfico em frase: "Receita por dia: atual, período anterior e meta diária" (só as séries que aparecem).
  const series = ["atual", ...(comparando ? ["período anterior"] : []), ...(goal !== undefined ? [goalLabel] : [])]
  const title = `${meta.label} por dia: ${series.length > 1 ? `${series.slice(0, -1).join(", ")} e ${series[series.length - 1]}` : series[0]}`
  const desc = last
    ? `${meta.label} em ${last.day}: ${formatCommerce(metric, last.current)} (atual)${comparando ? ` vs ${formatCommerce(metric, last.previous)} (período anterior)` : ""}${goal !== undefined ? `; ${goalLabel} ${formatCommerce(metric, goal)}` : ""}.`
    : "Sem dados para o período."
  const common = { data: rows, margin: { top: 8, right: 8, left: 0, bottom: 0 }, title, desc }
  const x = <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} interval={2} tickFormatter={(v: string) => v.slice(0, 2)} />
  const y = <YAxis tickLine={false} axisLine={false} width={44} domain={domain} tickCount={5} tickFormatter={fmtAxis} />
  const ref = goal !== undefined && (
    <ReferenceLine y={goal} stroke="var(--chart-1)" strokeDasharray="2 4" label={{ value: goalLabel, position: "insideTopLeft", fontSize: 11, fill: "var(--chart-1)" }} />
  )
  const tip = <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<Tip metric={metric} goal={goal} goalLabel={goalLabel} />} />

  return (
    <Card role="region" aria-labelledby="commerce-chart" className={cn("min-w-0 gap-3", className)}>
      <CardContent className="flex h-full flex-col gap-3">
      <h2 id="commerce-chart" className="sr-only">Gráfico de {title}</h2>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <div className="flex items-center gap-1" role="group" aria-label="Métrica do gráfico">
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
              {commerceMetricMeta[m].label}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 rounded-full bg-[var(--chart-5)]" />atual · {periodLabel}</span>
        {comparando && <span className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t border-dashed border-[var(--chart-2)]" />período anterior</span>}
        {goal !== undefined && (
          <span className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t border-dotted border-[var(--chart-1)]" />{goalLabel} {formatCommerce(metric, goal)}</span>
        )}
      </div>
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("aspect-auto min-h-60 w-full flex-1", FOCUS)}>
        {viz === "bar" ? (
          // ComposedChart: <Line> dentro de <BarChart> não renderiza a série anterior.
          <ComposedChart {...common} barCategoryGap="30%">
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            {x}
            {y}
            {tip}
            {ref}
            <Bar dataKey="current" fill="var(--color-current)" radius={[3, 3, 0, 0]} />
            {comparando && <Line type="monotone" dataKey="previous" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 3" dot={false} />}
          </ComposedChart>
        ) : (
          // Linha com área sob a série atual: a mesma superfície do cartão da Receita no Início.
          <ComposedChart {...common}>
            <defs>
              <linearGradient id="commerce-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-current)" stopOpacity={0.18} />
                <stop offset="100%" stopColor="var(--color-current)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            {x}
            {y}
            {tip}
            {ref}
            <Area type="monotone" dataKey="current" stroke="none" fill="url(#commerce-fill)" activeDot={false} tooltipType="none" />
            <Line type="monotone" dataKey="current" stroke="var(--color-current)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            {comparando && <Line type="monotone" dataKey="previous" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 3 }} />}
          </ComposedChart>
        )}
      </ChartContainer>
      </CardContent>
    </Card>
  )
}
