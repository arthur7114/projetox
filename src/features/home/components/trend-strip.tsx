import { Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { fmt } from "@/lib/format"
import type { TrendPoint } from "@/mocks/seed"

const config = {
  revenue: { label: "Receita", color: "var(--chart-5)" },
  spend: { label: "Investimento", color: "var(--chart-3)" },
} satisfies ChartConfig

/**
 * Tendência como faixa, não como bloco. O gráfico anterior gastava mais de 300px de altura para
 * repetir o que a faixa de KPIs já dizia, com eixo, grade e legenda próprios. Aqui os números vivem
 * na linha de rótulo e o desenho fica só com a forma: sobe, e o quanto falta para a meta.
 */
export function TrendStrip({ points, goal, dataUntil }: { points: TrendPoint[]; goal: number; dataUntil: string }) {
  const last = points[points.length - 1]
  const pace = Math.round((last.revenue / goal) * 100)
  const description = `Receita acumulada ${fmt.brl(last.revenue)} (${pace}% da meta ${fmt.brl(goal)}) e investimento acumulado ${fmt.brl(last.spend)} até ${dataUntil}.`
  return (
    <section aria-labelledby="trend" className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <h2 id="trend" className="font-sans text-sm font-medium text-muted-foreground">
          Receita × Investimento
        </h2>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 rounded-full bg-[var(--chart-5)]" />
          <span className="font-medium text-foreground tabular-nums">{fmt.brl(last.revenue)}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 rounded-full bg-[var(--chart-3)]" />
          <span className="font-medium text-foreground tabular-nums">{fmt.brl(last.spend)}</span>
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          <span aria-hidden className="w-4 border-t border-dotted border-[var(--chart-1)]" />
          meta <span className="font-medium text-foreground tabular-nums">{fmt.brl(goal)}</span> · {pace}% · acumulado até {dataUntil}
        </span>
      </div>
      <p className="sr-only">{description}</p>
      <ChartContainer
        config={config}
        className="h-20 w-full [&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"
      >
        <LineChart data={points} margin={{ top: 6, right: 0, left: 0, bottom: 0 }} title="Receita × Investimento acumulados no mês" desc={description}>
          <XAxis dataKey="day" hide />
          <YAxis domain={[0, Math.max(goal, last.revenue)]} hide />
          <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<ChartTooltipContent formatter={(v) => fmt.brl(Number(v))} />} />
          <ReferenceLine y={goal} stroke="var(--chart-1)" strokeDasharray="2 4" />
          <Line type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          <Line type="monotone" dataKey="spend" stroke="var(--color-spend)" strokeWidth={1.5} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ChartContainer>
    </section>
  )
}
