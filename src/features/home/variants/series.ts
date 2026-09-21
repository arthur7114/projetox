import { commerceSeries, products } from "@/mocks/commerce"
import { campaigns, dailySeries } from "@/mocks/performance"

/**
 * Série diária por KPI, derivada das mesmas funções que Loja e Desempenho usam. Nada aqui é
 * inventado: se o número da faixa vem do seed, a forma da linha vem do mesmo seed.
 */
export function seriesByKpi(): Record<string, { values: number[]; goal?: number }> {
  const loja = commerceSeries(products)
  const midia = dailySeries(campaigns)
  const div = (a: number, b: number) => (b ? a / b : 0)
  return {
    revenue: { values: loja.map((d) => d.revenue) },
    orders: { values: loja.map((d) => d.orders) },
    cvr: { values: loja.map((d) => 100 * div(d.orders, d.sessions)), goal: 2.0 },
    spend: { values: midia.map((d) => d.spend) },
    roas: { values: midia.map((d) => div(d.revenue, d.spend)), goal: 4.0 },
    cpl: { values: midia.map((d) => div(d.spend, d.conversions)), goal: 45 },
  }
}

/** Valor do período anterior, reconstruído do Δ que o seed já declara. */
export function anterior(valor: string, delta: string): string | null {
  const n = Number(valor.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", "."))
  const p = Number(delta.replace("%", "").replace(",", "."))
  if (!Number.isFinite(n) || !Number.isFinite(p) || delta.includes("pp") || p === -100) return null
  const antes = n / (1 + p / 100)
  const casas = valor.includes(",") ? 1 : 0
  const num = antes.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })
  return valor.startsWith("R$") ? `R$ ${num}` : valor.endsWith("x") ? `${num}x` : valor.endsWith("%") ? `${num}%` : num
}
