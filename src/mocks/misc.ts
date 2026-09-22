// Seeds de baixa profundidade (mock): Goals · Reports · Learn · Settings · Onboarding.

import { aggregateProducts, products } from "@/mocks/commerce"
import { aggregate, campaigns, type Platform } from "@/mocks/performance"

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

const platform = (name: Platform) => aggregate(campaigns.filter((c) => c.platform === name))
const media = aggregate(campaigns)
const store = aggregateProducts(products)

export const goals: Goal[] = [
  { id: "g1", metric: "Receita", kpi: "revenue", scope: { label: "Empresa · Loja Norte", to: "/commerce" }, higherIsBetter: true, cumulative: true, unit: "brl", target: 200_000, current: store.revenue, period: "Set 2026", source: "Shopify" },
  { id: "g2", metric: "ROAS", kpi: "roas", scope: { label: "Empresa · todas as plataformas", to: "/performance" }, higherIsBetter: true, cumulative: false, unit: "x", target: 4.0, current: media.roas, period: "Set 2026", source: "Meta · Google" },
  { id: "g3", metric: "CPL", kpi: "cpl", scope: { label: "Empresa", to: "/performance" }, higherIsBetter: false, cumulative: false, unit: "brl", target: 45, current: media.cpl, period: "Set 2026", source: "Meta · Google" },
  { id: "g4", metric: "CPL", scope: { label: "Meta Ads", to: "/performance" }, higherIsBetter: false, cumulative: false, unit: "brl", target: 45, current: platform("Meta Ads").cpl, period: "Set 2026", source: "Meta Ads" },
  { id: "g5", metric: "CPL", scope: { label: "Google Ads", to: "/performance" }, higherIsBetter: false, cumulative: false, unit: "brl", target: 45, current: platform("Google Ads").cpl, period: "Set 2026", source: "Google Ads" },
  { id: "g6", metric: "Taxa de conversão", kpi: "cvr", scope: { label: "Loja Norte", to: "/commerce" }, higherIsBetter: true, cumulative: false, unit: "pct", target: 2.0, current: store.cvr, period: "Set 2026", source: "GA4 · Shopify" },
  { id: "g7", metric: "Orçamento", kpi: "spend", scope: { label: "Empresa", to: "/performance" }, higherIsBetter: false, cumulative: true, unit: "brl", target: 45_000, current: media.spend, period: "Set 2026", source: "Meta · Google" },
  // Plano do mês por plataforma (PD-037): é daqui que saem "R$ 9.000 previstos" (B1) e "R$ 36.000" (B2).
  // A Meta gastou 2,7 vezes o previsto; o Google está abaixo do próprio ritmo.
  { id: "g9", metric: "Orçamento", scope: { label: "Meta Ads", to: "/performance" }, higherIsBetter: false, cumulative: true, unit: "brl", target: 9_000, current: platform("Meta Ads").spend, period: "Set 2026", source: "Meta Ads" },
  { id: "g10", metric: "Orçamento", scope: { label: "Google Ads", to: "/performance" }, higherIsBetter: false, cumulative: true, unit: "brl", target: 36_000, current: platform("Google Ads").spend, period: "Set 2026", source: "Google Ads" },
  // Meta sem dado da fonte (estado exigido pelo contrato 07): Nuvemshop está desconectada.
  { id: "g8", metric: "Receita", scope: { label: "Loja Nuvemshop" }, higherIsBetter: true, cumulative: true, unit: "brl", target: 20_000, current: null, period: "Set 2026", source: "Nuvemshop" },
]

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
  { id: "C2", name: "Queda de CVR com tráfego estável", family: "E-commerce", enabled: true },
  { id: "C3", name: "Produto em crescimento", family: "E-commerce", enabled: true },
  { id: "C4", name: "Produto em queda", family: "E-commerce", enabled: true },
  { id: "C5", name: "Muito tráfego, pouca conversão", family: "E-commerce", enabled: true },
  { id: "C6", name: "Mídia promovendo produto em queda", family: "E-commerce", enabled: true, suppressedBy: "Q3" },
  { id: "Q1", name: "Fonte desatualizada", family: "Qualidade", enabled: true },
  { id: "Q2", name: "Erro de sync ou autorização", family: "Qualidade", enabled: true },
  { id: "Q3", name: "Rastreamento ou histórico insuficiente", family: "Qualidade", enabled: true },
]

/** `entity` = relatório criado a partir de uma campanha ou produto: o corpo fala só dela. */
export type ReportEntity = { kind: "campaign" | "product"; id: string }
export type Report = { id: string; name: string; scope: string; sections: string[]; schedule: string; recipients: string; lastRun: string; format: string; entity?: ReportEntity }

/**
 * Agenda e histórico precisam concordar: antes r1 dizia "toda segunda" e tinha execuções em 09 e 16
 * de setembro, que são quartas, e r3 dizia "sexta" e rodava em 05 e 12, que são sábados
 * (critique 08 · 2026-09-21). Setembro de 2026: segundas 07 · 14 · 21 · sextas 04 · 11 · 18.
 * A última execução é a última ocorrência já decorrida dentro de `period.dataUntil` (19 Set).
 */
export const reports: Report[] = [
  { id: "r1", name: "Executivo semanal", scope: "Empresa · Set 01–30 vs anterior", sections: ["Resumo executivo", "KPIs vs meta", "O que mudou", "Precisa de ação", "Recomendações"], schedule: "Toda segunda 08:00", recipients: "ceo@norte.com.br · growth@norte.com.br", lastRun: "14 Set", format: "No aplicativo · PDF · e-mail" },
  { id: "r2", name: "Mídia · Meta + Google", scope: "Mídia · mensal", sections: ["KPIs vs meta", "Campanhas", "Recomendações"], schedule: "Dia 1 · 09:00", recipients: "midia@norte.com.br", lastRun: "01 Set", format: "PDF · link" },
  { id: "r3", name: "E-commerce · produtos", scope: "E-commerce · semanal", sections: ["KPIs vs meta", "Produtos", "Funil"], schedule: "Toda sexta 18:00", recipients: "ecommerce@norte.com.br", lastRun: "18 Set", format: "No aplicativo · e-mail" },
]

export type ReportRun = { id: string; reportId: string; when: string; format: string; by: string; note: string }
export const reportRuns: ReportRun[] = [
  { id: "run1", reportId: "r3", when: "18 Set · 18:00", format: "No aplicativo · e-mail", by: "agenda", note: "Vestido Midi Linho com CVR -40% no funil" },
  { id: "run2", reportId: "r1", when: "14 Set · 08:00", format: "PDF · e-mail", by: "agenda", note: "CPL acima da meta destacado em Precisa de ação" },
  { id: "run3", reportId: "r3", when: "11 Set · 18:00", format: "No aplicativo · e-mail", by: "agenda", note: "Bolsa Tote Couro em alta: sessões +30%" },
  { id: "run4", reportId: "r1", when: "07 Set · 08:00", format: "PDF · e-mail", by: "agenda", note: "Receita +9% vs semana anterior" },
  { id: "run5", reportId: "r2", when: "01 Set · 09:00", format: "PDF · link", by: "agenda", note: "Fechamento de agosto · ROAS 4,1x" },
  { id: "run6", reportId: "r1", when: "28 Ago · 14:12", format: "No aplicativo", by: "manual · Arthur", note: "Gerado a partir do detalhe da Prospecção | Coleção Primavera" },
]

/** Próxima ocorrência da agenda, já sabendo que hoje é 21 Set (segunda) e o dado vai até 19 Set. */
export const NEXT_RUN: Record<string, string> = { r1: "21 Set · 08:00", r2: "01 Out · 09:00", r3: "25 Set · 18:00" }

export const REPORT_SECTIONS = ["Resumo executivo", "KPIs vs meta", "O que mudou", "Precisa de ação", "Campanhas", "Produtos", "Funil", "Recomendações", "Próximas ações"]

export type Course = { id: string; title: string; path: string; lessons: number; done: number; duration: string; level: string }
export const paths = ["Fundamentos de mídia", "Mídia paga que converte", "E-commerce: da visita ao pedido", "IA aplicada à gestão"]
export const courses: Course[] = [
  { id: "c1", title: "Métricas que importam: ROAS, CPL, CVR", path: "Fundamentos de mídia", lessons: 6, done: 6, duration: "1h10", level: "Básico" },
  { id: "c2", title: "Estrutura de campanhas no Meta Ads", path: "Mídia paga que converte", lessons: 8, done: 5, duration: "2h", level: "Intermediário" },
  { id: "c3", title: "Diagnóstico de CPL alto", path: "Mídia paga que converte", lessons: 5, done: 0, duration: "50min", level: "Intermediário" },
  { id: "c4", title: "Funil de e-commerce e pagamento", path: "E-commerce: da visita ao pedido", lessons: 7, done: 2, duration: "1h30", level: "Básico" },
  { id: "c5", title: "Rastreamento e UTMs sem dor", path: "Fundamentos de mídia", lessons: 4, done: 0, duration: "40min", level: "Básico" },
  { id: "c6", title: "Como ler uma recomendação de IA", path: "IA aplicada à gestão", lessons: 3, done: 3, duration: "30min", level: "Básico" },
]
export type Asset = { id: string; title: string; category: string; format: string; downloads: number; relatedCourse?: string; agent?: string }
export const assets: Asset[] = [
  { id: "a1", title: "Plano de mídia mensal", category: "Planejamento", format: "XLSX", downloads: 312, relatedCourse: "c2", agent: "media-plan" },
  { id: "a2", title: "Matriz de campanhas", category: "Planejamento", format: "XLSX", downloads: 204, relatedCourse: "c2", agent: "media-plan" },
  { id: "a3", title: "Checagem de página de destino", category: "Conversão", format: "PDF", downloads: 528, relatedCourse: "c4", agent: "landing" },
  { id: "a4", title: "Modelos de texto para anúncios", category: "Comunicação", format: "DOCX", downloads: 761, agent: "content" },
  { id: "a5", title: "Convenção de UTM", category: "Rastreamento", format: "XLSX", downloads: 189, relatedCourse: "c5", agent: "tracking" },
  { id: "a6", title: "Calendário comercial 2026", category: "Planejamento", format: "PDF", downloads: 402 },
]

export type Connection = { id: string; name: string; domain: "Mídia" | "E-commerce"; account: string; status: "Ativa" | "Sincronizando" | "Autorização expirada" | "Erro" | "Desconectada"; lastSync: string }
export const connections: Connection[] = [
  { id: "meta", name: "Meta Ads", domain: "Mídia", account: "Norte Meta · 1123", status: "Ativa", lastSync: "há 12 min" },
  { id: "google", name: "Google Ads", domain: "Mídia", account: "Norte Google · 884-221", status: "Ativa", lastSync: "há 25 min" },
  { id: "ga4", name: "GA4", domain: "Mídia", account: "norte.com.br · 3 fluxos", status: "Ativa", lastSync: "há 40 min" },
  { id: "shopify", name: "Shopify", domain: "E-commerce", account: "loja principal", status: "Ativa", lastSync: "há 5 min" },
  { id: "nuvemshop", name: "Nuvemshop", domain: "E-commerce", account: "—", status: "Desconectada", lastSync: "—" },
]
export const companyContext = { name: "Norte", segment: "Vestuário · D2C", model: "E-commerce próprio + marketplace", audience: "Mulheres 25–44, capitais", objectives: ["Crescer receita com ROAS ≥ 4,0x", "Reduzir CPL para R$ 45", "CVR do e-commerce ≥ 2,0%"], channels: ["Meta Ads", "Google Ads", "E-mail", "WhatsApp"], offers: "Frete grátis acima de R$ 200 · Coleção Primavera" }
export const users = [{ name: "Arthur Brito", role: "Proprietário", email: "arthur@norte.com.br" }, { name: "Marina Souza", role: "Administrador", email: "marina@norte.com.br" }, { name: "Agência Norte", role: "Membro", email: "ops@agencianorte.com" }, { name: "Diretoria", role: "Leitor", email: "board@norte.com.br" }]
export type NotificationPref = { label: string; inApp: boolean; email: boolean }
export const notifications: NotificationPref[] = [{ label: "Alertas de alta severidade", inApp: true, email: true }, { label: "Achados e oportunidades", inApp: true, email: false }, { label: "Relatórios prontos", inApp: true, email: true }, { label: "Erro de sincronização ou conexão", inApp: true, email: true }]
export const externalAI = { enabled: true, tools: ["get_metrics", "get_campaigns", "get_goals", "get_products", "get_insights"], clients: ["ChatGPT (MCP)", "Claude (MCP)"], lastAccess: "hoje 08:41 · Claude · get_insights" }
