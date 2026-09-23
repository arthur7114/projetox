import type { CSSProperties } from "react"
import { Link } from "react-router"

import { useGoals } from "@/app/use-goals"
import { KpiCell } from "@/components/domain/kpi-cell"
import { useComparison } from "@/components/shell/use-comparison"
import { formatMetric } from "@/features/performance/format-metric"
import { goalFor, goalReading } from "@/lib/kpi-goal"
import { GOAL_KPI, metricMeta, metricValue, type Deltas, type MetricKey, type Totals } from "@/mocks/performance"

type Scope = "account" | "campaign" | "filtered" | "Meta Ads" | "Google Ads"

// KPI strip das métricas do Desempenho (Explorador · detalhe da campanha), PD-017. `deltas` vem do conjunto
// exibido; sem dados (filtro vazio) o Δ vira "—". A meta vem de Metas, a mesma do Início (`lib/kpi-goal`). `scope`:
// - "account": a conta inteira → metas da empresa;
// - uma plataforma ("Meta Ads"): o recorte de uma plataforma → as metas dela, quando existem;
// - "filtered": outro recorte (status, atenção, várias plataformas) → as metas não valem, nota única;
// - "campaign": metas da conta não são metas da campanha (02.3 · Decision log 2026-09-21) → nota única.
//
// Mesmos cartões e mesma grade da faixa compartilhada (`KpiStrip`), com duas diferenças que a mídia pede
// (Q36 A): "Definir meta" só nas métricas que Metas oferece (impressões, cliques e custo por clique não têm meta),
// e acima de seis métricas duas linhas equilibradas; nove numa linha davam ~110px por cartão e o valor vazava.
export function MetricStrip({ metrics, totals, deltas, scope = "account" }: { metrics: MetricKey[]; totals: Totals; deltas?: Deltas; scope?: Scope }) {
  const { goals } = useGoals()
  const { comparando } = useComparison()
  const empty = !totals.spend && !totals.conversions
  const semMeta = scope === "campaign" || scope === "filtered"
  const note =
    scope === "campaign"
      ? { text: "Sem metas próprias desta campanha.", link: { label: "Definir meta da campanha", to: "/goals" } }
      : scope === "filtered" && !empty
        ? { text: "As metas valem para a conta inteira, não para este recorte.", link: { label: "Ver metas", to: "/goals" } }
        : undefined
  const colunas = metrics.length <= 6 ? metrics.length : Math.ceil(metrics.length / 2)

  return (
    <section aria-label="Indicadores" className="@container">
      <div
        className="grid grid-cols-2 gap-4 @max-md:gap-3 @md:grid-cols-3 @3xl:grid-cols-[repeat(var(--n),minmax(0,1fr))]"
        style={{ "--n": Math.max(colunas, 1) } as CSSProperties}
      >
        {metrics.map((m) => {
          const v = metricValue(totals, m)
          const d = deltas?.[m]
          const kpi = GOAL_KPI[m]
          const g = empty || semMeta || !kpi ? undefined : goalFor(goals, kpi, scope === "account" ? undefined : scope)
          const label = metricMeta[m].label
          const value = empty ? "—" : formatMetric(m, v)
          return (
            <KpiCell
              key={m}
              label={label}
              value={value}
              // "sem comparação" no header esconde o Δ (PD-033).
              delta={comparando ? (empty || !d ? "—" : d.delta) : ""}
              deltaTone={empty || !d ? "neutral" : d.tone}
              goal={g ? goalReading(g, v, (n) => formatMetric(m, n)) : undefined}
              goalsTo={kpi ? `/goals?nova=1&metrica=${encodeURIComponent(label)}` : false}
              // Com nota (a meta é de outro escopo), sem dado ("—") ou sem meta possível, nenhum "Definir meta".
              hideEmptyGoal={Boolean(note) || value === "—" || !kpi}
            />
          )
        })}
      </div>
      {note && (
        <p className="mt-3 text-xs text-muted-foreground">
          {note.text}{" "}
          <Link to={note.link.to} className="rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            {note.link.label}
          </Link>
        </p>
      )}
    </section>
  )
}
