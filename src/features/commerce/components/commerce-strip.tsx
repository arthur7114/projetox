import { KpiStrip } from "@/components/domain/kpi-strip"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { commerceMetricMeta, commerceValue, type CommerceMetric, type CommerceTotals } from "@/mocks/commerce"

type Delta = { delta: string; tone: "good" | "bad" | "neutral" }

// KPI strip da loja sobre a faixa compartilhada (PD-017).
// `deltas` vem do conjunto filtrado; com filtro ativo as metas da loja não valem para o recorte,
// por isso a meta some e a nota explica (mesma regra da campanha em 02.3).
export function CommerceStrip({
  metrics,
  totals,
  deltas,
  filtered = false,
}: {
  metrics: CommerceMetric[]
  totals: CommerceTotals
  deltas?: Partial<Record<CommerceMetric, Delta>>
  filtered?: boolean
}) {
  const empty = !totals.revenue && !totals.orders
  return (
    <KpiStrip
      items={metrics.map((m) => {
        const meta = commerceMetricMeta[m]
        const v = commerceValue(totals, m)
        const d = deltas?.[m]
        const goal =
          meta.goal === undefined || empty || filtered
            ? undefined
            : {
                label: `meta ${formatCommerce(m, meta.goal)}`,
                status: (meta.higherIsBetter ? v >= meta.goal : v <= meta.goal)
                  ? ("on-track" as const)
                  : v >= meta.goal * 0.95
                    ? ("at-risk" as const)
                    : ("below" as const),
              }
        return {
          id: m,
          label: meta.label,
          value: empty ? "—" : formatCommerce(m, v),
          delta: empty || !d ? "—" : d.delta,
          deltaTone: empty || !d ? ("neutral" as const) : d.tone,
          goal,
        }
      })}
      note={
        filtered && !empty
          ? { text: "As metas do e-commerce valem para o total, não para este recorte.", link: { label: "Ver metas", to: "/goals" } }
          : undefined
      }
    />
  )
}
