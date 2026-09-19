import { AlertTriangle, ArrowRight, Circle } from "lucide-react"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import type { CampaignInsight } from "@/mocks/performance"

// Rail de Intelligence da campanha: resumo + entrada para o Insight Detail (PD-004 · PD-008 · PD-016).
// Só as camadas presentes; nunca "causa:" quando há só hipótese.
export function IntelligenceRail({ items }: { items: CampaignInsight[] }) {
  return (
    <aside aria-labelledby="campaign-intelligence" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="campaign-intelligence" className="text-sm font-medium text-muted-foreground">Intelligence</h2>
        <span className="text-xs text-muted-foreground tabular-nums">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum item ativo para esta campanha.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border/70">
          {items.map((it, i) => (
            <li key={it.id} className="py-3 first:pt-0 last:pb-0">
              <Link to={`/intelligence/${it.id}`} className="group flex flex-col gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
                <div className="flex items-start gap-2">
                  {i === 0 ? <AlertTriangle aria-label="alta" className="mt-0.5 size-4 shrink-0 text-destructive" /> : <Circle aria-label="média" className="mt-1 size-3 shrink-0 fill-amber-500 text-amber-500" />}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold tracking-tight">{it.title}</span>
                    <span className="text-xs text-muted-foreground">{it.since}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-1 pl-6">
                  <EvidenceLine layer="dado" compact>{it.dado}</EvidenceLine>
                  {it.interpretacao && <EvidenceLine layer="interpretacao" compact>{it.interpretacao}</EvidenceLine>}
                  {it.hipotese && <EvidenceLine layer="hipotese" compact>{it.hipotese}</EvidenceLine>}
                </div>
                <span className="inline-flex items-center gap-1 pl-6 text-xs font-medium group-hover:underline">
                  Detail
                  <ArrowRight aria-hidden className="size-3" />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </aside>
  )
}
