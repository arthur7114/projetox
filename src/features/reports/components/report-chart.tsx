import { useState, type ReactNode } from "react"
import { Area, AreaChart, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts"

import { useDesenhoDoGrafico } from "@/components/movimento/desenho-do-grafico"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { formatar } from "@/lib/conta/metricas"
import { diaCurto } from "@/lib/conta/periodo"
import type { Grafico } from "@/lib/conta/relatorios"

const config = { valor: { label: "Acumulado no mês", color: "var(--chart-5)" } } satisfies ChartConfig

/** Meta em navy pontilhado, como no gráfico do Explorador (DESIGN.md › Chart Card). */
const META = { stroke: "var(--chart-1)", dash: "2 4" }

function Chave({ meta, children }: { meta?: boolean; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg aria-hidden width="16" height="6" className="shrink-0">
        <line x1="0" y1="3" x2="16" y2="3" stroke={meta ? META.stroke : "var(--chart-5)"} strokeWidth={meta ? 1.5 : 2} strokeDasharray={meta ? META.dash : undefined} />
      </svg>
      {children}
    </span>
  )
}

/**
 * Acumulado do mês da métrica principal do relatório com a linha da meta (Q39 A), do retrato gravado na execução:
 * série em cobalto com área a 12%, meta navy pontilhada, sem eixo Y. O mês inteiro fica no eixo e a série para no
 * último dia com dado. Não é focável (`accessibilityLayer={false}`): a descrição vai no `sr-only`, e os números estão
 * nos indicadores logo acima.
 */
export function ReportChart({ grafico, moeda }: { grafico: Grafico; moeda?: string | null }) {
  // O acumulado sobe da base em 600 ms (PD-163); o ponto do último dia entra quando a área termina de desenhar.
  const desenhoDoGrafico = useDesenhoDoGrafico(grafico.pontos)
  const desenho = desenhoDoGrafico(0)
  const [desenhado, setDesenhado] = useState(false)
  const ultimo = grafico.pontos[grafico.pontos.length - 1]
  if (!ultimo) return null
  const mes = ultimo.dia.slice(0, 8)
  const porDia = new Map(grafico.pontos.map((p) => [p.dia, p.valor]))
  const data = Array.from({ length: grafico.diasNoMes }, (_, i) => {
    const dia = `${mes}${String(i + 1).padStart(2, "0")}`
    return { day: diaCurto(dia), valor: porDia.get(dia) ?? null }
  })
  const ticks = [1, 10, 20, grafico.diasNoMes].map((d) => diaCurto(`${mes}${String(d).padStart(2, "0")}`))
  const fmt = (v: number) => formatar(grafico.unidade, v, moeda ?? "BRL")
  const meta = grafico.meta
  // Em investimento a referência é o orçamento, e ficar abaixo dele é o bom.
  const orcamento = grafico.unidade === "brl"
  const desc =
    meta !== null
      ? `${grafico.nome}: ${fmt(ultimo.valor)} até ${diaCurto(ultimo.dia)}, ${Math.round((100 * ultimo.valor) / meta)}% ${orcamento ? "do orçamento" : "da meta"} de ${fmt(meta)}.`
      : `${grafico.nome}: ${fmt(ultimo.valor)} até ${diaCurto(ultimo.dia)}, sem meta definida.`

  return (
    <div className="flex flex-col gap-1.5 pt-1">
      <p className="sr-only">{desc}</p>
      <ChartContainer data-desenhando={desenhoDoGrafico.desenhando || undefined} config={config} className="aspect-auto h-36 w-full">
        <AreaChart data={data} margin={{ top: 8, right: 16, left: 16, bottom: 0 }} title={grafico.nome} desc={desc} accessibilityLayer={false}>
          {/* Só o eixo dos dias, em hairline: o valor do último dia está nos indicadores acima. */}
          <XAxis dataKey="day" ticks={ticks} interval={0} tickLine={false} axisLine={{ stroke: "var(--border)" }} tickMargin={6} fontSize={11} />
          <YAxis hide domain={[0, Math.max(meta ?? 0, ultimo.valor) * 1.08 || 1]} />
          {meta !== null && <ReferenceLine y={meta} stroke={META.stroke} strokeDasharray={META.dash} />}
          <Area type="monotone" dataKey="valor" stroke="var(--color-valor)" strokeWidth={2} fill="var(--color-valor)" fillOpacity={0.14} dot={false} activeDot={false} connectNulls={false} {...desenho} onAnimationEnd={() => setDesenhado(true)} />
          {/* O último dia com dado, com anel de papel: é onde a série para. */}
          {(desenhado || !desenho.isAnimationActive) && <ReferenceDot x={diaCurto(ultimo.dia)} y={ultimo.valor} r={4} fill="var(--color-valor)" stroke="var(--popover)" strokeWidth={2} />}
        </AreaChart>
      </ChartContainer>
      <p aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
        <Chave>{grafico.nome}</Chave>
        {meta !== null ? <Chave meta>{`${orcamento ? "Orçamento" : "Meta"} ${fmt(meta)}`}</Chave> : <span>Sem meta definida</span>}
      </p>
    </div>
  )
}
