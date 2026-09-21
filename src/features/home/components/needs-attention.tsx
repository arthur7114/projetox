import { AlertTriangle, ArrowRight, Circle } from "lucide-react"
import { Link } from "react-router"

import { SectionHeader } from "@/features/home/components/section-header"
import { cn } from "@/lib/utils"
import type { AttentionItem } from "@/mocks/seed"

function SeverityMark({ severity }: { severity: AttentionItem["severity"] }) {
  if (severity === "high") {
    return (
      <span role="img" aria-label="severidade alta" className="flex h-5 items-center justify-center">
        <AlertTriangle aria-hidden className="size-4 text-destructive" />
      </span>
    )
  }
  return (
    <span role="img" aria-label="severidade média" className="flex h-5 items-center justify-center">
      <Circle aria-hidden className="size-3 fill-amber-500 text-amber-500" />
    </span>
  )
}

function AttentionRow({ item }: { item: AttentionItem }) {
  return (
    <li>
      <Link
        to={item.to}
        className={cn(
          "group grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-3 gap-y-0.5 px-4 py-3 sm:grid-cols-[1.25rem_minmax(0,1fr)_auto]",
          "outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        )}
      >
        <SeverityMark severity={item.severity} />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-base font-semibold tracking-tight">{item.title}</span>
          <span className="text-xs text-muted-foreground">
            {item.entity} · {item.source} · {item.since}
          </span>
          <span className="text-sm text-foreground/80">
            <span className="text-muted-foreground">dado: </span>
            {item.evidence}
          </span>
        </span>
        <span className="col-start-2 inline-flex items-center gap-1 pt-1 text-xs font-medium text-foreground group-hover:underline sm:col-start-3 sm:self-center sm:pt-0">
          Investigar
          <ArrowRight aria-hidden className="size-3" />
        </span>
      </Link>
    </li>
  )
}

// Bloco mais importante depois dos KPIs (PD-001 · PD-014). Top itens de Intelligence.
// `total` = itens abertos que precisam de ação (mesmo grupo dos itens exibidos).
export function NeedsAttention({ items, total }: { items: AttentionItem[]; total: number }) {
  return (
    <section aria-labelledby="needs-attention" className="flex flex-col gap-2">
      <SectionHeader
        id="needs-attention"
        emphasis
        title="Needs attention"
        meta={
          <span className="tabular-nums" aria-label={`${items.length} de ${total} itens que precisam de ação`}>
            {items.length} / {total}
          </span>
        }
        action={{ label: "Ver todos", to: "/intelligence" }}
      />
      {items.length === 0 ? (
        <p className="px-3 py-4 text-sm text-muted-foreground">Tudo dentro do esperado.</p>
      ) : (
        <ul className="divide-y divide-border/70 overflow-hidden rounded-xl border">
          {items.map((item) => (
            <AttentionRow key={item.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  )
}
