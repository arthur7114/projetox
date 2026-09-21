import { cn } from "@/lib/utils"
import type { EvidenceLayer } from "@/mocks/seed"

const LABEL: Record<EvidenceLayer, string> = {
  dado: "Dado",
  interpretacao: "Interpretação",
  hipotese: "Hipótese",
  recomendacao: "Recomendação",
}

// Uma linha do padrão de evidência (PD-016): rótulo fixo à esquerda, texto à direita.
// A coluna do rótulo é a mesma em toda a aplicação: "Recomendação" mede 97px, e a versão compacta
// antiga (5.5rem = 88px) empurrava o rótulo para dentro do vão. `compact` controla só o corpo.
export function EvidenceLine({ layer, children, strong = false, compact = false }: { layer: EvidenceLayer; children: string; strong?: boolean; compact?: boolean }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3">
      <span className="pt-px text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {LABEL[layer]}
      </span>
      <span className={cn(compact ? "text-[13px] leading-snug" : "text-sm leading-snug", strong ? "font-medium" : "text-foreground/80")}>{children}</span>
    </div>
  )
}
