import { ArrowRight } from "lucide-react"
import { Link } from "react-router"

import { SectionHeader } from "@/features/home/components/section-header"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import type { AttentionItem } from "@/mocks/seed"

/**
 * Lista de itens em atenção com a ação colada no item. Na versão anterior o "Investigar" ficava a
 * mil pixels do que ele investiga, e a lista inteira lia como tabela em vez de urgência.
 */
export function AttentionList({ items, total, title = "Precisa de ação" }: { items: AttentionItem[]; total: number; title?: string }) {
  return (
    <section aria-labelledby="needs-attention" className="flex flex-col gap-2">
      <SectionHeader
        id="needs-attention"
        title={title}
        meta={<span className="tabular-nums">{items.length} de {total}</span>}
        action={{ label: "Ver todos", to: "/intelligence" }}
      />
      {items.length === 0 ? (
        <p className="border-t py-6 text-sm text-muted-foreground">Tudo dentro do esperado.</p>
      ) : (
        <ul className="divide-y divide-border/70 border-t border-b">
          {items.map((i) => (
            <li key={i.id}>
              <Link
                to={i.to}
                className="group grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1 py-3.5 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <SeverityMark severity={i.severity} className="h-5" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-heading text-base font-semibold tracking-tight">{i.title}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:underline">
                      Investigar
                      <ArrowRight aria-hidden className="size-3" />
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {i.entity} · {i.source} · há {i.since}
                  </span>
                  <span className="text-sm text-foreground/80">
                    <span className="text-muted-foreground">dado: </span>
                    {i.evidence}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
