import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router"

import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { Card, CardContent } from "@/components/ui/card"
import { TOM_DO_DELTA } from "@/components/widgets/estilo"
import { TagDeVariacao } from "@/components/widgets/tom"
import type { Delta, LeituraDaMeta } from "@/lib/conta/metricas"
import { cn } from "@/lib/utils"

/**
 * Cartão de métrica da empresa real (fase 3 · PD-083), no desenho da direção visual (› 3.3 · PD-162): rótulo 13/500 em
 * meta, o número em Poppins 28 que rola na entrada e ao trocar o período (centavos menores), o Δ em tag de tom contra a
 * comparação do topo e a meta lida pelo ritmo (PD-047 · PD-054), ou "Definir meta". Com `para`, o cartão inteiro leva à
 * tela de origem do número: no hover sobe 2px com a sombra de nível 2 e mostra a seta.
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
    <Card
      size="sm"
      className={cn(
        "group/metrica h-full",
        para && "relative transition-[box-shadow,transform] duration-(--dur-2) ease-out hover:shadow-e2 motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.99]",
        className,
      )}
    >
      <CardContent className="@container flex h-full flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          {para ? (
            <Link
              to={para}
              aria-label={`${rotulo}: ${valor}. Abrir no Desempenho`}
              className="w-fit text-[13px]/[18px] font-medium text-muted-foreground outline-none after:absolute after:inset-0 after:rounded-[inherit] group-hover/metrica:text-foreground focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {rotulo}
            </Link>
          ) : (
            <span className="text-[13px]/[18px] font-medium text-muted-foreground">{rotulo}</span>
          )}
          {para && <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-(--dur-2) group-hover/metrica:opacity-100" />}
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <span className="font-display text-[28px]/8 font-semibold @max-xs:text-2xl/7 @max-[15rem]:text-xl/6">
            <NumeroQueRola valor={valor} decimaisMenores={valor.startsWith("R$")} />
          </span>
          {comparacao && delta && <TagDeVariacao texto={delta.texto} tom={TOM_DO_DELTA[delta.tom]} comparacao={comparacao} />}
          {comparacao && !delta && semBase && <span className="text-xs text-muted-foreground">{semBase}</span>}
          {meta ? (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <GoalStatusPill status={meta.status} label={meta.rotulo} />
              <span className="text-ink-2 tabular-nums">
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
