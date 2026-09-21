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
  "at-risk": "bg-amber-500",
  below: "bg-destructive",
}

export type KpiCellProps = {
  label: string
  value: string
  delta: string
  deltaTone: KpiTone
  goal?: { label: string; status: GoalStatus }
  /** Quando presente, a célula inteira é um link. */
  to?: string
  size?: "md" | "lg"
}

// Célula de KPI compartilhada (Home · Performance): label, valor, Δ e meta como secundários.
export function KpiCell({ label, value, delta, deltaTone, goal, to, size = "lg" }: KpiCellProps) {
  const body = (
    <>
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn("font-heading font-semibold tracking-tight tabular-nums whitespace-nowrap", size === "lg" ? "text-2xl" : "text-xl")}>{value}</span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
        <span className={cn("font-medium", toneClass[deltaTone])}>{delta}</span>
        {goal ? (
          <span className="flex items-center gap-1.5 whitespace-nowrap text-muted-foreground">
            <span aria-hidden className={cn("size-1.5 rounded-full", goalDot[goal.status])} />
            {goal.label}
          </span>
        ) : (
          <span className="text-muted-foreground">sem meta</span>
        )}
      </span>
    </>
  )
  const className = "group -mx-2 flex min-w-0 flex-col gap-1 rounded-lg px-2 py-1.5 outline-none"
  if (to) {
    return (
      <Link to={to} className={cn(className, "hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/40")} aria-label={`${label} ${value}, ${delta}`}>
        {body}
      </Link>
    )
  }
  return <div className={className}>{body}</div>
}
