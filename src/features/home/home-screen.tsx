import { useSearchParams } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useGoals } from "@/app/use-goals"
import { useTriage } from "@/app/use-triage"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { HomeDashboard } from "@/features/home/components/home-dashboard"
import { DEFAULT_CHOSEN, DEFAULT_VIEW, HOME_VIEWS, isHomeViewId, type HomeData, type HomeView, type HomeViewId } from "@/features/home/home-data"
import { formatGoalValue } from "@/lib/goal-status"
import { goalTargetLabel } from "@/lib/kpi-goal"
import { usePersistentState } from "@/lib/persist"
import { formatProjected, goalProjection, projectLinear } from "@/lib/projection"
import { KPI_SOURCES, crmOf, gapTitle, missingSources } from "@/lib/sources"
import { activeCompany, empresaReal } from "@/mocks/companies"
import { crmFunnel } from "@/mocks/crm"
import type { Goal } from "@/mocks/misc"
import { changes, kpis, period, toAttentionItem, toOpportunity, trend } from "@/mocks/seed"
import { InicioDaEmpresaReal } from "@/features/home/inicio-empresa-real"

/** Visões escolhidas pela pessoa e a que abre primeiro (PD-067). Da pessoa: vale nas duas empresas (PD-042). */
export type HomePrefs = { escolhidas: HomeViewId[] | null; padrao: HomeViewId }
const PREFS_PADRAO: HomePrefs = { escolhidas: null, padrao: DEFAULT_VIEW }

const inteiro = (n: number) => Math.round(n).toLocaleString("pt-BR")

/**
 * Primeira leitura da visão (PD-067, call de 24/09: "gastei 3 mil, era para ter gasto 15"): a cumulativa principal
 * contra o plano e onde ela fecha no ritmo atual, a mesma projeção de Metas (PD-054).
 */
function ritmo(view: HomeView, goals: Goal[]): string {
  const kpi = view.id === "vendas" ? "vendas" : view.id === "ecommerce" ? "revenue" : "spend"
  const k = kpis.find((x) => x.id === kpi)
  if (!k) return ""
  const g = goals.find((x) => x.kpi === kpi && x.current !== null)
  const ultimo = trend.points[trend.points.length - 1]
  const atual = kpi === "revenue" ? ultimo.revenue : kpi === "vendas" ? ultimo.vendas : ultimo.spend
  const projecao = g ? goalProjection(g) : null
  const fim = projecao?.value ?? projectLinear(atual)
  const unidade = kpi === "vendas" ? "int" : "brl"
  const valor = unidade === "brl" ? k.value : inteiro(atual)
  const alvo = g ? ` de ${formatGoalValue(g.target, g.unit)}` : ""
  return `${k.label}: ${valor}${alvo} no dia ${trend.points.length}. No ritmo atual, ${formatProjected(fim, unidade)} no fim do mês.`
}

// 01 Início (screen-contracts.md › 01 · PD-067 · PD-068): as visões que a pessoa escolheu, a leitura de ritmo contra o
// plano, o destaque com a projeção, os cartões e o painel da visão, e um bloco de Insights (Precisa de ação · Pode
// melhorar · Indo bem). A triagem é uma só em todas as visões.
function InicioDeExemplo() {
  const { openItems, decidedItems, followUpOf, decisionOf } = useTriage()
  const { connections } = useConnections()
  const { goals } = useGoals()
  const [prefs, setPrefs] = usePersistentState<HomePrefs>("inicio:visoes", PREFS_PADRAO, "pessoa")
  const [params, setParams] = useSearchParams()

  const escolhidas = prefs.escolhidas ?? DEFAULT_CHOSEN
  const views = HOME_VIEWS.filter((v) => escolhidas.includes(v.id))
  const visiveis = views.length > 0 ? views : HOME_VIEWS.filter((v) => DEFAULT_CHOSEN.includes(v.id))
  const fromUrl = params.get("visao")
  const viewId: HomeViewId = isHomeViewId(fromUrl) && visiveis.some((v) => v.id === fromUrl) ? fromUrl : visiveis.some((v) => v.id === prefs.padrao) ? prefs.padrao : visiveis[0].id
  const view = visiveis.find((v) => v.id === viewId) ?? visiveis[0]
  const setView = (id: HomeViewId) => setParams(id === prefs.padrao ? {} : { visao: id }, { replace: true })

  // Conector que falta para a visão (PD-074): CRM para Vendas, loja para E-commerce.
  const crm = crmOf(connections)
  const loja = connections.find((c) => c.domain === "E-commerce" && c.status !== "Desconectada")
  const missing: HomeData["missing"] =
    view.precisa === "crm"
      ? !crm
        ? { kind: "crm" }
        : !crmFunnel || crm.status === "Sincronizando"
          ? { kind: "crm", syncing: crm.name }
          : null
      : view.precisa === "loja" && !activeCompany.hasStore
        ? loja
          ? { kind: "loja", syncing: loja.name }
          : { kind: "loja" }
        : null

  const actionItems = openItems.filter((i) => i.group === "action")
  const ordem = { high: 0, medium: 1, info: 2, opportunity: 3 }
  const ordenados = [...actionItems].sort((a, b) => ordem[a.severity] - ordem[b.severity])
  const attention = { total: actionItems.length, items: ordenados.slice(0, 3).map(toAttentionItem) }
  const opportunities = openItems.filter((i) => i.group === "opportunity").map(toOpportunity)
  // Uma leitura por assunto (PD-068): a que repete um achado aberto sai; a do CRM só com o CRM entregando dado.
  const abertos = new Set(actionItems.map((i) => i.id))
  const crmComDado = !!crm && crm.status === "Ativa" && !!crmFunnel
  const leituras = changes.filter((c) => (!c.item || !abertos.has(c.item)) && (!c.sources.includes("rdcrm") || crmComDado))

  const noCartao = [view.hero.kpi, view.hero.secondary, ...view.cards].map((id) => kpis.find((k) => k.id === id)).filter((k) => k !== undefined)
  const kpiContext = noCartao.map((k) => {
    const g = goals.find((x) => x.kpi === k.id && x.current !== null)
    const p = g ? goalProjection(g) : null
    return `${k.label} ${k.value} (${k.delta}${g ? `, ${goalTargetLabel(g)}` : ""}${p && g ? `, projeção ${formatProjected(p.value, g.unit)}` : ""})`
  })
  useAskScreenContext("Visão geral", [`Visão: ${view.label}`, ...(missing ? [`${view.label}: precisa de ${missing.kind === "crm" ? "CRM" : "loja"} (adicional)`] : kpiContext), ...attention.items.map((i) => `Precisa de ação: ${i.title} (${i.entity})`)])

  const decided = decidedItems.map((i) => ({ id: i.id, title: i.title, entity: i.entity.name, followUp: followUpOf(i.id), to: `/intelligence/${i.id}`, criterion: decisionOf(i.id)?.criterion }))
  // A frase do topo lê os mesmos agregados dos cartões: com a fonte fora do ar ela não afirma o que não mede (PD-030).
  // Visão sem o conector não é fonte fora do ar: o conector nunca existiu (a aba já diz isso).
  const fontes = missing ? [] : [...new Set([...view.cards, view.hero.kpi].flatMap((id) => KPI_SOURCES[id] ?? []))]
  const semFonte = missingSources(connections, fontes)
  const acao = attention.total === 0 ? "Nada precisa de ação." : `${attention.total} ${attention.total === 1 ? "achado precisa" : "achados precisam"} de ação.`
  const summary = semFonte.length > 0 ? `${gapTitle(semFonte)}, sem dado novo desde ${period.dataUntil}. ${acao}` : `${ritmo(missing ? HOME_VIEWS[0] : view, goals)} ${acao}`

  const d: HomeData = { view, views: visiveis, kpis, attention, decided, opportunities, changes: leituras, trend: { points: trend.points }, dataUntil: period.dataUntil, summary, missing }
  return <HomeDashboard d={d} onViewChange={setView} prefs={{ ...prefs, escolhidas }} onPrefsChange={(p) => { setPrefs(p); setParams({}, { replace: true }) }} />
}

/** Na empresa real (fase 3 · PD-083), a versão que lê a Meta Ads de verdade; nos exemplos, a de sempre. */
export function HomeScreen() {
  return empresaReal ? <InicioDaEmpresaReal empresa={empresaReal} /> : <InicioDeExemplo />
}
