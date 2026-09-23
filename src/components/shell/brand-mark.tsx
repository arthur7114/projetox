import { SYMBOL_BARS, SYMBOL_RADIUS, WORDMARK_BARS, WORDMARK_TEXT, WORDMARK_VIEWBOX } from "@/components/shell/brand-paths"
import { cn } from "@/lib/utils"

// Marca real: The Growth (PD-045 · brand.md). O símbolo são três barras que sobem num quadrado navy; o
// logotipo é "The Growth" + as mesmas barras. Vetores medidos e traçados dos arquivos entregues pelo usuário
// (`brand-paths.ts`): nada de raster, nada de fonte parecida.

/**
 * Símbolo. `onLight` = o símbolo como entregue (quadrado navy, barras brancas). `onNavy` (sidebar) = o
 * quadrado em branco a 10%: navy sobre navy sumiria e o rail de ícones ficaria só com as barras soltas.
 */
export function BrandSymbol({ className, tone = "onLight" }: { className?: string; tone?: "onNavy" | "onLight" }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn("size-7 shrink-0", className)}>
      <rect width="100" height="100" rx={SYMBOL_RADIUS} className={tone === "onNavy" ? "fill-white/10" : "fill-brand-navy"} />
      <g className="fill-white">
        {SYMBOL_BARS.map((b) => (
          <rect key={b.x} x={b.x} y={b.y} width={b.w} height={b.h} rx={b.w / 2} />
        ))}
      </g>
    </svg>
  )
}

/**
 * Logotipo horizontal. Sobre papel, como entregue: letras pretas e barras navy. `negative` (fundo navy):
 * tudo branco — as barras navy sumiriam no fundo. A altura manda; a largura sai da proporção (≈ 8,1 : 1).
 */
export function BrandWordmark({ className, negative = false }: { className?: string; negative?: boolean }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} role="img" aria-label="The Growth" className={cn("h-[18px] w-auto shrink-0", className)}>
      <path d={WORDMARK_TEXT} fillRule="evenodd" className={negative ? "fill-white" : "fill-brand-black"} />
      <g className={negative ? "fill-white" : "fill-brand-navy"}>
        {WORDMARK_BARS.map((b) => (
          <rect key={b.x} x={b.x} y={b.y} width={b.w} height={b.h} rx={b.w / 2} />
        ))}
      </g>
    </svg>
  )
}
