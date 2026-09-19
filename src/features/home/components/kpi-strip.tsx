import { Link } from "react-router"

import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import type { Domain, Kpi } from "@/mocks/seed"

const toneClass = {
  good: "text-emerald-700 dark:text-emerald-400",
  bad: "text-destructive",
  neutral: "text-muted-foreground",
} as const

const goalDot = {
  "on-track": "bg-emerald-600",
  "at-risk": "bg-amber-500",
  below: "bg-destructive",
} as const

function KpiCell({ kpi }: { kpi: Kpi }) {
  return (
    <Link
      to={kpi.to}
      className="group -mx-2 flex min-w-0 flex-col gap-1 rounded-lg px-2 py-1.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/40"
      aria-label={`${kpi.label} ${kpi.value}, ${kpi.delta}`}
    >
      <span className="text-xs text-muted-foreground">{kpi.label}</span>
      <span className="text-2xl font-semibold tracking-tight tabular-nums">{kpi.value}</span>
      <span className="flex items-center gap-2 text-xs tabular-nums">
        <span className={cn("font-medium", toneClass[kpi.deltaTone])}>{kpi.delta}</span>
        {kpi.goal ? (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span aria-hidden className={cn("size-1.5 rounded-full", goalDot[kpi.goal.status])} />
            {kpi.goal.label}
          </span>
        ) : (
          <span className="text-muted-foreground">sem meta</span>
        )}
      </span>
    </Link>
  )
}

function KpiGroup({ domain, label, items }: { domain: Domain; label: string; items: Kpi[] }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3" data-domain={domain}>
      <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </span>
      <div className="grid grid-cols-3 gap-6">
        {items.map((k) => (
          <KpiCell key={k.id} kpi={k} />
        ))}
      </div>
    </div>
  )
}

// Faixa única de KPIs agrupada por domínio (PD-014). Cada célula leva ao módulo do domínio.
export function KpiStrip({ kpis }: { kpis: Kpi[] }) {
  return (
    <section aria-label="Indicadores" className="flex items-stretch gap-8">
      <KpiGroup domain="commerce" label="Commerce" items={kpis.filter((k) => k.domain === "commerce")} />
      <Separator orientation="vertical" className="h-auto self-stretch" />
      <KpiGroup domain="growth" label="Growth" items={kpis.filter((k) => k.domain === "growth")} />
    </section>
  )
}
