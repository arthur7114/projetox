import { cn } from "@/lib/utils"

/**
 * A minilinha (sparkline) em SVG puro: leve o bastante para ir em cada cartão de criativo e em cada número grande sem
 * montar um gráfico do Recharts. Sem valor no meio, a linha quebra. Decorativa: o número ao lado diz o que importa. Na
 * entrada ela se revela da esquerda para a direita (`revela-x`, 600 ms · PD-163).
 */
export function MiniLinha({ valores, className, cor = "var(--chart-5)" }: { valores: (number | null)[]; className?: string; cor?: string }) {
  const nums = valores.filter((v): v is number => v !== null && Number.isFinite(v))
  if (nums.length < 2) return null
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  const amplitude = max - min || 1
  const L = 100
  const A = 28
  const passo = valores.length > 1 ? L / (valores.length - 1) : L
  const trechos: string[] = []
  let atual = ""
  valores.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) {
      if (atual) trechos.push(atual)
      atual = ""
      return
    }
    const x = (i * passo).toFixed(2)
    const y = (A - 2 - ((v - min) / amplitude) * (A - 4)).toFixed(2)
    atual += `${atual ? "L" : "M"}${x} ${y} `
  })
  if (atual) trechos.push(atual)
  return (
    <svg aria-hidden viewBox={`0 0 ${L} ${A}`} preserveAspectRatio="none" className={cn("revela-x h-7 w-full overflow-visible", className)}>
      {trechos.map((d) => (
        <path key={d} d={d} fill="none" stroke={cor} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  )
}
