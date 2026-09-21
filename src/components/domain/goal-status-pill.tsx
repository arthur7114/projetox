import { GoalMark } from "@/components/domain/goal-mark"
import { Badge } from "@/components/ui/badge"
import type { GoalStatus } from "@/lib/goal-status"
import { cn } from "@/lib/utils"

const PILL: Record<GoalStatus, string> = {
  "on-track": "bg-emerald-600/10 text-emerald-700",
  "at-risk": "bg-amber-600/10 text-amber-700",
  below: "bg-destructive/10 text-destructive",
}

/** Pílula de status da meta: fundo a 10% + marca + o rótulo que Metas usa. Nunca só cor. */
export function GoalStatusPill({ status, label, className }: { status: GoalStatus; label: string; className?: string }) {
  return (
    <Badge className={cn("gap-1.5 border-0", PILL[status], className)}>
      <GoalMark status={status} className="size-3 [&_svg]:size-3" />
      {label}
    </Badge>
  )
}
