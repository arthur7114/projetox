import { useAskScreenContext } from "@/components/shell/ask-context"
import { Separator } from "@/components/ui/separator"
import { KpiStrip } from "@/features/home/components/kpi-strip"
import { NeedsAttention } from "@/features/home/components/needs-attention"
import { Opportunities } from "@/features/home/components/opportunities"
import { PerformanceTrend } from "@/features/home/components/performance-trend"
import { WhatChanged } from "@/features/home/components/what-changed"
import { attention, changes, kpis, opportunities, period, summary, trend } from "@/mocks/seed"

// 01 Home — Command Center + Intelligence (screen-contracts.md › 01).
// Hierarquia: como estou → o que precisa de atenção → o que mudou → onde há oportunidade.
export function HomeScreen() {
  useAskScreenContext("Visão geral")
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Home</h1>
        <p className="max-w-[60ch] text-sm text-muted-foreground">{summary}</p>
      </header>

      <KpiStrip kpis={kpis} />

      <Separator />

      <NeedsAttention items={attention.items} total={attention.total} />

      <Separator />

      <div className="grid grid-cols-12 gap-10">
        <div className="col-span-7">
          <PerformanceTrend points={trend.points} goal={trend.goal} dataUntil={period.dataUntil} />
        </div>
        <div className="col-span-5">
          <WhatChanged items={changes} />
        </div>
      </div>

      <Separator />

      <Opportunities items={opportunities} />
    </div>
  )
}
