import { cn } from "@/lib/utils"
import type { GoalStatus } from "@/lib/goal-status"

const STROKE: Record<GoalStatus, string> = {
  "on-track": "stroke-emerald-600",
  "at-risk": "stroke-amber-600",
  below: "stroke-destructive",
}

/**
 * Anel de progresso da meta. Uma leitura só: quanto do alvo já foi atingido. A cor segue o status
 * (mesma regra das marcas), o número fica no centro e o nome acessível diz tudo por extenso —
 * o anel sozinho nunca é a única forma de saber.
 */
export function GoalRing({ progress, status, label, className }: { progress: number; status: GoalStatus; label: string; className?: string }) {
  const r = 20
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(progress, 100))
  return (
    <span role="img" aria-label={label} className={cn("relative inline-flex size-14 shrink-0 items-center justify-center", className)}>
      <svg viewBox="0 0 48 48" className="size-full -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={r} fill="none" className="stroke-border" strokeWidth="4" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          className={STROKE[status]}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * p) / 100}
        />
      </svg>
      <span aria-hidden className="absolute text-[11px] font-semibold tabular-nums">
        {progress}%
      </span>
    </span>
  )
}
