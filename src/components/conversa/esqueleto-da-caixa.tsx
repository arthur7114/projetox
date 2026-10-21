import { ArrowUp } from "lucide-react"

import { cn } from "@/lib/utils"

/** A sugestão com inicial maiúscula, como a caixa pronta mostra. */
const inicial = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * A caixa de conversa enquanto o código dela chega (ela carrega sob demanda: AI Elements fica fora do bundle das telas ·
 * CLAUDE.md › IA e conversa). A mesma geometria e a mesma superfície da caixa pronta (papel, hairline, sombra de nível 2,
 * raio 11,2 px), com o texto de ajuda e as sugestões no lugar, para a troca não pular nem mostrar um bloco cinza no lugar
 * da conversa (direção visual › 3.10: o esqueleto tem a forma final). Decorativa: a caixa de verdade chega em seguida.
 */
export function EsqueletoDaCaixa({ placeholder, grande = false, sugestoes = [], rodape, className }: { placeholder: string; grande?: boolean; sugestoes?: string[]; rodape?: string; className?: string }) {
  return (
    <div aria-hidden data-slot="esqueleto-da-caixa" className={cn("pointer-events-none flex flex-col gap-2 select-none", className)}>
      <div className="flex flex-col rounded-[11.2px] border border-border bg-background shadow-[var(--shadow-2)]">
        <p className={cn("truncate px-3 pt-2 pb-2.5 text-muted-foreground", grande ? "min-h-16 text-[15px]" : "min-h-10 text-sm")}>{placeholder}</p>
        <div className="flex items-center justify-end px-1.5 py-1.5">
          <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
            <ArrowUp className="size-4" />
          </span>
        </div>
      </div>
      {sugestoes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sugestoes.slice(0, 4).map((s) => (
            <span key={s} className="inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-[13px] shadow-xs">
              {inicial(s)}
            </span>
          ))}
        </div>
      )}
      {rodape && <div className="text-center text-[11px] text-muted-foreground">{rodape}</div>}
    </div>
  )
}
