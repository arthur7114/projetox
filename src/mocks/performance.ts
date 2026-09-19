// Seed de Performance (Growth) para Acme · Sep 01–30 · vs período anterior.
// Totais fecham com os KPIs: Spend R$ 42.000 · Conversions 840 · CPL R$ 50 · ROAS 4,3x (revenue R$ 180.600).

export type Platform = "Meta Ads" | "Google Ads"
export type CampaignStatus = "Active" | "Paused" | "Learning"
export type MetricKey = "spend" | "conversions" | "cpl" | "roas"

export type Level = { id: string; name: string; spend: number; conversions: number; revenue: number }

export type Campaign = Level & {
  platform: Platform
  status: CampaignStatus
  /** Item ativo de Intelligence ligado à campanha. */
  attention?: { id: string; label: string }
  /** Meta Ads → Ad Sets · Google Ads → Ad Groups (PD-015). */
  childLabel: "Ad Sets" | "Ad Groups"
  children: Level[]
}

export const PLATFORMS: Platform[] = ["Meta Ads", "Google Ads"]
export const STATUSES: CampaignStatus[] = ["Active", "Paused", "Learning"]

export const metricMeta: Record<
  MetricKey,
  { label: string; goal?: number; higherIsBetter: boolean; delta: string; deltaTone: "good" | "bad" | "neutral" }
> = {
  spend: { label: "Spend", higherIsBetter: false, delta: "+8%", deltaTone: "neutral" },
  conversions: { label: "Conversions", higherIsBetter: true, delta: "+11%", deltaTone: "good" },
  cpl: { label: "CPL", goal: 45, higherIsBetter: false, delta: "-4%", deltaTone: "good" },
  roas: { label: "ROAS", goal: 4.0, higherIsBetter: true, delta: "+6%", deltaTone: "good" },
}

export const METRICS: MetricKey[] = ["spend", "conversions", "cpl", "roas"]

function split(total: number, parts: number[]): number[] {
  const sum = parts.reduce((a, b) => a + b, 0)
  const out = parts.map((p) => Math.round((total * p) / sum))
  out[out.length - 1] += total - out.reduce((a, b) => a + b, 0)
  return out
}

function children(id: string, names: string[], spend: number, conversions: number, revenue: number, weights: number[]): Level[] {
  const s = split(spend, weights)
  const c = split(conversions, weights.map((w, i) => w * [0.75, 1.1, 1.15, 1][i % 4]))
  const r = split(revenue, weights.map((w, i) => w * [0.7, 1.15, 1.2, 1][i % 4]))
  return names.map((name, i) => ({ id: `${id}-${i + 1}`, name, spend: s[i], conversions: c[i], revenue: r[i] }))
}

export const campaigns: Campaign[] = [
  { id: "campaign-x", name: "Campanha X", platform: "Meta Ads", status: "Active", spend: 12_000, conversions: 180, revenue: 34_800,
    attention: { id: "mock-cpl-campaign-x", label: "CPL 21% acima da meta" }, childLabel: "Ad Sets",
    children: children("campaign-x", ["Lookalike 1%", "Interesses moda", "Remarketing 30d"], 12_000, 180, 34_800, [5, 4, 3]) },
  { id: "campaign-y", name: "Campanha Y", platform: "Google Ads", status: "Active", spend: 10_000, conversions: 260, revenue: 51_000, childLabel: "Ad Groups",
    children: children("campaign-y", ["Search Brand", "Search Non-brand", "Performance Max"], 10_000, 260, 51_000, [3, 4, 3]) },
  { id: "campaign-z", name: "Campanha Z", platform: "Meta Ads", status: "Active", spend: 8_000, conversions: 200, revenue: 35_200, childLabel: "Ad Sets",
    children: children("campaign-z", ["Broad 25–44", "Retargeting 7d"], 8_000, 200, 35_200, [5, 3]) },
  { id: "campaign-w", name: "Campanha W", platform: "Google Ads", status: "Active", spend: 4_000, conversions: 70, revenue: 23_800, childLabel: "Ad Groups",
    children: children("campaign-w", ["Shopping — Produto W", "Shopping — Catálogo"], 4_000, 70, 23_800, [3, 2]) },
  { id: "campaign-k", name: "Campanha K", platform: "Google Ads", status: "Active", spend: 3_000, conversions: 60, revenue: 10_200,
    attention: { id: "mock-roas-google", label: "ROAS 3,4x abaixo da meta 4,0x" }, childLabel: "Ad Groups",
    children: children("campaign-k", ["Display — Prospecting", "YouTube — In-stream"], 3_000, 60, 10_200, [1, 1]) },
  { id: "campaign-v", name: "Campanha V", platform: "Meta Ads", status: "Active", spend: 2_500, conversions: 35, revenue: 11_000, childLabel: "Ad Sets",
    children: children("campaign-v", ["Advantage+ Shopping"], 2_500, 35, 11_000, [1]) },
  { id: "campaign-r", name: "Campanha R", platform: "Meta Ads", status: "Paused", spend: 1_500, conversions: 20, revenue: 8_600, childLabel: "Ad Sets",
    children: children("campaign-r", ["Remarketing 30d", "Carrinho abandonado"], 1_500, 20, 8_600, [1, 1]) },
  { id: "campaign-t", name: "Campanha T", platform: "Google Ads", status: "Learning", spend: 1_000, conversions: 15, revenue: 6_000, childLabel: "Ad Groups",
    children: children("campaign-t", ["PMax — Teste"], 1_000, 15, 6_000, [1]) },
]

export type Totals = { spend: number; conversions: number; revenue: number; cpl: number; roas: number }

export function aggregate(levels: Pick<Level, "spend" | "conversions" | "revenue">[]): Totals {
  const spend = levels.reduce((a, l) => a + l.spend, 0)
  const conversions = levels.reduce((a, l) => a + l.conversions, 0)
  const revenue = levels.reduce((a, l) => a + l.revenue, 0)
  return { spend, conversions, revenue, cpl: conversions ? spend / conversions : 0, roas: spend ? revenue / spend : 0 }
}

export function metricValue(t: Totals, m: MetricKey): number {
  return t[m]
}

// ---------------------------------------------------------------- séries diárias
export const DAYS = 19 // dados até 19 Set
export const period = { label: "Sep 01–30", dataUntil: "19 Set" }

// Formato diário determinístico (dia da semana + pequena variação por campanha).
const shape = [5.2, 5.8, 6.1, 4.9, 5.5, 7.2, 8.1, 6.4, 6.0, 6.6, 7.0, 6.2, 5.9, 7.4, 8.8, 9.1, 7.7, 7.0, 6.3]
const prevShape = [6.0, 5.1, 5.4, 6.3, 5.8, 6.9, 7.3, 6.8, 5.7, 6.1, 6.5, 7.2, 6.4, 6.9, 7.8, 8.2, 7.1, 6.6, 6.0]

function weights(base: number[], salt: number): number[] {
  const w = base.map((v, i) => v * (1 + 0.12 * Math.sin(i * 1.3 + salt)))
  const s = w.reduce((a, b) => a + b, 0)
  return w.map((v) => v / s)
}

export type DayPoint = {
  day: string
  spend: number; conversions: number; revenue: number
  prevSpend: number; prevConversions: number; prevRevenue: number
}

// Fatores do período anterior a partir dos deltas dos KPIs: Spend +8% · Conversions +11% · ROAS +6%.
const PREV = { spend: 1 / 1.08, conversions: 1 / 1.11, roas: 1 / 1.06 }

export function dailySeries(selected: Campaign[]): DayPoint[] {
  const points: DayPoint[] = Array.from({ length: DAYS }, (_, i) => ({
    day: `${String(i + 1).padStart(2, "0")} Set`, spend: 0, conversions: 0, revenue: 0, prevSpend: 0, prevConversions: 0, prevRevenue: 0,
  }))
  selected.forEach((c, idx) => {
    const w = weights(shape, idx)
    const wc = weights(shape.map((v, i) => v * (1 + 0.18 * Math.cos(i * 0.9 + idx))), idx + 2)
    const pw = weights(prevShape, idx + 0.5)
    const pwc = weights(prevShape.map((v, i) => v * (1 + 0.15 * Math.sin(i * 1.1 + idx))), idx + 2.5)
    const prevSpend = c.spend * PREV.spend
    const prevConv = c.conversions * PREV.conversions
    const prevRev = prevSpend * (c.revenue / c.spend) * PREV.roas
    points.forEach((p, i) => {
      p.spend += c.spend * w[i]
      p.conversions += c.conversions * wc[i]
      p.revenue += c.revenue * wc[i]
      p.prevSpend += prevSpend * pw[i]
      p.prevConversions += prevConv * pwc[i]
      p.prevRevenue += prevRev * pwc[i]
    })
  })
  return points
}

export function metricFromDay(p: DayPoint, m: MetricKey, which: "current" | "previous"): number {
  const s = which === "current" ? p.spend : p.prevSpend
  const c = which === "current" ? p.conversions : p.prevConversions
  const r = which === "current" ? p.revenue : p.prevRevenue
  if (m === "spend") return s
  if (m === "conversions") return c
  if (m === "cpl") return c ? s / c : 0
  return s ? r / s : 0
}
