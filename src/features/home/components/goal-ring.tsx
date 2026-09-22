import { GoalMark } from "@/components/domain/goal-mark"
import { cn } from "@/lib/utils"
import type { GoalStatus } from "@/lib/goal-status"

const STROKE: Record<GoalStatus, string> = {
  "on-track": "stroke-emerald-600",
  "at-risk": "stroke-amber-600",
  below: "stroke-destructive",
}

/**
 * Anel da meta. O arco é a proporção do alvo já percorrida; no centro fica a marca do status
 * (forma + cor), não um número — o "%" no centro significava coisas opostas em custo e em
 * resultado (critique 2026-09-22). A distância ao alvo, com sinal e unidade, vai no texto ao lado
 * e no nome acessível.
 */
export function GoalRing({ progress, status, label, className }: { progress: number; status: GoalStatus; label: string; className?: string }) {
  const r = 20
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(progress, 100))
  return (
    <span role="img" aria-label={label} className={cn("relative inline-flex size-14 shrink-0 items-center justify-center", className)}>
      <svg viewBox="0 0 48 48" className="size-full -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={r} fill="none" className="stroke-border" strokeWidth="4" />
        <circle cx="24" cy="24" r={r} fill="none" className={STROKE[status]} strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * p) / 100} />
      </svg>
      <GoalMark status={status} className="absolute [&_svg]:size-5" />
    </span>
  )
}
