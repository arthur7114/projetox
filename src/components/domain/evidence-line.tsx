import { cn } from "@/lib/utils"

/** As camadas do padrão de evidência (PD-016). */
export type EvidenceLayer = "dado" | "interpretacao" | "hipotese" | "recomendacao"

const LABEL: Record<EvidenceLayer, string> = {
  dado: "Dado",
  interpretacao: "Interpretação",
  hipotese: "Hipótese",
  recomendacao: "Recomendação",
}

// Uma linha do padrão de evidência (PD-016). Bloco de largura cheia (detalhe do achado, resultado do
// agente): rótulo fixo à esquerda, texto à direita, a mesma coluna em toda a aplicação. Espaço compacto
// (Início, painéis laterais, Perguntar à IA): prefixo na linha ("dado: …"), como a PD-016 pede — a grade
// de 6,5rem espremia o texto numa coluna de ~190px e punha 11 rótulos em caixa alta num só cartão.
export function EvidenceLine({ layer, children, strong = false, compact = false }: { layer: EvidenceLayer; children: string; strong?: boolean; compact?: boolean }) {
  if (compact) {
    return (
      <p className={cn("text-[13px] leading-snug", strong ? "font-medium" : "text-foreground/80")}>
        <span className="font-medium text-muted-foreground">{LABEL[layer].toLowerCase()}:</span> {children}
      </p>
    )
  }
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3">
      <span className="pt-px text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {LABEL[layer]}
      </span>
      <span className={cn("text-sm leading-snug", strong ? "font-medium" : "text-foreground/80")}>{children}</span>
    </div>
  )
}
