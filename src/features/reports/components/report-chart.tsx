import { useId, type ReactNode } from "react"
import { Area, AreaChart, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts"

import { useGoals } from "@/app/use-goals"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import type { ReportChart as Spec } from "@/features/reports/report-body"
import { effectiveTarget, goalStatus, goalStatusLabel } from "@/lib/goal-status"
import { goalFor } from "@/lib/kpi-goal"
import { PERIOD_ELAPSED } from "@/mocks/misc"
import { period, trend } from "@/mocks/seed"

const config = { valor: { label: "Acumulado no mês", color: "var(--chart-5)" } } satisfies ChartConfig

/**
 * O mês inteiro no eixo: a série para no último dia com dado e o resto do mês fica à vista. A meta é do mês;
 * com só os 19 dias, a receita a 90% da meta encostava na linha e lia como "quase lá" no fim do mês.
 */
const DIAS_NO_MES = 30
const TICKS = ["1 set", "10 set", "20 set", "30 set"]
/** Meta em navy pontilhado, como no gráfico do Explorador (DESIGN.md › Chart Card). */
const META = { stroke: "var(--chart-1)", dash: "2 4" }

const valorDe = (serie: Spec["serie"], v: number) => (serie === "leads" ? Math.round(v).toLocaleString("pt-BR") : `R$\u00a0${Math.round(v).toLocaleString("pt-BR")}`)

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
 * Acumulado do mês da métrica principal do relatório com a linha da meta (Q39 A). Versão em papel do gráfico
 * do cartão da Receita no Início: série atual em cobalto com área a 18%, meta navy pontilhada, sem eixo Y.
 * Não é focável (`accessibilityLayer={false}`): a descrição vai no `sr-only`, e os números estão nos
 * indicadores logo acima.
 */
export function ReportChart({ spec }: { spec: Spec }) {
  const gradiente = `relatorio-acumulado-${useId().replace(/:/g, "")}`
  // A meta é a de Metas agora (a mesma do Início): mudar o alvo muda a linha.
  const { goals } = useGoals()
  const g = goalFor(goals, spec.kpi)
  const pontos = trend.points
  const ultimo = pontos[pontos.length - 1]
  if (!ultimo) return null
  const atual = ultimo[spec.serie]
  const data = Array.from({ length: DIAS_NO_MES }, (_, i) => ({ day: `${i + 1} set`, valor: pontos[i] ? pontos[i][spec.serie] : null }))
  const meta = g?.target
  // Em custo (investimento contra orçamento) a referência é o orçamento, e ficar abaixo dele é o bom.
  const orcamento = g ? !g.higherIsBetter : false
  const status = g && g.current !== null ? goalStatusLabel(goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter), g.higherIsBetter, g.cumulative) : null
  const desc =
    meta !== undefined
      ? `${spec.nome} no mês: ${valorDe(spec.serie, atual)} até ${period.dataUntil}, ${Math.round((100 * atual) / meta)}% ${orcamento ? "do orçamento" : "da meta"} de ${valorDe(spec.serie, meta)}${status ? `, ${status}` : ""}.`
      : `${spec.nome} no mês: ${valorDe(spec.serie, atual)} até ${period.dataUntil}, sem meta definida.`

  return (
    <div className="flex flex-col gap-1.5 pt-1">
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className="aspect-auto h-36 w-full">
        <AreaChart data={data} margin={{ top: 8, right: 16, left: 16, bottom: 0 }} title={`${spec.nome} no mês`} desc={desc} accessibilityLayer={false}>
          <defs>
            <linearGradient id={gradiente} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-valor)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="var(--color-valor)" stopOpacity={0} />
            </linearGradient>
          </defs>
          {/* Só o eixo dos dias, em hairline: o valor do dia 19 está nos indicadores acima. */}
          <XAxis dataKey="day" ticks={TICKS} interval={0} tickLine={false} axisLine={{ stroke: "var(--border)" }} tickMargin={6} fontSize={11} />
          <YAxis hide domain={[0, Math.max(meta ?? 0, atual) * 1.08]} />
          {meta !== undefined && <ReferenceLine y={meta} stroke={META.stroke} strokeDasharray={META.dash} />}
          <Area type="monotone" dataKey="valor" stroke="var(--color-valor)" strokeWidth={2} fill={`url(#${gradiente})`} dot={false} activeDot={false} connectNulls={false} isAnimationActive={false} />
          {/* O último dia com dado, com anel de papel: é onde a série para. */}
          <ReferenceDot x={ultimo.day} y={atual} r={4} fill="var(--color-valor)" stroke="var(--popover)" strokeWidth={2} />
        </AreaChart>
      </ChartContainer>
      <p aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
        <Chave>{spec.nome}</Chave>
        {meta !== undefined ? <Chave meta>{`${orcamento ? "Orçamento" : "Meta"} ${valorDe(spec.serie, meta)}`}</Chave> : <span>Sem meta definida</span>}
      </p>
    </div>
  )
}
