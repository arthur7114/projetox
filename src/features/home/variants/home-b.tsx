import { Separator } from "@/components/ui/separator"
import { KpiStrip } from "@/features/home/components/kpi-strip"
import { NeedsAttention } from "@/features/home/components/needs-attention"
import { Opportunities } from "@/features/home/components/opportunities"
import { PerformanceTrend } from "@/features/home/components/performance-trend"
import { WhatChanged } from "@/features/home/components/what-changed"
import type { HomeData } from "@/features/home/variants/data"
import { period } from "@/mocks/seed"

/**
 * Versão B — refinamento. Mantém a estrutura de hoje e trabalha só hierarquia: o título ganha a
 * contagem que importa, a frase de abertura deixa de parafrasear os números, e o gráfico divide a
 * linha com o que mudou em proporção mais equilibrada.
 */
export function HomeB({ d }: { d: HomeData }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {d.attention.total === 0 ? "Nada precisa de ação hoje" : `${d.attention.total} ${d.attention.total === 1 ? "ponto precisa" : "pontos precisam"} de ação`}
        </h1>
        <p className="text-sm text-muted-foreground">
          {period.label} · dados até {period.dataUntil}
        </p>
      </header>

      <KpiStrip kpis={d.kpis} />

      <Separator />

      <NeedsAttention items={d.attention.items} total={d.attention.total} />

      <Separator />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <PerformanceTrend points={d.trend.points} goal={d.trend.goal} dataUntil={d.dataUntil} />
        </div>
        <div className="lg:col-span-6">
          <WhatChanged items={d.changes} />
        </div>
      </div>

      <Separator />

      <Opportunities items={d.opportunities} />
    </div>
  )
}
