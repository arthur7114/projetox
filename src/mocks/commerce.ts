// Seed de Commerce (Shopify · Nuvemshop + GA4) para Acme · Set 01–30 · vs período anterior.
// Totais fecham com a Home: Revenue R$ 180.000 (+12%) · Orders 1.240 (+9%) · CVR 2,1% (+0,3pp) · Sessions 59k (+8%).
import { campaigns, type Campaign } from "@/mocks/performance"

export type CommerceMetric = "revenue" | "orders" | "aov" | "cvr" | "sessions"
export type Category = "Vestuário" | "Acessórios" | "Calçados"
export type Channel = "Loja online" | "Marketplace" | "Social"
export type ProductStatus = "Ativo" | "Esgotado" | "Inativo"

export const COMMERCE_METRICS: CommerceMetric[] = ["revenue", "orders", "aov", "cvr", "sessions"]
export const CATEGORIES: Category[] = ["Vestuário", "Acessórios", "Calçados"]
export const CHANNELS: Channel[] = ["Loja online", "Marketplace", "Social"]

export const commerceMetricMeta: Record<CommerceMetric, { label: string; goal?: number; higherIsBetter: boolean; delta: string; deltaTone: "good" | "bad" | "neutral"; unit: "brl" | "int" | "pct" }> = {
  revenue: { label: "Revenue", goal: 200_000, higherIsBetter: true, delta: "+12%", deltaTone: "good", unit: "brl" },
  orders: { label: "Orders", higherIsBetter: true, delta: "+9%", deltaTone: "good", unit: "int" },
  aov: { label: "AOV", higherIsBetter: true, delta: "+3%", deltaTone: "good", unit: "brl" },
  cvr: { label: "CVR", goal: 2.0, higherIsBetter: true, delta: "+0,3pp", deltaTone: "good", unit: "pct" },
  sessions: { label: "Sessions", higherIsBetter: true, delta: "+8%", deltaTone: "good", unit: "int" },
}

export type Product = {
  id: string
  name: string
  sku: string
  category: Category
  price: number
  status: ProductStatus
  store: "Shopify" | "Nuvemshop"
  revenue: number
  orders: number
  units: number
  sessions: number
  /** Δ de revenue vs período anterior. */
  delta: string
  deltaTone: "good" | "bad" | "neutral"
  /** Distribuição por canal (soma 1). */
  channels: Record<Channel, number>
  funnel: { sessions: number; addToCart: number; checkout: number; orders: number }
  deltas?: Partial<Record<"revenue" | "orders" | "units" | "sessions" | "cvr" | "aov", { delta: string; tone: "good" | "bad" | "neutral" }>>
}

const p = (id: string, name: string, sku: string, category: Category, price: number, status: ProductStatus, revenue: number, orders: number, sessions: number, delta: string, tone: "good" | "bad" | "neutral", channels: [number, number, number], funnelPct: [number, number]): Product => ({
  id, name, sku, category, price, status, store: "Shopify", revenue, orders, units: Math.round(orders * 1.06), sessions, delta, deltaTone: tone,
  channels: { "Loja online": channels[0], Marketplace: channels[1], Social: channels[2] },
  funnel: { sessions, addToCart: Math.round(sessions * funnelPct[0]), checkout: Math.round(sessions * funnelPct[1]), orders },
})

export const products: Product[] = [
  { ...p("mock-product-z", "Produto Z", "SKU-Z-001", "Vestuário", 149, "Ativo", 38_000, 310, 18_000, "-35%", "bad", [0.7, 0.2, 0.1], [0.117, 0.027]), deltas: { revenue: { delta: "-35%", tone: "bad" }, orders: { delta: "-38%", tone: "bad" }, sessions: { delta: "+2%", tone: "neutral" }, cvr: { delta: "-40%", tone: "bad" }, aov: { delta: "+4%", tone: "good" } } },
  { ...p("mock-product-w", "Produto W", "SKU-W-014", "Acessórios", 89, "Ativo", 22_000, 160, 21_000, "+5%", "good", [0.5, 0.1, 0.4], [0.06, 0.012]), deltas: { revenue: { delta: "+5%", tone: "good" }, orders: { delta: "+4%", tone: "good" }, sessions: { delta: "+30%", tone: "good" }, cvr: { delta: "-0,2pp", tone: "bad" }, aov: { delta: "+1%", tone: "neutral" } } },
  { ...p("mock-product-k", "Produto K", "SKU-K-203", "Calçados", 259, "Ativo", 19_000, 140, 6_000, "+18%", "good", [0.8, 0.15, 0.05], [0.14, 0.04]), deltas: { revenue: { delta: "+18%", tone: "good" }, orders: { delta: "+15%", tone: "good" }, sessions: { delta: "+9%", tone: "good" }, cvr: { delta: "+0,3pp", tone: "good" }, aov: { delta: "+2%", tone: "neutral" } } },
  p("mock-product-a", "Produto A", "SKU-A-050", "Vestuário", 129, "Ativo", 21_000, 150, 3_200, "+11%", "good", [0.75, 0.2, 0.05], [0.16, 0.06]),
  p("mock-product-b", "Produto B", "SKU-B-051", "Vestuário", 119, "Ativo", 18_000, 120, 2_600, "+7%", "good", [0.7, 0.25, 0.05], [0.15, 0.06]),
  p("mock-product-c", "Produto C", "SKU-C-120", "Acessórios", 69, "Ativo", 16_000, 110, 2_200, "+22%", "good", [0.6, 0.2, 0.2], [0.17, 0.06]),
  p("mock-product-d", "Produto D", "SKU-D-121", "Acessórios", 79, "Ativo", 14_000, 90, 1_900, "-3%", "bad", [0.65, 0.3, 0.05], [0.14, 0.05]),
  p("mock-product-e", "Produto E", "SKU-E-300", "Calçados", 229, "Esgotado", 12_000, 70, 1_600, "-12%", "bad", [0.8, 0.2, 0], [0.12, 0.05]),
  p("mock-product-f", "Produto F", "SKU-F-301", "Calçados", 199, "Ativo", 11_000, 50, 1_400, "+4%", "good", [0.85, 0.1, 0.05], [0.11, 0.04]),
  p("mock-product-g", "Produto G", "SKU-G-060", "Vestuário", 99, "Inativo", 9_000, 40, 1_100, "-20%", "bad", [0.9, 0.1, 0], [0.1, 0.04]),
]

export type CommerceTotals = { revenue: number; orders: number; units: number; sessions: number; aov: number; cvr: number }

export function aggregateProducts(list: Pick<Product, "revenue" | "orders" | "units" | "sessions">[]): CommerceTotals {
  const revenue = list.reduce((a, x) => a + x.revenue, 0)
  const orders = list.reduce((a, x) => a + x.orders, 0)
  const units = list.reduce((a, x) => a + x.units, 0)
  const sessions = list.reduce((a, x) => a + x.sessions, 0)
  return { revenue, orders, units, sessions, aov: orders ? revenue / orders : 0, cvr: sessions ? (orders / sessions) * 100 : 0 }
}

export function commerceValue(t: CommerceTotals, m: CommerceMetric): number {
  return t[m]
}

export const store = { name: "Loja Acme", connections: ["Shopify", "GA4"], newCustomers: 0.68, refundRate: 2.4 }

// ---------------------------------------------------------------- séries diárias (dados até 19 Set)
const shape = [5.2, 5.8, 6.1, 4.9, 5.5, 7.2, 8.1, 6.4, 6.0, 6.6, 7.0, 6.2, 5.9, 7.4, 8.8, 9.1, 7.7, 7.0, 6.3]
const prevShape = [6.0, 5.1, 5.4, 6.3, 5.8, 6.9, 7.3, 6.8, 5.7, 6.1, 6.5, 7.2, 6.4, 6.9, 7.8, 8.2, 7.1, 6.6, 6.0]
const w = (base: number[], salt: number) => { const x = base.map((v, i) => v * (1 + 0.1 * Math.sin(i * 1.3 + salt))); const s = x.reduce((a, b) => a + b, 0); return x.map((v) => v / s) }

export type CommerceDay = { day: string; revenue: number; orders: number; sessions: number; prevRevenue: number; prevOrders: number; prevSessions: number }

const pct = (d: string) => Number(d.replace("%", "").replace("pp", "").replace(",", ".")) / 100

export function commerceSeries(list: Product[]): CommerceDay[] {
  const out: CommerceDay[] = Array.from({ length: 19 }, (_, i) => ({ day: `${String(i + 1).padStart(2, "0")} Set`, revenue: 0, orders: 0, sessions: 0, prevRevenue: 0, prevOrders: 0, prevSessions: 0 }))
  list.forEach((pr, idx) => {
    const wr = w(shape, idx), wo = w(shape.map((v, i) => v * (1 + 0.08 * Math.cos(i + idx))), idx + 1), ws = w(shape, idx + 2)
    const pwr = w(prevShape, idx + 0.5), pwo = w(prevShape, idx + 1.5), pws = w(prevShape, idx + 2.5)
    const fr = 1 / (1 + pct(pr.deltas?.revenue?.delta ?? pr.delta)), fo = 1 / (1 + pct(pr.deltas?.orders?.delta ?? pr.delta)), fs = 1 / (1 + pct(pr.deltas?.sessions?.delta ?? "+8%"))
    out.forEach((d, i) => {
      d.revenue += pr.revenue * wr[i]; d.orders += pr.orders * wo[i]; d.sessions += pr.sessions * ws[i]
      d.prevRevenue += pr.revenue * fr * pwr[i]; d.prevOrders += pr.orders * fo * pwo[i]; d.prevSessions += pr.sessions * fs * pws[i]
    })
  })
  return out
}

export function commerceDayValue(d: CommerceDay, m: CommerceMetric, which: "current" | "previous"): number {
  const r = which === "current" ? d.revenue : d.prevRevenue, o = which === "current" ? d.orders : d.prevOrders, s = which === "current" ? d.sessions : d.prevSessions
  if (m === "revenue") return r
  if (m === "orders") return o
  if (m === "sessions") return s
  if (m === "aov") return o ? r / o : 0
  return s ? (o / s) * 100 : 0
}

export const findProduct = (id: string | undefined) => products.find((x) => x.id === id)

/** Campanhas que promovem o produto (via landing / UTM) — índice reverso do seed de Performance (PD-019). */
export function campaignsForProduct(productId: string): Campaign[] {
  return campaigns.filter((c) => c.tracking === "ok" && c.relatedProducts?.some((r) => r.id === productId))
}

export const period = { label: "Set 01–30", dataUntil: "19 Set", comparison: "vs período anterior" }
