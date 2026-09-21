import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { SectionHeader } from "@/features/home/components/section-header"
import { fmt } from "@/lib/format"
import type { TrendPoint } from "@/mocks/seed"

// Revenue = série atual (cobalto) · Spend = série extra (aqua) · meta = navy pontilhado.
// Slate tracejado fica reservado para "período anterior" (DESIGN.md), por isso não aparece aqui.
const config = {
  revenue: { label: "Receita", color: "var(--chart-5)" },
  spend: { label: "Investimento", color: "var(--chart-3)" },
} satisfies ChartConfig

function niceCeil(v: number) {
  const step = v > 500_000 ? 100_000 : 50_000
  return Math.ceil(v / step) * step
}

// Receita × Investimento acumulados no mês, um eixo (R$), linha de meta de revenue.
export function PerformanceTrend({ points, goal, dataUntil }: { points: TrendPoint[]; goal: number; dataUntil: string }) {
  const last = points[points.length - 1]
  // Sem folga inventada: o teto é a meta (ou o valor atual, se passar dela). Com 1,15 de folga o
  // eixo ia a 250k para uma linha que termina em 180k, e o bloco ficava com um vazio no topo.
  const max = niceCeil(Math.max(goal, last.revenue))
  const ticks = Array.from({ length: 5 }, (_, i) => (max / 4) * i)
  const pace = Math.round((last.revenue / goal) * 100)
  const description = `Receita acumulada ${fmt.brl(last.revenue)} (${pace}% da meta ${fmt.brl(goal)}) e investimento acumulado ${fmt.brl(last.spend)} até ${dataUntil}.`
  return (
    <section aria-labelledby="trend" className="flex flex-col gap-3">
      <SectionHeader id="trend" title="Receita × Investimento" meta={<span>acumulado · dados até {dataUntil}</span>} />
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 rounded-full bg-[var(--chart-5)]" />
          Receita <span className="font-medium text-foreground tabular-nums">{fmt.brl(last.revenue)}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 rounded-full bg-[var(--chart-3)]" />
          Investimento <span className="font-medium text-foreground tabular-nums">{fmt.brl(last.spend)}</span>
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          <span aria-hidden className="w-4 border-t border-dotted border-[var(--chart-1)]" />
          meta <span className="font-medium text-foreground tabular-nums">{fmt.brl(goal)}</span> · {pace}%
        </span>
      </div>
      <p className="sr-only">{description}</p>
      <ChartContainer
        config={config}
        className="h-56 w-full [&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"
      >
        <LineChart data={points} margin={{ top: 12, right: 8, left: 0, bottom: 0 }} title="Receita × Investimento acumulados no mês" desc={description}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} interval={5} tickFormatter={(v: string) => v.slice(0, 2)} />
          <YAxis tickLine={false} axisLine={false} width={44} domain={[0, max]} ticks={ticks} tickFormatter={fmt.compact} />
          <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<ChartTooltipContent formatter={(v) => fmt.brl(Number(v))} />} />
          <ReferenceLine
            y={goal}
            stroke="var(--chart-1)"
            strokeDasharray="2 4"
            label={{ value: "meta", position: "insideTopRight", fontSize: 11, fill: "var(--chart-1)" }}
          />
          <Line type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          <Line type="monotone" dataKey="spend" stroke="var(--color-spend)" strokeWidth={1.5} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ChartContainer>
    </section>
  )
}
