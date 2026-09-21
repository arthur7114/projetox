// Seed de Performance (Growth) para Norte · Set 01–30 · vs período anterior.
// Totais fecham com os KPIs: Spend R$ 42.000 · Conversions 840 · CPL R$ 50 · ROAS 4,3x (revenue R$ 180.600).

import type { Severity } from "@/mocks/intelligence"

export type Platform = "Meta Ads" | "Google Ads"
export type CampaignStatus = "Ativa" | "Pausada" | "Em aprendizado"
export type MetricKey = "spend" | "conversions" | "cpl" | "roas"

export type Level = { id: string; name: string; spend: number; conversions: number; revenue: number }

export type Ad = Level & { ctr: number }

export type LevelWithAds = Level & {
  /** Item ativo de Intelligence ligado ao nível (ex.: ad set saturado). */
  attention?: { id: string; label: string }
  ads: Ad[]
}

export type CampaignInsight = {
  id: string
  /** Mesma severidade do item em Intelligence (nunca derivada da posição na lista). */
  severity: Severity
  title: string
  since: string
  dado: string
  interpretacao?: string
  hipotese?: string
  recomendacao?: string
}

export type Deltas = Record<MetricKey, { delta: string; tone: "good" | "bad" | "neutral" }>

export type Campaign = Level & {
  platform: Platform
  status: CampaignStatus
  objective: string
  /** Budget diário em R$. */
  dailyBudget: number
  landing?: string
  /** Item ativo de Intelligence ligado à campanha. */
  attention?: { id: string; label: string }
  /** Meta Ads → Conjuntos de anúncios · Google Ads → Grupos de anúncios (PD-015 · PD-023). */
  childLabel: "Conjuntos de anúncios" | "Grupos de anúncios"
  children: LevelWithAds[]
  /** Δ vs período anterior por métrica (quando ausente, usa metricMeta). */
  deltas?: Partial<Deltas>
  insights?: CampaignInsight[]
  /** Desde quando está Paused / Learning (estado "período limitado" do contrato 02.3). */
  statusSince?: string
  /** Relação com produtos via UTM / landing (PD-019). "insufficient" = sem tracking confiável. */
  tracking: "ok" | "insufficient"
  relatedProducts?: { id: string; name: string }[]
}

export const PLATFORMS: Platform[] = ["Meta Ads", "Google Ads"]
export const STATUSES: CampaignStatus[] = ["Ativa", "Pausada", "Em aprendizado"]

export const metricMeta: Record<
  MetricKey,
  { label: string; goal?: number; higherIsBetter: boolean; delta: string; deltaTone: "good" | "bad" | "neutral" }
> = {
  spend: { label: "Investimento", higherIsBetter: false, delta: "+8%", deltaTone: "neutral" },
  conversions: { label: "Conversões", higherIsBetter: true, delta: "+11%", deltaTone: "good" },
  cpl: { label: "CPL", goal: 45, higherIsBetter: false, delta: "-3%", deltaTone: "good" },
  roas: { label: "ROAS", goal: 4.0, higherIsBetter: true, delta: "+6%", deltaTone: "good" },
}

export const METRICS: MetricKey[] = ["spend", "conversions", "cpl", "roas"]

function split(total: number, parts: number[]): number[] {
  const sum = parts.reduce((a, b) => a + b, 0)
  const out = parts.map((p) => Math.round((total * p) / sum))
  out[out.length - 1] += total - out.reduce((a, b) => a + b, 0)
  return out
}

const AD_NAMES = ["Vídeo 15s", "Carrossel", "Imagem estática", "Texto responsivo"]

function adsFor(level: Level, count = 2): Ad[] {
  const w = count === 2 ? [3, 2] : [3, 2, 2]
  const s = split(level.spend, w)
  const c = split(level.conversions, w.map((x, i) => x * [0.8, 1.2, 1][i % 3]))
  const r = split(level.revenue, w.map((x, i) => x * [0.8, 1.2, 1][i % 3]))
  return Array.from({ length: count }, (_, i) => ({
    id: `${level.id}-ad-${i + 1}`, name: `${AD_NAMES[i % AD_NAMES.length]} ${String.fromCharCode(65 + i)}`, spend: s[i], conversions: c[i], revenue: r[i], ctr: 0.9 + ((i + level.spend) % 7) * 0.15,
  }))
}

function children(id: string, names: string[], spend: number, conversions: number, revenue: number, weights: number[]): LevelWithAds[] {
  const s = split(spend, weights)
  const c = split(conversions, weights.map((w, i) => w * [0.75, 1.1, 1.15, 1][i % 4]))
  const r = split(revenue, weights.map((w, i) => w * [0.7, 1.15, 1.2, 1][i % 4]))
  return names.map((name, i) => {
    const level = { id: `${id}-${i + 1}`, name, spend: s[i], conversions: c[i], revenue: r[i] }
    return { ...level, ads: adsFor(level) }
  })
}

/** Conjuntos de anúncios da Prospecção | Coleção Primavera com valores explícitos (contrato 02.3). */
function explicit(id: string, rows: [string, number, number, number][]): LevelWithAds[] {
  return rows.map(([name, spend, conversions, revenue], i) => {
    const level = { id: `${id}-${i + 1}`, name, spend, conversions, revenue }
    return { ...level, ads: adsFor(level) }
  })
}

export const campaigns: Campaign[] = [
  { id: "campaign-x", name: "Prospecção | Coleção Primavera", platform: "Meta Ads", status: "Ativa", objective: "Conversões", dailyBudget: 500, landing: "/vestido-midi-linho",
    spend: 12_000, conversions: 180, revenue: 34_800,
    attention: { id: "mock-cpl-campaign-x", label: "CPL 21% acima da meta" }, childLabel: "Conjuntos de anúncios",
    children: (() => {
      const sets = explicit("campaign-x", [["Lookalike 1%", 5_000, 60, 10_500], ["Interesses moda", 4_000, 70, 13_200], ["Remarketing 30d", 3_000, 50, 11_100]])
      sets[0].attention = { id: "mock-cpl-campaign-x", label: "CPL R$ 83 · frequência 3,8" }
      return sets
    })(),
    deltas: { spend: { delta: "+15%", tone: "neutral" }, conversions: { delta: "-5%", tone: "bad" }, cpl: { delta: "+21%", tone: "bad" }, roas: { delta: "-17%", tone: "bad" } },
    insights: [
      { id: "mock-cpl-campaign-x", severity: "high", title: "CPL +21%", since: "7d", dado: "CPM +18% · CTR estável em 1,4%", hipotese: "A saturação do Lookalike 1% (frequência 3,8) pode estar contribuindo." },
      { id: "mock-budget-campaign-x", severity: "info", title: "Orçamento diário atingido em 6 dos últimos 7", since: "7d", dado: "Gasto médio R$ 498/dia vs orçamento R$ 500", interpretacao: "A campanha está limitada por orçamento nos dias de maior volume." },
    ],
    tracking: "ok", relatedProducts: [{ id: "mock-product-z", name: "Vestido Midi Linho" }, { id: "mock-product-w", name: "Bolsa Tote Couro" }] },
  { id: "campaign-y", name: "Busca | Marca e Genérico", platform: "Google Ads", status: "Ativa", objective: "Vendas", dailyBudget: 400, spend: 10_000, conversions: 260, revenue: 51_000, childLabel: "Grupos de anúncios",
    deltas: { spend: { delta: "+6%", tone: "neutral" }, conversions: { delta: "+14%", tone: "good" }, cpl: { delta: "-7%", tone: "good" }, roas: { delta: "+9%", tone: "good" } }, tracking: "insufficient",
    children: children("campaign-y", ["Pesquisa Marca", "Pesquisa Genérico", "Performance Max"], 10_000, 260, 51_000, [3, 4, 3]) },
  { id: "campaign-z", name: "Remarketing | Carrinho 7d", platform: "Meta Ads", status: "Ativa", objective: "Conversões", dailyBudget: 300, landing: "/colecao", tracking: "ok", relatedProducts: [{ id: "mock-product-k", name: "Tênis Runner Pro" }], spend: 8_000, conversions: 200, revenue: 35_200, childLabel: "Conjuntos de anúncios",
    children: children("campaign-z", ["Interesses 25–44", "Retargeting 7d"], 8_000, 200, 35_200, [5, 3]) },
  { id: "campaign-w", name: "Shopping | Catálogo", platform: "Google Ads", status: "Ativa", objective: "Vendas", dailyBudget: 150, tracking: "ok", relatedProducts: [{ id: "mock-product-w", name: "Bolsa Tote Couro" }], spend: 4_000, conversions: 70, revenue: 23_800, childLabel: "Grupos de anúncios",
    children: children("campaign-w", ["Shopping — Bolsa Tote Couro", "Shopping | Catálogo"], 4_000, 70, 23_800, [3, 2]) },
  { id: "campaign-k", name: "Display | Público frio", platform: "Google Ads", status: "Ativa", objective: "Alcance", dailyBudget: 120, tracking: "insufficient", spend: 3_000, conversions: 60, revenue: 10_200,
    attention: { id: "mock-roas-google", label: "ROAS 3,4x abaixo da meta 4,0x" }, childLabel: "Grupos de anúncios",
    insights: [{ id: "mock-roas-google", severity: "high", title: "ROAS 3,4x abaixo da meta 4,0x", since: "3d", dado: "CVR -0,4pp com cliques estáveis", interpretacao: "Mais cliques sem mais conversões: a queda está depois do clique." }],
    children: children("campaign-k", ["Display Prospecção", "YouTube In-stream"], 3_000, 60, 10_200, [1, 1]) },
  { id: "campaign-v", name: "Advantage+ | Vestido Midi", platform: "Meta Ads", status: "Ativa", objective: "Vendas", dailyBudget: 100, tracking: "ok", relatedProducts: [{ id: "mock-product-z", name: "Vestido Midi Linho" }], spend: 2_500, conversions: 35, revenue: 11_000, childLabel: "Conjuntos de anúncios",
    children: children("campaign-v", ["Advantage+ Shopping"], 2_500, 35, 11_000, [1]) },
  { id: "campaign-r", name: "Prospecção | Dia das Mães", platform: "Meta Ads", status: "Pausada", statusSince: "12 Set", objective: "Conversões", dailyBudget: 80, tracking: "insufficient", spend: 1_500, conversions: 20, revenue: 8_600, childLabel: "Conjuntos de anúncios",
    children: children("campaign-r", ["Remarketing 30d", "Carrinho abandonado"], 1_500, 20, 8_600, [1, 1]) },
  { id: "campaign-t", name: "PMax | Lançamentos", platform: "Google Ads", status: "Em aprendizado", statusSince: "17 Set", objective: "Vendas", dailyBudget: 60, tracking: "insufficient", spend: 1_000, conversions: 15, revenue: 6_000, childLabel: "Grupos de anúncios",
    children: children("campaign-t", ["PMax Teste"], 1_000, 15, 6_000, [1]) },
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
export const period = { label: "Set 01–30", dataUntil: "19 Set" }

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

function pct(delta: string): number {
  return Number(delta.replace("%", "").replace(",", ".")) / 100
}

/** Fatores do período anterior: da campanha (deltas próprios) ou calibrados para o agregado fechar com os KPIs globais. */
function prevFactors(c: Campaign) {
  const d = c.deltas
  const cal = calibration()
  return {
    spend: d?.spend ? 1 / (1 + pct(d.spend.delta)) : cal.spend,
    conversions: d?.conversions ? 1 / (1 + pct(d.conversions.delta)) : cal.conversions,
    roas: d?.roas ? 1 / (1 + pct(d.roas.delta)) : cal.roas,
  }
}

// Campanhas com deltas próprios (Prospecção | Coleção Primavera +21% CPL etc.) não somam os deltas globais (Spend +8% · Conversions +11% · ROAS +6%).
// Para o Explorer sem filtro fechar com a Home, as campanhas SEM deltas próprios recebem fatores residuais.
let _cal: { spend: number; conversions: number; roas: number } | null = null
function calibration() {
  if (_cal) return _cal
  const all = campaigns
  const own = (c: Campaign) => c.deltas ?? {}
  const tot = aggregate(all)
  const target = { spend: tot.spend * PREV.spend, conversions: tot.conversions * PREV.conversions, revenue: tot.spend * PREV.spend * tot.roas * PREV.roas }
  const ownPrev = { spend: 0, conversions: 0, revenue: 0 }
  const rest = { spend: 0, conversions: 0, revenue: 0 }
  for (const c of all) {
    const d = own(c)
    const fs = d.spend ? 1 / (1 + pct(d.spend.delta)) : null
    const fc = d.conversions ? 1 / (1 + pct(d.conversions.delta)) : null
    const fr = d.roas ? 1 / (1 + pct(d.roas.delta)) : null
    if (fs !== null) ownPrev.spend += c.spend * fs
    else rest.spend += c.spend
    if (fc !== null) ownPrev.conversions += c.conversions * fc
    else rest.conversions += c.conversions
    // revenue anterior = spend anterior × ROAS atual × fator ROAS; sem fator próprio de spend usa o residual (resolvido abaixo)
    if (fr !== null) ownPrev.revenue += c.spend * (fs ?? 0) * (c.revenue / c.spend) * fr
    else rest.revenue += c.revenue
  }
  const spend = rest.spend ? (target.spend - ownPrev.spend) / rest.spend : PREV.spend
  const conversions = rest.conversions ? (target.conversions - ownPrev.conversions) / rest.conversions : PREV.conversions
  // Campanhas com fator ROAS próprio mas sem fator de spend próprio usam o spend residual: recalcula a parte "own" de revenue.
  let ownRev = 0
  let restRev = 0
  for (const c of all) {
    const d = own(c)
    const fs = d.spend ? 1 / (1 + pct(d.spend.delta)) : spend
    const fr = d.roas ? 1 / (1 + pct(d.roas.delta)) : null
    if (fr !== null) ownRev += c.spend * fs * (c.revenue / c.spend) * fr
    else restRev += c.spend * fs * (c.revenue / c.spend)
  }
  const roas = restRev ? (target.revenue - ownRev) / restRev : PREV.roas
  _cal = { spend, conversions, roas }
  return _cal
}

export function dailySeries(selected: Campaign[]): DayPoint[] {
  const points: DayPoint[] = Array.from({ length: DAYS }, (_, i) => ({
    day: `${String(i + 1).padStart(2, "0")} Set`, spend: 0, conversions: 0, revenue: 0, prevSpend: 0, prevConversions: 0, prevRevenue: 0,
  }))
  selected.forEach((c, idx) => {
    const w = weights(shape, idx)
    const wc = weights(shape.map((v, i) => v * (1 + 0.1 * Math.cos(i * 0.9 + idx))), idx + 2)
    const pw = weights(prevShape, idx + 0.5)
    const pwc = weights(prevShape.map((v, i) => v * (1 + 0.09 * Math.sin(i * 1.1 + idx))), idx + 2.5)
    const f = prevFactors(c)
    const prevSpend = c.spend * f.spend
    const prevConv = c.conversions * f.conversions
    const prevRev = prevSpend * (c.revenue / c.spend) * f.roas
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

export function campaignDeltas(c: Campaign): Deltas {
  const base: Deltas = {
    spend: { delta: metricMeta.spend.delta, tone: metricMeta.spend.deltaTone },
    conversions: { delta: metricMeta.conversions.delta, tone: metricMeta.conversions.deltaTone },
    cpl: { delta: metricMeta.cpl.delta, tone: metricMeta.cpl.deltaTone },
    roas: { delta: metricMeta.roas.delta, tone: metricMeta.roas.deltaTone },
  }
  return { ...base, ...(c.deltas ?? {}) }
}

export const findCampaign = (id: string | undefined) => campaigns.find((c) => c.id === id)

/** Δ vs período anterior calculado do conjunto filtrado (soma da série diária), não dos deltas globais. */
export function deltasFromSeries(points: DayPoint[]): Deltas | undefined {
  const cur = points.reduce((a, p) => ({ spend: a.spend + p.spend, conversions: a.conversions + p.conversions, revenue: a.revenue + p.revenue }), { spend: 0, conversions: 0, revenue: 0 })
  const prev = points.reduce((a, p) => ({ spend: a.spend + p.prevSpend, conversions: a.conversions + p.prevConversions, revenue: a.revenue + p.prevRevenue }), { spend: 0, conversions: 0, revenue: 0 })
  if (!cur.spend || !prev.spend) return undefined
  const c = aggregate([cur])
  const p = aggregate([prev])
  const d = (a: number, b: number) => (b ? ((a - b) / b) * 100 : 0)
  const fmtDelta = (v: number) => `${v > 0 ? "+" : ""}${Math.round(v)}%`
  const tone = (v: number, higherIsBetter: boolean | null): "good" | "bad" | "neutral" =>
    higherIsBetter === null || Math.abs(v) < 0.5 ? "neutral" : (v > 0) === higherIsBetter ? "good" : "bad"
  const spend = d(c.spend, p.spend), conversions = d(c.conversions, p.conversions), cpl = d(c.cpl, p.cpl), roas = d(c.roas, p.roas)
  return {
    spend: { delta: fmtDelta(spend), tone: tone(spend, null) },
    conversions: { delta: fmtDelta(conversions), tone: tone(conversions, true) },
    cpl: { delta: fmtDelta(cpl), tone: tone(cpl, false) },
    roas: { delta: fmtDelta(roas), tone: tone(roas, true) },
  }
}
