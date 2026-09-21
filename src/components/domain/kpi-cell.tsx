import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router"

import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { MetricIcon } from "@/components/domain/metric-icon"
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
const fallbackLabel: Record<GoalStatus, string> = { "on-track": "no alvo", "at-risk": "em risco", below: "fora da meta" }

export type KpiCellProps = {
  /** Id da métrica: escolhe o ícone (revenue · orders · cpl · roas …). */
  id?: string
  label: string
  value: string
  delta: string
  deltaTone: KpiTone
  /** `statusLabel` vem de `goalStatusLabel` (o mesmo vocabulário de Metas). */
  goal?: { label: string; status: GoalStatus; statusLabel?: string }
  /** Quando presente, o cartão inteiro vira link para o módulo. */
  to?: string
  /** KPI sem meta oferece "definir meta" → Goals (contrato 01). `false` esconde o link. */
  goalsTo?: string | false
  /** Sem meta e sem link: não escreve nada (a tela resolve a meta em outro lugar). */
  hideEmptyGoal?: boolean
}

/**
 * Célula de KPI compartilhada (Desempenho · E-commerce · detalhes), agora como cartão do painel:
 * ícone em quadrado Cloud + rótulo, valor Sora 24px, Δ, e a meta como pílula de status com o alvo
 * ao lado. Em container estreito o valor cai para 20px para não invadir o cartão vizinho.
 */
export function KpiCell({ id, label, value, delta, deltaTone, goal, to, goalsTo = "/goals", hideEmptyGoal = false }: KpiCellProps) {
  const statusLabel = goal ? goal.statusLabel ?? fallbackLabel[goal.status] : "sem meta"
  const a11y = `${label} ${value}, ${delta}, ${goal ? `${goal.label}, ${statusLabel}` : statusLabel}`
  const body = (
    <CardContent className="@container flex h-full flex-col gap-2.5">
      <div className="flex items-start justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-muted-foreground">
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
            <MetricIcon id={id ?? ""} className="size-3.5" />
          </span>
          <span className="leading-tight">{label}</span>
        </span>
        {to && <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />}
      </div>
      <span className="font-heading text-2xl leading-none font-semibold tracking-tight tabular-nums whitespace-nowrap @max-[11rem]:text-xl">{value}</span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className={cn("font-medium tabular-nums", toneClass[deltaTone])}>{delta}</span>
        {goal ? (
          <>
            <GoalStatusPill status={goal.status} label={statusLabel} />
            <span className="text-muted-foreground tabular-nums">{goal.label}</span>
          </>
        ) : goalsTo ? (
          <Link to={goalsTo} className="relative z-10 rounded-sm text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            definir meta
          </Link>
        ) : hideEmptyGoal ? null : (
          <span className="text-muted-foreground">sem meta</span>
        )}
      </span>
    </CardContent>
  )
  if (to) {
    return (
      <Link to={to} aria-label={a11y} className="group block h-full rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted">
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
