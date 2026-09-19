import { ArrowRight, Star } from "lucide-react"
import { Link } from "react-router"

import { SectionHeader } from "@/features/home/components/section-header"
import type { Opportunity } from "@/mocks/seed"

export function Opportunities({ items }: { items: Opportunity[] }) {
  return (
    <section aria-labelledby="opportunities" className="flex flex-col gap-2">
      <SectionHeader title="Opportunities" meta={<span className="tabular-nums">{items.length}</span>} />
      <ul className="grid grid-cols-2 gap-x-8">
        {items.map((o) => (
          <li key={o.id}>
            <Link
              to={o.to}
              className="group -mx-3 grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-x-3 rounded-lg px-3 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <Star aria-hidden className="mt-0.5 size-4 text-muted-foreground" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold tracking-tight">{o.title}</span>
                <span className="text-sm text-foreground/80">{o.evidence}</span>
              </span>
              <span className="inline-flex items-center gap-1 self-center text-xs font-medium group-hover:underline">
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
