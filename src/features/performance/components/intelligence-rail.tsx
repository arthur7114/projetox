import { ArrowRight } from "lucide-react"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import type { CampaignInsight } from "@/mocks/performance"

// Rail de Intelligence da entidade (campanha · produto): resumo + entrada para o Insight Detail
// (PD-004 · PD-008 · PD-016).
// Só as camadas presentes; nunca "causa:" quando há só hipótese. Severidade vem do item, não da posição.
export function IntelligenceRail({ items, emptyLabel = "esta campanha", id = "entity-intelligence" }: { items: CampaignInsight[]; emptyLabel?: string; id?: string }) {
  return (
    <aside aria-labelledby={id} className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id={id} className="font-sans text-sm font-medium text-muted-foreground">Intelligence</h2>
        <span className="text-xs text-muted-foreground tabular-nums">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum item ativo para {emptyLabel}.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border/70">
          {items.map((it) => (
            <li key={it.id} className="py-3 first:pt-0 last:pb-0">
              <Link to={`/intelligence/${it.id}`} className="group flex flex-col gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <div className="flex items-start gap-2">
                  <SeverityMark severity={it.severity} className="mt-0.5 shrink-0" />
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
                  Ver insight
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
