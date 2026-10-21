import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router"

import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { Card, CardContent } from "@/components/ui/card"
import { TOM_DO_DELTA } from "@/components/widgets/estilo"
import { TagDeVariacao } from "@/components/widgets/tom"
import type { GoalStatus } from "@/lib/goal-status"

export type KpiTone = "good" | "bad" | "neutral"
export type { GoalStatus } from "@/lib/goal-status"

const fallbackLabel: Record<GoalStatus, string> = { "on-track": "no alvo", "at-risk": "quase no alvo", below: "abaixo da meta" }

export type KpiCellProps = {
  label: string
  value: string
  delta: string
  deltaTone: KpiTone
  /** `statusLabel` vem de `goalStatusLabel` (o mesmo vocabulário de Metas). */
  goal?: { label: string; status: GoalStatus; statusLabel?: string }
  /** Quando presente, o cartão inteiro vira link para o módulo. */
  to?: string
  /** KPI sem meta oferece "Definir meta" → Metas (contrato 01). `false` esconde o link. */
  goalsTo?: string | false
  /** Sem meta e sem link: não escreve nada (a tela resolve a meta em outro lugar). */
  hideEmptyGoal?: boolean
}

/**
 * Célula de KPI compartilhada (Desempenho · E-commerce · detalhes), na faixa da direção visual (› 3.3 · PD-162): rótulo
 * 13/500 em meta, valor Poppins 24 que rola (20 em container estreito), Δ em tag de tom e a meta como marca + rótulo de
 * status com o alvo ao lado. Com `to`, o cartão inteiro é link: sobe 2px com a sombra de nível 2 e mostra a seta.
 */
export function KpiCell({ label, value, delta, deltaTone, goal, to, goalsTo = "/goals", hideEmptyGoal = false }: KpiCellProps) {
  const statusLabel = goal ? goal.statusLabel ?? fallbackLabel[goal.status] : "sem meta"
  const a11y = `${label} ${value}${delta ? `, ${delta}` : ""}, ${goal ? `${goal.label}, ${statusLabel}` : statusLabel}`
  const body = (
    <CardContent className="@container flex h-full flex-col gap-2">
      <span className="flex items-start justify-between gap-2">
        <span className="text-[13px]/[18px] font-medium text-muted-foreground">{label}</span>
        {to && <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-(--dur-2) group-hover:opacity-100" />}
      </span>
      <span className="font-display text-2xl/7 font-semibold @max-[11rem]:text-xl/6">
        <NumeroQueRola valor={value} decimaisMenores={value.startsWith("R$")} />
      </span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {delta && <TagDeVariacao texto={delta} tom={TOM_DO_DELTA[deltaTone]} />}
        {goal ? (
          <>
            <GoalStatusPill status={goal.status} label={statusLabel} />
            <span className="text-ink-2 tabular-nums">{goal.label}</span>
          </>
        ) : hideEmptyGoal ? null : goalsTo ? (
          // `hideEmptyGoal` vem primeiro: a faixa com nota ("Sem metas próprias desta campanha") repetia
          // "definir" em cada cartão e mais uma vez na nota.
          <Link to={goalsTo} className="relative z-10 rounded-sm text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Definir meta
          </Link>
        ) : (
          <span className="text-muted-foreground">sem meta</span>
        )}
      </span>
    </CardContent>
  )
  if (to) {
    return (
      <Link to={to} aria-label={a11y} className="group block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas">
        <Card size="sm" className="h-full transition-[box-shadow,transform] duration-(--dur-2) ease-out group-hover:shadow-e2 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-active:scale-[0.99]">
          {body}
        </Card>
      </Link>
    )
  }
  return (
    <Card size="sm" className="h-full" aria-label={a11y}>
      {body}
    </Card>
  )
}
