import { useMemo, useState } from "react"
import { NavLink } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Separator } from "@/components/ui/separator"
import { buildRows } from "@/features/performance/build-rows"
import { CampaignTable } from "@/features/performance/components/campaign-table"
import { ExplorerChart } from "@/features/performance/components/explorer-chart"
import { ExplorerToolbar } from "@/features/performance/components/explorer-toolbar"
import { MetricStrip } from "@/features/performance/components/metric-strip"
import { DIMENSION_LABEL, PRESETS, applyPreset, customize, type ExplorerState, type PresetId } from "@/features/performance/explorer-state"
import { PLATFORMS, aggregate, campaigns, dailySeries, metricMeta, period } from "@/mocks/performance"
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
  const rows = useMemo(() => buildRows(filtered, state.dimension), [filtered, state.dimension])

  const platformLabel = state.platforms.length === PLATFORMS.length ? "All" : state.platforms.join(" · ") || "None"
  useAskScreenContext("Performance", [
    `Dimension: ${DIMENSION_LABEL[state.dimension]}`,
    `Platform: ${platformLabel}`,
    `Metrics: ${state.metrics.map((m) => metricMeta[m].label).join(" · ")}`,
    ...(state.attentionOnly ? ["Filter: só com item de Intelligence"] : []),
    ...(state.preset !== "custom" ? [`Preset: ${PRESETS[state.preset].label}`] : []),
  ])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Performance</h1>
            <p className="text-sm text-muted-foreground">Mídia + analytics · Meta Ads · Google Ads · GA4 · dados até {period.dataUntil}</p>
          </div>
          <nav aria-label="Performance" className="flex items-center gap-1 text-sm">
            <NavLink to="/performance" end className="rounded-md bg-muted px-2.5 py-1 font-medium">Explorer</NavLink>
            <span className="rounded-md px-2.5 py-1 text-muted-foreground" aria-disabled title="Contrato 02.2 pendente">Campaigns</span>
          </nav>
        </div>
        <ExplorerToolbar state={state} onPreset={onPreset} onChange={onChange} />
      </header>

      <Separator />

      <MetricStrip metrics={state.metrics} totals={totals} />

      <ExplorerChart points={points} metric={state.chartMetric} viz={state.viz} metrics={state.metrics} onMetric={(m) => onChange({ chartMetric: m })} />

      <CampaignTable rows={rows} metrics={state.metrics} sortBy={state.sortBy} totals={totals} />
      <p className="text-xs text-muted-foreground">{homePeriod.comparison} · fonte: Meta Ads · Google Ads · GA4</p>
    </div>
  )
}
