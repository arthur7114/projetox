import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { Panel } from "@/components/domain/panel"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { cn } from "@/lib/utils"
import type { IntelligenceItem } from "@/mocks/intelligence"

const config = { value: { label: "valor", color: "var(--chart-5)" } } satisfies ChartConfig

const FOCUS = "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"

/** Linhas de referência do mini gráfico: o mesmo traço no gráfico e na legenda. */
const LIMITE = { stroke: "var(--muted-foreground)", dash: "2 4" }
const META = { stroke: "var(--chart-1)", dash: "4 4" }

/** Valor na unidade da métrica, lida do valor atual ("R$ 58" → R$ · "3,4x" → x · "1,7%" → %). */
function comoAtual(v: number, atual: string): string {
  const s = atual.trim()
  if (s.startsWith("R$")) return `R$\u00a0${Math.round(v).toLocaleString("pt-BR")}`
  if (/x$/.test(s)) return `${v.toFixed(1).replace(".", ",")}x`
  if (/%$/.test(s)) return `${Number.isInteger(v) ? v : v.toFixed(1).replace(".", ",")}%`
  return v.toLocaleString("pt-BR")
}

function Chave({ stroke, dash, children }: { stroke: string; dash: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg aria-hidden width="16" height="6" className="shrink-0">
        <line x1="0" y1="3" x2="16" y2="3" stroke={stroke} strokeWidth="1.5" strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  )
}

// DETECÇÃO: regra · valor vs referência · mini chart com limite · fonte / conta / período. Determinística (PD-008).
export function DetectionBlock({ item }: { item: IntelligenceItem }) {
  const d = item.detection
  const values = d.series.map((p) => p.value)
  const min = Math.min(...values, d.threshold ?? Infinity, d.goal ?? Infinity)
  const max = Math.max(...values, d.threshold ?? -Infinity, d.goal ?? -Infinity)
  const pad = (max - min) * 0.2 || 1
  const limite = d.threshold !== undefined ? comoAtual(d.threshold, d.current) : null
  const meta = d.goal !== undefined ? comoAtual(d.goal, d.current) : null
  const chartTitle = `${d.metric} por dia na janela da regra`
  // "7d vs 7d anteriores" (chave lida por `lib/verification.ts`) → "7 dias vs 7 dias anteriores" na tela.
  const janela = d.window.replace(/(\d+)d\b/g, "$1 dias")
  const chartDesc = `${d.metric}: ${d.current} contra ${d.reference}${limite ? `; limite ${limite}` : ""}${meta ? `; meta ${meta}` : ""}. Janela ${janela}.`
  return (
    <Panel title="Detecção" titleId="detection" contentClassName="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
      <div className="flex min-w-0 flex-col gap-2 lg:col-span-7">
        {/* O código da regra (G2 · B1) fica no `title`, para quem audita a regra; o texto não cita código. */}
        <p className="text-sm font-medium" title={`Regra ${d.ruleId}`}>
          {d.rule}
        </p>
        <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{d.metric}</dt>
          <dd className="font-medium tabular-nums">{d.current} <span className="font-normal text-muted-foreground">vs {d.reference}</span></dd>
          <dt className="text-muted-foreground">Janela</dt>
          <dd>{janela}</dd>
          {/* Fonte e conta em linhas próprias: juntas numa cadeia de "·" não se via onde uma acabava. */}
          <dt className="text-muted-foreground">Fonte</dt>
          <dd>{item.source.replace(" · ", " e ")}</dd>
          <dt className="text-muted-foreground">Conta</dt>
          <dd>{d.account}</dd>
        </dl>
      </div>
      <div className="min-w-0 lg:col-span-5">
        {/* Regra de qualidade de dado (Q3): o que falta é justamente a série — um gráfico reto de "1" não diria nada. */}
        {d.series.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma fonte envia este dado, então não há série.</p>
        ) : (
        <>
        <p className="sr-only">{chartDesc}</p>
        <ChartContainer config={config} className={cn("h-28 w-full", FOCUS)}>
          <LineChart data={d.series} margin={{ top: 6, right: 6, left: 0, bottom: 0 }} title={chartTitle} desc={chartDesc}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={6} interval={6} tickFormatter={(v: string) => v.slice(0, 2)} fontSize={11} />
            <YAxis hide domain={[min - pad, max + pad]} />
            {/* Sem rótulo dentro do gráfico: com limite e meta próximos (orçamento · B1) "meta" e "limite" se
                sobrepunham e cada um parecia marcar a linha do outro. Os valores vão para a legenda abaixo. */}
            {d.threshold !== undefined && <ReferenceLine y={d.threshold} stroke={LIMITE.stroke} strokeDasharray={LIMITE.dash} />}
            {d.goal !== undefined && <ReferenceLine y={d.goal} stroke={META.stroke} strokeDasharray={META.dash} />}
            <Line type="monotone" dataKey="value" stroke="var(--color-value)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ChartContainer>
        {(limite || meta) && (
          <p aria-hidden className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
            {limite && (
              <Chave stroke={LIMITE.stroke} dash={LIMITE.dash}>
                Limite {limite}
              </Chave>
            )}
            {meta && (
              <Chave stroke={META.stroke} dash={META.dash}>
                Meta {meta}
              </Chave>
            )}
          </p>
        )}
        </>
        )}
      </div>
    </Panel>
  )
}
