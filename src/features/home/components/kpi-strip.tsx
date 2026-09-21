import { KpiCell } from "@/components/domain/kpi-cell"
import { Separator } from "@/components/ui/separator"
import type { Domain, Kpi } from "@/mocks/seed"

function KpiGroup({ domain, label, items }: { domain: Domain; label: string; items: Kpi[] }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3" data-domain={domain}>
      <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{label}</span>
      {/* 3 colunas; em container estreito (< 28rem) as células encolhem em vez de sobrepor. */}
      <div className="grid grid-cols-3 gap-6 @max-md:gap-3">
        {items.map((k) => (
          <KpiCell key={k.id} label={k.label} value={k.value} delta={k.delta} deltaTone={k.deltaTone} goal={k.goal} to={k.to} />
        ))}
      </div>
    </div>
  )
}

// Faixa única de KPIs agrupada por domínio (PD-014). Cada célula leva ao módulo do domínio.
export function KpiStrip({ kpis }: { kpis: Kpi[] }) {
  return (
    <section aria-label="Indicadores" className="@container">
      <div className="flex items-stretch gap-8 @max-4xl:flex-col @max-4xl:gap-6">
        <KpiGroup domain="commerce" label="Commerce" items={kpis.filter((k) => k.domain === "commerce")} />
        <Separator orientation="vertical" className="h-auto self-stretch @max-4xl:hidden" />
        <Separator className="hidden @max-4xl:block" />
        <KpiGroup domain="growth" label="Growth" items={kpis.filter((k) => k.domain === "growth")} />
      </div>
    </section>
  )
}
