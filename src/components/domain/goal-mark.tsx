import { Check, Circle, Minus, X } from "lucide-react"

import { cn } from "@/lib/utils"
import type { GoalStatus } from "@/lib/goal-status"

// Nome acessível de reserva; quem mostra o rótulo de Metas ao lado (`goalStatusLabel`) passa `label`
// ou `decorative`, para o leitor de tela ouvir as mesmas palavras que aparecem na tela.
const MARK: Record<GoalStatus, { Icon: typeof Check; label: string; className: string }> = {
  "on-track": { Icon: Check, label: "no alvo", className: "size-3.5 text-good-mark" },
  // A marca de atenção (PD-162): o amber-500 não passava 3:1 sobre papel (WCAG 1.4.11).
  "at-risk": { Icon: Circle, label: "quase no alvo", className: "size-2.5 fill-warn-mark text-warn-mark" },
  below: { Icon: X, label: "abaixo da meta", className: "size-3.5 text-bad-mark" },
}

/**
 * Marca de meta compartilhada (faixas de KPI da Home). Segue o mesmo contrato da `SeverityMark`:
 * a forma muda junto com a cor e há nome acessível — status nunca fica só na cor (WCAG 1.4.1).
 * Sem meta definida também é informação: entra como traço, não como ausência silenciosa.
 */
export function GoalMark({ status, label: labelProp, decorative = false, className = "" }: { status?: GoalStatus; label?: string; decorative?: boolean; className?: string }) {
  const { Icon, label, className: iconClass } = status
    ? MARK[status]
    : { Icon: Minus, label: "sem meta", className: "size-3 text-muted-foreground" }
  if (decorative)
    return (
      <span aria-hidden className={cn("inline-flex items-center justify-center", className)}>
        <Icon className={iconClass} />
      </span>
    )
  return (
    <span role="img" aria-label={labelProp ?? label} className={cn("inline-flex items-center justify-center", className)}>
      <Icon aria-hidden className={iconClass} />
    </span>
  )
}
