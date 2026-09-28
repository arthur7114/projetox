// Seed do Início por empresa (PD-040): Norte e Clínica Aurora. Números e itens são fictícios
// e seguem os PROVISIONAL DEFAULTS de docs/product/detection-rules.md.

import { effectiveTarget, formatGoalValue, goalStatus } from "@/lib/goal-status"
import { activeCompany, activeCompanyId, type CompanyId } from "@/mocks/companies"
import { items as intelligence, type IntelligenceItem, type Severity } from "@/mocks/intelligence"
import { goals, PERIOD_ELAPSED } from "@/mocks/misc"

export type Domain = "commerce" | "growth"

export type Kpi = {
  id: string
  domain: Domain
  label: string
  value: string
  /** Δ vs período de comparação, já formatado (+12% · −3% · +0,1pp), com o sinal de menos tipográfico. */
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
  /** Grupo no bloco de Insights do Início (PD-068): o que vai bem ou o que pode melhorar. */
  tom: "bem" | "melhorar"
  /** Achado que diz a mesma coisa: com ele aberto em "Precisa de ação", a leitura não aparece duas vezes. */
  item?: string
  /** Fontes de que a leitura depende (PD-030): só elas podem marcá-la como leitura de dado velho. */
  sources: ("meta" | "google" | "ga4" | "shopify" | "nuvemshop" | "rdcrm")[]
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

export type TrendPoint = { day: string; revenue: number; spend: number; leads: number; orders: number; /** Sessões do site (GA4), acumuladas. */ sessions: number; /** Vendas do CRM, acumuladas (só com CRM · PD-069). */ vendas: number }

export const company = { id: activeCompanyId, name: activeCompany.name }

export const period = {
  label: "1–30 set",
  comparison: "vs período anterior",
  dataUntil: "19 set",
}

// Frase executiva (mock) derivada dos KPIs visíveis na visão + fila de atenção viva (PD-029).
// Uma frase por visão: a de E-commerce falando de ROAS na visão Demanda era um filtro de cartões,
// não um ponto de vista (critique 01 · 2026-09-22). Nunca fixar o número: a Home passa a contagem.
const SUMMARY_LEADS: Record<CompanyId, Record<string, string>> = {
  norte: {
    ecommerce: "Receita cresce e ROAS está na meta.",
    marketing: "Investimento acima do ritmo do orçamento e CPA acima da meta, com ROAS na meta.",
    // "a conversão" era a taxa: com a Norte falando conversões (Q35 A), "taxa de conversão" por extenso.
    vendas: "Pedidos e ticket médio crescem, e a taxa de conversão está na meta.",
    demanda: "Conversões crescem e a taxa de conversão está na meta, mas o CPA segue acima dela.",
  },
  // Sem loja só existem as visões de mídia (home-data.ts › viewsFor).
  aurora: {
    demanda: "Leads no ritmo da meta, mas 8% abaixo do período anterior, e o CPL sobe 14%.",
    marketing: "Investimento no ritmo do orçamento. O CPL sobe 14%, puxado por duas campanhas da Meta Ads.",
  },
}
const SUMMARY_LEAD = SUMMARY_LEADS[activeCompanyId]
/** Título do achado com a campanha ou o produto quando o título não os nomeia: na Aurora há dois "CPL +…". */
const comEntidade = (title: string) => {
  const i = intelligence.find((x) => x.title === title)
  return i && (i.entity.kind === "campaign" || i.entity.kind === "product") && !title.includes(i.entity.name) ? `${title} em ${i.entity.name}` : title
}
// A cauda cita o achado mais grave da fila (severidade × recência), não um texto fixo: com o estouro de
// orçamento (PD-038) a frase fixa "CPL segue acima da meta" apontava para o problema menor.
export const summaryFor = (view: string, needsAction: number, top?: string) => {
  const lead = SUMMARY_LEAD[view] ?? Object.values(SUMMARY_LEAD)[0]
  if (needsAction === 0) return `${lead} Nada precisa de ação.`
  const acao = `${needsAction} ${needsAction === 1 ? "achado precisa" : "achados precisam"} de ação`
  return top ? `${lead} ${acao}. Mais grave: ${comEntidade(top)}.` : `${lead} ${acao}.`
}

/** Rótulo e status da meta vêm de Goals: uma meta, um status, na Home e em /goals. */
function kpiGoal(id: string): Kpi["goal"] {
  const g = goals.find((x) => x.kpi === id)
  if (!g || g.current === null) return undefined
  return {
    label: `${g.metric === "Orçamento" ? "orçamento" : "meta"} ${formatGoalValue(g.target, g.unit)}`,
    status: goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter),
  }
}

// Função por empresa: `kpiGoal` lê as metas da empresa ativa, então só a lista dela é montada.
const KPIS: Record<CompanyId, () => Kpi[]> = {
  norte: () => [
  { id: "revenue", domain: "commerce", label: "Receita", value: "R$\u00a0180.000", delta: "+12%", deltaTone: "good", goal: kpiGoal("revenue"), to: "/commerce" },
  { id: "orders", domain: "commerce", label: "Pedidos", value: "1.240", delta: "+9%", deltaTone: "good", to: "/commerce" },
  { id: "cvr", domain: "commerce", label: "Taxa de conversão", value: "2,1%", delta: "+0,1pp", deltaTone: "good", goal: kpiGoal("cvr"), to: "/commerce" },
  { id: "spend", domain: "growth", label: "Investimento", value: "R$\u00a042.000", delta: "+8%", deltaTone: "neutral", goal: kpiGoal("spend"), to: "/performance" },
  { id: "roas", domain: "growth", label: "ROAS", value: "4,3x", delta: "+6%", deltaTone: "good", goal: kpiGoal("roas"), to: "/performance" },
  // A Norte vende (Q35 A): o custo por resultado é o CPA e o resultado da mídia são conversões. Ids ficam `cpl` e `leads`.
  { id: "cpl", domain: "growth", label: "CPA", value: "R$\u00a050", delta: "−3%", deltaTone: "good", goal: kpiGoal("cpl"), to: "/performance" },
  // KPIs das outras visões do Início (PD-029). Coerentes com os agregados: ticket = 180.000 / 1.240;
  // sessões = pedidos / 2,1%; conversões = investimento / CPA; novos clientes = store.newCustomers.
  { id: "aov", domain: "commerce", label: "Ticket médio", value: "R$\u00a0145", delta: "+3%", deltaTone: "good", to: "/commerce" },
  { id: "sessions", domain: "commerce", label: "Sessões", value: "59.000", delta: "+6%", deltaTone: "good", to: "/commerce" },
  { id: "newCustomers", domain: "commerce", label: "% de clientes novos", value: "68%", delta: "+2pp", deltaTone: "good", to: "/commerce" },
  { id: "leads", domain: "growth", label: "Conversões", value: "840", delta: "+11%", deltaTone: "good", to: "/performance" },
  // CTR e CPM abrem a visão Mídia do Desempenho (Q36 A).
  { id: "ctr", domain: "growth", label: "CTR", value: "1,4%", delta: "0,0pp", deltaTone: "neutral", to: "/performance?visao=midia" },
  { id: "cpm", domain: "growth", label: "CPM", value: "R$\u00a032", delta: "+9%", deltaTone: "bad", to: "/performance?visao=midia" },
  // Visão Marketing (PD-067), a leitura de marca: GA4 (visualizações, tempo), Instagram pela conexão da Meta (Q66 A) e a
  // entrega da mídia. Impressões = investimento ÷ CPM × 1.000 (42.000 ÷ 32); Δ = investimento +8% com CPM +9%.
  { id: "pageviews", domain: "growth", label: "Visualizações de página", value: "212.000", delta: "+7%", deltaTone: "good", to: "/dashboards/pago-organico" },
  { id: "sessionTime", domain: "growth", label: "Tempo médio de sessão", value: "2min 14s", delta: "+5%", deltaTone: "good", to: "/dashboards/pago-organico" },
  { id: "followers", domain: "growth", label: "Seguidores", value: "48.300", delta: "+2,5%", deltaTone: "good", to: "/dashboards/pago-organico" },
  { id: "impressions", domain: "growth", label: "Impressões", value: "1.312.500", delta: "−1%", deltaTone: "neutral", to: "/performance?visao=midia" },
  { id: "frequency", domain: "growth", label: "Frequência", value: "2,9", delta: "+0,4", deltaTone: "bad", to: "/performance?visao=midia" },
  ],
  // Clínica Aurora: sem receita, pedido nem ticket (não tem loja). Leads = 465 · CPL = 18.600 / 465 = R$ 40;
  // sessões do site no GA4 = 14.100 → taxa de conversão 465 / 14.100 = 3,3%. Os Δ fecham com Desempenho
  // (investimento +5% · leads −8% · CPL +14%).
  aurora: () => [
    { id: "spend", domain: "growth", label: "Investimento", value: "R$\u00a018.600", delta: "+5%", deltaTone: "neutral", goal: kpiGoal("spend"), to: "/performance" },
    { id: "leads", domain: "growth", label: "Leads", value: "465", delta: "−8%", deltaTone: "bad", goal: kpiGoal("leads"), to: "/performance" },
    { id: "cpl", domain: "growth", label: "CPL", value: "R$\u00a040", delta: "+14%", deltaTone: "bad", goal: kpiGoal("cpl"), to: "/performance" },
    { id: "ctr", domain: "growth", label: "CTR", value: "1,6%", delta: "−0,2pp", deltaTone: "bad", to: "/performance?visao=midia" },
    { id: "cpm", domain: "growth", label: "CPM", value: "R$\u00a024", delta: "+3%", deltaTone: "bad", to: "/performance?visao=midia" },
    { id: "sessions", domain: "growth", label: "Sessões do site", value: "14.100", delta: "−3%", deltaTone: "bad", to: "/performance" },
    { id: "cvr", domain: "growth", label: "Taxa de conversão", value: "3,3%", delta: "−0,2pp", deltaTone: "bad", goal: kpiGoal("cvr"), to: "/performance" },
    // Impressões = 18.600 ÷ 24 × 1.000; Δ = investimento +5% com CPM +3%.
    { id: "pageviews", domain: "growth", label: "Visualizações de página", value: "38.900", delta: "−2%", deltaTone: "bad", to: "/dashboards/pago-organico" },
    { id: "sessionTime", domain: "growth", label: "Tempo médio de sessão", value: "1min 48s", delta: "−4%", deltaTone: "bad", to: "/dashboards/pago-organico" },
    { id: "followers", domain: "growth", label: "Seguidores", value: "6.840", delta: "+3%", deltaTone: "good", to: "/dashboards/pago-organico" },
    { id: "impressions", domain: "growth", label: "Impressões", value: "775.000", delta: "+2%", deltaTone: "neutral", to: "/performance?visao=midia" },
    { id: "frequency", domain: "growth", label: "Frequência", value: "3,4", delta: "+0,6", deltaTone: "bad", to: "/performance?visao=midia" },
    // Lead qualificado pelo formulário e funil do RD Station CRM (PD-069 · mocks/crm.ts): 290 de 465 leads; 140 avaliações
    // agendadas e 38 tratamentos fechados. Custo por etapa = investimento de mídia ÷ etapa (18.600 ÷ 140 · ÷ 38). Agosto:
    // 318 MQL, 158 avaliações, 41 fechados, investimento 17.714 (o Δ de +5%).
    { id: "mql", domain: "growth", label: "MQL", value: "290", delta: "−9%", deltaTone: "bad", to: "/dashboards/vendas" },
    { id: "reunioes", domain: "growth", label: "Avaliações agendadas", value: "140", delta: "−11%", deltaTone: "bad", goal: kpiGoal("reunioes"), to: "/dashboards/vendas" },
    { id: "vendas", domain: "growth", label: "Tratamentos fechados", value: "38", delta: "−7%", deltaTone: "bad", goal: kpiGoal("vendas"), to: "/dashboards/vendas" },
    { id: "custoReuniao", domain: "growth", label: "Custo por avaliação", value: "R$\u00a0133", delta: "+19%", deltaTone: "bad", goal: kpiGoal("custoReuniao"), to: "/dashboards/vendas" },
    { id: "custoVenda", domain: "growth", label: "Custo por tratamento", value: "R$\u00a0489", delta: "+13%", deltaTone: "bad", goal: kpiGoal("custoVenda"), to: "/dashboards/vendas" },
    { id: "taxaLeadVenda", domain: "growth", label: "Lead para tratamento", value: "8,2%", delta: "+0,1pp", deltaTone: "good", goal: kpiGoal("taxaLeadVenda"), to: "/dashboards/vendas" },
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

/** Item do Feed → cartão de oportunidade da Home. O título do cartão é a entidade; a linha repete o
 *  achado sem ela ("Google Ads: orçamento ocioso" → "Orçamento ocioso · 79% do ritmo previsto…"). */
export const toOpportunity = (i: IntelligenceItem): Opportunity => {
  const achado = i.title.replace(`${i.entity.name}: `, "")
  return {
    id: i.id,
    title: i.entity.name,
    evidence: `${achado.charAt(0).toUpperCase()}${achado.slice(1)} · ${i.summary}`,
    domain: i.domain === "E-commerce" ? "commerce" : "growth",
    actionLabel: "Abrir",
    to: i.entity.to ?? `/intelligence/${i.id}`,
  }
}

// Snapshot inicial (usado por testes e pelo contexto inicial); a Home usa a fila viva.
export const attention: { total: number; items: AttentionItem[] } = {
  total: openItems.filter((i) => i.group === "action").length,
  items: openItems.filter((i) => i.group === "action").slice(0, 3).map(toAttentionItem),
}

const CHANGES: Record<CompanyId, ChangeItem[]> = {
  norte: [
  // A conta está 47% acima do orçamento (c4 · B1): a recomendação de c1 move verba, não aumenta o total.
  { id: "c1", tom: "bem", sources: ["shopify", "google"], dado: "Receita +12%", interpretacao: "Busca | Marca e Genérico concentrou a maior parte do crescimento.", recomendacao: "Avaliar mover para a Busca | Marca e Genérico parte da verba da Meta Ads, sem aumentar o total." },
  { id: "c2", tom: "melhorar", item: "mock-cpl-campaign-x", sources: ["meta"], dado: "CPA +21% na Prospecção | Coleção Primavera", interpretacao: "O CPM subiu 18% com o CTR estável, e o clique ficou mais caro.", hipotese: "O público Lookalike 1% pode ter saturado (frequência 3,8) e encarecido o CPM." },
  { id: "c3", tom: "bem", sources: ["ga4", "shopify"], dado: "Sessões do e-commerce +6%, taxa de conversão +0,1pp", interpretacao: "Com mais sessões e conversão um pouco maior, os pedidos subiram 9%, e o ticket médio subiu 3%." },
  { id: "c4", tom: "melhorar", item: "mock-budget-pacing", sources: ["meta", "google"], dado: "Investimento projetado em R$\u00a066.300 para um orçamento de R$\u00a045.000", interpretacao: "A Meta Ads já gastou R$\u00a024.000 de R$\u00a09.000 previstos. O Google Ads está em 79% do próprio ritmo, com ROAS 5,1x.", recomendacao: "Rever o orçamento do mês ou o orçamento diário da Meta Ads antes de mexer no Google Ads." },
  ],
  aurora: [
    { id: "ca1", tom: "melhorar", item: "aurora-cpl-alinhadores", sources: ["meta"], dado: "CPL +38% em Leads | Alinhadores Invisíveis", interpretacao: "O CTR caiu 28% com o CPM estável. Menos gente clica, e cada lead custa mais.", hipotese: "O vídeo no ar há 5 semanas no conjunto Interesse ortodontia 25–45 (frequência 4,6) pode ter cansado o público." },
    { id: "ca2", tom: "melhorar", item: "aurora-cpl-implante", sources: ["meta", "ga4"], dado: "Envios do formulário −27% na página /implante-dentario", interpretacao: "Cliques e formulários iniciados seguem estáveis. O que caiu foi o envio, quase todo no celular.", recomendacao: "Testar o formulário no celular antes de mexer em anúncio ou orçamento." },
    { id: "ca3", tom: "bem", sources: ["google"], dado: "Leads +27% na Pesquisa | Implante Dentário", interpretacao: "Com CPL de R$\u00a033, é a campanha mais barata por lead, e o orçamento diário foi atingido em 6 dos últimos 7 dias.", recomendacao: "Levar para a Pesquisa | Implante Dentário parte da verba das campanhas da Meta Ads com CPL alto." },
    { id: "ca4", tom: "melhorar", sources: ["ga4"], dado: "Sessões do site −3%, taxa de conversão −0,2pp", interpretacao: "Menos visitas vindas de Alinhadores e menos envios em Implante explicam quase toda a queda de leads." },
    // Do CRM (PD-069): o lead mais barato da Meta não é o que agenda. Custo por avaliação = investimento ÷ avaliações
    // da campanha (5.300 ÷ 12 · 4.100 ÷ 55), com os números de mocks/crm.ts.
    { id: "ca5", tom: "melhorar", sources: ["rdcrm"], dado: "13% dos leads de Leads | Alinhadores Invisíveis viraram avaliação", interpretacao: "Na Pesquisa | Implante Dentário são 44%. Cada avaliação custa R$\u00a0442 em Alinhadores e R$\u00a075 na Pesquisa.", recomendacao: "Comparar as campanhas pelo custo por avaliação antes de mover verba, não só pelo CPL." },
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
    return { day: `${i + 1} set`, revenue: rev, spend }
  })
  const spendScale = 42_000 / raw[raw.length - 1].spend
  // Conversões acumuladas (série `leads`) = investimento acumulado / CPA da empresa (R$ 50): fecham em 840.
  // Pedidos acumulados = receita acumulada / ticket médio (R$ 145): fecha em 1.240.
  // Sessões acumuladas seguem a receita (o tráfego puxa a venda) e fecham em 59.000; a Norte não tem CRM.
  const points = raw.map((p) => ({ day: p.day, revenue: Math.round(p.revenue), spend: Math.round(p.spend * spendScale), leads: Math.round((p.spend * spendScale) / 50), orders: Math.round(p.revenue / (180_000 / 1_240)), sessions: Math.round((p.revenue / 180_000) * 59_000), vendas: 0 }))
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
    return { day: `${i + 1} set`, spend, leads }
  })
  const scale = 465 / raw[raw.length - 1].leads
  // Sessões do site seguem o investimento (a mídia traz a maior parte) e fecham em 14.100; tratamentos fechados seguem os
  // leads com uma semana de atraso (avaliação e orçamento) e fecham em 38.
  const leadsAcum = raw.map((p) => p.leads * scale)
  return {
    goal: 720,
    points: raw.map((p, i) => ({ day: p.day, revenue: 0, spend: Math.round(p.spend), leads: Math.round(leadsAcum[i]), orders: 0, sessions: Math.round((p.spend / 18_600) * 14_100), vendas: Math.round((leadsAcum[Math.max(0, i - 6)] / leadsAcum[raw.length - 7]) * 38 * (i < 6 ? i / 6 : 1)) })),
  }
}

export const trend: { goal: number; points: TrendPoint[] } = activeCompanyId === "aurora" ? auroraTrend() : norteTrend()

// Painéis por visão do Início (PD-067). De onde vem (Geração de demanda): o pago sai das campanhas de Desempenho; o
// orgânico é da loja (pedidos sem campanha: 1.240 − 840 = 400) na Norte. Na clínica o formulário só registra quem chega
// por campanha, e os contatos por WhatsApp e ligação não viram evento no GA4 (achado aurora-whatsapp): o orgânico é
// uma lacuna dita, não um zero.
const ORGANICO: Record<CompanyId, { canal: string; valor: number }[] | null> = {
  norte: [
    { canal: "Busca orgânica", valor: 176 },
    { canal: "Direto", valor: 124 },
    { canal: "E-mail e WhatsApp", valor: 64 },
    { canal: "Redes sociais", valor: 36 },
  ],
  aurora: null,
}
export const organico = ORGANICO[activeCompanyId]

/** Sessões por canal (GA4) na visão Marketing: somam as sessões do Início (59.000 · 14.100). */
const CANAIS: Record<CompanyId, { canal: string; sessoes: number }[]> = {
  norte: [
    { canal: "Mídia paga", sessoes: 27_100 },
    { canal: "Busca orgânica", sessoes: 15_300 },
    { canal: "Direto", sessoes: 9_400 },
    { canal: "Redes sociais", sessoes: 4_200 },
    { canal: "E-mail", sessoes: 3_000 },
  ],
  aurora: [
    { canal: "Mídia paga", sessoes: 9_300 },
    { canal: "Busca orgânica", sessoes: 2_600 },
    { canal: "Direto", sessoes: 1_450 },
    { canal: "Redes sociais", sessoes: 520 },
    { canal: "Outros", sessoes: 230 },
  ],
}
export const canais = CANAIS[activeCompanyId]
