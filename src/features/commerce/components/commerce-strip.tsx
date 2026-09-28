import { useGoals } from "@/app/use-goals"
import { KpiStrip, type KpiItem } from "@/components/domain/kpi-strip"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { goalFor, goalReading } from "@/lib/kpi-goal"
import { commerceMetricMeta, commerceValue, type CommerceMetric, type CommerceTotals } from "@/mocks/commerce"

type Delta = { delta: string; tone: "good" | "bad" | "neutral" }

// KPI strip da loja sobre a faixa compartilhada (PD-017).
// A meta vem de Metas, a mesma do Início, com leitura por ritmo na Receita (`lib/kpi-goal`): antes a faixa
// comparava a receita do dia 19 com o alvo cheio do mês e dizia "abaixo da meta" onde o Início dizia
// "no ritmo". `deltas` vem do conjunto filtrado; com filtro ativo as metas da loja não valem para o
// recorte, por isso a meta some e a nota explica (mesma regra da campanha em 02.3).
export function CommerceStrip({
  metrics,
  totals,
  deltas,
  filtered = false,
  extra,
}: {
  metrics: CommerceMetric[]
  totals: CommerceTotals
  deltas?: Partial<Record<CommerceMetric, Delta>>
  filtered?: boolean
  /** KPI da loja que não é métrica do Explorador (Cliques no WhatsApp · Q71 A), no fim da faixa. */
  extra?: KpiItem[]
}) {
  const { goals } = useGoals()
  const empty = !totals.revenue && !totals.orders
  return (
    <KpiStrip
      items={[...metrics.map((m) => {
        const v = commerceValue(totals, m)
        const d = deltas?.[m]
        const g = empty || filtered ? undefined : goalFor(goals, m)
        return {
          id: m,
          label: commerceMetricMeta[m].label,
          value: empty ? "—" : formatCommerce(m, v),
          delta: empty || !d ? "—" : d.delta,
          deltaTone: empty || !d ? ("neutral" as const) : d.tone,
          goal: g ? goalReading(g, v, (n) => formatCommerce(m, n)) : undefined,
        }
      }), ...(empty ? [] : (extra ?? []))]}
      note={
        filtered && !empty
          ? { text: "As metas do e-commerce valem para o total, não para este recorte.", link: { label: "Ver metas", to: "/goals" } }
          : undefined
      }
    />
  )
}
