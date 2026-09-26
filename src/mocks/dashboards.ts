// Dashboards montados com peças (PD-066): os predefinidos novos (Meta Ads vs Google Ads · Pago vs orgânico · Campanhas
// que vendem ou convertem · Criativos · Produtos que mais vendem · Vendas), os que a pessoa pede à IA e a página
// compartilhada. Cada peça lê os mesmos seeds de Desempenho, E-commerce, Início e CRM: os números fecham com as telas.
// Não há arrastar nem editar peça (PD-003): a mudança é pedida de novo à IA.

import { fmt } from "@/lib/format"
import { activeCompany, activeCompanyId, vocab, type CompanyId } from "@/mocks/companies"
import { products, type Product } from "@/mocks/commerce"
import { crmFunnel } from "@/mocks/crm"
import { PLATFORMS, aggregate, campaigns, frequencyOf, type Campaign, type Platform } from "@/mocks/performance"
import { canais, kpis, organico, trend, type TrendPoint } from "@/mocks/seed"

// ---------------------------------------------------------------- métricas e dimensões

export type MetricId = "spend" | "conversions" | "cpl" | "roas" | "revenue" | "ctr" | "cpm" | "impressions" | "clicks" | "cpc" | "frequency" | "revenueStore" | "orders" | "cvrStore" | "sessions" | "leadsCrm" | "reunioes" | "taxaReuniao" | "custoReuniao"
export type Dimension = "plataforma" | "campanha" | "anuncio" | "produto" | "canal" | "campanha-crm"

const centavos = (v: number) => fmt.brlCentavos(v)
export const METRIC: Record<MetricId, { label: string; format: (v: number) => string; higherIsBetter: boolean }> = {
  spend: { label: "Investimento", format: (v) => fmt.brl(v), higherIsBetter: false },
  conversions: { label: vocab.resultado, format: (v) => fmt.int(Math.round(v)), higherIsBetter: true },
  cpl: { label: vocab.custo, format: (v) => fmt.brl(v), higherIsBetter: false },
  roas: { label: "ROAS", format: (v) => `${v.toFixed(1).replace(".", ",")}x`, higherIsBetter: true },
  revenue: { label: "Receita atribuída", format: (v) => fmt.brl(v), higherIsBetter: true },
  ctr: { label: "CTR", format: (v) => fmt.pct(v, 1), higherIsBetter: true },
  cpm: { label: "CPM", format: (v) => fmt.brl(v), higherIsBetter: false },
  impressions: { label: "Impressões", format: (v) => fmt.int(Math.round(v)), higherIsBetter: true },
  clicks: { label: "Cliques", format: (v) => fmt.int(Math.round(v)), higherIsBetter: true },
  cpc: { label: "Custo por clique", format: centavos, higherIsBetter: false },
  frequency: { label: "Frequência", format: (v) => v.toFixed(1).replace(".", ","), higherIsBetter: false },
  revenueStore: { label: "Receita", format: (v) => fmt.brl(v), higherIsBetter: true },
  orders: { label: "Pedidos", format: (v) => fmt.int(Math.round(v)), higherIsBetter: true },
  cvrStore: { label: "Taxa de conversão", format: (v) => fmt.pct(v, 1), higherIsBetter: true },
  sessions: { label: "Sessões", format: (v) => fmt.int(Math.round(v)), higherIsBetter: true },
  leadsCrm: { label: "Leads", format: (v) => fmt.int(Math.round(v)), higherIsBetter: true },
  reunioes: { label: crmFunnel?.nomes.reunioes ?? "Reuniões", format: (v) => fmt.int(Math.round(v)), higherIsBetter: true },
  taxaReuniao: { label: `Lead para ${crmFunnel?.nomes.reuniao ?? "reunião"}`, format: (v) => fmt.pct(v, 0), higherIsBetter: true },
  custoReuniao: { label: `Custo por ${crmFunnel?.nomes.reuniao ?? "reunião"}`, format: (v) => fmt.brl(v), higherIsBetter: false },
}
export const DIMENSION_LABEL: Record<Dimension, string> = { plataforma: "Plataforma", campanha: "Campanha", anuncio: "Anúncio", produto: "Produto", canal: "Canal", "campanha-crm": "Campanha" }

export type Row = { id: string; label: string; sub?: string; to?: string; values: Partial<Record<MetricId, number>> }

const totaisDe = (cs: Campaign[]) => {
  const t = aggregate(cs)
  const reach = cs.reduce((a, c) => a + (c.reach ?? 0), 0)
  return { ...t, frequency: reach ? t.impressions / reach : undefined }
}
const valoresMidia = (t: ReturnType<typeof totaisDe>): Row["values"] => ({ spend: t.spend, conversions: t.conversions, cpl: t.cpl, ...(activeCompany.hasStore ? { roas: t.roas, revenue: t.revenue } : {}), ctr: t.ctr, cpm: t.cpm, impressions: t.impressions, clicks: t.clicks, cpc: t.cpc, ...(t.frequency ? { frequency: t.frequency } : {}) })
const doFiltro = (plataforma?: Platform) => campaigns.filter((c) => !plataforma || c.platform === plataforma)

/** Linhas de uma dimensão, com todas as métricas que a dimensão tem. */
export function rowsOf(d: Dimension, plataforma?: Platform): Row[] {
  if (d === "plataforma") return PLATFORMS.map((p) => ({ id: p, label: p, values: valoresMidia(totaisDe(campaigns.filter((c) => c.platform === p))) }))
  if (d === "campanha") return doFiltro(plataforma).map((c) => ({ id: c.id, label: c.name, sub: c.platform, to: `/performance/campaigns/${c.id}`, values: { ...valoresMidia(totaisDe([c])), ...(frequencyOf(c) ? { frequency: frequencyOf(c) } : {}) } }))
  if (d === "anuncio")
    return doFiltro(plataforma).flatMap((c) =>
      c.children.flatMap((s) =>
        s.ads.map((a) => {
          const t = aggregate([a])
          const f = frequencyOf(s)
          return { id: a.id, label: a.name, sub: `${c.name} · ${s.name}`, to: `/performance/campaigns/${c.id}`, values: { spend: a.spend, conversions: a.conversions, cpl: t.cpl, ctr: a.ctr, cpm: t.cpm, impressions: a.impressions, clicks: a.clicks, ...(activeCompany.hasStore ? { roas: t.roas } : {}), ...(f ? { frequency: f } : {}) } }
        })
      )
    )
  if (d === "produto") return products.map((p: Product) => ({ id: p.id, label: p.name, sub: p.category, to: `/commerce/products/${p.id}`, values: { revenueStore: p.revenue, orders: p.orders, sessions: p.sessions, cvrStore: (100 * p.orders) / (p.sessions || 1) } }))
  if (d === "canal") return canais.map((c) => ({ id: c.canal, label: c.canal, values: { sessions: c.sessoes } }))
  // Leads por campanha que viraram reunião (CRM · PD-065): o custo por reunião usa o investimento da campanha.
  return (crmFunnel?.porCampanha ?? []).map((c) => {
    const camp = campaigns.find((x) => x.name === c.campanha)
    return { id: c.campanha, label: c.campanha, sub: camp?.platform, values: { leadsCrm: c.leads, reunioes: c.reunioes, taxaReuniao: (100 * c.reunioes) / (c.leads || 1), ...(camp && c.reunioes ? { custoReuniao: camp.spend / c.reunioes } : {}) } }
  })
}

/** Total de uma métrica sobre as campanhas (e a loja): o número que a peça "números" mostra. */
export function totalOf(m: MetricId, plataforma?: Platform): number | null {
  if (m === "revenueStore" || m === "orders" || m === "cvrStore") {
    if (!activeCompany.hasStore) return null
    const r = products.reduce((a, p) => a + p.revenue, 0)
    const o = products.reduce((a, p) => a + p.orders, 0)
    const s = products.reduce((a, p) => a + p.sessions, 0)
    return m === "revenueStore" ? r : m === "orders" ? o : (100 * o) / s
  }
  if (m === "sessions") return canais.reduce((a, c) => a + c.sessoes, 0)
  if (m === "leadsCrm" || m === "reunioes" || m === "taxaReuniao" || m === "custoReuniao") {
    if (!crmFunnel) return null
    return m === "leadsCrm" ? crmFunnel.leads : m === "reunioes" ? crmFunnel.reunioes : m === "taxaReuniao" ? (100 * crmFunnel.reunioes) / crmFunnel.leads : crmFunnel.investimento / crmFunnel.reunioes
  }
  const v = valoresMidia(totaisDe(doFiltro(plataforma)))[m]
  return v ?? null
}

// ---------------------------------------------------------------- peças

export type Widget = { titulo: string; largura: 4 | 6 | 12; fonte: string } & (
  | { kind: "numeros"; metricas?: MetricId[]; kpis?: string[]; plataforma?: Platform }
  | { kind: "barras"; metrica: MetricId; dimensao: Dimension; plataforma?: Platform; limite?: number; ordem?: "desc" | "asc" }
  | { kind: "tabela"; dimensao: Dimension; metricas: MetricId[]; plataforma?: Platform; limite?: number; ordenarPor?: MetricId; ordem?: "desc" | "asc" }
  | { kind: "serie"; serie: keyof Omit<TrendPoint, "day">; nome: string }
  | { kind: "divisao" }
  | { kind: "funil"; origem: "crm" | "loja" }
)

export type DashboardSpec = {
  id: string
  title: string
  /** O que mostra, em uma frase (predefinido) ou o pedido que o criou (personalizado). */
  description: string
  /** Para quem serve (PD-066): "Para quem …". */
  forWhom?: string
  widgets: Widget[]
  /** Personalizado: o pedido em texto e quando foi criado. */
  prompt?: string
  createdAt?: string
}

/** Linhas de uma peça de barras ou tabela, já ordenadas e cortadas. */
export function widgetRows(w: Extract<Widget, { kind: "barras" | "tabela" }>): Row[] {
  const by = w.kind === "barras" ? w.metrica : (w.ordenarPor ?? w.metricas[0])
  const ordem = w.ordem ?? "desc"
  return rowsOf(w.dimensao, w.plataforma)
    .filter((r) => r.values[by] !== undefined && (w.dimensao !== "anuncio" || (r.values.impressions ?? 0) > 0))
    .sort((a, b) => ((a.values[by] ?? 0) - (b.values[by] ?? 0)) * (ordem === "desc" ? -1 : 1))
    .slice(0, w.limite ?? 8)
}

const MIDIA = "Meta Ads e Google Ads"
const MIDIA_P = (p?: Platform) => p ?? MIDIA

/** Predefinidos novos da empresa ativa (PD-066). Os quatro de antes abrem os exploradores e não estão aqui. */
export function builtInDashboards(): DashboardSpec[] {
  const venda = activeCompany.hasStore
  const lista: DashboardSpec[] = [
    {
      id: "meta-vs-google",
      title: "Meta Ads vs Google Ads",
      description: venda ? `As duas plataformas lado a lado: investimento, ${vocab.resultados}, ${vocab.custo} e ROAS.` : `As duas plataformas lado a lado: investimento, ${vocab.resultados} e ${vocab.custo}.`,
      forWhom: "Para quem decide para onde vai a próxima verba",
      widgets: [
        { kind: "tabela", titulo: "Por plataforma", largura: 12, fonte: MIDIA, dimensao: "plataforma", metricas: venda ? ["spend", "conversions", "cpl", "roas", "ctr", "cpm"] : ["spend", "conversions", "cpl", "ctr", "cpm"] },
        { kind: "barras", titulo: "Investimento por campanha", largura: 6, fonte: MIDIA, metrica: "spend", dimensao: "campanha", limite: 8 },
        { kind: "barras", titulo: `${vocab.custo} por campanha, do menor ao maior`, largura: 6, fonte: MIDIA, metrica: "cpl", dimensao: "campanha", limite: 8, ordem: "asc" },
      ],
    },
    {
      id: "pago-organico",
      title: "Pago vs orgânico",
      description: "De onde vem o resultado e o tráfego do site, com as métricas de marca.",
      forWhom: "Para quem cuida da marca e do site",
      widgets: [
        { kind: "numeros", titulo: "Site e marca", largura: 12, fonte: "GA4 e Instagram (conexão da Meta)", kpis: ["sessions", "pageviews", "sessionTime", "followers"] },
        { kind: "divisao", titulo: venda ? "Pedidos pagos e orgânicos" : "Leads pagos e orgânicos", largura: 6, fonte: venda ? `${MIDIA} e Shopify` : MIDIA },
        { kind: "barras", titulo: "Sessões por canal", largura: 6, fonte: "GA4", metrica: "sessions", dimensao: "canal", limite: 6 },
      ],
    },
    venda
      ? {
          id: "campanhas-vendem",
          title: "Campanhas que vendem",
          description: "Receita atribuída, ROAS e conversões de cada campanha, da que mais vende à que menos vende.",
          forWhom: "Para quem responde pela receita da mídia",
          widgets: [
            { kind: "barras", titulo: "Receita atribuída por campanha", largura: 12, fonte: MIDIA, metrica: "revenue", dimensao: "campanha", limite: 8 },
            { kind: "tabela", titulo: "Campanhas", largura: 12, fonte: MIDIA, dimensao: "campanha", metricas: ["revenue", "roas", "conversions", "cpl", "spend"], ordenarPor: "revenue", limite: 12 },
          ],
        }
      : {
          id: "campanhas-convertem",
          title: "Campanhas que convertem",
          description: "Leads, CPL e CTR de cada campanha, da que mais converte à que menos converte.",
          forWhom: "Para quem precisa encher a agenda",
          widgets: [
            { kind: "barras", titulo: "Leads por campanha", largura: 12, fonte: MIDIA, metrica: "conversions", dimensao: "campanha", limite: 8 },
            { kind: "tabela", titulo: "Campanhas", largura: 12, fonte: MIDIA, dimensao: "campanha", metricas: ["conversions", "cpl", "ctr", "spend"], ordenarPor: "conversions", limite: 12 },
          ],
        },
    {
      id: "criativos",
      title: "Criativos",
      description: `Anúncios por CTR, ${vocab.custo} e frequência: os que cansaram e os que seguram.`,
      forWhom: "Para quem cuida dos criativos",
      widgets: [
        { kind: "numeros", titulo: "Entrega", largura: 12, fonte: MIDIA, kpis: ["ctr", "cpm", "frequency", "impressions"] },
        { kind: "tabela", titulo: "Anúncios de maior CTR", largura: 12, fonte: MIDIA, dimensao: "anuncio", metricas: ["ctr", "cpl", "spend", "frequency"], ordenarPor: "ctr", limite: 10 },
        { kind: "barras", titulo: "CTR mais baixo", largura: 12, fonte: MIDIA, metrica: "ctr", dimensao: "anuncio", limite: 6, ordem: "asc" },
      ],
    },
  ]
  if (venda)
    lista.push({
      id: "produtos",
      title: "Produtos que mais vendem",
      description: "Receita, pedidos e conversão por produto, e o funil da loja.",
      forWhom: "Para quem cuida do sortimento e das vitrines",
      widgets: [
        { kind: "barras", titulo: "Receita por produto", largura: 6, fonte: "Shopify", metrica: "revenueStore", dimensao: "produto", limite: 5 },
        { kind: "funil", titulo: "Funil da loja", largura: 6, fonte: "GA4 e Shopify", origem: "loja" },
        { kind: "tabela", titulo: "Produtos", largura: 12, fonte: "Shopify e GA4", dimensao: "produto", metricas: ["revenueStore", "orders", "sessions", "cvrStore"], ordenarPor: "revenueStore", limite: 10 },
      ],
    })
  if (crmFunnel)
    lista.push({
      id: "vendas",
      title: "Vendas",
      description: "Do lead à venda no CRM: leads qualificados, reuniões, vendas e o custo de cada etapa.",
      forWhom: "Para quem responde pela venda, não só pelo lead",
      widgets: [
        { kind: "numeros", titulo: "Funil do mês", largura: 12, fonte: "RD Station CRM", kpis: ["vendas", "reunioes", "custoReuniao", "custoVenda"] },
        { kind: "funil", titulo: "Funil de vendas", largura: 6, fonte: "RD Station CRM", origem: "crm" },
        { kind: "barras", titulo: `Lead que vira ${crmFunnel.nomes.reuniao}, por campanha`, largura: 6, fonte: "RD Station CRM e mídia", metrica: "taxaReuniao", dimensao: "campanha-crm", limite: 6 },
        { kind: "tabela", titulo: "Campanhas no CRM", largura: 12, fonte: "RD Station CRM e mídia", dimensao: "campanha-crm", metricas: ["leadsCrm", "reunioes", "taxaReuniao", "custoReuniao"], ordenarPor: "reunioes" },
      ],
    })
  return lista
}

/** Um personalizado por empresa no seed, para a lista não nascer vazia na demonstração (contrato 16). */
export const CUSTOM_SEED: Record<CompanyId, DashboardSpec[]> = {
  norte: [
    {
      id: "p-criativos-meta",
      title: "Criativos da Meta Ads",
      description: "criativos da meta com ctr, cpa e frequência",
      prompt: "criativos da meta com ctr, cpa e frequência",
      createdAt: "18 set",
      widgets: [
        { kind: "numeros", titulo: "Meta Ads", largura: 12, fonte: "Meta Ads", metricas: ["ctr", "cpl", "frequency", "spend"], plataforma: "Meta Ads" },
        { kind: "tabela", titulo: "Anúncios da Meta Ads", largura: 12, fonte: "Meta Ads", dimensao: "anuncio", metricas: ["ctr", "cpl", "frequency", "spend"], plataforma: "Meta Ads", ordenarPor: "ctr", limite: 10 },
      ],
    },
  ],
  aurora: [
    {
      id: "p-leads-meta",
      title: "Leads da Meta Ads por campanha",
      description: "leads e cpl por campanha da meta",
      prompt: "leads e cpl por campanha da meta",
      createdAt: "17 set",
      widgets: [
        { kind: "numeros", titulo: "Meta Ads", largura: 12, fonte: "Meta Ads", metricas: ["conversions", "cpl", "spend"], plataforma: "Meta Ads" },
        { kind: "barras", titulo: "Leads por campanha", largura: 6, fonte: "Meta Ads", metrica: "conversions", dimensao: "campanha", plataforma: "Meta Ads" },
        { kind: "barras", titulo: "CPL por campanha", largura: 6, fonte: "Meta Ads", metrica: "cpl", dimensao: "campanha", plataforma: "Meta Ads", ordem: "asc" },
      ],
    },
  ],
}
export const customSeed = CUSTOM_SEED[activeCompanyId]

// ---------------------------------------------------------------- dado das peças que não são linhas

export const kpiOf = (id: string) => kpis.find((k) => k.id === id)
export const seriePoints = (s: keyof Omit<TrendPoint, "day">) => trend.points.map((p) => ({ day: p.day, valor: p[s] }))

/** Pago e orgânico (a mesma leitura do painel do Início): orgânico `null` quando não é medido. */
export function divisao(): { pago: { canal: string; valor: number }[]; organico: { canal: string; valor: number }[] | null } {
  return { pago: PLATFORMS.map((p) => ({ canal: p, valor: campaigns.filter((c) => c.platform === p).reduce((a, c) => a + c.conversions, 0) })), organico }
}

/** Etapas do funil: CRM (leads → vendas) ou loja (sessões → pedidos). */
export function funil(origem: "crm" | "loja"): { nome: string; valor: number }[] | null {
  if (origem === "crm") return crmFunnel ? [{ nome: "Leads", valor: crmFunnel.leads }, { nome: "MQL", valor: crmFunnel.mql }, { nome: crmFunnel.nomes.reunioes, valor: crmFunnel.reunioes }, { nome: crmFunnel.nomes.vendas, valor: crmFunnel.vendas }] : null
  if (!activeCompany.hasStore) return null
  const f = products.reduce((a, p) => ({ s: a.s + p.funnel.sessions, c: a.c + p.funnel.addToCart, k: a.k + p.funnel.checkout, o: a.o + p.funnel.orders }), { s: 0, c: 0, k: 0, o: 0 })
  return [{ nome: "Sessões", valor: f.s }, { nome: "Carrinho", valor: f.c }, { nome: "Pagamento", valor: f.k }, { nome: "Pedidos", valor: f.o }]
}

/** Uma linha de texto por peça: contexto do Perguntar à IA e corpo do relatório enviado a partir do dashboard. */
export function summarize(w: Widget): { title: string; lines: string[] } {
  if (w.kind === "numeros") {
    const lines = (w.kpis ?? []).map((id) => kpiOf(id)).filter((k) => !!k).map((k) => `${k.label}: ${k.value}`)
    for (const m of w.metricas ?? []) {
      const v = totalOf(m, w.plataforma)
      if (v !== null) lines.push(`${METRIC[m].label}: ${METRIC[m].format(v)}`)
    }
    return { title: w.titulo, lines }
  }
  if (w.kind === "barras" || w.kind === "tabela") {
    const m = w.kind === "barras" ? w.metrica : (w.ordenarPor ?? w.metricas[0])
    return { title: w.titulo, lines: widgetRows(w).slice(0, 5).map((r) => `${r.label}: ${METRIC[m].format(r.values[m] ?? 0)}`) }
  }
  if (w.kind === "serie") {
    const pts = seriePoints(w.serie)
    return { title: w.titulo, lines: [`${w.nome} acumulado até ${pts[pts.length - 1]?.day}: ${w.serie === "spend" || w.serie === "revenue" ? fmt.brl(pts[pts.length - 1]?.valor ?? 0) : fmt.int(pts[pts.length - 1]?.valor ?? 0)}`] }
  }
  if (w.kind === "divisao") {
    const d = divisao()
    const pago = d.pago.reduce((a, x) => a + x.valor, 0)
    return { title: w.titulo, lines: [`Pago: ${fmt.int(pago)} (${d.pago.map((p) => `${p.canal} ${fmt.int(p.valor)}`).join(", ")})`, d.organico ? `Orgânico: ${fmt.int(d.organico.reduce((a, x) => a + x.valor, 0))}` : "Orgânico: não medido"] }
  }
  const f = funil(w.origem)
  return { title: w.titulo, lines: f ? f.map((e) => `${e.nome}: ${fmt.int(e.valor)}`) : ["Sem o conector"] }
}

export const fonteDe = (p?: Platform) => MIDIA_P(p)
