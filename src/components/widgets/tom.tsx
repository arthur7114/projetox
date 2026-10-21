import { ArrowDown, ArrowUp, Check, Circle, Minus, X } from "lucide-react"

import type { Tom } from "@shared/widgets/esquema"
import { TOM_MARCA, TOM_SUAVE, TOM_TEXTO, TOM_TEXTO_NO_FUNDO } from "@/components/widgets/estilo"
import { cn } from "@/lib/utils"

// O tom do dado em forma (PD-162 · Goal Mark): ✓ bom, ● atenção, ✕ ruim, − sem conclusão. A forma muda junto com a cor
// e a palavra acompanha: status nunca fica só na cor (WCAG 1.4.1). Azul nunca é tom.

const FORMA = { bom: Check, atencao: Circle, ruim: X, neutro: Minus } as const

/** A marca do tom. Decorativa: a palavra ao lado diz o tom. */
export function MarcaDoTom({ tom, className }: { tom: Tom; className?: string }) {
  const Icone = FORMA[tom]
  return <Icone aria-hidden strokeWidth={2.5} className={cn("shrink-0", tom === "atencao" ? "size-2 fill-current" : "size-3", TOM_MARCA[tom], className)} />
}

/**
 * O selo de um criativo, insight ou célula (regras do William · direção visual › 3.5): tag de 5,2px sobre o papel, a
 * marca e a palavra no tom. Sobre a miniatura, o papel a 95% para a imagem não apagar o texto.
 */
export function Selo({ tom, texto }: { tom: Tom; texto: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md bg-background/95 px-1.5 py-0.5 text-[11px]/[14px] font-medium shadow-xs ring-1 ring-foreground/5", TOM_TEXTO[tom])}>
      <MarcaDoTom tom={tom} className={tom === "atencao" ? "size-1.5" : "size-2.5"} />
      {texto}
    </span>
  )
}

/**
 * A variação do período como tag (direção visual › 3.3): fundo suave do tom, a seta pelo sentido do número e o texto no
 * tom, que vem do "melhor" da métrica (CPA que sobe é ruim), nunca do sinal. A comparação vai ao lado, em meta.
 */
export function TagDeVariacao({ texto, tom, comparacao, className }: { texto: string; tom: Tom; comparacao?: string; className?: string }) {
  const desce = /^[−-]/.test(texto)
  const sobe = /^\+/.test(texto)
  const Seta = desce ? ArrowDown : sobe ? ArrowUp : null
  return (
    <span className={cn("inline-flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs/4", className)}>
      <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1 py-px font-medium whitespace-nowrap tabular-nums", TOM_SUAVE[tom], TOM_TEXTO_NO_FUNDO[tom])}>
        {Seta && <Seta aria-hidden strokeWidth={2.5} className="size-3" />}
        {texto.replace(/^[+−-]/, "")}
        <span className="sr-only">{desce ? " para baixo" : sobe ? " para cima" : ""}</span>
      </span>
      {/* `data-slot`: numa grade de números que dizem a mesma comparação, a tela a esconde da vista e a diz uma vez. */}
      {comparacao?.trim() && (
        <span className="text-muted-foreground" data-slot="comparacao">
          {comparacao}
        </span>
      )}
    </span>
  )
}
