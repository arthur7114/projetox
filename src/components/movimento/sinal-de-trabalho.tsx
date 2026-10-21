import { Check } from "lucide-react"

import { SYMBOL_BARS } from "@/components/shell/brand-paths"
import { cn } from "@/lib/utils"

/**
 * As barras que sobem do símbolo da marca (PD-159 · PD-163), o único desenho da IA no app (nunca ✨, robô ou cérebro):
 * - `trabalhando`: azul (o "agora"), cada barra sobe e desce em sequência enquanto um passo de verdade anda;
 * - `pronto`: as barras crescem uma vez, em tinta, e param;
 * - `parado`: em névoa e sem movimento, a ilustração do estado vazio (40 px).
 * Decorativo: o texto ao lado diz o estado. Com movimento reduzido, ficam paradas (`globals.css`).
 */
export function BarrasDaMarca({ modo = "trabalhando", className }: { modo?: "trabalhando" | "pronto" | "parado"; className?: string }) {
  return (
    <svg
      viewBox="12 14 76 72"
      aria-hidden
      data-slot="barras-da-marca"
      className={cn(
        "size-4 shrink-0",
        modo === "trabalhando" && "barras-que-sobem fill-primary",
        modo === "pronto" && "barras-subiram fill-foreground",
        modo === "parado" && "fill-brand-slate/50",
        className,
      )}
    >
      {SYMBOL_BARS.map((b) => (
        <rect key={b.x} x={b.x} y={b.y} width={b.w} height={b.h} rx={b.w / 2} />
      ))}
    </svg>
  )
}

/**
 * A IA trabalhando (direção visual › 3.10): as barras que sobem e a fase em andamento com um brilho que passa
 * ("Lendo 38 anúncios da Meta Ads…", "Comparando com setembro…"). Pronta, vira ✓ e o tempo ("Pronto em 6s"). Nada de
 * spinner. `role="status"` para o leitor de tela ouvir a fase nova.
 */
export function SinalDeTrabalho({ fase, pronto, className }: { fase: string; pronto?: string | null; className?: string }) {
  return (
    <p role="status" aria-live="polite" data-slot="sinal-de-trabalho" className={cn("flex min-w-0 items-center gap-2 text-[13px]/[18px]", className)}>
      {pronto ? (
        <>
          <Check aria-hidden className="size-4 shrink-0 text-good" />
          <span className="truncate text-muted-foreground">{pronto}</span>
        </>
      ) : (
        <>
          <BarrasDaMarca />
          <span className="fase-com-brilho truncate">{fase}</span>
        </>
      )}
    </p>
  )
}
