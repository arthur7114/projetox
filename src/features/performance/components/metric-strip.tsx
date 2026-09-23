import { useGoals } from "@/app/use-goals"
import { KpiStrip } from "@/components/domain/kpi-strip"
import { formatMetric } from "@/features/performance/format-metric"
import { goalFor, goalReading } from "@/lib/kpi-goal"
import { metricMeta, metricValue, type Deltas, type MetricKey, type Totals } from "@/mocks/performance"

/** KPI do Início/Metas que cada métrica de mídia lê (Conversões da clínica = Leads). */
const KPI: Record<MetricKey, string> = { spend: "spend", conversions: "leads", cpl: "cpl", roas: "roas" }

// KPI strip das métricas de mídia (Explorador · detalhe da campanha) sobre a faixa compartilhada (PD-017).
// `deltas` vem do conjunto exibido; sem dados (filtro vazio) o Δ vira "—".
// A meta vem de Metas, a mesma do Início (`lib/kpi-goal`). `scope`:
// - "account": a conta inteira → metas da empresa;
// - uma plataforma ("Meta Ads"): o recorte de uma plataforma → as metas dela, quando existem;
// - "filtered": outro recorte (status, atenção, várias plataformas) → as metas não valem, nota única;
// - "campaign": metas da conta não são metas da campanha (02.3 · Decision log 2026-09-21) → nota única.
export function MetricStrip({ metrics, totals, deltas, scope = "account" }: { metrics: MetricKey[]; totals: Totals; deltas?: Deltas; scope?: "account" | "campaign" | "filtered" | "Meta Ads" | "Google Ads" }) {
  const { goals } = useGoals()
  const empty = !totals.spend && !totals.conversions
  const semMeta = scope === "campaign" || scope === "filtered"
  return (
    <KpiStrip
      items={metrics.map((m) => {
        const v = metricValue(totals, m)
        const d = deltas?.[m]
        const g = empty || semMeta ? undefined : goalFor(goals, KPI[m], scope === "account" ? undefined : scope)
        return {
          id: m,
          label: metricMeta[m].label,
          value: empty ? "—" : formatMetric(m, v),
          delta: empty || !d ? "—" : d.delta,
          deltaTone: empty || !d ? ("neutral" as const) : d.tone,
          goal: g ? goalReading(g, v, (n) => formatMetric(m, n)) : undefined,
        }
      })}
      note={
        scope === "campaign"
          ? { text: "Sem metas próprias desta campanha.", link: { label: "Definir meta da campanha", to: "/goals" } }
          : scope === "filtered" && !empty
            ? { text: "As metas valem para a conta inteira, não para este recorte.", link: { label: "Ver metas", to: "/goals" } }
            : undefined
      }
    />
  )
}
