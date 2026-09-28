// Seed de Commerce (Shopify · Nuvemshop + GA4) por empresa · 1–30 set · vs período anterior.
// Só a Norte tem loja: a Clínica Aurora não tem produto nem pedido, e E-commerce mostra "nenhuma loja
// conectada" (PD-040). As funções abaixo aceitam lista vazia sem dividir por zero.
// Totais fecham com a Home: Revenue R$ 180.000 (+12%) · Orders 1.240 (+9%) · Sessions 59k (+6%) · CVR 2,1% (+0,1pp).
// CVR = Orders / Sessions: com Orders +9% e Sessions +6% o ganho de conversão é ~0,1pp — o Δ do CVR
// nunca é escrito à mão, ele cai da aritmética dos outros dois.
import { fmt, parseDelta } from "@/lib/format"
import { activeCompanyId, type CompanyId } from "@/mocks/companies"
import { campaigns, type Campaign } from "@/mocks/performance"

export type CommerceMetric = "revenue" | "orders" | "aov" | "cvr" | "sessions"
export type Category = "Vestuário" | "Acessórios" | "Calçados"
export type Channel = "Loja online" | "Marketplace" | "Social"
export type ProductStatus = "Ativo" | "Esgotado" | "Inativo"

export const COMMERCE_METRICS: CommerceMetric[] = ["revenue", "orders", "aov", "cvr", "sessions"]
export const CATEGORIES: Category[] = ["Vestuário", "Acessórios", "Calçados"]
export const CHANNELS: Channel[] = ["Loja online", "Marketplace", "Social"]

export const commerceMetricMeta: Record<CommerceMetric, { label: string; goal?: number; higherIsBetter: boolean; delta: string; deltaTone: "good" | "bad" | "neutral"; unit: "brl" | "int" | "pct" }> = {
  revenue: { label: "Receita", goal: 200_000, higherIsBetter: true, delta: "+12%", deltaTone: "good", unit: "brl" },
  orders: { label: "Pedidos", higherIsBetter: true, delta: "+9%", deltaTone: "good", unit: "int" },
  aov: { label: "Ticket médio", higherIsBetter: true, delta: "+3%", deltaTone: "good", unit: "brl" },
  cvr: { label: "Taxa de conversão", goal: 2.0, higherIsBetter: true, delta: "+0,1pp", deltaTone: "good", unit: "pct" },
  sessions: { label: "Sessões", higherIsBetter: true, delta: "+6%", deltaTone: "good", unit: "int" },
}

export type Funnel = { sessions: number; addToCart: number; checkout: number; orders: number }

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
  funnel: Funnel
  /** Funil do período anterior, quando a fonte tem histórico por etapa. A detecção (C2 · C5) compara
   *  com o período anterior; sem esta série o funil só podia comparar com a loja e contradizia o
   *  achado ("nenhuma etapa abaixo da média" no produto com pagamento −45%). */
  prevFunnel?: Funnel
  deltas?: Partial<Record<"revenue" | "orders" | "units" | "sessions" | "cvr" | "aov", { delta: string; tone: "good" | "bad" | "neutral" }>>
}

const p = (id: string, name: string, sku: string, category: Category, price: number, status: ProductStatus, revenue: number, orders: number, sessions: number, delta: string, tone: "good" | "bad" | "neutral", channels: [number, number, number], funnelPct: [number, number]): Product => ({
  id, name, sku, category, price, status, store: "Shopify", revenue, orders, units: Math.round(orders * 1.06), sessions, delta, deltaTone: tone,
  channels: { "Loja online": channels[0], Marketplace: channels[1], Social: channels[2] },
  funnel: { sessions, addToCart: Math.round(sessions * funnelPct[0]), checkout: Math.round(sessions * funnelPct[1]), orders },
})

const NORTE: Product[] = [
  { ...p("mock-product-z", "Vestido Midi Linho", "VES-MIDI-LIN", "Vestuário", 149, "Ativo", 38_000, 310, 18_000, "−35%", "bad", [0.7, 0.2, 0.1], [0.117, 0.027]), deltas: { revenue: { delta: "−35%", tone: "bad" }, orders: { delta: "−38%", tone: "bad" }, sessions: { delta: "+2%", tone: "neutral" }, cvr: { delta: "−40%", tone: "bad" }, aov: { delta: "+4%", tone: "good" } },
    // Sessões +2% e pedidos −38% (deltas acima); carrinho estável; a passagem carrinho → pagamento cai de 42% para 23% (−45%, a evidência de C2).
    prevFunnel: { sessions: 17_650, addToCart: 2_065, checkout: 865, orders: 500 } },
  { ...p("mock-product-w", "Bolsa Tote Couro", "ACE-TOTE-COU", "Acessórios", 89, "Ativo", 22_000, 160, 21_000, "+5%", "good", [0.5, 0.1, 0.4], [0.06, 0.012]), deltas: { revenue: { delta: "+5%", tone: "good" }, orders: { delta: "+4%", tone: "good" }, sessions: { delta: "+30%", tone: "good" }, cvr: { delta: "−0,2pp", tone: "bad" }, aov: { delta: "+1%", tone: "neutral" } },
    // Sessões +30% e pedidos +4%: o tráfego novo chega e para antes do carrinho (7,5% → 6%), a evidência de C5.
    prevFunnel: { sessions: 16_150, addToCart: 1_212, checkout: 242, orders: 154 } },
  { ...p("mock-product-k", "Tênis Runner Pro", "CAL-RUN-PRO", "Calçados", 259, "Ativo", 19_000, 140, 6_000, "+18%", "good", [0.8, 0.15, 0.05], [0.14, 0.04]), deltas: { revenue: { delta: "+18%", tone: "good" }, orders: { delta: "+15%", tone: "good" }, sessions: { delta: "+9%", tone: "good" }, cvr: { delta: "+0,1pp", tone: "good" }, aov: { delta: "+2%", tone: "neutral" } },
    // Pedidos +15% com sessões +9%: a conversão sobe 0,1pp (era "+0,3pp", que não fechava com os dois Δ).
    prevFunnel: { sessions: 5_505, addToCart: 749, checkout: 210, orders: 122 } },
  // Histórico por etapa dos outros produtos (funil com histórico · PD-051): pedidos pelo Δ do produto, sessões +6% (o
  // padrão da série), e as taxas de cada etapa mudam menos de 20%, porque nenhum deles tem achado de funil aberto.
  { ...p("mock-product-a", "Camisa Linho Off-white", "VES-CAM-LIN", "Vestuário", 129, "Ativo", 21_000, 150, 3_200, "+11%", "good", [0.75, 0.2, 0.05], [0.16, 0.06]), prevFunnel: { sessions: 3_019, addToCart: 471, checkout: 172, orders: 135 } },
  { ...p("mock-product-b", "Calça Wide Leg Alfaiataria", "VES-WIDE-ALF", "Vestuário", 119, "Ativo", 18_000, 120, 2_600, "+7%", "good", [0.7, 0.25, 0.05], [0.15, 0.06]), prevFunnel: { sessions: 2_453, addToCart: 373, checkout: 151, orders: 112 } },
  { ...p("mock-product-c", "Cinto Couro Fivela Dourada", "ACE-CIN-DOU", "Acessórios", 69, "Ativo", 16_000, 110, 2_200, "+22%", "good", [0.6, 0.2, 0.2], [0.17, 0.06]), prevFunnel: { sessions: 2_075, addToCart: 332, checkout: 112, orders: 90 } },
  { ...p("mock-product-d", "Lenço Seda Estampado", "ACE-LEN-SED", "Acessórios", 79, "Ativo", 14_000, 90, 1_900, "−3%", "bad", [0.65, 0.3, 0.05], [0.14, 0.05]), prevFunnel: { sessions: 1_792, addToCart: 265, checkout: 97, orders: 93 } },
  // Esgotada no meio do mês: quem chega depois não consegue pôr no carrinho (carrinho −15% na etapa).
  { ...p("mock-product-e", "Sandália Tira Fina", "CAL-SAN-TIR", "Calçados", 229, "Esgotado", 12_000, 70, 1_600, "−12%", "bad", [0.8, 0.2, 0], [0.12, 0.05]), prevFunnel: { sessions: 1_509, addToCart: 214, checkout: 88, orders: 80 } },
  { ...p("mock-product-f", "Mocassim Camurça", "CAL-MOC-CAM", "Calçados", 199, "Ativo", 11_000, 50, 1_400, "+4%", "good", [0.85, 0.1, 0.05], [0.11, 0.04]), prevFunnel: { sessions: 1_321, addToCart: 148, checkout: 55, orders: 48 } },
  { ...p("mock-product-g", "Jaqueta Jeans Oversized", "VES-JAQ-OVR", "Vestuário", 99, "Inativo", 9_000, 40, 1_100, "−20%", "bad", [0.9, 0.1, 0], [0.1, 0.04]), prevFunnel: { sessions: 1_038, addToCart: 120, checkout: 55, orders: 50 } },
]

const PRODUCTS: Record<CompanyId, Product[]> = { norte: NORTE, aurora: [] }

/** Produtos de uma empresa qualquer (resumo do seletor e metas da outra empresa). */
export const productsFor = (id: CompanyId) => PRODUCTS[id]
export const products: Product[] = PRODUCTS[activeCompanyId]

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

const STORES: Record<CompanyId, { name: string; connections: string[]; newCustomers: number; refundRate: number }> = {
  norte: { name: "Loja Norte", connections: ["Shopify", "GA4"], newCustomers: 0.68, refundRate: 2.4 },
  aurora: { name: "", connections: [], newCustomers: 0, refundRate: 0 },
}
export const store = STORES[activeCompanyId]

// ---------------------------------------------------------------- séries diárias (dados até 19 set)
const shape = [5.2, 5.8, 6.1, 4.9, 5.5, 7.2, 8.1, 6.4, 6.0, 6.6, 7.0, 6.2, 5.9, 7.4, 8.8, 9.1, 7.7, 7.0, 6.3]
const prevShape = [6.0, 5.1, 5.4, 6.3, 5.8, 6.9, 7.3, 6.8, 5.7, 6.1, 6.5, 7.2, 6.4, 6.9, 7.8, 8.2, 7.1, 6.6, 6.0]
const w = (base: number[], salt: number) => { const x = base.map((v, i) => v * (1 + 0.1 * Math.sin(i * 1.3 + salt))); const s = x.reduce((a, b) => a + b, 0); return x.map((v) => v / s) }

export type CommerceDay = { day: string; revenue: number; orders: number; sessions: number; prevRevenue: number; prevOrders: number; prevSessions: number }

const pct = (d: string) => parseDelta(d) / 100

// A loja fecha em Revenue +12% · Orders +9% · Sessions +8% (seed da Home). Os deltas por produto foram
// escritos de forma independente e não somam esse total, então uma calibração global preserva a
// posição relativa de cada produto e faz o agregado sem filtro bater com os KPIs da loja.
const STORE_PREV = { revenue: 1 / 1.12, orders: 1 / 1.09, sessions: 1 / 1.06 }
let _cal: { revenue: number; orders: number; sessions: number } | null = null
function calibrate() {
  if (_cal) return _cal
  const tot = products.reduce((a, p) => ({ revenue: a.revenue + p.revenue, orders: a.orders + p.orders, sessions: a.sessions + p.sessions }), { revenue: 0, orders: 0, sessions: 0 })
  const raw = products.reduce(
    (a, p) => ({
      revenue: a.revenue + p.revenue / (1 + pct(p.deltas?.revenue?.delta ?? p.delta)),
      orders: a.orders + p.orders / (1 + pct(p.deltas?.orders?.delta ?? p.delta)),
      sessions: a.sessions + p.sessions / (1 + pct(p.deltas?.sessions?.delta ?? "+6%")),
    }),
    { revenue: 0, orders: 0, sessions: 0 }
  )
  _cal = {
    revenue: raw.revenue ? (tot.revenue * STORE_PREV.revenue) / raw.revenue : 1,
    orders: raw.orders ? (tot.orders * STORE_PREV.orders) / raw.orders : 1,
    sessions: raw.sessions ? (tot.sessions * STORE_PREV.sessions) / raw.sessions : 1,
  }
  return _cal
}

export function commerceSeries(list: Product[]): CommerceDay[] {
  const out: CommerceDay[] = Array.from({ length: 19 }, (_, i) => ({ day: `${i + 1} set`, revenue: 0, orders: 0, sessions: 0, prevRevenue: 0, prevOrders: 0, prevSessions: 0 }))
  list.forEach((pr, idx) => {
    const wr = w(shape, idx), wo = w(shape.map((v, i) => v * (1 + 0.08 * Math.cos(i + idx))), idx + 1), ws = w(shape, idx + 2)
    const pwr = w(prevShape, idx + 0.5), pwo = w(prevShape, idx + 1.5), pws = w(prevShape, idx + 2.5)
    // Um produto sozinho (detalhe do produto) fica com o próprio Δ do seed, o mesmo da tabela: a calibração da
    // loja inteira deslocava a linha do período anterior e o gráfico contradizia o número ao lado.
    const k = list.length === 1 ? { revenue: 1, orders: 1, sessions: 1 } : calibrate()
    const fr = k.revenue / (1 + pct(pr.deltas?.revenue?.delta ?? pr.delta)), fo = k.orders / (1 + pct(pr.deltas?.orders?.delta ?? pr.delta)), fs = k.sessions / (1 + pct(pr.deltas?.sessions?.delta ?? "+6%"))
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

export const period = { label: "1–30 set", dataUntil: "19 set", comparison: "vs período anterior" }

/** Δ vs período anterior do conjunto filtrado (soma da série diária), não os deltas fixos da loja. */
export function commerceDeltasFromSeries(days: CommerceDay[]): Partial<Record<CommerceMetric, { delta: string; tone: "good" | "bad" | "neutral" }>> | undefined {
  const cur = days.reduce((a, d) => ({ revenue: a.revenue + d.revenue, orders: a.orders + d.orders, sessions: a.sessions + d.sessions }), { revenue: 0, orders: 0, sessions: 0 })
  const prev = days.reduce((a, d) => ({ revenue: a.revenue + d.prevRevenue, orders: a.orders + d.prevOrders, sessions: a.sessions + d.prevSessions }), { revenue: 0, orders: 0, sessions: 0 })
  if (!cur.revenue || !prev.revenue) return undefined
  const aov = { cur: cur.orders ? cur.revenue / cur.orders : 0, prev: prev.orders ? prev.revenue / prev.orders : 0 }
  const cvr = { cur: cur.sessions ? (cur.orders / cur.sessions) * 100 : 0, prev: prev.sessions ? (prev.orders / prev.sessions) * 100 : 0 }
  const pctDelta = (a: number, b: number) => (b ? ((a - b) / b) * 100 : 0)
  const tone = (v: number): "good" | "bad" | "neutral" => (Math.abs(v) < 0.5 ? "neutral" : v > 0 ? "good" : "bad")
  const of = (a: number, b: number) => { const v = pctDelta(a, b); return { delta: fmt.delta(v), tone: tone(v) } }
  // CVR é percentual: Δ em pontos percentuais (PD-014).
  const cvrDiff = cvr.cur - cvr.prev
  return {
    revenue: of(cur.revenue, prev.revenue),
    orders: of(cur.orders, prev.orders),
    sessions: of(cur.sessions, prev.sessions),
    aov: of(aov.cur, aov.prev),
    cvr: { delta: fmt.delta(cvrDiff, "pp"), tone: tone(cvrDiff) },
  }
}

/** CVR média da loja — referência para comparar um produto (não é meta do produto). */
export const storeCvr = (() => {
  const t = aggregateProducts(products)
  return t.cvr
})()

/** Taxas médias do funil da loja (etapa sobre a anterior) — referência para achar a etapa fora do padrão. */
export const storeFunnelRates = (() => {
  const sum = products.reduce(
    (a, p) => ({ sessions: a.sessions + p.funnel.sessions, addToCart: a.addToCart + p.funnel.addToCart, checkout: a.checkout + p.funnel.checkout, orders: a.orders + p.funnel.orders }),
    { sessions: 0, addToCart: 0, checkout: 0, orders: 0 }
  )
  return {
    addToCart: sum.sessions ? sum.addToCart / sum.sessions : 0,
    checkout: sum.addToCart ? sum.checkout / sum.addToCart : 0,
    orders: sum.checkout ? sum.orders / sum.checkout : 0,
  }
})()

/**
 * Funil da loja no período anterior, como o GA4 mede a loja inteira: fecha com o Início (sessões +6%, pedidos +9%,
 * taxa de conversão de 2,0% para 2,1%). Não é a soma dos funis por produto do período anterior, e nem precisa ser: o
 * Δ de cada produto é o dele, e a queda do Vestido Midi Linho (500 → 310 pedidos) não cabe nos +9% da loja somada aos
 * Δ dos outros. Na loja, o pagamento cai 7,5% (o Vestido) e a passagem para o pedido sobe 9%.
 */
const STORE_PREV_FUNNEL: Record<CompanyId, Funnel | undefined> = {
  norte: { sessions: 55_660, addToCart: 5_733, checkout: 1_731, orders: 1_138 },
  aurora: undefined,
}

/**
 * Funil da loja num recorte do Explorador (Q38 B): a soma do funil dos produtos, que fecha com a tabela (sessões e
 * pedidos são os da linha de total). O período anterior da loja inteira é o da loja (acima); num recorte, a soma do
 * histórico por etapa dos produtos dele, e só quando todos o têm: somar parte deles compararia dois conjuntos.
 */
export function storeFunnel(list: Pick<Product, "id" | "funnel" | "prevFunnel">[]): Pick<Product, "funnel" | "prevFunnel"> {
  const soma = (fs: Funnel[]): Funnel => fs.reduce((a, f) => ({ sessions: a.sessions + f.sessions, addToCart: a.addToCart + f.addToCart, checkout: a.checkout + f.checkout, orders: a.orders + f.orders }), { sessions: 0, addToCart: 0, checkout: 0, orders: 0 })
  const lojaInteira = list.length > 0 && list.length === products.length && products.every((p) => list.some((x) => x.id === p.id))
  if (lojaInteira) return { funnel: soma(list.map((p) => p.funnel)), prevFunnel: STORE_PREV_FUNNEL[activeCompanyId] }
  const anteriores = list.map((p) => p.prevFunnel).filter((f) => f !== undefined)
  return { funnel: soma(list.map((p) => p.funnel)), prevFunnel: list.length > 0 && anteriores.length === list.length ? soma(anteriores) : undefined }
}

export type FunnelStepKey = keyof Funnel
export type FunnelStep = {
  key: FunnelStepKey
  label: string
  value: number
  /** Etapa sobre a anterior (0–1); `null` no início do funil. */
  rate: number | null
  /** Mesma taxa na média da loja. */
  storeRate: number | null
  /** Mesma taxa no período anterior, quando há histórico. */
  prevRate: number | null
  /** Variação da taxa contra o período anterior, em % (−45 = caiu 45%). */
  vsPrev: number | null
  /** Distância da taxa para a média da loja, em % (−17 = 17% abaixo). */
  vsStore: number | null
}
export type FunnelDiagnosis = { steps: FunnelStep[]; weakest: { key: FunnelStepKey; label: string; basis: "anterior" | "loja"; pct: number } | null }

const FUNNEL_LABEL: Record<FunnelStepKey, string> = { sessions: "Sessões", addToCart: "Carrinho", checkout: "Pagamento", orders: "Pedidos" }
const FUNNEL_KEYS: FunnelStepKey[] = ["sessions", "addToCart", "checkout", "orders"]

/**
 * Diagnóstico do funil de um produto, uma função só para o detalhe do produto e o Perguntar à IA.
 * A etapa destacada é a que mais caiu **contra o período anterior** (a comparação que a detecção faz);
 * sem histórico, a que mais fica abaixo da média da loja. Só chama de queda a partir de 20%.
 */
export function funnelDiagnosis(p: Pick<Product, "funnel" | "prevFunnel">): FunnelDiagnosis {
  const steps: FunnelStep[] = FUNNEL_KEYS.map((key, i) => {
    const value = p.funnel[key]
    if (i === 0) return { key, label: FUNNEL_LABEL[key], value, rate: null, storeRate: null, prevRate: null, vsPrev: null, vsStore: null }
    const before = FUNNEL_KEYS[i - 1]
    const rate = p.funnel[before] ? value / p.funnel[before] : null
    const storeRate = storeFunnelRates[key as "addToCart" | "checkout" | "orders"] || null
    const prevRate = p.prevFunnel && p.prevFunnel[before] ? p.prevFunnel[key] / p.prevFunnel[before] : null
    return {
      key,
      label: FUNNEL_LABEL[key],
      value,
      rate,
      storeRate,
      prevRate,
      vsPrev: rate !== null && prevRate ? (rate / prevRate - 1) * 100 : null,
      vsStore: rate !== null && storeRate ? (rate / storeRate - 1) * 100 : null,
    }
  })
  const pior = (basis: "anterior" | "loja") =>
    steps
      .map((s) => ({ key: s.key, label: s.label, basis, pct: (basis === "anterior" ? s.vsPrev : s.vsStore) ?? 0 }))
      .sort((a, b) => a.pct - b.pct)[0]
  const vsPrev = p.prevFunnel ? pior("anterior") : null
  const vsStore = pior("loja")
  const weakest = vsPrev && vsPrev.pct <= -20 ? vsPrev : vsStore && vsStore.pct <= -20 ? vsStore : null
  return { steps, weakest }
}

// ---------------------------------------------------------------- conteúdo novo do E-commerce (PD-075 · Q67–Q71)

/**
 * Cliques no botão de WhatsApp da loja (Q71 A): o evento do GA4. Na Norte o evento existe nas páginas de produto; no
 * carrinho e na página inicial o botão não tem evento, e a Auditoria aponta (achado `norte-whatsapp-evento`).
 */
export type StoreWhatsapp = { cliques: number; delta: string; tone: "good" | "bad" | "neutral"; medidoEm: string; semEvento: string[] }
const WHATSAPP: Record<CompanyId, StoreWhatsapp | null> = {
  norte: { cliques: 1_180, delta: "+14%", tone: "good", medidoEm: "páginas de produto", semEvento: ["carrinho", "página inicial"] },
  aurora: null,
}
export const storeWhatsapp = WHATSAPP[activeCompanyId]

/** Carrinho que não virou pedido (Q68 A): o que foi ao carrinho e não comprou, do funil do próprio produto. */
export function abandono(p: Pick<Product, "funnel" | "orders">) {
  const carrinhos = p.funnel.addToCart
  const abandonados = Math.max(0, carrinhos - p.orders)
  return { carrinhos, abandonados, taxa: carrinhos ? abandonados / carrinhos : 0 }
}

/**
 * Falta de estoque com visita (Q68 A): produto (ou tamanho) esgotado que continuou recebendo visitas, pelo status da
 * loja e pelas sessões do GA4. Quem chega não consegue pôr no carrinho. O ERP fica para depois (PD-006).
 */
export type StockGap = { productId: string; oque: string; desde: string; visitas: number; emDestaque?: string }
const STOCK: Record<CompanyId, StockGap[]> = {
  norte: [
    // A mesma esgotada no meio do mês do funil (carrinho −15%); segue na vitrine "Mais vendidos" (achado C7).
    { productId: "mock-product-e", oque: "Todos os tamanhos esgotados", desde: "11 set", visitas: 780, emDestaque: "Mais vendidos" },
    // O zerado de 3 set foi reposto (resolvido); agora faltam dois tamanhos.
    { productId: "mock-product-k", oque: "Tamanhos 38 e 39 esgotados", desde: "16 set", visitas: 410 },
  ],
  aurora: [],
}
export const stockGaps = STOCK[activeCompanyId]

/**
 * Base de clientes (Q69 A): da loja, pelos pedidos por cliente. Base = quem comprou nos últimos 12 meses. Os novos do
 * mês fecham com a loja: 68% dos 1.240 pedidos são de clientes novos (843).
 */
export type RfvSegmentId = "campeoes" | "fieis" | "novos" | "em-risco" | "parados"
export type RfvSegment = { id: RfvSegmentId; nome: string; regra: string; clientes: number; receita: number; ticket: number }
export type Customers = {
  base: number
  baseDelta: string
  novosMes: number
  novosDelta: string
  recompra: number
  recompraDelta: string
  entreCompras: number
  historico: { mes: string; base: number }[]
  segmentos: RfvSegment[]
}
const CUSTOMERS: Record<CompanyId, Customers | null> = {
  norte: {
    base: 6_420,
    baseDelta: "+3%",
    novosMes: 843,
    novosDelta: "+12%",
    recompra: 34,
    recompraDelta: "+2pp",
    entreCompras: 74,
    historico: [
      { mes: "abr", base: 5_620 },
      { mes: "mai", base: 5_790 },
      { mes: "jun", base: 5_940 },
      { mes: "jul", base: 6_080 },
      { mes: "ago", base: 6_230 },
      { mes: "set", base: 6_420 },
    ],
    // Soma 6.420 clientes e 100% da receita de 12 meses.
    segmentos: [
      { id: "campeoes", nome: "Campeões", regra: "4 compras ou mais, a última há menos de 30 dias", clientes: 380, receita: 0.24, ticket: 212 },
      { id: "fieis", nome: "Fiéis", regra: "2 ou 3 compras, a última há menos de 90 dias", clientes: 1_040, receita: 0.31, ticket: 168 },
      { id: "novos", nome: "Novos", regra: "Primeira compra nos últimos 90 dias", clientes: 1_610, receita: 0.18, ticket: 139 },
      { id: "em-risco", nome: "Em risco", regra: "Compravam com frequência, a última há 90 a 180 dias", clientes: 1_150, receita: 0.17, ticket: 151 },
      { id: "parados", nome: "Parados", regra: "Sem compra há mais de 180 dias", clientes: 2_240, receita: 0.1, ticket: 118 },
    ],
  },
  aurora: null,
}
export const customers = CUSTOMERS[activeCompanyId]

/**
 * Auditoria da loja (Q70 A): verificações com Ok · Problema · Não medido. Cada problema é um achado aberto em Achados
 * (`achado` = id em `mocks/intelligence.ts`), com a regra de `detection-rules.md` (Q3 · Q4 · C7).
 */
export type AuditStatus = "ok" | "problema" | "nao-medido"
export type AuditCheck = { id: string; titulo: string; status: AuditStatus; detalhe: string; fonte: string; achado?: string }
const AUDIT: Record<CompanyId, AuditCheck[]> = {
  norte: [
    { id: "banners", titulo: "Banners da página inicial", status: "problema", detalhe: "O banner Coleção Primavera leva a uma página que não existe.", fonte: "Shopify", achado: "norte-banner-404" },
    { id: "esgotado-vitrine", titulo: "Produto esgotado em destaque", status: "problema", detalhe: "A Sandália Tira Fina, esgotada desde 11 set, segue na vitrine Mais vendidos.", fonte: "Shopify e GA4", achado: "norte-esgotado-vitrine" },
    { id: "whatsapp-evento", titulo: "Clique no WhatsApp medido", status: "problema", detalhe: "Medido nas páginas de produto. No carrinho e na página inicial o botão não tem evento.", fonte: "GA4", achado: "norte-whatsapp-evento" },
    { id: "whatsapp-botao", titulo: "Botão de WhatsApp na loja", status: "ok", detalhe: "Presente na página inicial, nas páginas de produto e no carrinho.", fonte: "Shopify" },
    { id: "eventos-ga4", titulo: "Eventos de compra no GA4", status: "ok", detalhe: "Visualização, carrinho, pagamento e compra chegam todos os dias.", fonte: "GA4" },
    { id: "pixel-meta", titulo: "Pixel da Meta na loja", status: "ok", detalhe: "Carrinho e compra chegam à Meta Ads.", fonte: "Meta Ads" },
    { id: "frete", titulo: "Frete na página do produto", status: "nao-medido", detalhe: "A loja não expõe o cálculo de frete para leitura.", fonte: "Shopify" },
  ],
  aurora: [],
}
export const auditChecks = AUDIT[activeCompanyId]
