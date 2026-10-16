import { AlertTriangle, Circle, Info, Star } from "lucide-react"

import { cn } from "@/lib/utils"

/** As severidades dos achados (as do banco · `Achado.severidade`). */
export type Severity = "high" | "medium" | "info" | "opportunity"

const MARK: Record<Severity, { Icon: typeof AlertTriangle; label: string; className: string }> = {
  high: { Icon: AlertTriangle, label: "severidade alta", className: "size-4 text-destructive" },
  // amber-600: amber-500 não passa 3:1 sobre papel (WCAG 1.4.11).
  medium: { Icon: Circle, label: "severidade média", className: "size-3 fill-amber-600 text-amber-600" },
  opportunity: { Icon: Star, label: "oportunidade", className: "size-4 text-muted-foreground" },
  info: { Icon: Info, label: "para saber", className: "size-4 text-muted-foreground" },
}

// Marca de severidade compartilhada (Home · Feed · Detail · rails): ícone + label acessível, nunca só cor.
// `role="img"` no wrapper: um <svg aria-label> sozinho não é exposto como imagem em todos os leitores.
export function SeverityMark({ severity, className = "" }: { severity: Severity; className?: string }) {
  const { Icon, label, className: iconClass } = MARK[severity]
  return (
    <span role="img" aria-label={label} className={cn("inline-flex items-center justify-center", className)}>
      <Icon aria-hidden className={iconClass} />
    </span>
  )
}
