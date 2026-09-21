import { Separator } from "@/components/ui/separator"
import { AttentionList } from "@/features/home/components/attention-list"
import { KpiStrip } from "@/features/home/components/kpi-strip"
import { Lead } from "@/features/home/components/lead"
import { Opportunities } from "@/features/home/components/opportunities"
import { PerformanceTrend } from "@/features/home/components/performance-trend"
import { WhatChanged } from "@/features/home/components/what-changed"
import type { HomeData } from "@/features/home/variants/data"

/**
 * Versão C — mesma estrutura da A, com o bloco líder em navy. Traz a marca para dentro da tela e
 * dá um ponto de ancoragem forte no primeiro viewport; a contrapartida é ficar menos "sala de
 * comando tranquila" do que o sistema pede.
 */
export function HomeC({ d }: { d: HomeData }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Lead total={d.attention.total} top={d.attention.items[0]} tone="navy" />
      <KpiStrip kpis={d.kpis} />
      <Separator />
      <AttentionList items={d.attention.items} total={d.attention.total} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-10">
        <WhatChanged items={d.changes} />
        <Opportunities items={d.opportunities} />
      </div>
      <Separator />
      <PerformanceTrend points={d.trend.points} goal={d.trend.goal} dataUntil={d.dataUntil} />
    </div>
  )
}
