import { useEffect } from "react"
import { useSearchParams } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useGoals } from "@/app/use-goals"
import { useTriage } from "@/app/use-triage"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { HomeDashboard } from "@/features/home/components/home-dashboard"
import { goalTargetLabel } from "@/lib/kpi-goal"
import { formatProjected, goalProjection } from "@/lib/projection"
import { KPI_SOURCES, gapTitle, missingSources } from "@/lib/sources"
import { DEFAULT_VIEW, VIEWS, isHomeViewId, type HomeData, type HomeViewId } from "@/features/home/home-data"
import { changes, kpis, period, summaryFor, toAttentionItem, toOpportunity, trend } from "@/mocks/seed"

const STORAGE_KEY = "home:visao"

function lembrada(): HomeViewId {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return isHomeViewId(v) ? v : DEFAULT_VIEW
  } catch {
    return DEFAULT_VIEW
  }
}

// 01 Início: Command Center + Inteligência (screen-contracts.md › 01 · PD-029).
// Hierarquia: como estou → o que precisa de ação → o que mudou → onde há oportunidade.
// A visão (E-commerce · Marketing · Vendas · Geração de demanda) troca o hero e os quatro cartões de
// meta; "Precisa de ação", "Oportunidades" e "O que mudou" são os mesmos em todas — a triagem é uma só.
export function HomeScreen() {
  const { openItems, decidedItems, followUpOf, decisionOf } = useTriage()
  const { connections } = useConnections()
  const { goals } = useGoals()
  const [params, setParams] = useSearchParams()
  const fromUrl = params.get("visao")
  const viewId: HomeViewId = isHomeViewId(fromUrl) ? fromUrl : lembrada()
  const view = VIEWS.find((v) => v.id === viewId) ?? VIEWS[0]
  // Visão lembrada sem estar na URL: refletir, para que copiar o link leve à mesma visão (critique 01).
  useEffect(() => {
    // `?visao=` que a empresa não tem (Vendas numa empresa sem loja · PD-040) sai da URL em vez de ficar mentindo.
    if (fromUrl !== null && !isHomeViewId(fromUrl)) setParams(viewId === DEFAULT_VIEW ? {} : { visao: viewId }, { replace: true })
    else if (!isHomeViewId(fromUrl) && viewId !== DEFAULT_VIEW) setParams({ visao: viewId }, { replace: true })
    // Chegar por link com `?visao=` também conta como escolha: fica lembrada.
    if (isHomeViewId(fromUrl)) {
      try {
        localStorage.setItem(STORAGE_KEY, fromUrl)
      } catch {
        /* sem armazenamento a URL basta */
      }
    }
  }, [fromUrl, viewId, setParams])
  const setView = (id: HomeViewId) => {
    try {
      localStorage.setItem(STORAGE_KEY, id)
    } catch {
      /* conveniência por navegador; sem armazenamento a URL basta */
    }
    setParams(id === DEFAULT_VIEW ? {} : { visao: id }, { replace: true })
  }

  const actionItems = openItems.filter((i) => i.group === "action")
  // Mais grave primeiro.
  const ordem = { high: 0, medium: 1, info: 2, opportunity: 3 }
  const ordenados = [...actionItems].sort((a, b) => ordem[a.severity] - ordem[b.severity])
  const attention = { total: actionItems.length, items: ordenados.slice(0, 3).map(toAttentionItem) }
  const opportunities = openItems
    .filter((i) => i.group === "opportunity")
    .slice(0, 2)
    .map(toOpportunity)

  const visiveis = [view.hero.kpi, view.hero.secondary, ...view.cards].map((id) => kpis.find((k) => k.id === id)).filter((k) => k !== undefined)
  // A meta viva de Metas (a mesma dos cartões) e, nas cumulativas, a projeção do mês que o cartão mostra (Q42 B).
  const kpiContext = visiveis.map((k) => {
    const g = goals.find((x) => x.kpi === k.id && x.current !== null)
    const p = g ? goalProjection(g) : null
    return `${k.label} ${k.value} (${k.delta}${g ? `, ${goalTargetLabel(g)}` : ""}${p && g ? `, projeção ${formatProjected(p.value, g.unit)}` : ""})`
  })
  useAskScreenContext("Visão geral", [`Visão: ${view.label}`, ...kpiContext, ...attention.items.map((i) => `Precisa de ação: ${i.title} (${i.entity})`)])

  const decided = decidedItems.map((i) => ({ id: i.id, title: i.title, entity: i.entity.name, followUp: followUpOf(i.id), to: `/intelligence/${i.id}`, criterion: decisionOf(i.id)?.criterion }))
  // A frase executiva e "O que mudou" leem os mesmos agregados dos cartões: com a fonte fora do ar
  // elas não podem afirmar o que não medem (critique 2ª rodada · 2026-09-22).
  const fontesFora = [...new Set(view.cards.concat(view.hero.kpi).flatMap((id) => KPI_SOURCES[id] ?? []))]
  const semFonte = missingSources(connections, fontesFora)
  // Mesma cauda da frase do seed (`summaryFor`): contagem de achados que precisam de ação.
  const acao = attention.total === 0 ? "Nada precisa de ação." : `${attention.total} ${attention.total === 1 ? "achado precisa" : "achados precisam"} de ação.`
  const d: HomeData = { view, kpis, attention, decided, opportunities, changes, trend: { points: trend.points }, dataUntil: period.dataUntil, summary: semFonte.length > 0 ? `${gapTitle(semFonte)}, sem dado novo desde ${period.dataUntil}. ${acao}` : summaryFor(view.id, attention.total, ordenados[0]?.title) }
  return <HomeDashboard d={d} onViewChange={setView} />
}
