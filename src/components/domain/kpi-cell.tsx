import { Link } from "react-router"

import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { Card, CardContent } from "@/components/ui/card"
import type { GoalStatus } from "@/lib/goal-status"
import { cn } from "@/lib/utils"

export type KpiTone = "good" | "bad" | "neutral"
export type { GoalStatus } from "@/lib/goal-status"

const toneClass: Record<KpiTone, string> = {
  good: "text-emerald-700",
  bad: "text-destructive",
  neutral: "text-muted-foreground",
}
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
 * Célula de KPI compartilhada (Desempenho · E-commerce · detalhes), agora como cartão do painel:
 * rótulo quieto, valor Sora 26px, Δ, e a meta como marca + rótulo de status com o alvo ao lado. Em container estreito o valor cai para 20px para não invadir o cartão vizinho.
 */
export function KpiCell({ label, value, delta, deltaTone, goal, to, goalsTo = "/goals", hideEmptyGoal = false }: KpiCellProps) {
  const statusLabel = goal ? goal.statusLabel ?? fallbackLabel[goal.status] : "sem meta"
  const a11y = `${label} ${value}${delta ? `, ${delta}` : ""}, ${goal ? `${goal.label}, ${statusLabel}` : statusLabel}`
  const body = (
    <CardContent className="@container flex h-full flex-col gap-2">
      <span className="text-sm leading-tight text-muted-foreground">{label}</span>
      <span className="font-heading text-[26px] leading-none font-semibold tracking-tight tabular-nums whitespace-nowrap @max-[11rem]:text-xl">{value}</span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {delta && <span className={cn("font-medium tabular-nums", toneClass[deltaTone])}>{delta}</span>}
        {goal ? (
          <>
            <GoalStatusPill status={goal.status} label={statusLabel} />
            <span className="text-muted-foreground tabular-nums">{goal.label}</span>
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
      <Link to={to} aria-label={a11y} className="group block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted">
        <Card size="sm" className="h-full transition-shadow group-hover:shadow-md">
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
