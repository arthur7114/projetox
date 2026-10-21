import { m } from "motion/react"

import { MOLA } from "@/components/movimento/tokens"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Abas sublinhadas com o sublinhado que desliza (direção visual › 3.8 e 4, receita 6): o mesmo desenho das abas da
// sub-nav (texto quieto, ativa em tinta, sublinhado de 2px colado na hairline), com o sublinhado num `layoutId` que
// corre de uma aba à outra na mola de 0,25 s, sem quique. Peso único (500) para a aba não mudar de largura ao ativar.
// Com movimento reduzido, o `MotionConfig` da raiz tira o deslizar e o sublinhado só troca de lugar.

export type Aba<T extends string> = { id: T; nome: string; contagem?: number }

export function AbasQueDeslizam<T extends string>({
  rotulo,
  grupo,
  abas,
  valor,
  aoEscolher,
  className,
}: {
  /** Nome acessível da faixa ("Categoria"). */
  rotulo: string
  /** Distingue o `layoutId` de outra faixa na mesma tela. */
  grupo: string
  abas: Aba<T>[]
  valor: T
  aoEscolher: (id: T) => void
  className?: string
}) {
  return (
    // Uma linha só; abaixo de `sm` a faixa rola na horizontal, com esmaecimento na borda.
    <nav
      aria-label={rotulo}
      className={cn(
        "flex max-w-full snap-x items-end gap-x-5 overflow-x-auto border-b border-border text-sm [scrollbar-width:none] max-sm:pr-8 max-sm:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]",
        className
      )}
    >
      {abas.map((a) => {
        const ativa = a.id === valor
        return (
          <button
            key={a.id}
            type="button"
            onClick={() => aoEscolher(a.id)}
            aria-pressed={ativa}
            className={cn(
              "relative inline-flex shrink-0 snap-start items-center gap-1.5 rounded-sm px-0.5 pb-2.5 font-medium whitespace-nowrap outline-none transition-colors duration-(--dur-2) focus-visible:ring-2 focus-visible:ring-ring",
              ativa ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {a.nome}
            {a.contagem !== undefined && <span className={cn(TIPO.rotulo, "text-muted-foreground tabular-nums")}>{a.contagem}</span>}
            {ativa && <m.span aria-hidden layoutId={`aba-${grupo}`} transition={MOLA} className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground" />}
          </button>
        )
      })}
    </nav>
  )
}
