import { useTriage } from "@/app/use-triage"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Separator } from "@/components/ui/separator"
import { KpiStrip } from "@/features/home/components/kpi-strip"
import { NeedsAttention } from "@/features/home/components/needs-attention"
import { Opportunities } from "@/features/home/components/opportunities"
import { PerformanceTrend } from "@/features/home/components/performance-trend"
import { WhatChanged } from "@/features/home/components/what-changed"
import { toAttentionItem, toOpportunity } from "@/mocks/seed"
import { changes, kpis, period, summaryFor, trend } from "@/mocks/seed"

const kpiContext = kpis.map((k) => `${k.label} ${k.value} (${k.delta}${k.goal ? ` · ${k.goal.label}` : ""})`)

// 01 Home — Command Center + Intelligence (screen-contracts.md › 01).
// Hierarquia: como estou → o que precisa de atenção → o que mudou → onde há oportunidade.
// Needs attention e Opportunities leem a mesma fila de triagem do Feed: resolver lá some daqui.
export function HomeScreen() {
  const { openItems } = useTriage()
  const actionItems = openItems.filter((i) => i.group === "action")
  const attention = { total: actionItems.length, items: actionItems.slice(0, 3).map(toAttentionItem) }
  const opportunities = openItems.filter((i) => i.group === "opportunity").slice(0, 2).map(toOpportunity)

  useAskScreenContext("Visão geral", [...kpiContext, ...attention.items.map((i) => `Atenção: ${i.title} · ${i.entity}`)])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Início</h1>
        <p className="max-w-[60ch] text-sm text-muted-foreground">{summaryFor(attention.total)}</p>
      </header>

      <KpiStrip kpis={kpis} />

      <Separator />

      <NeedsAttention items={attention.items} total={attention.total} />

      <Separator />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <PerformanceTrend points={trend.points} goal={trend.goal} dataUntil={period.dataUntil} />
        </div>
        <div className="lg:col-span-5">
          <WhatChanged items={changes} />
        </div>
      </div>

      <Separator />

      <Opportunities items={opportunities} />
    </div>
  )
}
