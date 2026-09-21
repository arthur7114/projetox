import { useTriage } from "@/app/use-triage"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { HomeDashboard } from "@/features/home/components/home-dashboard"
import type { HomeData } from "@/features/home/home-data"
import { changes, kpis, period, summaryFor, toAttentionItem, toOpportunity, trend } from "@/mocks/seed"

const kpiContext = kpis.map((k) => `${k.label} ${k.value} (${k.delta}${k.goal ? ` · ${k.goal.label}` : ""})`)

// 01 Início — Command Center + Inteligência (screen-contracts.md › 01).
// Hierarquia: como estou → o que precisa de ação → o que mudou → onde há oportunidade.
// "Precisa de ação" e "Oportunidades" leem a mesma fila de triagem do Feed: resolver lá some daqui.
export function HomeScreen() {
  const { openItems } = useTriage()
  const actionItems = openItems.filter((i) => i.group === "action")
  // Mais grave primeiro.
  const ordem = { high: 0, medium: 1, info: 2, opportunity: 3 }
  const ordenados = [...actionItems].sort((a, b) => ordem[a.severity] - ordem[b.severity])
  const attention = { total: actionItems.length, items: ordenados.slice(0, 3).map(toAttentionItem) }
  const opportunities = openItems
    .filter((i) => i.group === "opportunity")
    .slice(0, 2)
    .map(toOpportunity)

  useAskScreenContext("Visão geral", [...kpiContext, ...attention.items.map((i) => `Atenção: ${i.title} · ${i.entity}`)])

  const d: HomeData = { kpis, attention, opportunities, changes, trend, dataUntil: period.dataUntil, summary: summaryFor(attention.total) }
  return <HomeDashboard d={d} />
}
