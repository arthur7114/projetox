/**
 * Sparkline de série real, desenhada inline. Não é enfeite no lugar de conteúdo: cada ponto vem de
 * `commerceSeries` / `dailySeries`, as mesmas funções que alimentam os gráficos de Loja e Desempenho.
 * Sem eixo, sem grade, sem tooltip — a leitura é a forma, e o número exato está ao lado.
 */
export function Sparkline({ values, label, goal }: { values: number[]; label: string; goal?: number }) {
  if (values.length < 2) return null
  const min = Math.min(...values, goal ?? Infinity)
  const max = Math.max(...values, goal ?? -Infinity)
  const span = max - min || 1
  const W = 100
  const H = 24
  const x = (i: number) => (i / (values.length - 1)) * W
  const y = (v: number) => H - ((v - min) / span) * H
  const d = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")
  const sobe = values[values.length - 1] >= values[0]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Série de ${label}: ${sobe ? "em alta" : "em baixa"} no período`} className="h-6 w-full">
      {goal !== undefined && <line x1="0" y1={y(goal)} x2={W} y2={y(goal)} stroke="var(--chart-1)" strokeWidth="1" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />}
      <path d={d} fill="none" stroke="var(--chart-5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
