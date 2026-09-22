// Seed do Início por empresa (PD-040): Norte e Clínica Aurora. Números e itens são fictícios
// e seguem os PROVISIONAL DEFAULTS de docs/product/detection-rules.md.

import { effectiveTarget, goalStatus } from "@/lib/goal-status"
import { activeCompany, activeCompanyId, type CompanyId } from "@/mocks/companies"
import { items as intelligence, type IntelligenceItem, type Severity } from "@/mocks/intelligence"
import { goals, PERIOD_ELAPSED } from "@/mocks/misc"

export type Domain = "commerce" | "growth"

export type Kpi = {
  id: string
  domain: Domain
  label: string
  value: string
  /** Δ vs período de comparação, já formatado (+12% · -3% · +0,1pp). */
  delta: string
  /** Direção do Δ em relação ao que é bom para a métrica. */
  deltaTone: "good" | "bad" | "neutral"
  goal?: { label: string; status: "on-track" | "at-risk" | "below" }
  to: string
}

/** Severidade vem de Intelligence: uma definição só para Home, Feed, Detail e rails. */
export type { Severity } from "@/mocks/intelligence"

export type AttentionItem = {
  id: string
  severity: Severity
  title: string
  entity: string
  /** Rótulo da fonte ("Meta Ads" · "E-commerce"): a Home marca o item quando a fonte está fora do ar. */
  source: string
  since: string
  evidence: string
  to: string
}

export type EvidenceLayer = "dado" | "interpretacao" | "hipotese" | "recomendacao"

export type ChangeItem = {
  id: string
  /** Fontes de que a leitura depende (PD-030): só elas podem marcá-la como leitura de dado velho. */
  sources: ("meta" | "google" | "ga4" | "shopify" | "nuvemshop")[]
  dado: string
  interpretacao?: string
  hipotese?: string
  recomendacao?: string
}

export type Opportunity = {
  id: string
  title: string
  evidence: string
  domain: Domain
  actionLabel: string
  to: string
}

export type TrendPoint = { day: string; revenue: number; spend: number; leads: number; orders: number }

export const company = { id: activeCompanyId, name: activeCompany.name }

export const period = {
  label: "Set 01–30",
  comparison: "vs período anterior",
  dataUntil: "19 Set",
}

// Frase executiva (mock) derivada dos KPIs visíveis na visão + fila de atenção viva (PD-029).
// Uma frase por visão: a de E-commerce falando de ROAS na visão Demanda era um filtro de cartões,
// não um ponto de vista (critique 01 · 2026-09-22). Nunca fixar o número: a Home passa a contagem.
const SUMMARY_LEADS: Record<CompanyId, Record<string, string>> = {
  norte: {
    ecommerce: "Receita cresce e ROAS está na meta.",
    marketing: "Investimento acima do ritmo do orçamento, com ROAS na meta; CPL segue acima do teto.",
    vendas: "Pedidos e ticket médio crescem; conversão no alvo.",
    demanda: "Leads crescem, mas o CPL segue acima do teto; conversão no alvo.",
  },
  // Sem loja só existem as visões de mídia (home-data.ts › viewsFor).
  aurora: {
    demanda: "Leads no ritmo da meta, mas caindo: −8% contra o período anterior, com o CPL subindo 14%.",
    marketing: "Investimento no ritmo do orçamento; o CPL sobe 14%, puxado por duas campanhas da Meta.",
  },
}
const SUMMARY_LEAD = SUMMARY_LEADS[activeCompanyId]
// A cauda cita o item mais grave da fila (severidade × recência), não um texto fixo: com o estouro de
// orçamento (PD-038) a frase fixa "CPL segue acima da meta" apontava para o problema menor.
export const summaryFor = (view: string, needsAction: number, top?: string) => {
  const lead = SUMMARY_LEAD[view] ?? Object.values(SUMMARY_LEAD)[0]
  if (needsAction === 0) return `${lead} Nada precisa de atenção.`
  const atencao = `${needsAction} ${needsAction === 1 ? "ponto precisa" : "pontos precisam"} de atenção`
  return top ? `${lead} ${atencao}; o mais grave: ${top}.` : `${lead} ${atencao}.`
}

/** Rótulo e status da meta vêm de Goals: uma meta, um status, na Home e em /goals. */
function kpiGoal(id: string): Kpi["goal"] {
  const g = goals.find((x) => x.kpi === id)
  if (!g || g.current === null) return undefined
  const unit = (v: number) => (g.unit === "brl" ? `R$ ${Math.round(v).toLocaleString("pt-BR")}` : g.unit === "x" ? `${v.toFixed(1).replace(".", ",")}x` : g.unit === "int" ? Math.round(v).toLocaleString("pt-BR") : `${v.toFixed(1).replace(".", ",")}%`)
  return {
    label: `${g.metric === "Orçamento" ? "orçamento" : "meta"} ${unit(g.target)}`,
    status: goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter),
  }
}

// Função por empresa: `kpiGoal` lê as metas da empresa ativa, então só a lista dela é montada.
const KPIS: Record<CompanyId, () => Kpi[]> = {
  norte: () => [
  { id: "revenue", domain: "commerce", label: "Receita", value: "R$ 180.000", delta: "+12%", deltaTone: "good", goal: kpiGoal("revenue"), to: "/commerce" },
  { id: "orders", domain: "commerce", label: "Pedidos", value: "1.240", delta: "+9%", deltaTone: "good", to: "/commerce" },
  { id: "cvr", domain: "commerce", label: "Taxa de conversão", value: "2,1%", delta: "+0,1pp", deltaTone: "good", goal: kpiGoal("cvr"), to: "/commerce" },
  { id: "spend", domain: "growth", label: "Investimento", value: "R$ 42.000", delta: "+8%", deltaTone: "neutral", goal: kpiGoal("spend"), to: "/performance" },
  { id: "roas", domain: "growth", label: "ROAS", value: "4,3x", delta: "+6%", deltaTone: "good", goal: kpiGoal("roas"), to: "/performance" },
  { id: "cpl", domain: "growth", label: "CPL", value: "R$ 50", delta: "-3%", deltaTone: "good", goal: kpiGoal("cpl"), to: "/performance" },
  // KPIs das outras visões do Início (PD-029). Coerentes com os agregados: ticket = 180.000 / 1.240;
  // sessões = pedidos / 2,1%; leads = investimento / CPL; novos clientes = store.newCustomers.
  { id: "aov", domain: "commerce", label: "Ticket médio", value: "R$ 145", delta: "+3%", deltaTone: "good", to: "/commerce" },
  { id: "sessions", domain: "commerce", label: "Sessões", value: "59.000", delta: "+6%", deltaTone: "good", to: "/commerce" },
  { id: "newCustomers", domain: "commerce", label: "Novos clientes", value: "68%", delta: "+2pp", deltaTone: "good", to: "/commerce" },
  { id: "leads", domain: "growth", label: "Leads", value: "840", delta: "+11%", deltaTone: "good", to: "/performance" },
  { id: "ctr", domain: "growth", label: "CTR", value: "1,4%", delta: "0,0pp", deltaTone: "neutral", to: "/performance" },
  { id: "cpm", domain: "growth", label: "CPM", value: "R$ 32", delta: "+9%", deltaTone: "bad", to: "/performance" },
  ],
  // Clínica Aurora: sem receita, pedido nem ticket (não tem loja). Leads = 465 · CPL = 18.600 / 465 = R$ 40;
  // sessões do site no GA4 = 14.100 → taxa de conversão 465 / 14.100 = 3,3%. Os Δ fecham com Desempenho
  // (investimento +5% · leads −8% · CPL +14%).
  aurora: () => [
    { id: "spend", domain: "growth", label: "Investimento", value: "R$ 18.600", delta: "+5%", deltaTone: "neutral", goal: kpiGoal("spend"), to: "/performance" },
    { id: "leads", domain: "growth", label: "Leads", value: "465", delta: "-8%", deltaTone: "bad", goal: kpiGoal("leads"), to: "/performance" },
    { id: "cpl", domain: "growth", label: "CPL", value: "R$ 40", delta: "+14%", deltaTone: "bad", goal: kpiGoal("cpl"), to: "/performance" },
    { id: "ctr", domain: "growth", label: "CTR", value: "1,6%", delta: "-0,2pp", deltaTone: "bad", to: "/performance" },
    { id: "cpm", domain: "growth", label: "CPM", value: "R$ 24", delta: "+3%", deltaTone: "bad", to: "/performance" },
    { id: "sessions", domain: "growth", label: "Sessões do site", value: "14.100", delta: "-3%", deltaTone: "bad", to: "/performance" },
    { id: "cvr", domain: "growth", label: "Taxa de conversão", value: "3,3%", delta: "-0,2pp", deltaTone: "bad", goal: kpiGoal("cvr"), to: "/performance" },
  ],
}
export const kpis: Kpi[] = KPIS[activeCompanyId]()

/** Valor numérico de um KPI do Início ("R$ 145" → 145 · "1,4%" → 1.4 · "59.000" → 59000), para uma meta nova nascer com dado. */
export function kpiNumber(id: string): number | null {
  const k = kpis.find((x) => x.id === id)
  if (!k) return null
  const n = Number(k.value.replace(/[R$\s%x]/g, "").replace(/\./g, "").replace(",", "."))
  return Number.isFinite(n) ? n : null
}

const openItems = intelligence.filter((i) => i.status === "open")

/** Item do Feed → linha de "Needs attention" da Home. A Home lê a fila viva (triagem), não este snapshot. */
export const toAttentionItem = (i: IntelligenceItem): AttentionItem => ({
  id: i.id,
  severity: i.severity,
  title: i.title,
  entity: i.entity.name,
  source: i.source,
  since: i.since,
  evidence: i.summary,
  to: `/intelligence/${i.id}`,
})

/** Item do Feed → cartão de oportunidade da Home. */
export const toOpportunity = (i: IntelligenceItem): Opportunity => ({
  id: i.id,
  title: i.entity.name,
  evidence: `${i.title.replace(`${i.entity.name}: `, "")} · ${i.summary}`,
  domain: i.domain === "E-commerce" ? "commerce" : "growth",
  actionLabel: "Abrir",
  to: i.entity.to ?? `/intelligence/${i.id}`,
})

// Snapshot inicial (usado por testes e pelo contexto inicial); a Home usa a fila viva.
export const attention: { total: number; items: AttentionItem[] } = {
  total: openItems.filter((i) => i.group === "action").length,
  items: openItems.filter((i) => i.group === "action").slice(0, 3).map(toAttentionItem),
}

const CHANGES: Record<CompanyId, ChangeItem[]> = {
  norte: [
  { id: "c1", sources: ["shopify", "google"], dado: "Receita +12%", interpretacao: "Busca | Marca e Genérico concentrou a maior parte do crescimento.", recomendacao: "Avaliar aumento gradual do orçamento da Busca | Marca e Genérico." },
  { id: "c2", sources: ["meta"], dado: "CPL +21% na Prospecção | Coleção Primavera", interpretacao: "O CPM subiu 18% com CTR estável: o clique ficou mais caro.", hipotese: "Saturação do público Lookalike 1% (frequência 3,8) pode estar contribuindo." },
  { id: "c3", sources: ["ga4", "shopify"], dado: "Sessões do e-commerce +6%, CVR +0,1pp", interpretacao: "O crescimento de receita veio principalmente de mais tráfego, com ganho leve de conversão e ticket estável." },
  { id: "c4", sources: ["meta", "google"], dado: "Investimento projetado em R$ 66.300 para um orçamento de R$ 45.000", interpretacao: "A Meta Ads já gastou R$ 24.000 de R$ 9.000 previstos; o Google está em 79% do próprio ritmo, com ROAS 5,1x.", recomendacao: "Rever o orçamento do mês ou o investimento diário da Meta antes de mexer no Google." },
  ],
  aurora: [
    { id: "ca1", sources: ["meta"], dado: "CPL +38% na Leads | Alinhadores Invisíveis", interpretacao: "O CTR caiu 28% com CPM estável: o anúncio perdeu atenção, o leilão não ficou mais caro.", hipotese: "O mesmo vídeo roda há 5 semanas no conjunto Interesse ortodontia 25–45 (frequência 4,6)." },
    { id: "ca2", sources: ["meta", "ga4"], dado: "Envios do formulário −27% na página /implante-dentario", interpretacao: "Cliques e formulários iniciados seguem estáveis: a queda está no envio, quase toda no celular.", recomendacao: "Testar o formulário no celular antes de mexer em anúncio ou orçamento." },
    { id: "ca3", sources: ["google"], dado: "Leads +27% na Pesquisa | Implante Dentário", interpretacao: "Com CPL R$ 33 é a campanha mais barata por lead, e o orçamento diário foi atingido em 6 dos últimos 7 dias.", recomendacao: "Avaliar aumento gradual do orçamento da Pesquisa | Implante Dentário." },
    { id: "ca4", sources: ["ga4"], dado: "Sessões do site −3%, taxa de conversão −0,2pp", interpretacao: "Menos visitas vindas de Alinhadores e menos envios em Implante explicam quase toda a queda de leads." },
  ],
}
export const changes: ChangeItem[] = CHANGES[activeCompanyId]

export const opportunities: Opportunity[] = openItems.filter((i) => i.group === "opportunity").slice(0, 2).map(toOpportunity)

// Série acumulada do mês (R$), mesmo eixo. Fecha em Revenue R$ 180.000 e Spend R$ 42.000
// no dia 19 (coerente com os KPIs); meta de revenue do mês = R$ 200.000.
const norteTrend = (): { goal: number; points: TrendPoint[] } => {
  const shape = [5.2, 5.8, 6.1, 4.9, 5.5, 7.2, 8.1, 6.4, 6.0, 6.6, 7.0, 6.2, 5.9, 7.4, 8.8, 9.1, 7.7, 7.0, 6.3]
  const total = shape.reduce((a, b) => a + b, 0)
  const roasByDay = [3.6, 4.4, 4.4, 4.4, 4.4]
  let rev = 0
  let spend = 0
  const raw = shape.map((r, i) => {
    rev += (r / total) * 180_000
    spend += ((r / total) * 180_000) / roasByDay[i % roasByDay.length]
    return { day: `${String(i + 1).padStart(2, "0")} Set`, revenue: rev, spend }
  })
  const spendScale = 42_000 / raw[raw.length - 1].spend
  // Leads acumulados = investimento acumulado / CPL da company (R$ 50): fecha em 840.
  // Pedidos acumulados = receita acumulada / ticket médio (R$ 145): fecha em 1.240.
  const points = raw.map((p) => ({ day: p.day, revenue: Math.round(p.revenue), spend: Math.round(p.spend * spendScale), leads: Math.round((p.spend * spendScale) / 50), orders: Math.round(p.revenue / (180_000 / 1_240)) }))
  return { goal: 200_000, points }
}

// Clínica Aurora: investimento acumulado fecha em R$ 18.600 e leads em 465 no dia 19. O CPL do dia sobe
// de ~R$ 35 para ~R$ 46 na segunda quinzena (Alinhadores e Implante): a curva de leads achata no fim.
const auroraTrend = (): { goal: number; points: TrendPoint[] } => {
  const shape = [5.6, 6.0, 6.2, 5.1, 5.4, 6.8, 7.0, 6.1, 5.9, 6.3, 6.6, 6.0, 5.8, 6.4, 6.9, 7.1, 6.5, 6.2, 5.9]
  const total = shape.reduce((a, b) => a + b, 0)
  let spend = 0
  let leads = 0
  const raw = shape.map((r, i) => {
    const gasto = (r / total) * 18_600
    spend += gasto
    leads += gasto / (35 + 11 * (i / (shape.length - 1)))
    return { day: `${String(i + 1).padStart(2, "0")} Set`, spend, leads }
  })
  const scale = 465 / raw[raw.length - 1].leads
  return { goal: 720, points: raw.map((p) => ({ day: p.day, revenue: 0, spend: Math.round(p.spend), leads: Math.round(p.leads * scale), orders: 0 })) }
}

export const trend: { goal: number; points: TrendPoint[] } = activeCompanyId === "aurora" ? auroraTrend() : norteTrend()
