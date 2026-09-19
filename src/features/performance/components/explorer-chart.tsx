import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { formatMetric } from "@/features/performance/format-metric"
import type { Viz } from "@/features/performance/explorer-state"
import { metricFromDay, metricMeta, type DayPoint, type MetricKey } from "@/mocks/performance"

const config = {
  current: { label: "Atual", color: "var(--chart-5)" },
  previous: { label: "Anterior", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = { day: string; current: number; previous: number }

function TooltipBody({ active, payload, metric, goal }: { active?: boolean; payload?: { payload: Row }[]; metric: MetricKey; goal?: number }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-popover px-3 py-2 text-xs shadow-sm">
      <div className="flex justify-between gap-4 text-muted-foreground">
        <span>{row.day}</span>
        <span>{metricMeta[metric].label}</span>
      </div>
      <div className="flex justify-between gap-4"><span>Atual</span><span className="font-medium tabular-nums">{formatMetric(metric, row.current)}</span></div>
      <div className="flex justify-between gap-4 text-muted-foreground"><span>Anterior</span><span className="tabular-nums">{formatMetric(metric, row.previous)}</span></div>
      {goal !== undefined && (
        <div className="flex justify-between gap-4 text-muted-foreground"><span>Meta</span><span className="tabular-nums">{formatMetric(metric, goal)}</span></div>
      )}
    </div>
  )
}

function axisFormatter(m: MetricKey) {
  return (v: number) => {
    if (m === "spend" || m === "cpl") return v >= 1000 ? `${Math.round(v / 1000)}k` : `${Math.round(v)}`
    if (m === "roas") return `${v.toFixed(1)}x`
    return `${Math.round(v)}`
  }
}

// Uma superfície de chart: métrica selecionada, atual (sólida) × anterior (tracejada) × meta (pontilhada).
export function ExplorerChart({ points, metric, viz, onMetric, metrics }: { points: DayPoint[]; metric: MetricKey; viz: Viz; metrics: MetricKey[]; onMetric: (m: MetricKey) => void }) {
  const rows: Row[] = points.map((p) => ({ day: p.day, current: metricFromDay(p, metric, "current"), previous: metricFromDay(p, metric, "previous") }))
  const goal = metricMeta[metric].goal
  const common = { data: rows, margin: { top: 8, right: 8, left: 0, bottom: 0 } }
  const xAxis = <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} interval={2} tickFormatter={(v: string) => v.slice(0, 2)} />
  const ratio = metric === "cpl" || metric === "roas"
  // Domínio "bonito": arredonda ao passo da métrica; linha de razão não precisa partir de 0.
  const step = metric === "spend" ? 500 : metric === "cpl" ? 5 : metric === "roas" ? 0.5 : 10
  const nice = (v: number, up: boolean) => (up ? Math.ceil(v / step) * step : Math.floor(v / step) * step)
  const domain: [number | ((min: number) => number), number | ((max: number) => number)] =
    viz === "line" && ratio ? [(min) => Math.max(0, nice(min * 0.9, false)), (max) => nice(max * 1.08, true)] : [0, (max) => nice(max * 1.1, true)]
  const yAxis = <YAxis tickLine={false} axisLine={false} width={44} domain={domain} tickCount={5} allowDecimals={metric === "roas"} tickFormatter={axisFormatter(metric)} />
  const meta = goal !== undefined && (
    <ReferenceLine y={goal} stroke="var(--muted-foreground)" strokeDasharray="2 4" label={{ value: "meta", position: "insideTopRight", fontSize: 11, fill: "var(--muted-foreground)" }} />
  )
  const tooltip = <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<TooltipBody metric={metric} goal={goal} />} />

  return (
    <section aria-labelledby="explorer-chart" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <div className="flex items-center gap-1" role="tablist" aria-label="Métrica do gráfico">
          {metrics.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={m === metric}
              onClick={() => onMetric(m)}
              className={m === metric ? "rounded-md bg-muted px-2 py-0.5 font-medium text-foreground" : "rounded-md px-2 py-0.5 hover:text-foreground"}
            >
              {metricMeta[m].label}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: "var(--chart-5)" }} />atual</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t border-dashed" style={{ borderColor: "var(--chart-2)" }} />anterior</span>
        {goal !== undefined && <span className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t border-dotted border-muted-foreground" />meta {formatMetric(metric, goal)}</span>}
      </div>
      <ChartContainer config={config} className="h-60 w-full">
        {viz === "bar" ? (
          <BarChart {...common} barCategoryGap="30%">
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            {xAxis}
            {yAxis}
            {tooltip}
            {meta}
            <Bar dataKey="current" fill="var(--color-current)" radius={[3, 3, 0, 0]} />
            <Line type="monotone" dataKey="previous" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 3" dot={false} />
          </BarChart>
        ) : (
          <LineChart {...common}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            {xAxis}
            {yAxis}
            {tooltip}
            {meta}
            <Line type="monotone" dataKey="current" stroke="var(--color-current)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            <Line type="monotone" dataKey="previous" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 3 }} />
          </LineChart>
        )}
      </ChartContainer>
    </section>
  )
}
