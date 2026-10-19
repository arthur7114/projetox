import { useState } from "react"
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts"

import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import type { DiaDeMidia } from "@/lib/conta/dados"
import { formatar, valorDe, type DefinicaoDaMetrica, type IdDaMetrica } from "@/lib/conta/metricas"
import { diaCurto } from "@/lib/conta/periodo"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"

// Gráfico por dia da empresa real (fase 3 · contrato 02), na gramática do Explorer dos exemplos: uma superfície, a
// métrica escolhida por botões de alternância, atual sólida com área e anterior tracejada (alinhadas pelo dia do
// período), meta pontilhada nas métricas de taxa. Razões não partem de 0.

const config = {
  atual: { label: "Atual", color: "var(--chart-5)" },
  anterior: { label: "Anterior", color: "var(--chart-2)" },
} satisfies ChartConfig

type Linha = { dia: string; atual: number | null; anterior: number | null }

const FOCO = "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"

function eixo(def: DefinicaoDaMetrica) {
  return (v: number) => (def.unidade === "x" ? fmt.multiple(v) : def.unidade === "pct" ? fmt.pct(v, 1) : fmt.compact(v))
}

function Dica({ active, payload, def, moeda, comparando }: { active?: boolean; payload?: { payload: Linha }[]; def: DefinicaoDaMetrica; moeda: string; comparando: boolean }) {
  if (!active || !payload?.length) return null
  const l = payload[0].payload
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-popover px-3 py-2 text-xs shadow-sm">
      <div className="flex justify-between gap-4 text-muted-foreground">
        <span>{diaCurto(l.dia)}</span>
        <span>{def.rotulo}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span>Atual</span>
        <span className="font-medium tabular-nums">{formatar(def.unidade, l.atual, moeda)}</span>
      </div>
      {comparando && (
        <div className="flex justify-between gap-4 text-muted-foreground">
          <span>Anterior</span>
          <span className="tabular-nums">{formatar(def.unidade, l.anterior, moeda)}</span>
        </div>
      )}
    </div>
  )
}

export function GraficoPorDia({
  dias,
  diasComparacao,
  metricas,
  moeda,
  comparando,
  metas,
  rotuloDoPeriodo,
  inicial,
  className,
}: {
  dias: DiaDeMidia[]
  diasComparacao: DiaDeMidia[]
  metricas: DefinicaoDaMetrica[]
  moeda: string
  comparando: boolean
  /** Alvo das metas de taxa (CPA · ROAS · CTR · CPM): a linha pontilhada. */
  metas?: Partial<Record<string, number>>
  rotuloDoPeriodo: string
  /** A métrica em que o gráfico abre (o cartão do Início leva a ela); fora da lista, a primeira. */
  inicial?: IdDaMetrica
  className?: string
}) {
  const [id, setId] = useState(inicial ?? metricas[0]?.id)
  const def = metricas.find((m) => m.id === id) ?? metricas[0]
  if (!def) return null
  const linhas: Linha[] = dias.map((d, i) => ({ dia: d.dia, atual: valorDe(def.id, d), anterior: diasComparacao[i] ? valorDe(def.id, diasComparacao[i]) : null }))
  const meta = !def.cumulativa ? metas?.[def.id] : undefined
  const razao = !def.cumulativa
  const ultimo = linhas[linhas.length - 1]
  // Razão com menos de 2 dias calculáveis não forma linha (L-005): diz por quê, sem eixo inventado.
  const comValor = linhas.filter((l) => l.atual !== null).length
  const semLinha = razao && comValor < 2
  const titulo = `${def.rotulo} por dia: atual${comparando ? ", período anterior" : ""}${meta !== undefined ? " e meta" : ""}`
  const descricao = semLinha
    ? `${def.rotulo} por dia não tem dias suficientes para formar uma linha: ${comValor} de ${linhas.length} dias com dado.`
    : ultimo
    ? `${def.rotulo} em ${diaCurto(ultimo.dia)}: ${formatar(def.unidade, ultimo.atual, moeda)} (atual)${comparando ? ` vs ${formatar(def.unidade, ultimo.anterior, moeda)} (período anterior)` : ""}.`
    : "Sem dados para o período."
  const dominio: [number | ((min: number) => number), number | ((max: number) => number)] = razao ? [(min) => Math.max(0, min * 0.9), (max) => max * 1.08] : [0, (max) => max * 1.15]

  return (
    <Card role="region" aria-labelledby="grafico-por-dia" className={cn("min-w-0 gap-3", className)}>
      <CardContent className="flex h-full flex-col gap-3">
        <h2 id="grafico-por-dia" className="sr-only">
          Gráfico de {titulo}
        </h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Métrica do gráfico">
            {metricas.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={m.id === def.id}
                onClick={() => setId(m.id)}
                className={cn("rounded-md px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", m.id === def.id ? "bg-accent font-medium text-link" : "hover:bg-muted hover:text-foreground")}
              >
                {m.rotulo}
              </button>
            ))}
          </div>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 rounded-full bg-[var(--chart-5)]" />
            atual · {rotuloDoPeriodo}
          </span>
          {comparando && (
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="w-4 border-t border-dashed border-[var(--chart-2)]" />
              período anterior
            </span>
          )}
          {meta !== undefined && (
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="w-4 border-t border-dotted border-[var(--chart-1)]" />
              meta {formatar(def.unidade, meta, moeda)}
            </span>
          )}
        </div>
        <p className="sr-only">{descricao}</p>
        {semLinha ? (
          <p className="flex min-h-60 flex-1 items-center justify-center rounded-lg border border-dashed px-4 text-center text-sm text-muted-foreground">
            Poucos dias com resultado para calcular {def.rotulo} por dia ({comValor} de {linhas.length}). Veja o valor do período nos cartões acima.
          </p>
        ) : (
        <ChartContainer config={config} className={cn("aspect-auto min-h-60 w-full flex-1", FOCO)}>
          <ComposedChart data={linhas} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={titulo} desc={descricao}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="dia" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v: string) => diaCurto(v)} />
            <YAxis tickLine={false} axisLine={false} width={48} domain={dominio} tickCount={5} allowDecimals={def.unidade !== "int"} tickFormatter={eixo(def)} />
            <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<Dica def={def} moeda={moeda} comparando={comparando} />} />
            {meta !== undefined && <ReferenceLine y={meta} stroke="var(--chart-1)" strokeDasharray="2 4" />}
            <Area type="monotone" dataKey="atual" stroke="none" fill="var(--color-atual)" fillOpacity={0.1} activeDot={false} tooltipType="none" connectNulls={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="atual" stroke="var(--color-atual)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />
            {comparando && <Line type="monotone" dataKey="anterior" stroke="var(--color-anterior)" strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 3 }} connectNulls={false} isAnimationActive={false} />}
          </ComposedChart>
        </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
