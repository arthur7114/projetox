import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import type { IntelligenceItem } from "@/mocks/intelligence"

const config = { value: { label: "valor", color: "var(--chart-5)" } } satisfies ChartConfig

// DETECÇÃO: regra · valor vs referência · mini chart com limite · fonte / conta / período. Determinística (PD-008).
export function DetectionBlock({ item }: { item: IntelligenceItem }) {
  const d = item.detection
  const values = d.series.map((p) => p.value)
  const min = Math.min(...values, d.threshold ?? Infinity, d.goal ?? Infinity)
  const max = Math.max(...values, d.threshold ?? -Infinity, d.goal ?? -Infinity)
  const pad = (max - min) * 0.2 || 1
  return (
    <section aria-labelledby="detection" className="grid grid-cols-12 gap-8">
      <div className="col-span-7 flex flex-col gap-2">
        <h2 id="detection" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Detecção</h2>
        <p className="text-sm">
          <span className="font-medium">{d.rule}</span>
          <span className="text-muted-foreground"> · regra {d.ruleId}</span>
        </p>
        <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{d.metric}</dt>
          <dd className="font-medium tabular-nums">{d.current} <span className="font-normal text-muted-foreground">vs {d.reference}</span></dd>
          <dt className="text-muted-foreground">Janela</dt>
          <dd>{d.window}</dd>
          <dt className="text-muted-foreground">Fonte · conta</dt>
          <dd>{item.source} · {d.account}</dd>
        </dl>
      </div>
      <div className="col-span-5">
        <ChartContainer config={config} className="h-28 w-full">
          <LineChart data={d.series} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={6} interval={6} tickFormatter={(v: string) => v.slice(0, 2)} fontSize={10} />
            <YAxis hide domain={[min - pad, max + pad]} />
            {d.threshold !== undefined && <ReferenceLine y={d.threshold} stroke="var(--muted-foreground)" strokeDasharray="2 4" label={{ value: "limite", position: "insideTopRight", fontSize: 10, fill: "var(--muted-foreground)" }} />}
            {d.goal !== undefined && <ReferenceLine y={d.goal} stroke="var(--border)" strokeDasharray="4 4" label={{ value: "meta", position: "insideBottomRight", fontSize: 10, fill: "var(--muted-foreground)" }} />}
            <Line type="monotone" dataKey="value" stroke="var(--color-value)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ChartContainer>
      </div>
    </section>
  )
}
