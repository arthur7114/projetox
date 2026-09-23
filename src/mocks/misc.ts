// Seeds de baixa profundidade (mock): Goals · Reports · Learn · Settings · Onboarding — por empresa (PD-040).

import { activeCompany, activeCompanyId, type CompanyId } from "@/mocks/companies"
import { aggregateProducts, productsFor } from "@/mocks/commerce"
import { aggregate, campaignsFor, type Platform } from "@/mocks/performance"

/** 19 de 30 dias decorridos (`period.dataUntil` em seed.ts): metas cumulativas são lidas por ritmo. */
export const PERIOD_ELAPSED = 19 / 30

export type GoalUnit = "brl" | "x" | "pct" | "int"
export type GoalScope = { label: string; to?: string }

/**
 * Meta do produto. `current` é **derivado do mesmo seed que as outras telas consomem** — antes
 * disso o CPL de Meta Ads aparecia como R$ 50 (o CPL da company) e o de Google como R$ 42, que não
 * existia em lugar nenhum (critique 07 · 2026-09-21). `null` = a fonte não tem dado para o escopo.
 */
export type Goal = {
  id: string
  metric: string
  scope: GoalScope
  /** Em métrica de custo (CPL · budget) atingir a meta é ficar abaixo dela. */
  higherIsBetter: boolean
  /** Acumula ao longo do período (Revenue · budget) → status por ritmo, não pelo alvo cheio. */
  cumulative: boolean
  /** KPI da Home que esta meta governa: uma meta, um status, nas duas telas. */
  kpi?: string
  unit: GoalUnit
  target: number
  current: number | null
  period: string
  source: string
}

/** Sessões do site no período (GA4). Na Norte são as da loja; na clínica, do site com formulário. */
const SITE_SESSIONS: Record<CompanyId, number> = { norte: aggregateProducts(productsFor("norte")).sessions, aurora: 14_100 }
export const siteSessions = SITE_SESSIONS[activeCompanyId]
/** Escopo de meta do site ou da loja da empresa (a taxa de conversão vive nele). */
export const siteScope: string = ({ norte: "Loja Norte", aurora: "Site clinicaaurora.com.br" } satisfies Record<CompanyId, string>)[activeCompanyId]

/** Metas de uma empresa, com `current` derivado do seed dela — o seletor lê a outra empresa sem trocar. */
export function goalsFor(id: CompanyId): Goal[] {
  const cs = campaignsFor(id)
  const platform = (name: Platform) => aggregate(cs.filter((c) => c.platform === name))
  const media = aggregate(cs)
  const store = aggregateProducts(productsFor(id))
  if (id === "aurora")
    // Leads no ritmo, CPL da empresa dentro do teto, Meta Ads no limite (R$ 43,6 × R$ 42) e a taxa de conversão
    // do site abaixo da meta, mas a menos de 10% dela: G1 não abre item (detection-rules.md).
    return [
      { id: "ga1", metric: "Leads", kpi: "leads", scope: { label: "Empresa", to: "/performance" }, higherIsBetter: true, cumulative: true, unit: "int", target: 720, current: media.conversions, period: "set 2026", source: "Meta Ads · Google Ads" },
      { id: "ga2", metric: "CPL", kpi: "cpl", scope: { label: "Empresa", to: "/performance" }, higherIsBetter: false, cumulative: false, unit: "brl", target: 42, current: media.cpl, period: "set 2026", source: "Meta Ads · Google Ads" },
      { id: "ga3", metric: "CPL", scope: { label: "Meta Ads", to: "/performance" }, higherIsBetter: false, cumulative: false, unit: "brl", target: 42, current: platform("Meta Ads").cpl, period: "set 2026", source: "Meta Ads" },
      { id: "ga4", metric: "CPL", scope: { label: "Google Ads", to: "/performance" }, higherIsBetter: false, cumulative: false, unit: "brl", target: 42, current: platform("Google Ads").cpl, period: "set 2026", source: "Google Ads" },
      { id: "ga5", metric: "Orçamento", kpi: "spend", scope: { label: "Empresa", to: "/performance" }, higherIsBetter: false, cumulative: true, unit: "brl", target: 30_000, current: media.spend, period: "set 2026", source: "Meta Ads · Google Ads" },
      { id: "ga6", metric: "Taxa de conversão", kpi: "cvr", scope: { label: "Site clinicaaurora.com.br", to: "/performance" }, higherIsBetter: true, cumulative: false, unit: "pct", target: 3.5, current: (100 * media.conversions) / SITE_SESSIONS.aurora, period: "set 2026", source: "GA4" },
    ]
  return [
  { id: "g1", metric: "Receita", kpi: "revenue", scope: { label: "Empresa · Loja Norte", to: "/commerce" }, higherIsBetter: true, cumulative: true, unit: "brl", target: 200_000, current: store.revenue, period: "set 2026", source: "Shopify" },
  { id: "g2", metric: "ROAS", kpi: "roas", scope: { label: "Empresa · todas as plataformas", to: "/performance" }, higherIsBetter: true, cumulative: false, unit: "x", target: 4.0, current: media.roas, period: "set 2026", source: "Meta Ads · Google Ads" },
  { id: "g3", metric: "CPA", kpi: "cpl", scope: { label: "Empresa", to: "/performance" }, higherIsBetter: false, cumulative: false, unit: "brl", target: 45, current: media.cpl, period: "set 2026", source: "Meta Ads · Google Ads" },
  { id: "g4", metric: "CPA", scope: { label: "Meta Ads", to: "/performance" }, higherIsBetter: false, cumulative: false, unit: "brl", target: 45, current: platform("Meta Ads").cpl, period: "set 2026", source: "Meta Ads" },
  { id: "g5", metric: "CPA", scope: { label: "Google Ads", to: "/performance" }, higherIsBetter: false, cumulative: false, unit: "brl", target: 45, current: platform("Google Ads").cpl, period: "set 2026", source: "Google Ads" },
  { id: "g6", metric: "Taxa de conversão", kpi: "cvr", scope: { label: "Loja Norte", to: "/commerce" }, higherIsBetter: true, cumulative: false, unit: "pct", target: 2.0, current: store.cvr, period: "set 2026", source: "GA4 · Shopify" },
  { id: "g7", metric: "Orçamento", kpi: "spend", scope: { label: "Empresa", to: "/performance" }, higherIsBetter: false, cumulative: true, unit: "brl", target: 45_000, current: media.spend, period: "set 2026", source: "Meta Ads · Google Ads" },
  // Plano do mês por plataforma (PD-038): é daqui que saem "R$ 9.000 previstos" (B1) e "R$ 36.000" (B2).
  // A Meta Ads gastou 2,7 vezes o previsto; o Google Ads está abaixo do próprio ritmo.
  { id: "g9", metric: "Orçamento", scope: { label: "Meta Ads", to: "/performance" }, higherIsBetter: false, cumulative: true, unit: "brl", target: 9_000, current: platform("Meta Ads").spend, period: "set 2026", source: "Meta Ads" },
  { id: "g10", metric: "Orçamento", scope: { label: "Google Ads", to: "/performance" }, higherIsBetter: false, cumulative: true, unit: "brl", target: 36_000, current: platform("Google Ads").spend, period: "set 2026", source: "Google Ads" },
  // Meta sem dado da fonte (estado exigido pelo contrato 07): Nuvemshop está desconectada.
  { id: "g8", metric: "Receita", scope: { label: "Loja Nuvemshop" }, higherIsBetter: true, cumulative: true, unit: "brl", target: 20_000, current: null, period: "set 2026", source: "Nuvemshop" },
  ]
}

export const goals: Goal[] = goalsFor(activeCompanyId)

export type GoalRule = {
  id: string
  /** Nome em pt-BR, igual ao que o Insight Detail imprime como handle de auditoria. */
  name: string
  family: "Meta" | "Variação" | "Orçamento" | "E-commerce" | "Qualidade"
  enabled: boolean
  /** Regra desligada pelo produto, não pelo usuário (Q3 suprime C6 — detection-rules.md). */
  suppressedBy?: string
}

// Um vocabulário só: os nomes são os de `detection-rules.md`, em português, como no Insight Detail.
export const goalRules: GoalRule[] = [
  { id: "G1", name: "Métrica de resultado abaixo da meta", family: "Meta", enabled: true },
  { id: "G2", name: "Métrica de custo acima da meta máxima", family: "Meta", enabled: true },
  { id: "G3", name: "Meta atingida ou no ritmo", family: "Meta", enabled: true },
  { id: "D1", name: "Queda em métrica de resultado", family: "Variação", enabled: true },
  { id: "D2", name: "Alta em métrica de custo", family: "Variação", enabled: true },
  { id: "D3", name: "Variação positiva", family: "Variação", enabled: true },
  { id: "B1", name: "Ritmo de gasto acima do previsto", family: "Orçamento", enabled: true },
  { id: "B2", name: "Ritmo de gasto abaixo do previsto", family: "Orçamento", enabled: true },
  { id: "C1", name: "Mudança em receita ou pedidos", family: "E-commerce", enabled: true },
  { id: "C2", name: "Queda de conversão com tráfego estável", family: "E-commerce", enabled: true },
  { id: "C3", name: "Produto em crescimento", family: "E-commerce", enabled: true },
  { id: "C4", name: "Produto em queda", family: "E-commerce", enabled: true },
  { id: "C5", name: "Muito tráfego, pouca conversão", family: "E-commerce", enabled: true },
  { id: "C6", name: "Campanha ativa em produto em queda", family: "E-commerce", enabled: true, suppressedBy: "Q3" },
  { id: "Q1", name: "Fonte desatualizada", family: "Qualidade", enabled: true },
  { id: "Q2", name: "Erro de sincronização ou autorização", family: "Qualidade", enabled: true },
  { id: "Q3", name: "Rastreamento ou histórico insuficiente", family: "Qualidade", enabled: true },
]

/** `entity` = relatório criado a partir de uma campanha ou produto: o corpo fala só dela. */
export type ReportEntity = { kind: "campaign" | "product"; id: string }
export type Report = { id: string; name: string; scope: string; sections: string[]; schedule: string; recipients: string; lastRun: string; format: string; entity?: ReportEntity }

/**
 * Agenda e histórico precisam concordar: antes r1 dizia "toda segunda" e tinha execuções em 09 e 16
 * de setembro, que são quartas, e r3 dizia "sexta" e rodava em 05 e 12, que são sábados
 * (critique 08 · 2026-09-21). Setembro de 2026: segundas 07 · 14 · 21 · sextas 04 · 11 · 18.
 * A última execução é a última ocorrência já decorrida dentro de `period.dataUntil` (19 set).
 */
const REPORTS: Record<CompanyId, Report[]> = {
  norte: [
  { id: "r1", name: "Executivo semanal", scope: "Empresa · 1–30 set vs anterior", sections: ["Resumo executivo", "Indicadores vs meta", "O que mudou", "Precisa de ação", "Recomendações"], schedule: "Toda segunda 08:00", recipients: "ceo@norte.com.br · growth@norte.com.br", lastRun: "14 set", format: "No aplicativo · e-mail" },
  { id: "r2", name: "Mídia · Meta Ads e Google Ads", scope: "Mídia · mensal", sections: ["Indicadores vs meta", "Campanhas", "Recomendações"], schedule: "Dia 1 · 09:00", recipients: "midia@norte.com.br", lastRun: "1 set", format: "No aplicativo" },
  { id: "r3", name: "E-commerce · produtos", scope: "E-commerce · semanal", sections: ["Indicadores vs meta", "Produtos", "Funil"], schedule: "Toda sexta 18:00", recipients: "ecommerce@norte.com.br", lastRun: "18 set", format: "No aplicativo · e-mail" },
  ],
  aurora: [
    { id: "ra1", name: "Resumo semanal da clínica", scope: "Empresa · 1–30 set vs anterior", sections: ["Resumo executivo", "Indicadores vs meta", "Precisa de ação", "Próximas ações"], schedule: "Toda segunda 08:00", recipients: "helena@clinicaaurora.com.br", lastRun: "14 set", format: "E-mail" },
    { id: "ra2", name: "Mídia · leads por campanha", scope: "Mídia · mensal", sections: ["Indicadores vs meta", "Campanhas", "Recomendações"], schedule: "Dia 1 · 09:00", recipients: "marketing@clinicaaurora.com.br", lastRun: "1 set", format: "No aplicativo" },
  ],
}
export const reports: Report[] = REPORTS[activeCompanyId]

export type ReportRun = { id: string; reportId: string; when: string; format: string; by: string; note: string }
const REPORT_RUNS: Record<CompanyId, ReportRun[]> = {
  norte: [
  { id: "run1", reportId: "r3", when: "18 set · 18:00", format: "No aplicativo · e-mail", by: "agenda", note: "Vestido Midi Linho com conversão −40%" },
  { id: "run2", reportId: "r1", when: "14 set · 08:00", format: "E-mail", by: "agenda", note: "CPA acima da meta destacado em Precisa de ação" },
  { id: "run3", reportId: "r3", when: "11 set · 18:00", format: "No aplicativo · e-mail", by: "agenda", note: "Bolsa Tote Couro em alta: sessões +30%" },
  { id: "run4", reportId: "r1", when: "7 set · 08:00", format: "E-mail", by: "agenda", note: "Receita +9% vs semana anterior" },
  { id: "run5", reportId: "r2", when: "1 set · 09:00", format: "No aplicativo", by: "agenda", note: "Fechamento de agosto: ROAS 4,1x" },
  { id: "run6", reportId: "r1", when: "28 ago · 14:12", format: "No aplicativo", by: "Arthur", note: "Gerado a partir do detalhe da Prospecção | Coleção Primavera" },
  ],
  aurora: [
    { id: "runa1", reportId: "ra1", when: "14 set · 08:00", format: "E-mail", by: "agenda", note: "Leads no ritmo da meta; CPL da Meta Ads no limite" },
    { id: "runa2", reportId: "ra1", when: "7 set · 08:00", format: "E-mail", by: "agenda", note: "Leads +12% na semana; Alinhadores com o menor CPL da Meta Ads" },
    { id: "runa3", reportId: "ra2", when: "1 set · 09:00", format: "No aplicativo", by: "agenda", note: "Fechamento de agosto: 702 leads, CPL R$ 38" },
  ],
}
export const reportRuns: ReportRun[] = REPORT_RUNS[activeCompanyId]

/** Próxima ocorrência da agenda, já sabendo que hoje é 21 set (segunda) e o dado vai até 19 set. */
export const NEXT_RUN: Record<string, string> = { r1: "21 set · 08:00", r2: "1 out · 09:00", r3: "25 set · 18:00", ra1: "21 set · 08:00", ra2: "1 out · 09:00" }

// Sem loja não há produto nem funil de compra para relatar (PD-040): as seções somem do assistente.
export const REPORT_SECTIONS = ["Resumo executivo", "Indicadores vs meta", "O que mudou", "Precisa de ação", "Campanhas", "Produtos", "Funil", "Recomendações", "Próximas ações"].filter((x) => activeCompany.hasStore || (x !== "Produtos" && x !== "Funil"))
/** Escopos de relatório da empresa: E-commerce só com loja. */
export const REPORT_SCOPES = ["Empresa · 1–30 set vs anterior", "Mídia · mensal", "E-commerce · semanal"].filter((x) => activeCompany.hasStore || !x.startsWith("E-commerce"))

// Formações vivem em `src/mocks/learn.ts`; `relatedCourse` aponta para o id de lá.
export type Asset = { id: string; title: string; category: string; format: string; downloads: number; relatedCourse?: string; agent?: string }
export const assets: Asset[] = [
  { id: "a1", title: "Plano de mídia mensal", category: "Planejamento", format: "XLSX", downloads: 312, relatedCourse: "c2", agent: "media-plan" },
  { id: "a2", title: "Matriz de campanhas", category: "Planejamento", format: "XLSX", downloads: 204, relatedCourse: "c2", agent: "media-plan" },
  { id: "a3", title: "Checagem de página de destino", category: "Conversão", format: "PDF", downloads: 528, relatedCourse: "c4", agent: "landing" },
  { id: "a4", title: "Modelos de texto para anúncios", category: "Comunicação", format: "DOCX", downloads: 761, agent: "content" },
  { id: "a5", title: "Convenção de UTM", category: "Rastreamento", format: "XLSX", downloads: 189, relatedCourse: "c5", agent: "tracking" },
  { id: "a6", title: "Calendário comercial 2026", category: "Planejamento", format: "PDF", downloads: 402 },
]

/**
 * Fonte conectada à empresa: uma conta por fonte (PD-043 · contas em `accounts.ts`). "Sincronizando" é a
 * primeira sincronização de uma conta nova: conectada, mas ainda sem dado (Q33 A).
 */
export type Connection = { id: string; name: string; domain: "Mídia" | "E-commerce"; account: string; status: "Ativa" | "Sincronizando" | "Autorização expirada" | "Erro" | "Desconectada"; lastSync: string }
const CONNECTIONS: Record<CompanyId, Connection[]> = {
  norte: [
    { id: "meta", name: "Meta Ads", domain: "Mídia", account: "Norte Meta (1123)", status: "Ativa", lastSync: "há 12 min" },
    { id: "google", name: "Google Ads", domain: "Mídia", account: "Norte Google (884-221)", status: "Ativa", lastSync: "há 25 min" },
    { id: "ga4", name: "GA4", domain: "Mídia", account: "norte.com.br (3 fluxos)", status: "Ativa", lastSync: "há 40 min" },
    { id: "shopify", name: "Shopify", domain: "E-commerce", account: "Loja Norte (lojanorte.myshopify.com)", status: "Ativa", lastSync: "há 5 min" },
    { id: "nuvemshop", name: "Nuvemshop", domain: "E-commerce", account: "—", status: "Desconectada", lastSync: "—" },
  ],
  // Sem loja: Shopify e Nuvemshop nunca foram conectadas (não é fonte fora do ar, é fonte que não existe).
  aurora: [
    { id: "meta", name: "Meta Ads", domain: "Mídia", account: "Aurora Meta (5520)", status: "Ativa", lastSync: "há 9 min" },
    { id: "google", name: "Google Ads", domain: "Mídia", account: "Aurora Google (310-775)", status: "Ativa", lastSync: "há 18 min" },
    { id: "ga4", name: "GA4", domain: "Mídia", account: "clinicaaurora.com.br (1 fluxo)", status: "Ativa", lastSync: "há 35 min" },
    { id: "shopify", name: "Shopify", domain: "E-commerce", account: "—", status: "Desconectada", lastSync: "—" },
    { id: "nuvemshop", name: "Nuvemshop", domain: "E-commerce", account: "—", status: "Desconectada", lastSync: "—" },
  ],
}
export const connections: Connection[] = CONNECTIONS[activeCompanyId]

// Clínica odontológica: o Código de Ética Odontológica restringe anunciar serviço gratuito, preço e forma de
// pagamento. A oferta da Aurora é informação de serviço, porque os agentes a usam para escrever anúncios.
const CONTEXT: Record<CompanyId, { name: string; segment: string; model: string; audience: string; objectives: string[]; channels: string[]; offers: string }> = {
  norte: { name: "Norte", segment: "Vestuário · loja própria", model: "E-commerce próprio e marketplace", audience: "Mulheres 25–44, capitais", objectives: ["Crescer receita com ROAS ≥ 4,0x", "Reduzir o CPA para R$ 45", "Taxa de conversão do e-commerce ≥ 2,0%"], channels: ["Meta Ads", "Google Ads", "E-mail", "WhatsApp"], offers: "Frete grátis acima de R$ 200 · Coleção Primavera" },
  aurora: { name: "Clínica Aurora", segment: "Odontologia · 3 unidades", model: "Captação de pacientes por formulário e WhatsApp", audience: "Adultos 30–65, zona oeste de São Paulo", objectives: ["720 leads por mês com CPL até R$ 42", "Taxa de conversão do site ≥ 3,5%", "Orçamento de R$ 30.000 por mês"], channels: ["Meta Ads", "Google Ads", "WhatsApp"], offers: "Avaliação inicial · horários à noite e aos sábados" },
}
export const companyContext = CONTEXT[activeCompanyId]

/** Quem está logado: a mesma pessoa nas duas empresas, com papel próprio em cada uma (companies.ts). */
export const currentUser = { name: "Arthur Brito", email: "arthur@norte.com.br" }
const USERS: Record<CompanyId, { name: string; role: string; email: string }[]> = {
  // Perfis do PRD (§ 10 · Q40 A): Administrador e Membro. Quatro pessoas no plano (Arthur está nas duas empresas),
  // de cinco que o Performance inclui: o primeiro convite cabe, o segundo pede pessoa adicional.
  norte: [{ name: "Arthur Brito", role: "Administrador", email: "arthur@norte.com.br" }, { name: "Marina Souza", role: "Administradora", email: "marina@norte.com.br" }, { name: "Agência Norte", role: "Membro", email: "ops@agencianorte.com" }],
  aurora: [{ name: "Helena Prado", role: "Administradora", email: "helena@clinicaaurora.com.br" }, { name: "Arthur Brito", role: "Administrador", email: "arthur@norte.com.br" }],
}
export const users = USERS[activeCompanyId]
/** Pessoas de uma empresa qualquer: o limite do plano conta as pessoas das duas (Arthur conta uma vez · Q40 A). */
export const usersFor = (id: CompanyId) => USERS[id]
export type NotificationPref = { label: string; inApp: boolean; email: boolean }
export const notifications: NotificationPref[] = [{ label: "Alertas de alta severidade", inApp: true, email: true }, { label: "Achados e oportunidades", inApp: true, email: false }, { label: "Relatórios prontos", inApp: true, email: true }, { label: "Erro de sincronização ou conexão", inApp: true, email: true }]
export const externalAI = { enabled: true, tools: ["get_metrics", "get_campaigns", "get_goals", "get_products", "get_insights"], clients: ["ChatGPT (MCP)", "Claude (MCP)"], lastAccess: "hoje 08:41 · Claude (get_insights)" }
