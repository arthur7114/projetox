import {
  SYMBOL_BARS,
  SYMBOL_RADIUS,
  WORDMARK_BARS,
  WORDMARK_TEXT,
  WORDMARK_TEXT_TRANSFORM,
  WORDMARK_VIEWBOX,
} from "@/components/shell/brand-paths"
import { cn } from "@/lib/utils"

// Marca real: Reven (PD-230 · brand.md). O logotipo é "Reven" + três barras que sobem; o símbolo são as
// mesmas barras num quadrado. Vetores copiados dos arquivos entregues pelo usuário (`brand-paths.ts`):
// nada de raster, nada de fonte parecida.

/**
 * Símbolo. `onLight` = quadrado preto com as barras brancas (o favicon). `onNavy` (sidebar) = o quadrado em
 * branco a 10%: preto sobre o oceano sumiria e o rail de ícones ficaria só com as barras soltas.
 */
export function BrandSymbol({ className, tone = "onLight" }: { className?: string; tone?: "onNavy" | "onLight" }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn("size-7 shrink-0", className)}>
      <rect width="100" height="100" rx={SYMBOL_RADIUS} className={tone === "onNavy" ? "fill-white/10" : "fill-brand-black"} />
      <g className="fill-white">
        {SYMBOL_BARS.map((b) => (
          <rect key={b.x} x={b.x} y={b.y} width={b.w} height={b.h} rx={b.w / 2} />
        ))}
      </g>
    </svg>
  )
}

/**
 * Logotipo horizontal, como entregue. Sobre papel: letras pretas e barras cinza. `negative` (fundo escuro):
 * letras brancas e barras cinza-claro. A altura manda; a largura sai da proporção (≈ 4,9 : 1).
 */
export function BrandWordmark({ className, negative = false }: { className?: string; negative?: boolean }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} role="img" aria-label="Reven" className={cn("h-[18px] w-auto shrink-0", className)}>
      <path d={WORDMARK_TEXT} transform={WORDMARK_TEXT_TRANSFORM} className={negative ? "fill-white" : "fill-brand-black"} />
      <g className={negative ? "fill-brand-bar-negative" : "fill-brand-bar"}>
        {WORDMARK_BARS.map((b) => (
          <rect key={b.x} x={b.x} y={b.y} width={b.w} height={b.h} rx={b.w / 2} />
        ))}
      </g>
    </svg>
  )
}
