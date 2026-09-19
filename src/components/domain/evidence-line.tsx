import { cn } from "@/lib/utils"
import type { EvidenceLayer } from "@/mocks/seed"

const LABEL: Record<EvidenceLayer, string> = {
  dado: "Dado",
  interpretacao: "Interpretação",
  hipotese: "Hipótese",
  recomendacao: "Recomendação",
}

// Uma linha do padrão de evidência (PD-016): rótulo fixo à esquerda, texto à direita.
// `compact`: coluna de rótulo menor para rails e resumos.
export function EvidenceLine({ layer, children, strong = false, compact = false }: { layer: EvidenceLayer; children: string; strong?: boolean; compact?: boolean }) {
  return (
    <div className={cn("grid gap-x-3", compact ? "grid-cols-[5.5rem_minmax(0,1fr)]" : "grid-cols-[6.5rem_minmax(0,1fr)]")}>
      <span className="pt-px text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {LABEL[layer]}
      </span>
      <span className={cn(compact ? "text-[13px] leading-snug" : "text-sm leading-snug", strong ? "font-medium" : "text-foreground/80")}>{children}</span>
    </div>
  )
}
