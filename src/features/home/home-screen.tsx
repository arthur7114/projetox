import { useSearchParams } from "react-router"

import { useTriage } from "@/app/use-triage"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Separator } from "@/components/ui/separator"
import { KpiStrip } from "@/features/home/components/kpi-strip"
import { NeedsAttention } from "@/features/home/components/needs-attention"
import { Opportunities } from "@/features/home/components/opportunities"
import { PerformanceTrend } from "@/features/home/components/performance-trend"
import { WhatChanged } from "@/features/home/components/what-changed"
import type { HomeData } from "@/features/home/variants/data"
import { HomeA } from "@/features/home/variants/home-a"
import { HomeB } from "@/features/home/variants/home-b"
import { HomeC } from "@/features/home/variants/home-c"
import { HomeD } from "@/features/home/variants/home-d"
import { HomeE } from "@/features/home/variants/home-e"
import { HomeF } from "@/features/home/variants/home-f"
import { HomeG } from "@/features/home/variants/home-g"
import { HomeH } from "@/features/home/variants/home-h"
import { toAttentionItem, toOpportunity } from "@/mocks/seed"
import { changes, kpis, period, summaryFor, trend } from "@/mocks/seed"

const kpiContext = kpis.map((k) => `${k.label} ${k.value} (${k.delta}${k.goal ? ` · ${k.goal.label}` : ""})`)

const VERSOES = [
  ["", "Atual"],
  ["h", "H · profundidade"],
  ["e", "E · o número se explica"],
  ["f", "F · a fila"],
  ["g", "G · painel denso"],
  ["d", "D · recomposta"],
  ["a", "A · bloco líder"],
  ["b", "B · hierarquia"],
  ["c", "C · navy"],
] as const

// 01 Home — Command Center + Inteligência (screen-contracts.md › 01).
// Hierarquia: como estou → o que precisa de ação → o que mudou → onde há oportunidade.
// "Precisa de ação" e "Oportunidades" leem a mesma fila de triagem do Feed: resolver lá some daqui.
// `?v=` serve três propostas de layout lado a lado enquanto o usuário escolhe; a barra de versões
// sai junto com as duas descartadas.
export function HomeScreen() {
  const [params, setParams] = useSearchParams()
  const v = params.get("v") ?? ""
  const { openItems } = useTriage()
  const actionItems = openItems.filter((i) => i.group === "action")
  // Mais grave primeiro: o bloco líder cita o topo desta ordem.
  const ordem = { high: 0, medium: 1, info: 2, opportunity: 3 }
  const ordenados = [...actionItems].sort((a, b) => ordem[a.severity] - ordem[b.severity])
  const attention = { total: actionItems.length, items: ordenados.slice(0, 3).map(toAttentionItem) }
  const opportunities = openItems
    .filter((i) => i.group === "opportunity")
    .slice(0, 2)
    .map(toOpportunity)

  useAskScreenContext("Visão geral", [...kpiContext, ...attention.items.map((i) => `Atenção: ${i.title} · ${i.entity}`)])

  const d: HomeData = { kpis, attention, opportunities, changes, trend, dataUntil: period.dataUntil, summary: summaryFor(attention.total) }

  const barra = (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
      <span className="font-medium text-foreground">Versões do Início</span>
      {VERSOES.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => setParams(id ? { v: id } : {}, { replace: true })}
          aria-pressed={v === id}
          className={
            v === id
              ? "rounded-full bg-foreground px-2.5 py-1 font-medium text-background outline-none focus-visible:ring-2 focus-visible:ring-ring"
              : "rounded-full px-2.5 py-1 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          }
        >
          {label}
        </button>
      ))}
      <span className="ml-auto">escolha uma e eu removo as outras</span>
    </div>
  )

  return (
    <div className="flex flex-col gap-6">
      {barra}
      {v === "d" && <HomeD d={d} />}
      {v === "e" && <HomeE d={d} />}
      {v === "f" && <HomeF d={d} />}
      {v === "g" && <HomeG d={d} />}
      {v === "h" && <HomeH d={d} />}
      {v === "a" && <HomeA d={d} />}
      {v === "b" && <HomeB d={d} />}
      {v === "c" && <HomeC d={d} />}
      {!["a", "b", "c", "d", "e", "f", "g", "h"].includes(v) && (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
          <header className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Início</h1>
            <p className="max-w-[60ch] text-sm text-muted-foreground">{d.summary}</p>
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
      )}
    </div>
  )
}
