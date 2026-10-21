import { useId } from "react"

import { cn } from "@/lib/utils"

type Ponto = { x: number; y: number }

const sinal = (v: number) => (v < 0 ? -1 : 1)

/** A inclinação no ponto do meio (a mesma da curva monotônica do d3, `curveMonotoneX`): nunca passa do dado. */
function inclinacao3(a: Ponto, b: Ponto, c: Ponto): number {
  const h0 = b.x - a.x
  const h1 = c.x - b.x
  if (!h0 || !h1) return 0
  const s0 = (b.y - a.y) / h0
  const s1 = (c.y - b.y) / h1
  const p = (s0 * h1 + s1 * h0) / (h0 + h1)
  return (sinal(s0) + sinal(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0
}

/** A inclinação na ponta, a partir da do vizinho. */
const inclinacao2 = (a: Ponto, b: Ponto, t: number) => {
  const h = b.x - a.x
  return h ? (3 * (b.y - a.y)) / h / 2 - t / 2 : t
}

/**
 * O trecho em curva monotônica (Fritsch–Carlson, como o `type="monotone"` do Recharts): suave, sem passar do maior nem
 * do menor valor do dia, para o dado diário não virar serrote.
 */
function curva(p: Ponto[]): string {
  const f = (n: number) => n.toFixed(2)
  if (p.length === 1) return `M${f(p[0].x)} ${f(p[0].y)}`
  if (p.length === 2) return `M${f(p[0].x)} ${f(p[0].y)}L${f(p[1].x)} ${f(p[1].y)}`
  const t = p.map((_, i) => (i > 0 && i < p.length - 1 ? inclinacao3(p[i - 1], p[i], p[i + 1]) : 0))
  t[0] = inclinacao2(p[0], p[1], t[1])
  t[p.length - 1] = inclinacao2(p[p.length - 2], p[p.length - 1], t[p.length - 2])
  let d = `M${f(p[0].x)} ${f(p[0].y)}`
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i]
    const b = p[i + 1]
    const dx = (b.x - a.x) / 3
    d += `C${f(a.x + dx)} ${f(a.y + dx * t[i])} ${f(b.x - dx)} ${f(b.y - dx * t[i + 1])} ${f(b.x)} ${f(b.y)}`
  }
  return d
}

/**
 * A minilinha (sparkline) em SVG puro: leve o bastante para ir em cada cartão de criativo e em cada número grande sem
 * montar um gráfico do Recharts. A linha é a curva monotônica (suave, sem inventar pico); sem valor no meio, ela quebra.
 * `area` pinta embaixo dela a cor da série, de 16% a 0; `ponto` marca o último dia (o de hoje) com o anel do papel.
 * Decorativa: o número ao lado diz o que importa. Na entrada ela se revela da esquerda para a direita (`revela-x`, 600 ms
 * · PD-163).
 */
export function MiniLinha({
  valores,
  className,
  cor = "var(--chart-5)",
  area = false,
  ponto = false,
}: {
  valores: (number | null)[]
  className?: string
  cor?: string
  area?: boolean
  ponto?: boolean
}) {
  const id = useId()
  const nums = valores.filter((v): v is number => v !== null && Number.isFinite(v))
  if (nums.length < 2) return null
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  const amplitude = max - min || 1
  const L = 100
  const A = 28
  const passo = valores.length > 1 ? L / (valores.length - 1) : L
  const trechos: Ponto[][] = []
  let atual: Ponto[] = []
  valores.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) {
      if (atual.length) trechos.push(atual)
      atual = []
      return
    }
    atual.push({ x: i * passo, y: A - 3 - ((v - min) / amplitude) * (A - 6) })
  })
  if (atual.length) trechos.push(atual)
  const ultimo = trechos.at(-1)?.at(-1)
  const gradiente = `minilinha-${id.replace(/:/g, "")}`
  return (
    <svg aria-hidden viewBox={`0 0 ${L} ${A}`} preserveAspectRatio="none" className={cn("revela-x h-7 w-full overflow-visible", className)} data-slot="mini-linha">
      {area && (
        <defs>
          <linearGradient id={gradiente} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={cor} stopOpacity={0.16} />
            <stop offset="100%" stopColor={cor} stopOpacity={0} />
          </linearGradient>
        </defs>
      )}
      {area &&
        trechos
          .filter((t) => t.length > 1)
          .map((t) => <path key={`a-${t[0].x}`} d={`${curva(t)}L${t.at(-1)!.x.toFixed(2)} ${A}L${t[0].x.toFixed(2)} ${A}Z`} fill={`url(#${gradiente})`} stroke="none" />)}
      {trechos.map((t) => (
        <path key={`l-${t[0].x}`} d={curva(t)} fill="none" stroke={cor} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {/* O ponto do último dia: um traço de comprimento zero com a ponta redonda (não deforma com o `preserveAspectRatio`). */}
      {ponto && ultimo && (
        <>
          <path d={`M${ultimo.x.toFixed(2)} ${ultimo.y.toFixed(2)}h0`} stroke="var(--card)" strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={`M${ultimo.x.toFixed(2)} ${ultimo.y.toFixed(2)}h0`} stroke={cor} strokeWidth={5.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </>
      )}
    </svg>
  )
}
