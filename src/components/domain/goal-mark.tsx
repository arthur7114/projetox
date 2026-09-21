import { Check, Circle, Minus, X } from "lucide-react"

import { cn } from "@/lib/utils"
import type { GoalStatus } from "@/lib/goal-status"

// Mesmo vocabulário da linha-resumo de Metas ("no alvo · em risco · fora").
const MARK: Record<GoalStatus, { Icon: typeof Check; label: string; className: string }> = {
  "on-track": { Icon: Check, label: "meta no alvo", className: "size-3.5 text-emerald-600" },
  // amber-600: amber-500 não passa 3:1 sobre papel (WCAG 1.4.11).
  "at-risk": { Icon: Circle, label: "meta em risco", className: "size-2.5 fill-amber-600 text-amber-600" },
  below: { Icon: X, label: "meta fora do alvo", className: "size-3.5 text-destructive" },
}

/**
 * Marca de meta compartilhada (faixas de KPI da Home). Segue o mesmo contrato da `SeverityMark`:
 * a forma muda junto com a cor e há nome acessível — status nunca fica só na cor (WCAG 1.4.1).
 * Sem meta definida também é informação: entra como traço, não como ausência silenciosa.
 */
export function GoalMark({ status, className = "" }: { status?: GoalStatus; className?: string }) {
  const { Icon, label, className: iconClass } = status
    ? MARK[status]
    : { Icon: Minus, label: "sem meta definida", className: "size-3 text-muted-foreground" }
  return (
    <span role="img" aria-label={label} className={cn("inline-flex items-center justify-center", className)}>
      <Icon aria-hidden className={iconClass} />
    </span>
  )
}
