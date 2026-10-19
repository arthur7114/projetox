import { Link } from "react-router"

import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { Card, CardContent } from "@/components/ui/card"
import type { Delta, LeituraDaMeta } from "@/lib/conta/metricas"
import { cn } from "@/lib/utils"

const TOM = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const

/**
 * Cartão de métrica da empresa real (fase 3 · PD-083), no desenho do Início e da faixa do Desempenho dos exemplos:
 * rótulo, número, Δ contra a comparação do topo e a meta lida pelo ritmo (PD-047 · PD-054), ou "Definir meta". Com
 * `para`, o cartão inteiro leva à tela de origem do número (o Desempenho aberto na métrica).
 */
export function MetricaCard({
  rotulo,
  valor,
  delta,
  comparacao,
  semBase,
  meta,
  definirMeta,
  para,
  className,
}: {
  rotulo: string
  valor: string
  delta?: Delta | null
  /** O rótulo da comparação ("vs período anterior"); sem ele, nenhum Δ. */
  comparacao?: string | null
  /** Por que não há Δ ("sem resultado no período anterior"): a comparação não some em silêncio. */
  semBase?: string | null
  meta?: LeituraDaMeta | null
  /** Endereço de Metas para definir a meta desta métrica. */
  definirMeta?: string | null
  /** Para onde o cartão leva: o link cobre o cartão; "Definir meta" fica por cima dele. */
  para?: string | null
  className?: string
}) {
  return (
    <Card size="sm" className={cn("h-full", para && "relative transition-colors hover:bg-muted/40", className)}>
      <CardContent className="@container flex h-full flex-col gap-3">
        {para ? (
          <Link
            to={para}
            aria-label={`${rotulo}: ${valor}. Abrir no Desempenho`}
            className="w-fit text-sm text-muted-foreground outline-none after:absolute after:inset-0 after:rounded-[inherit] hover:text-foreground focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            {rotulo}
          </Link>
        ) : (
          <span className="text-sm text-muted-foreground">{rotulo}</span>
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="font-display text-[28px] leading-none font-semibold whitespace-nowrap tabular-nums @max-xs:text-2xl @max-[15rem]:text-xl">{valor}</span>
          {comparacao && delta && (
            <span className="flex flex-wrap items-baseline gap-x-2 text-xs">
              <span className={cn("font-medium tabular-nums", TOM[delta.tom])}>{delta.texto}</span>
              <span className="text-muted-foreground">{comparacao}</span>
            </span>
          )}
          {comparacao && !delta && semBase && <span className="text-xs text-muted-foreground">{semBase}</span>}
          {meta ? (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <GoalStatusPill status={meta.status} label={meta.rotulo} />
              <span className="text-muted-foreground tabular-nums">
                <span className="whitespace-nowrap">{meta.leitura}</span> · <span className="whitespace-nowrap">{meta.alvo}</span>
              </span>
            </span>
          ) : definirMeta ? (
            <span className="relative z-10 w-fit text-xs">
              <Link to={definirMeta} className="font-medium text-link underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                Definir meta
              </Link>
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
