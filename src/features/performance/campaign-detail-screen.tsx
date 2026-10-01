import { useMemo, useState } from "react"
import { Link, useParams } from "react-router"

import { useTriage } from "@/app/use-triage"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CampaignActions } from "@/features/performance/components/campaign-actions"
import { CampaignHeader } from "@/features/performance/components/campaign-header"
import { ExplorerChart } from "@/features/performance/components/explorer-chart"
import { IntelligenceRail } from "@/features/performance/components/intelligence-rail"
import { LandingPanel } from "@/features/performance/components/landing-panel"
import { LevelsTable } from "@/features/performance/components/levels-table"
import { MetricStrip } from "@/features/performance/components/metric-strip"
import { RelatedProducts } from "@/features/performance/components/related-products"
import { activeCompany, empresaReal } from "@/mocks/companies"
import { METRICS, aggregate, campaignDeltas, dailySeries, deltasFromSeries, findCampaign, hasMetric, metricMeta, period, type MetricKey } from "@/mocks/performance"
import { CampanhaDaEmpresaReal } from "@/features/performance/campanha-empresa-real"

// CTR e CPM entram na faixa e no gráfico (Q36 A): é por eles que os achados de mídia explicam o custo
// ("CPM +18% com o CTR estável" · "CTR −28% com o CPM estável"). Impressões, cliques e custo por clique ficam no
// Explorador; alcance e frequência, nos conjuntos de anúncios.
const DETAIL_METRICS: MetricKey[] = [...METRICS, "ctr", "cpm"]
const CHART_METRICS: MetricKey[] = (["cpl", "spend", "conversions", "roas", "ctr", "cpm"] as MetricKey[]).filter(hasMetric)

// 02.3 Campaign Detail (screen-contracts.md › 02.3 · PD-003 · PD-015 · PD-016 · PD-018 · PD-019).
// Continuação do Explorer: contexto forte → KPIs → 1 chart + rail de Intelligence → níveis inline → produtos → ações.
function CampanhaDeExemplo() {
  const { campaignId } = useParams()
  const campaign = findCampaign(campaignId)
  const [metric, setMetric] = useState<MetricKey>("cpl")
  const totals = useMemo(() => (campaign ? aggregate([campaign]) : undefined), [campaign])
  const points = useMemo(() => (campaign ? dailySeries([campaign]) : []), [campaign])
  // Achados da campanha vêm da fila de triagem (a mesma do Início e dos Achados), não de um snapshot.
  const { allItems, statusOf } = useTriage()
  const insights = allItems.filter((i) => campaign && i.entity.to === `/performance/campaigns/${campaign.id}` && statusOf(i.id) === "open")
  // Δ do período anterior vem da série da campanha; campanhas sem deltas próprios não herdam mais os da conta.
  const deltas = useMemo(() => (campaign ? (deltasFromSeries(points) ?? campaignDeltas(campaign)) : undefined), [campaign, points])

  useAskScreenContext(
    "Desempenho",
    campaign
      ? [`Campanha: ${campaign.name}`, `Plataforma: ${campaign.platform}`, `Métricas: ${CHART_METRICS.map((m) => metricMeta[m].label).join(", ")}`, insights.length ? `${insights.length} achado${insights.length === 1 ? "" : "s"} aberto${insights.length === 1 ? "" : "s"}` : "Nenhum achado aberto"]
      : ["Campanha: não encontrada"],
    campaign ? { kind: "campaign", id: campaign.id } : undefined
  )

  if (!campaign || !totals) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold">Campanha não encontrada</h1>
        <p className="text-sm text-muted-foreground">
          Esta campanha não existe mais.{" "}
          <Link to="/performance" className="rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Voltar a Desempenho
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <CampaignHeader campaign={campaign} />
      <MetricStrip metrics={DETAIL_METRICS} totals={totals} deltas={deltas} scope="campaign" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <ExplorerChart points={points} metric={metric} viz="line" metrics={CHART_METRICS} onMetric={setMetric} periodLabel={period.label} goalLabel="meta da conta" className="h-full" />
        </div>
        <div className="min-w-0 lg:col-span-4">
          <IntelligenceRail entityTo={`/performance/campaigns/${campaign.id}`} />
        </div>
      </div>
      <LevelsTable campaign={campaign} />
      {/* Sem loja não há produto a relacionar: a relação que decide é com a página que recebe o clique (PD-040). */}
      {activeCompany.hasStore ? <RelatedProducts campaign={campaign} /> : <LandingPanel campaign={campaign} />}
      <CampaignActions campaign={campaign} />
    </div>
  )
}

/** Na empresa real (fase 3 · PD-083), a versão que lê a Meta Ads de verdade; nos exemplos, a de sempre. */
export function CampaignDetailScreen() {
  return empresaReal ? <CampanhaDaEmpresaReal empresa={empresaReal} /> : <CampanhaDeExemplo />
}
