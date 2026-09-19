import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { SectionHeader } from "@/features/home/components/section-header"
import { fmt } from "@/lib/format"
import type { TrendPoint } from "@/mocks/seed"

const config = {
  revenue: { label: "Revenue", color: "var(--chart-5)" },
  spend: { label: "Spend", color: "var(--chart-2)" },
} satisfies ChartConfig

// Revenue × Spend acumulados no mês, um eixo (R$), linha de meta de revenue.
export function PerformanceTrend({ points, goal, dataUntil }: { points: TrendPoint[]; goal: number; dataUntil: string }) {
  const last = points[points.length - 1]
  return (
    <section aria-labelledby="trend" className="flex flex-col gap-3">
      <SectionHeader
        title="Revenue × Spend"
        meta={<span>acumulado · dados até {dataUntil}</span>}
      />
      <div className="flex items-baseline gap-5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: "var(--chart-5)" }} />
          Revenue <span className="font-medium text-foreground tabular-nums">{fmt.brl(last.revenue)}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 rounded-full border-t border-dashed" style={{ borderColor: "var(--chart-2)" }} />
          Spend <span className="font-medium text-foreground tabular-nums">{fmt.brl(last.spend)}</span>
        </span>
        <span className="ml-auto">meta {fmt.brl(goal)}</span>
      </div>
      <ChartContainer config={config} className="h-56 w-full">
        <LineChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} interval={5} tickFormatter={(v: string) => v.slice(0, 2)} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            domain={[0, 250_000]}
            ticks={[0, 50_000, 100_000, 150_000, 200_000, 250_000]}
            tickFormatter={(v: number) => (v === 0 ? "0" : `${Math.round(v / 1000)}k`)}
          />
          <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<ChartTooltipContent formatter={(v) => fmt.brl(Number(v))} />} />
          <ReferenceLine y={goal} stroke="var(--border)" strokeDasharray="4 4" label={{ value: "meta", position: "insideTopRight", fontSize: 11, fill: "var(--muted-foreground)" }} />
          <Line type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          <Line type="monotone" dataKey="spend" stroke="var(--color-spend)" strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ChartContainer>
    </section>
  )
}
