import { AlertTriangle, Circle, Info, Star } from "lucide-react"

import type { Severity } from "@/mocks/intelligence"

// Marca de severidade compartilhada (Home · Feed · Detail · rails): ícone + label acessível, nunca só cor.
export function SeverityMark({ severity, className = "" }: { severity: Severity; className?: string }) {
  if (severity === "high") return <AlertTriangle aria-label="alta" className={`size-4 text-destructive ${className}`} />
  if (severity === "medium") return <Circle aria-label="média" className={`size-3 fill-amber-500 text-amber-500 ${className}`} />
  if (severity === "opportunity") return <Star aria-label="oportunidade" className={`size-4 text-muted-foreground ${className}`} />
  return <Info aria-label="informativo" className={`size-4 text-muted-foreground ${className}`} />
}
