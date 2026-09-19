import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { commerceDayValue, commerceMetricMeta, type CommerceDay, type CommerceMetric } from "@/mocks/commerce"

const config = { current: { label: "Atual", color: "var(--chart-5)" }, previous: { label: "Anterior", color: "var(--chart-2)" } } satisfies ChartConfig
type Row = { day: string; current: number; previous: number }

function Tip({ active, payload, metric, goal }: { active?: boolean; payload?: { payload: Row }[]; metric: CommerceMetric; goal?: number }) {
  if (!active || !payload?.length) return null
  const r = payload[0].payload
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-popover px-3 py-2 text-xs shadow-sm">
      <div className="flex justify-between gap-4 text-muted-foreground"><span>{r.day}</span><span>{commerceMetricMeta[metric].label}</span></div>
      <div className="flex justify-between gap-4"><span>Atual</span><span className="font-medium tabular-nums">{formatCommerce(metric, r.current)}</span></div>
      <div className="flex justify-between gap-4 text-muted-foreground"><span>Anterior</span><span className="tabular-nums">{formatCommerce(metric, r.previous)}</span></div>
      {goal !== undefined && <div className="flex justify-between gap-4 text-muted-foreground"><span>Meta</span><span className="tabular-nums">{formatCommerce(metric, goal)}</span></div>}
    </div>
  )
}

// Mesma gramática do chart de Performance (PD-017), métricas de loja. Meta diária derivada da meta do mês quando existe.
export function CommerceChart({ days, metric, metrics, viz, onMetric }: { days: CommerceDay[]; metric: CommerceMetric; metrics: CommerceMetric[]; viz: "line" | "bar"; onMetric: (m: CommerceMetric) => void }) {
  const rows: Row[] = days.map((d) => ({ day: d.day, current: commerceDayValue(d, metric, "current"), previous: commerceDayValue(d, metric, "previous") }))
  const meta = commerceMetricMeta[metric]
  const goal = meta.goal !== undefined ? (metric === "revenue" ? meta.goal / 30 : meta.goal) : undefined
  const ratio = metric === "cvr" || metric === "aov"
  const fmtAxis = (v: number) => (metric === "cvr" ? `${v.toFixed(1)}%` : v >= 1000 ? `${Math.round(v / 1000)}k` : `${Math.round(v)}`)
  const domain: [number | ((n: number) => number), (n: number) => number] = viz === "line" && ratio ? [(min) => Math.max(0, min * 0.9), (max) => max * 1.1] : [0, (max) => max * 1.1]
  const common = { data: rows, margin: { top: 8, right: 8, left: 0, bottom: 0 } }
  const x = <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} interval={2} tickFormatter={(v: string) => v.slice(0, 2)} />
  const y = <YAxis tickLine={false} axisLine={false} width={44} domain={domain} tickCount={5} tickFormatter={fmtAxis} />
  const ref = goal !== undefined && <ReferenceLine y={goal} stroke="var(--muted-foreground)" strokeDasharray="2 4" label={{ value: metric === "revenue" ? "meta/dia" : "meta", position: "insideTopRight", fontSize: 11, fill: "var(--muted-foreground)" }} />
  const tip = <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<Tip metric={metric} goal={goal} />} />
  return (
    <section aria-labelledby="commerce-chart" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <div className="flex items-center gap-1" role="tablist" aria-label="Métrica do gráfico">
          {metrics.map((m) => (
            <button key={m} type="button" role="tab" aria-selected={m === metric} onClick={() => onMetric(m)} className={m === metric ? "rounded-md bg-muted px-2 py-0.5 font-medium text-foreground" : "rounded-md px-2 py-0.5 hover:text-foreground"}>
              {commerceMetricMeta[m].label}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: "var(--chart-5)" }} />atual</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t border-dashed" style={{ borderColor: "var(--chart-2)" }} />anterior</span>
        {goal !== undefined && <span className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t border-dotted border-muted-foreground" />meta {formatCommerce(metric, goal)}{metric === "revenue" ? "/dia" : ""}</span>}
      </div>
      <ChartContainer config={config} className="h-60 w-full">
        {viz === "bar" ? (
          <BarChart {...common} barCategoryGap="30%"><CartesianGrid vertical={false} strokeDasharray="3 3" />{x}{y}{tip}{ref}<Bar dataKey="current" fill="var(--color-current)" radius={[3, 3, 0, 0]} /><Line type="monotone" dataKey="previous" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 3" dot={false} /></BarChart>
        ) : (
          <LineChart {...common}><CartesianGrid vertical={false} strokeDasharray="3 3" />{x}{y}{tip}{ref}<Line type="monotone" dataKey="current" stroke="var(--color-current)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} /><Line type="monotone" dataKey="previous" stroke="var(--color-previous)" strokeWidth={2} strokeDasharray="4 3" dot={false} /></LineChart>
        )}
      </ChartContainer>
    </section>
  )
}
