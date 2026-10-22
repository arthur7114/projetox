import { useEffect, useId, useMemo, useState } from "react"
import { Area, ComposedChart, CartesianGrid, Line, ReferenceLine, XAxis, YAxis } from "recharts"

import { useDesenhoDoGrafico } from "@/components/movimento/desenho-do-grafico"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { CURSOR_DE_LINHA, pontoAtivo, TOM_DO_DELTA } from "@/components/widgets/estilo"
import { TagDeVariacao } from "@/components/widgets/tom"
import type { DiaDeMidia } from "@/lib/conta/dados"
import { deltaDe, formatar, somar, valorDe, type DefinicaoDaMetrica, type IdDaMetrica } from "@/lib/conta/metricas"
import { diaCurto } from "@/lib/conta/periodo"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"

// Gráfico por dia da empresa real (fase 3 · contrato 02), na gramática da direção visual (› 3.4 · PD-162 · PD-163): a
// métrica escolhida por botões de alternância, o total do período em Poppins com o Δ no topo, que vira o valor do dia e
// a data sob o cursor (no lugar da dica flutuante); atual azul de 2px com área de 16% a 0, anterior tracejada (alinhada
// pelo dia do período), meta pontilhada nas métricas de taxa. O gráfico se desenha na entrada e ao trocar a métrica.

const config = {
  atual: { label: "Atual", color: "var(--chart-5)" },
  anterior: { label: "Anterior", color: "var(--chart-2)" },
} satisfies ChartConfig

type Linha = { dia: string; atual: number | null; anterior: number | null }

const SUPERFICIE =
  "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring [&_.recharts-curve.recharts-tooltip-cursor]:stroke-foreground/30"

function eixo(def: DefinicaoDaMetrica) {
  return (v: number) => (def.unidade === "x" ? fmt.multiple(v) : def.unidade === "pct" ? fmt.pct(v, 1) : fmt.compact(v))
}

/** Sem dica flutuante: avisa o dia sob o cursor (mouse ou teclado), para o número do topo trocar. */
function Relator({ active, payload, aoMudar }: { active?: boolean; payload?: { payload: Linha }[]; aoMudar: (dia: string | null) => void }) {
  const dia = active && payload?.length ? payload[0].payload.dia : null
  useEffect(() => {
    aoMudar(dia)
  }, [dia, aoMudar])
  return null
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
  const [diaAtivo, setDiaAtivo] = useState<string | null>(null)
  // Desenha de novo ao trocar a métrica ou quando o dia a dia muda (outro período, outra comparação).
  const desenho = useDesenhoDoGrafico(useMemo(() => JSON.stringify([id, dias, diasComparacao, comparando]), [id, dias, diasComparacao, comparando]))
  const gradiente = `grafico-por-dia-${useId().replace(/:/g, "")}`
  const def = metricas.find((m) => m.id === id) ?? metricas[0]
  if (!def) return null
  const linhas: Linha[] = dias.map((d, i) => ({ dia: d.dia, atual: valorDe(def.id, d), anterior: diasComparacao[i] ? valorDe(def.id, diasComparacao[i]) : null }))
  const meta = !def.cumulativa ? metas?.[def.id] : undefined
  const razao = !def.cumulativa
  const ultimo = linhas[linhas.length - 1]
  // O total do período (somar e depois calcular: o CPA do período, não a média dos CPAs) e o Δ contra a comparação.
  const total = dias.length ? valorDe(def.id, somar(dias)) : null
  const totalAnterior = comparando && diasComparacao.length ? valorDe(def.id, somar(diasComparacao)) : null
  const delta = comparando ? deltaDe(def, total, totalAnterior) : null
  const ativo = diaAtivo ? linhas.find((l) => l.dia === diaAtivo) : undefined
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
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Métrica do gráfico">
          {metricas.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={m.id === def.id}
              onClick={() => setId(m.id)}
              className={cn(
                "rounded-md px-2 py-1 text-xs transition-colors duration-(--dur-2) outline-none focus-visible:ring-2 focus-visible:ring-ring",
                m.id === def.id ? "bg-primary-subtle font-medium text-primary-hover" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {m.rotulo}
            </button>
          ))}
        </div>
        {/* O número do topo: o total do período (rola ao trocar a métrica ou o período); sob o cursor, o dia. */}
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1" aria-live="off">
          <span className="font-display text-2xl/7 font-semibold">
            <span className={cn(ativo && "hidden")}>
              <NumeroQueRola key={def.id} valor={formatar(def.unidade, total, moeda)} decimaisMenores={def.unidade === "brl"} />
            </span>
            {ativo && <span className="tabular-nums whitespace-nowrap">{formatar(def.unidade, ativo.atual, moeda)}</span>}
          </span>
          {ativo ? (
            <span className="text-xs text-muted-foreground tabular-nums">
              {diaCurto(ativo.dia)}
              {comparando && <span className="ml-2">anterior {formatar(def.unidade, ativo.anterior, moeda)}</span>}
            </span>
          ) : (
            <>
              {delta && <TagDeVariacao texto={delta.texto} tom={TOM_DO_DELTA[delta.tom]} />}
              <span className="text-xs text-muted-foreground">{rotuloDoPeriodo}</span>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 rounded-full bg-[var(--chart-5)]" />
            atual
          </span>
          {comparando && (
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="w-4 border-t-[1.5px] border-dashed border-[var(--chart-2)]" />
              período anterior
            </span>
          )}
          {meta !== undefined && (
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="w-4 border-t-[1.5px] border-dotted border-[var(--chart-1)]" />
              meta {formatar(def.unidade, meta, moeda)}
            </span>
          )}
        </div>
        <p className="sr-only">{descricao}</p>
        {semLinha ? (
          <p className="flex min-h-60 flex-1 items-center justify-center rounded-lg border border-dashed px-4 text-center text-sm text-muted-foreground">
            Poucos dias com resultado para calcular {def.rotulo} por dia ({comValor} de {linhas.length}). O valor do período está acima.
          </p>
        ) : (
        <ChartContainer data-desenhando={desenho.desenhando || undefined} config={config} className={cn("aspect-auto min-h-60 w-full flex-1", SUPERFICIE)}>
          <ComposedChart key={def.id} data={linhas} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={titulo} desc={descricao}>
            <defs>
              <linearGradient id={gradiente} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-5)" stopOpacity={0.16} />
                <stop offset="100%" stopColor="var(--chart-5)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="dia" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v: string) => diaCurto(v)} />
            <YAxis tickLine={false} axisLine={false} width={48} domain={dominio} tickCount={5} allowDecimals={def.unidade !== "int"} tickFormatter={eixo(def)} />
            <ChartTooltip cursor={CURSOR_DE_LINHA} content={<Relator aoMudar={setDiaAtivo} />} />
            {meta !== undefined && <ReferenceLine y={meta} stroke="var(--chart-1)" strokeWidth={1} strokeDasharray="2 4" />}
            {comparando && <Line type="monotone" dataKey="anterior" stroke="var(--color-anterior)" strokeWidth={1.5} strokeDasharray="4 3" dot={false} activeDot={pontoAtivo("var(--chart-2)")} connectNulls={false} {...desenho(1)} />}
            <Area type="monotone" dataKey="atual" stroke="var(--color-atual)" strokeWidth={2} fill={`url(#${gradiente})`} dot={false} activeDot={pontoAtivo("var(--chart-5)")} connectNulls={false} {...desenho(0)} />
          </ComposedChart>
        </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
