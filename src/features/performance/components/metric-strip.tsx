import { KpiCell } from "@/components/domain/kpi-cell"
import { formatMetric } from "@/features/performance/format-metric"
import { metricMeta, metricValue, type Deltas, type MetricKey, type Totals } from "@/mocks/performance"

function goalStatus(m: MetricKey, v: number): { label: string; status: "on-track" | "at-risk" | "below" } | undefined {
  const meta = metricMeta[m]
  if (meta.goal === undefined) return undefined
  const ok = meta.higherIsBetter ? v >= meta.goal : v <= meta.goal
  const near = meta.higherIsBetter ? v >= meta.goal * 0.95 : v <= meta.goal * 1.05
  return { label: `meta ${formatMetric(m, meta.goal)}`, status: ok ? "on-track" : near ? "at-risk" : "below" }
}

// KPI strip das métricas selecionadas, mesma linguagem da Home (KpiCell), sem cards.
export function MetricStrip({ metrics, totals, deltas }: { metrics: MetricKey[]; totals: Totals; deltas?: Deltas }) {
  return (
    <section aria-label="Indicadores" className="grid gap-6" style={{ gridTemplateColumns: `repeat(${Math.max(metrics.length, 1)}, minmax(0, 1fr))` }}>
      {metrics.map((m) => {
        const v = metricValue(totals, m)
        return (
          <KpiCell
            key={m}
            label={metricMeta[m].label}
            value={formatMetric(m, v)}
            delta={deltas ? deltas[m].delta : metricMeta[m].delta}
            deltaTone={deltas ? deltas[m].tone : metricMeta[m].deltaTone}
            goal={goalStatus(m, v)}
          />
        )
      })}
    </section>
  )
}
