import { KpiCell } from "@/components/domain/kpi-cell"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { commerceMetricMeta, commerceValue, type CommerceMetric, type CommerceTotals } from "@/mocks/commerce"

export function CommerceStrip({ metrics, totals }: { metrics: CommerceMetric[]; totals: CommerceTotals }) {
  return (
    <section aria-label="Indicadores" className="grid gap-6" style={{ gridTemplateColumns: `repeat(${Math.max(metrics.length, 1)}, minmax(0, 1fr))` }}>
      {metrics.map((m) => {
        const meta = commerceMetricMeta[m]
        const v = commerceValue(totals, m)
        const goal = meta.goal !== undefined ? { label: `meta ${formatCommerce(m, meta.goal)}`, status: (meta.higherIsBetter ? v >= meta.goal : v <= meta.goal) ? ("on-track" as const) : v >= meta.goal * 0.9 ? ("at-risk" as const) : ("below" as const) } : undefined
        return <KpiCell key={m} label={meta.label} value={formatCommerce(m, v)} delta={meta.delta} deltaTone={meta.deltaTone} goal={goal} />
      })}
    </section>
  )
}
