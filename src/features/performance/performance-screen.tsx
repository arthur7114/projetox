import { useMemo, useState } from "react"
import { NavLink } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { buildRows } from "@/features/performance/build-rows"
import { CampaignTable } from "@/features/performance/components/campaign-table"
import { ExplorerChart } from "@/features/performance/components/explorer-chart"
import { ExplorerToolbar } from "@/features/performance/components/explorer-toolbar"
import { MetricStrip } from "@/features/performance/components/metric-strip"
import { DIMENSION_LABEL, PRESETS, applyPreset, customize, type ExplorerState, type PresetId } from "@/features/performance/explorer-state"
import { PLATFORMS, aggregate, campaigns, dailySeries, deltasFromSeries, metricMeta, period } from "@/mocks/performance"
import { period as homePeriod } from "@/mocks/seed"

// 02 Performance / Explorer (screen-contracts.md › 02 · PD-003 · PD-013 · PD-017).
// Uma superfície: preset "Visão geral" → controles → KPI strip → chart → tabela com drill inline.
export function PerformanceScreen() {
  const [state, setState] = useState<ExplorerState>(() => applyPreset("visao-geral"))
  const onPreset = (id: PresetId) => setState((s) => applyPreset(id, s))
  const onChange = (patch: Partial<ExplorerState>) => setState((s) => customize(s, patch))

  const filtered = useMemo(
    () => campaigns.filter((c) => state.platforms.includes(c.platform) && state.statuses.includes(c.status) && (!state.attentionOnly || c.attention)),
    [state.platforms, state.statuses, state.attentionOnly]
  )
  const totals = useMemo(() => aggregate(filtered), [filtered])
  const points = useMemo(() => dailySeries(filtered), [filtered])
  const deltas = useMemo(() => deltasFromSeries(points), [points])
  const rows = useMemo(() => buildRows(filtered, state.dimension), [filtered, state.dimension])
  const isEmpty = filtered.length === 0

  const platformLabel = state.platforms.length === PLATFORMS.length ? "All" : state.platforms.join(" · ") || "None"
  useAskScreenContext("Desempenho", [
    `Dimension: ${DIMENSION_LABEL[state.dimension]}`,
    `Plataforma: ${platformLabel}`,
    `Métricas: ${state.metrics.map((m) => metricMeta[m].label).join(" · ")}`,
    ...(state.attentionOnly ? ["Filter: só com item de Intelligence"] : []),
    ...(state.preset !== "custom" ? [`Visão: ${PRESETS[state.preset].label}`] : []),
  ])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Desempenho</h1>
            <p className="text-sm text-muted-foreground">Mídia · Meta Ads · Google Ads · dados até {period.dataUntil}</p>
          </div>
          {/* Tabs Rhea: pílula Cloud com item ativo branco (DESIGN.md › Navigation › Tabs). */}
          <nav aria-label="Performance" className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5 text-sm">
            <NavLink to="/performance" end className="rounded-md bg-background px-2.5 py-1 font-medium shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Explorador
            </NavLink>
            <span className="rounded-md px-2.5 py-1 text-muted-foreground" aria-disabled title="Contrato 02.2 pendente">
              Campanhas <span className="sr-only">(em breve)</span>
            </span>
          </nav>
        </div>
        <ExplorerToolbar state={state} onPreset={onPreset} onChange={onChange} />
      </header>

      <Separator />

      <MetricStrip metrics={state.metrics} totals={totals} deltas={deltas} />

      {isEmpty ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed px-5 py-6">
          <p className="text-sm font-medium">Nenhuma campanha com os filtros atuais.</p>
          <p className="text-sm text-muted-foreground">Os filtros de plataforma, status ou atenção excluíram todas as campanhas do período.</p>
          <Button variant="outline" size="sm" onClick={() => onPreset(state.basePreset)}>
            Limpar filtros
          </Button>
        </div>
      ) : (
        <>
          <ExplorerChart points={points} metric={state.chartMetric} viz={state.viz} metrics={state.metrics} onMetric={(m) => onChange({ chartMetric: m })} periodLabel={homePeriod.label} />
          <CampaignTable rows={rows} metrics={state.metrics} sortBy={state.sortBy} totals={totals} dimension={state.dimension} campaignCount={filtered.length} />
        </>
      )}
      <p className="text-xs text-muted-foreground">{homePeriod.comparison} · fonte: Meta Ads · Google Ads</p>
    </div>
  )
}
