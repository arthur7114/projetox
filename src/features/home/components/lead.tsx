import { ArrowRight } from "lucide-react"
import { Link } from "react-router"

import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { cn } from "@/lib/utils"
import type { AttentionItem } from "@/mocks/seed"
import { period } from "@/mocks/seed"

/**
 * Bloco líder da Home. Substitui o h1 "Início", que era a maior coisa da tela e não informava nada
 * que a barra lateral já não dissesse. O que lidera passa a ser a decisão do dia, e a frase de
 * abertura cita o item mais grave em vez de parafrasear os números que vêm logo abaixo.
 */
export function Lead({ total, top, tone = "paper" }: { total: number; top?: AttentionItem; tone?: "paper" | "navy" }) {
  const navy = tone === "navy"
  return (
    <section
      aria-labelledby="lead"
      className={cn(
        "flex flex-col gap-3 rounded-xl px-5 py-5 sm:px-6 sm:py-6",
        navy ? "bg-sidebar text-sidebar-foreground" : "bg-muted/50"
      )}
    >
      <span className={cn("text-[11px] font-medium tracking-wider uppercase", navy ? "text-sidebar-foreground/70" : "text-muted-foreground")}>
        {period.label} · dados até {period.dataUntil}
      </span>

      <h1 id="lead" className={cn("font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl", navy && "text-white")}>
        {total === 0 ? "Nada precisa de ação hoje." : `${total} ${total === 1 ? "ponto precisa" : "pontos precisam"} de ação.`}
      </h1>

      {top && (
        <div className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-2 border-t pt-3", navy ? "border-white/15" : "border-border")}>
          <span className="flex items-baseline gap-2">
            <SeverityMark severity={top.severity} className="translate-y-0.5" />
            <span className={cn("text-sm font-medium", navy && "text-white")}>{top.title}</span>
          </span>
          <span className={cn("text-sm", navy ? "text-sidebar-foreground/80" : "text-muted-foreground")}>
            {top.entity} · {top.source} · há {top.since} · {top.evidence}
          </span>
          <Link
            to={top.to}
            className={cn(
              "ml-auto inline-flex min-h-8 items-center gap-1 rounded-full px-3 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              navy ? "bg-white text-sidebar hover:bg-white/90" : "bg-primary text-primary-foreground hover:bg-primary/90"
            )}
          >
            Investigar
            <ArrowRight aria-hidden className="size-3" />
          </Link>
        </div>
      )}
    </section>
  )
}
