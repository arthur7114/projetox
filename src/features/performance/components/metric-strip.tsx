import { KpiStrip } from "@/components/domain/kpi-strip"
import { formatMetric } from "@/features/performance/format-metric"
import { goalStatus as statusOf, goalStatusLabel } from "@/lib/goal-status"
import { metricMeta, metricValue, type Deltas, type MetricKey, type Totals } from "@/mocks/performance"

// Mesma regra e mesmo vocabulário de Metas e do Início (`src/lib/goal-status`).
function goalStatus(m: MetricKey, v: number): { label: string; status: "on-track" | "at-risk" | "below"; statusLabel: string } | undefined {
  const meta = metricMeta[m]
  if (meta.goal === undefined) return undefined
  const status = statusOf(v, meta.goal, meta.higherIsBetter)
  return { label: `meta ${formatMetric(m, meta.goal)}`, status, statusLabel: goalStatusLabel(status, meta.higherIsBetter, false) }
}

// KPI strip das métricas de mídia (Explorer · Campaign Detail) sobre a faixa compartilhada (PD-017).
// `deltas` vem do conjunto exibido; sem dados (filtro vazio) o Δ vira "—".
// `scope`: as metas de `metricMeta` são da **conta**. Numa campanha elas não valem como meta da
// campanha (02.3 · Decision log 2026-09-21) → nota única ligando a Goals.
export function MetricStrip({ metrics, totals, deltas, scope = "account" }: { metrics: MetricKey[]; totals: Totals; deltas?: Deltas; scope?: "account" | "campaign" }) {
  const empty = !totals.spend && !totals.conversions
  return (
    <KpiStrip
      items={metrics.map((m) => {
        const v = metricValue(totals, m)
        const d = deltas?.[m]
        return {
          id: m,
          label: metricMeta[m].label,
          value: empty ? "—" : formatMetric(m, v),
          delta: empty || !d ? "—" : d.delta,
          deltaTone: empty || !d ? ("neutral" as const) : d.tone,
          goal: empty || scope === "campaign" ? undefined : goalStatus(m, v),
        }
      })}
      note={
        scope === "campaign"
          ? { text: "Sem metas próprias desta campanha.", link: { label: "Definir meta da campanha", to: "/goals" } }
          : undefined
      }
    />
  )
}
