import { GoalMark } from "@/components/domain/goal-mark"
import { cn } from "@/lib/utils"
import type { GoalStatus } from "@/lib/goal-status"

const STROKE: Record<GoalStatus, string> = {
  "on-track": "stroke-emerald-600",
  "at-risk": "stroke-amber-600",
  below: "stroke-destructive",
}
// A volta do que passou do alvo: o mesmo tom do status, mais escuro, por cima da primeira.
const EXCESS: Record<GoalStatus, string> = {
  "on-track": "stroke-emerald-800",
  "at-risk": "stroke-amber-800",
  below: "stroke-red-800",
}

const R = 20
const C = 2 * Math.PI * R

/**
 * Anel da meta (Q34 B): o arco é valor ÷ alvo em toda métrica, na mesma direção. Começa no topo e corre no sentido
 * horário; a volta completa é o alvo e termina no traço fino do topo. Acima do alvo o anel fica cheio e o excedente
 * vira uma segunda volta mais escura por cima (até +100%): um CPA 11% acima do teto e um ROAS 7,5% acima da meta
 * têm o mesmo desenho, e a cor do status diz qual é bom. Antes o arco enchia pelo "progresso" (alvo ÷ valor em
 * custo) e as duas leituras corriam em sentidos opostos. Nas cumulativas quem chama passa a projeção do mês ÷ alvo.
 * No centro fica a marca do status, nunca um "%"; a distância ou a projeção vão no texto ao lado e no nome acessível.
 */
export function GoalRing({ ratio, status, label, className }: { ratio: number; status: GoalStatus; label: string; className?: string }) {
  const volta = Math.max(0, Math.min(ratio, 1))
  const excesso = Math.max(0, Math.min(ratio - 1, 1))
  return (
    <span role="img" aria-label={label} className={cn("relative inline-flex size-11 shrink-0 items-center justify-center", className)}>
      {/* −90°: o traço começa às 12h. Pontas retas para o arco terminar onde o valor está, sem invadir o traço do alvo. */}
      <svg viewBox="0 0 48 48" className="size-full -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={R} fill="none" className="stroke-border" strokeWidth="3" />
        {volta > 0 && <circle cx="24" cy="24" r={R} fill="none" className={STROKE[status]} strokeWidth="3" strokeDasharray={`${C * volta} ${C}`} />}
        {excesso > 0 && <circle cx="24" cy="24" r={R} fill="none" className={EXCESS[status]} strokeWidth="3" strokeDasharray={`${C * excesso} ${C}`} />}
        <line x1={24 + R - 3.5} y1="24" x2={24 + R + 3.5} y2="24" className="stroke-foreground/70" strokeWidth="1.5" />
      </svg>
      <GoalMark status={status} className="absolute [&_svg]:size-3.5" />
    </span>
  )
}
