import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { Panel } from "@/components/domain/panel"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { cn } from "@/lib/utils"
import type { IntelligenceItem } from "@/mocks/intelligence"

const config = { value: { label: "valor", color: "var(--chart-5)" } } satisfies ChartConfig

const FOCUS = "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"

// DETECÇÃO: regra · valor vs referência · mini chart com limite · fonte / conta / período. Determinística (PD-008).
export function DetectionBlock({ item }: { item: IntelligenceItem }) {
  const d = item.detection
  const values = d.series.map((p) => p.value)
  const min = Math.min(...values, d.threshold ?? Infinity, d.goal ?? Infinity)
  const max = Math.max(...values, d.threshold ?? -Infinity, d.goal ?? -Infinity)
  const pad = (max - min) * 0.2 || 1
  const chartTitle = `${d.metric} por dia na janela da regra`
  const chartDesc = `${d.metric}: ${d.current} contra ${d.reference}${d.threshold !== undefined ? `; limite da regra ${d.threshold}` : ""}${d.goal !== undefined ? `; meta ${d.goal}` : ""}. Janela ${d.window}.`
  return (
    <Panel title="Detecção" titleId="detection" meta="regra determinística do produto" contentClassName="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
      <div className="flex min-w-0 flex-col gap-2 lg:col-span-7">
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
      <div className="min-w-0 lg:col-span-5">
        {/* Regra de qualidade de dado (Q3): o que falta é justamente a série — um gráfico reto de "1" não diria nada. */}
        {d.series.length === 0 ? (
          <p className="flex h-28 items-center rounded-xl border border-dashed border-brand-slate/60 px-4 text-sm text-muted-foreground">
            Sem série para mostrar: a regra aponta um dado que não chega de nenhuma fonte.
          </p>
        ) : (
        <>
        <p className="sr-only">{chartDesc}</p>
        <ChartContainer config={config} className={cn("h-28 w-full", FOCUS)}>
          <LineChart data={d.series} margin={{ top: 6, right: 6, left: 0, bottom: 0 }} title={chartTitle} desc={chartDesc}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={6} interval={6} tickFormatter={(v: string) => v.slice(0, 2)} fontSize={11} />
            <YAxis hide domain={[min - pad, max + pad]} />
            {d.threshold !== undefined && <ReferenceLine y={d.threshold} stroke="var(--muted-foreground)" strokeDasharray="2 4" label={{ value: "limite", position: "insideTopRight", fontSize: 11, fill: "var(--muted-foreground)" }} />}
            {/* Rótulos em lados opostos: com limite e meta próximos (orçamento · B1) eles se sobrepunham à direita. */}
            {d.goal !== undefined && <ReferenceLine y={d.goal} stroke="var(--chart-1)" strokeDasharray="4 4" label={{ value: "meta", position: "insideBottomLeft", fontSize: 11, fill: "var(--chart-1)" }} />}
            <Line type="monotone" dataKey="value" stroke="var(--color-value)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ChartContainer>
        </>
        )}
      </div>
    </Panel>
  )
}
