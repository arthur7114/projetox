import { ArrowRight, Star } from "lucide-react"
import { Link } from "react-router"

import { SectionHeader } from "@/features/home/components/section-header"
import type { Opportunity } from "@/mocks/seed"

// Fecho otimista da Home: top 2 oportunidades de Intelligence, mesma gramática dos itens em atenção.
export function Opportunities({ items }: { items: Opportunity[] }) {
  return (
    // Container query: dentro de uma coluna estreita a lista empilha em vez de partir cada item
    // em cinco linhas de duas palavras (critique visual da Home · 2026-09-21).
    <section aria-labelledby="opportunities" className="@container flex flex-col gap-2">
      <SectionHeader id="opportunities" title="Oportunidades" meta={<span className="tabular-nums">{items.length}</span>} />
      <ul className="grid grid-cols-1 gap-x-8 @2xl:grid-cols-2">
        {items.map((o) => (
          <li key={o.id}>
            <Link
              to={o.to}
              className="group -mx-3 grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-3 rounded-lg px-3 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[1.25rem_minmax(0,1fr)_auto]"
            >
              <Star aria-hidden className="mt-0.5 size-4 text-muted-foreground" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold tracking-tight">{o.title}</span>
                <span className="text-sm text-foreground/80">
                  <span className="text-muted-foreground">dado: </span>
                  {o.evidence}
                </span>
              </span>
              <span className="col-start-2 inline-flex items-center gap-1 pt-1 text-xs font-medium group-hover:underline sm:col-start-3 sm:self-center sm:pt-0">
                {o.actionLabel}
                <ArrowRight aria-hidden className="size-3" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
