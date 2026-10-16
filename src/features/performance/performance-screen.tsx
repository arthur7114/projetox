import { ChevronRight } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, NavLink, useSearchParams } from "react-router"

import { useTriage } from "@/app/use-triage"
import { ExplorerSubNav, ExplorerSubNavPending } from "@/components/domain/explorer-controls"
import { PeriodGap } from "@/components/domain/period-gap"
import { SourceGap } from "@/components/domain/source-gap"
import { SUBNAV_ACTIVE } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { buildRows } from "@/features/performance/build-rows"
import { CampaignTable } from "@/features/performance/components/campaign-table"
import { ExplorerChart } from "@/features/performance/components/explorer-chart"
import { ExplorerToolbar } from "@/features/performance/components/explorer-toolbar"
import { MetricStrip } from "@/features/performance/components/metric-strip"
import { DIMENSION_LABEL, PRESETS, PRESET_IDS, applyPreset, customize, type ExplorerState, type PresetId } from "@/features/performance/explorer-state"
import { PLATFORMS, STATUSES, aggregate, campaigns, dailySeries, deltasFromSeries, metricMeta, period } from "@/mocks/performance"
import { period as homePeriod } from "@/mocks/seed"
import { empresaReal } from "@/mocks/companies"
import { DesempenhoDaEmpresaReal } from "@/features/performance/desempenho-empresa-real"

// 02 Performance / Explorer (screen-contracts.md › 02 · PD-003 · PD-013 · PD-017).
// Uma superfície: preset "Visão geral" → controles → KPI strip → chart → tabela com drill inline.
function DesempenhoDeExemplo() {
  // `?visao=` abre um preset (os Dashboards predefinidos chegam por aqui · PD-044).
  const [params] = useSearchParams()
  const [state, setState] = useState<ExplorerState>(() => applyPreset(PRESET_IDS.find((id) => id === params.get("visao")) ?? "visao-geral"))
  const onPreset = (id: PresetId) => setState((s) => applyPreset(id, s))
  const onChange = (patch: Partial<ExplorerState>) => setState((s) => customize(s, patch))

  // "Só com achado aberto" lê a triagem: um achado decidido ou adiado não conta como aberto.
  const { statusOf } = useTriage()
  const filtered = useMemo(
    () => campaigns.filter((c) => state.platforms.includes(c.platform) && state.statuses.includes(c.status) && (!state.attentionOnly || (c.attention && statusOf(c.attention.id) === "open"))),
    [state.platforms, state.statuses, state.attentionOnly, statusOf]
  )
  const totals = useMemo(() => aggregate(filtered), [filtered])
  const points = useMemo(() => dailySeries(filtered), [filtered])
  const deltas = useMemo(() => deltasFromSeries(points), [points])
  const rows = useMemo(() => buildRows(filtered, state.dimension), [filtered, state.dimension])
  const isEmpty = filtered.length === 0
  // Meta de Metas só vale para o recorte que ela mede: a conta inteira, ou uma plataforma inteira.
  const completo = state.statuses.length === STATUSES.length && !state.attentionOnly
  const goalScope = !completo ? "filtered" : state.platforms.length === PLATFORMS.length ? "account" : state.platforms.length === 1 ? state.platforms[0] : "filtered"

  const platformLabel = state.platforms.length === PLATFORMS.length ? "Todas" : state.platforms.join(", ") || "Nenhuma"
  useAskScreenContext("Desempenho", [
    `Dimensão: ${DIMENSION_LABEL[state.dimension]}`,
    `Plataforma: ${platformLabel}`,
    `Métricas: ${state.metrics.map((m) => metricMeta[m].label).join(", ")}`,
    ...(state.attentionOnly ? ["Filtro: só com achado aberto"] : []),
    ...(state.preset !== "custom" ? [`Visão: ${PRESETS[state.preset].label}`] : []),
  ])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col gap-1">
            {/* Desempenho saiu do menu: é um dos Dashboards (PD-044). O caminho de volta é o breadcrumb dos detalhes (PD-046). */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
              <Link to="/dashboards" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                Dashboards
              </Link>
              <ChevronRight aria-hidden className="size-3" />
              <span aria-current="page" className="text-foreground">Desempenho</span>
            </nav>
            <h1 className="font-display text-2xl font-semibold">Desempenho</h1>
            <p className="text-sm text-muted-foreground">Meta Ads e Google Ads · dados até {period.dataUntil}</p>
          </div>
          <ExplorerSubNav label="Desempenho">
            <NavLink to="/performance" end className={SUBNAV_ACTIVE}>
              Explorador
            </NavLink>
            <ExplorerSubNavPending>Campanhas</ExplorerSubNavPending>
          </ExplorerSubNav>
        </div>
        <PeriodGap comparison />
        <SourceGap sources={["meta", "google"]} />
        <ExplorerToolbar state={state} onPreset={onPreset} onChange={onChange} />
      </header>

      <MetricStrip metrics={state.metrics} totals={totals} deltas={deltas} scope={goalScope} />

      {isEmpty ? (
        // Vazio de filtro não é lacuna de dado: cartão comum, sem tracejado (PD-046).
        <Card>
          <CardContent className="flex flex-col items-start gap-3">
            <p className="text-sm font-medium">Nenhuma campanha com os filtros atuais.</p>
            <Button variant="outline" size="sm" onClick={() => onPreset(state.basePreset)}>
              Limpar filtros
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <ExplorerChart points={points} metric={state.chartMetric} viz={state.viz} metrics={state.metrics} onMetric={(m) => onChange({ chartMetric: m })} periodLabel={homePeriod.label} />
          <CampaignTable rows={rows} metrics={state.metrics} sortBy={state.sortBy} totals={totals} dimension={state.dimension} campaignCount={filtered.length} />
        </>
      )}
    </div>
  )
}

/** Na empresa real (fase 3 · PD-083), a versão que lê a Meta Ads de verdade; nos exemplos, a de sempre. */
export function PerformanceScreen() {
  return empresaReal ? <DesempenhoDaEmpresaReal empresa={empresaReal} /> : <DesempenhoDeExemplo />
}
