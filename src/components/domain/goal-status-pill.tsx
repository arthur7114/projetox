import { GoalMark } from "@/components/domain/goal-mark"
import type { GoalStatus } from "@/lib/goal-status"
import { cn } from "@/lib/utils"

const TONE: Record<GoalStatus, string> = {
  "on-track": "text-emerald-700",
  "at-risk": "text-amber-700",
  below: "text-destructive",
}

/** Status da meta: marca (forma) + rótulo de Metas na cor do status. Sem fundo pastel. */
export function GoalStatusPill({ status, label, className }: { status: GoalStatus; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap", TONE[status], className)}>
      <GoalMark status={status} decorative className="size-3.5 [&_svg]:size-3.5" />
      {label}
    </span>
  )
}
