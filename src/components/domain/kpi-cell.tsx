import { Link } from "react-router"

import { cn } from "@/lib/utils"

export type KpiTone = "good" | "bad" | "neutral"
export type GoalStatus = "on-track" | "at-risk" | "below"

const toneClass: Record<KpiTone, string> = {
  good: "text-emerald-700 dark:text-emerald-400",
  bad: "text-destructive",
  neutral: "text-muted-foreground",
}
const goalDot: Record<GoalStatus, string> = {
  "on-track": "bg-emerald-600",
  "at-risk": "bg-amber-600",
  below: "bg-destructive",
}
const goalText: Record<GoalStatus, string> = {
  "on-track": "na meta",
  "at-risk": "em risco",
  below: "abaixo da meta",
}

export type KpiCellProps = {
  label: string
  value: string
  delta: string
  deltaTone: KpiTone
  goal?: { label: string; status: GoalStatus }
  /** Quando presente, label + valor + Δ viram link (stretched) para o módulo. */
  to?: string
  /** KPI sem meta oferece "definir meta" → Goals (contrato 01). `false` esconde o link. */
  goalsTo?: string | false
  /** Sem meta e sem link: não escreve nada (a tela resolve a meta em outro lugar). */
  hideEmptyGoal?: boolean
  size?: "md" | "lg"
}

// Célula de KPI compartilhada (Home · Performance): label, valor, Δ e meta como secundários.
// Em container estreito (@max-md) o valor cai para 20px para não sobrepor a célula vizinha.
export function KpiCell({ label, value, delta, deltaTone, goal, to, goalsTo = "/goals", hideEmptyGoal = false, size = "lg" }: KpiCellProps) {
  const goalStatus = goal ? goalText[goal.status] : "sem meta"
  const a11y = `${label} ${value}, ${delta}, ${goal ? `${goal.label}, ${goalStatus}` : goalStatus}`
  const main = (
    <>
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn("font-heading font-semibold tracking-tight tabular-nums whitespace-nowrap", size === "lg" ? "text-2xl @max-md:text-xl" : "text-xl")}>{value}</span>
    </>
  )
  const meta = goal ? (
    <span className="flex items-center gap-1.5 whitespace-nowrap text-muted-foreground" title={goalStatus}>
      <span aria-hidden className={cn("size-1.5 rounded-full", goalDot[goal.status])} />
      {goal.label}
      <span className="sr-only"> ({goalStatus})</span>
    </span>
  ) : goalsTo ? (
    <Link to={goalsTo} className="relative z-10 rounded-sm text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
      definir meta
    </Link>
  ) : hideEmptyGoal ? null : (
    <span className="text-muted-foreground">sem meta</span>
  )
  const deltaRow = (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
      <span className={cn("font-medium", toneClass[deltaTone])}>{delta}</span>
      {meta}
    </span>
  )
  const className = "group relative -mx-2 flex min-w-0 flex-col gap-1 rounded-lg px-2 py-1.5"
  if (to) {
    return (
      <div className={cn(className, "hover:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring")}>
        <Link to={to} aria-label={a11y} className="flex min-w-0 flex-col gap-1 outline-none after:absolute after:inset-0 after:rounded-lg after:content-['']">
          {main}
        </Link>
        {deltaRow}
      </div>
    )
  }
  return (
    <div className={className} aria-label={a11y}>
      {main}
      {deltaRow}
    </div>
  )
}
