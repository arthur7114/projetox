import { Link } from "react-router"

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
// `deltas` vem do conjunto exibido; sem dados (filtro vazio) o Δ vira "—".
// `scope`: as metas de `metricMeta` são da **conta**. Numa campanha elas não valem como meta da campanha
// (02.3 · Decision log 2026-09-21) → `scope="campaign"` mostra "definir meta" ligando a Goals.
// Container query: em largura estreita cai para 2 colunas e o valor encolhe (KpiCell @max-md).
export function MetricStrip({ metrics, totals, deltas, scope = "account" }: { metrics: MetricKey[]; totals: Totals; deltas?: Deltas; scope?: "account" | "campaign" }) {
  const empty = !totals.spend && !totals.conversions
  return (
    <section aria-label="Indicadores" className="@container">
      <div
        className="grid grid-cols-2 gap-6 @max-md:gap-3 @md:grid-cols-[repeat(var(--n),minmax(0,1fr))]"
        style={{ "--n": Math.max(metrics.length, 1) } as React.CSSProperties}
      >
        {metrics.map((m) => {
          const v = metricValue(totals, m)
          const d = deltas?.[m]
          return (
            <KpiCell
              key={m}
              label={metricMeta[m].label}
              value={empty ? "—" : formatMetric(m, v)}
              delta={empty || !d ? "—" : d.delta}
              deltaTone={empty || !d ? "neutral" : d.tone}
              goal={empty || scope === "campaign" ? undefined : goalStatus(m, v)}
              goalsTo={false}
              hideEmptyGoal={scope === "campaign"}
            />
          )
        })}
      </div>
      {scope === "campaign" && (
        // Uma linha, não um "definir meta" por célula: as metas de CPL/ROAS acima são da conta, não da campanha.
        <p className="mt-3 text-xs text-muted-foreground">
          Sem metas próprias desta campanha.{" "}
          <Link to="/goals" className="rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Definir meta da campanha
          </Link>
        </p>
      )}
    </section>
  )
}
