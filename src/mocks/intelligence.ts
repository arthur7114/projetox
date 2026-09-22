// Seed de Intelligence para Norte. Regras e limites seguem docs/product/detection-rules.md (PROVISIONAL DEFAULTS).
// A severidade de cada item é a que a regra citada produz — mudar o número sem revisar a regra cria
// uma tela que se contradiz (o usuário lê "alta" e lê a regra que diz "média").
// Ids são referenciados por Home, Performance e Campaign Detail — manter estáveis.

import type { AdjustModel } from "@/lib/adjust-impact"

export type ItemType = "alert" | "insight" | "opportunity"
export type Group = "action" | "know" | "opportunity"
export type Severity = "high" | "medium" | "info" | "opportunity"
/**
 * Estado de triagem. `decided` (PD-031) é o estado de quem registrou uma decisão sem execução na
 * plataforma: sai de "Precisa de ação" mas continua acompanhado até a data de verificação — antes
 * caía em `seen`, o mesmo de "Ignorar", e o achado sumia como se tivesse sido resolvido.
 */
export type ItemStatus = "open" | "decided" | "seen" | "snoozed" | "resolved"
export type Domain = "Mídia" | "E-commerce" | "Dados"

export type DetectionPoint = { day: string; value: number }

export type IntelligenceItem = {
  id: string
  type: ItemType
  group: Group
  severity: Severity
  title: string
  entity: { kind: "campaign" | "product" | "store" | "account" | "source"; name: string; to?: string }
  source: string
  domain: Domain
  since: string
  detectedAt: string
  status: ItemStatus
  /** Resumo para listas (Home · Feed · rails). */
  summary: string
  detection: {
    ruleId: string
    rule: string
    metric: string
    current: string
    reference: string
    window: string
    account: string
    /** Série curta da métrica (14 pontos) e limite da regra, para o mini chart. */
    series: DetectionPoint[]
    threshold?: number
    goal?: number
  }
  evidence: { dado: string; interpretacao?: string; hipotese?: string }
  recommendation?: { text: string; basis: string }
  actions: {
    investigateTo: string
    /** `goal` = opção de Objetivo que o agente abre selecionada quando chamado deste achado. */
    agent?: { label: string; capability: string; goal?: string }
    /** `model` alimenta o cálculo do impacto a partir do valor proposto (PD-034 · `lib/adjust-impact.ts`). */
    adjust?: { label: string; kind: "budget" | "pause" | "bid"; current: string; proposed: string; model: AdjustModel }
  }
  history: { at: string; text: string }[]
  occurrences30d: number
}

const series = (base: number, drift: number, salt: number): DetectionPoint[] =>
  Array.from({ length: 14 }, (_, i) => ({ day: `${String(6 + i).padStart(2, "0")} Set`, value: Math.round((base + drift * (i / 13) + Math.sin(i * 1.3 + salt) * base * 0.05) * 100) / 100 }))

export const items: IntelligenceItem[] = [
  {
    // G2: alta só com ≥ 30% acima da meta. R$ 58 vs meta R$ 45 = +29% → média.
    id: "mock-cpl-campaign-x", type: "alert", group: "action", severity: "medium", title: "CPL +21%",
    entity: { kind: "campaign", name: "Prospecção | Coleção Primavera", to: "/performance/campaigns/campaign-x" }, source: "Meta Ads", domain: "Mídia", since: "7d", detectedAt: "12 Set", status: "open",
    summary: "CPM +18% nos últimos 7 dias",
    detection: { ruleId: "G2", rule: "Métrica de custo acima da meta máxima — CPL acima da meta em ≥ 15% em 7 dias", metric: "CPL", current: "R$ 58", reference: "R$ 48 (7d anteriores) · meta R$ 45", window: "7d vs 7d anteriores", account: "Norte Meta · 1123", series: series(48, 10, 1), threshold: 52, goal: 45 },
    evidence: { dado: "CPM +18% · CTR estável em 1,4% · Conversões -5%", interpretacao: "A alta de CPM coincide com a piora do CPL; como o CTR não mudou, o custo por clique subiu.", hipotese: "O aumento de CPM pode estar contribuindo — saturação do público Lookalike 1% (frequência 3,8)." },
    recommendation: { text: "Revisar o conjunto de anúncios Lookalike 1% (CPL R$ 83): reduzir orçamento ou renovar criativos.", basis: "DADO · CPM +18% com CTR estável; Lookalike 1% concentra o pior CPL" },
    actions: { investigateTo: "/performance/campaigns/campaign-x", agent: { label: "Agente: Criativo", capability: "creative", goal: "Reduzir CPL" }, adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$ 500/dia", proposed: "R$ 400/dia", model: { currentDaily: 500, cpl: 58 } } },
    history: [{ at: "12 Set", text: "Detectado (G2)" }, { at: "05 Set", text: "Ocorrência anterior resolvida automaticamente" }], occurrences30d: 2,
  },
  {
    // G1: alta com gap ≥ 20% ou < 7d para o fim do período. Gap 3,4x vs 4,0x = 15%, faltam 11 dias → média.
    id: "mock-roas-google", type: "alert", group: "action", severity: "medium", title: "ROAS 3,4x abaixo da meta 4,0x",
    entity: { kind: "campaign", name: "Display | Público frio", to: "/performance/campaigns/campaign-k" }, source: "Google Ads", domain: "Mídia", since: "3d", detectedAt: "16 Set", status: "open",
    summary: "CVR -0,4pp com cliques estáveis",
    detection: { ruleId: "G1", rule: "Métrica de resultado abaixo da meta — ROAS abaixo da meta com gap ≥ 10%", metric: "ROAS", current: "3,4x", reference: "meta 4,0x · 3,9x (7d anteriores)", window: "7d vs 7d anteriores", account: "Norte Google · 884-221", series: series(3.9, -0.5, 2), threshold: 3.6, goal: 4.0 },
    evidence: { dado: "CVR -0,4pp · cliques +2% · CPC estável", interpretacao: "Mais cliques sem mais conversões: a queda está depois do clique.", hipotese: "A página de destino de Display/YouTube pode não estar convertendo o tráfego frio." },
    recommendation: { text: "Analisar a página de destino da Display | Público frio e testar um público de remarketing antes de cortar orçamento.", basis: "DADO · cliques estáveis e CVR em queda" },
    actions: { investigateTo: "/performance/campaigns/campaign-k", agent: { label: "Agente: Página de destino", capability: "landing", goal: "Alinhar promessa do anúncio" }, adjust: { label: "Pausar campanha", kind: "pause", current: "Ativa · R$ 120/dia", proposed: "Pausada", model: { currentDaily: 120, conversionsPerWeek: 60 } } },
    history: [{ at: "16 Set", text: "Detectado (G1)" }], occurrences30d: 1,
  },
  {
    // C2: queda de CVR ≥ 25% com sessões estáveis é sempre alta.
    id: "mock-cvr-product-z", type: "insight", group: "action", severity: "high", title: "CVR do Vestido Midi Linho -40%",
    entity: { kind: "product", name: "Vestido Midi Linho", to: "/commerce/products/mock-product-z" }, source: "E-commerce", domain: "E-commerce", since: "5d", detectedAt: "14 Set", status: "open",
    summary: "Sessões estáveis, pagamento -45%",
    detection: { ruleId: "C2", rule: "Queda de CVR com tráfego estável — CVR cai ≥ 25% com sessões dentro de ±10%", metric: "CVR", current: "1,7%", reference: "2,8% (7d anteriores)", window: "7d vs 7d anteriores", account: "Norte Shopify · loja principal", series: series(2.8, -1.1, 3), threshold: 2.1 },
    evidence: { dado: "Sessões 18k (=) · Carrinho 11,7% (=) · Pagamento 2,7% (-45%)", interpretacao: "O funil cai na etapa de pagamento, não na página do produto.", hipotese: "Uma fricção na finalização (frete, meio de pagamento ou erro) pode estar afastando compradores." },
    recommendation: { text: "Verificar a finalização de compra do Vestido Midi Linho (frete e meios de pagamento) e comparar com produtos sem queda.", basis: "DADO · queda concentrada entre Pagamento e Pedidos" },
    actions: { investigateTo: "/commerce/products/mock-product-z", agent: { label: "Agente: Página de destino", capability: "landing", goal: "Reduzir abandono no pagamento" } },
    history: [{ at: "14 Set", text: "Detectado (C2)" }], occurrences30d: 1,
  },
  {
    id: "mock-budget-campaign-x", type: "insight", group: "know", severity: "info", title: "Orçamento diário atingido em 6 dos últimos 7",
    entity: { kind: "campaign", name: "Prospecção | Coleção Primavera", to: "/performance/campaigns/campaign-x" }, source: "Meta Ads", domain: "Mídia", since: "7d", detectedAt: "13 Set", status: "open",
    summary: "Gasto médio R$ 498/dia contra orçamento de R$ 500",
    detection: { ruleId: "B1", rule: "Ritmo de gasto — orçamento diário atingido", metric: "Investimento/dia", current: "R$ 498", reference: "orçamento R$ 500", window: "7d", account: "Norte Meta · 1123", series: series(470, 28, 4), threshold: 500 },
    evidence: { dado: "Gasto médio R$ 498/dia · orçamento R$ 500", interpretacao: "A campanha está limitada pelo orçamento nos dias de maior volume." },
    actions: { investigateTo: "/performance/campaigns/campaign-x" },
    history: [{ at: "13 Set", text: "Detectado (B1)" }], occurrences30d: 1,
  },
  {
    id: "mock-revenue-up", type: "insight", group: "know", severity: "info", title: "Receita +12% vs período anterior",
    entity: { kind: "store", name: "Loja Norte", to: "/commerce" }, source: "E-commerce", domain: "E-commerce", since: "hoje", detectedAt: "19 Set", status: "open",
    summary: "Busca | Marca e Genérico contribuiu com +R$ 14k",
    detection: { ruleId: "D3", rule: "Variação positiva — resultado ≥ +20% ou receita acima da tendência", metric: "Receita", current: "R$ 180.000", reference: "R$ 160.700 (período anterior)", window: "Set 01–19 vs período anterior", account: "Norte Shopify · loja principal", series: series(150000, 30000, 5) },
    evidence: { dado: "Receita +12% · Pedidos +9% · Ticket médio +3%", interpretacao: "O crescimento veio de mais pedidos e ticket levemente maior; Busca | Marca e Genérico concentrou a maior parte." },
    recommendation: { text: "Avaliar aumento gradual do orçamento da Busca | Marca e Genérico.", basis: "DADO · ROAS 5,1x com ritmo abaixo do orçamento" },
    actions: { investigateTo: "/commerce" },
    history: [{ at: "19 Set", text: "Detectado (D3)" }], occurrences30d: 1,
  },
  {
    id: "mock-product-w", type: "opportunity", group: "opportunity", severity: "opportunity", title: "Bolsa Tote Couro: sessões +30%, CVR 0,8%",
    entity: { kind: "product", name: "Bolsa Tote Couro", to: "/commerce/products/mock-product-w" }, source: "E-commerce", domain: "E-commerce", since: "4d", detectedAt: "15 Set", status: "open",
    summary: "CVR média do e-commerce 2,1%",
    detection: { ruleId: "C5", rule: "Muito tráfego, pouca conversão — sessões ≥ 2× a mediana e CVR ≤ 50% da média", metric: "CVR", current: "0,8%", reference: "média da loja 2,1%", window: "7d", account: "Norte Shopify · loja principal", series: series(0.9, -0.1, 6), threshold: 1.05 },
    evidence: { dado: "Sessões 21k (+30%) · CVR 0,8% · Carrinho 6%", interpretacao: "Muito tráfego chega e pouco avança para o carrinho.", hipotese: "A página do produto (preço, prova social ou fotos) pode estar abaixo da expectativa criada pelo anúncio." },
    recommendation: { text: "Revisar a página de destino da Bolsa Tote Couro com o agente de Página de destino antes de escalar a mídia.", basis: "DADO · tráfego alto com Carrinho baixo" },
    actions: { investigateTo: "/commerce/products/mock-product-w", agent: { label: "Agente: Página de destino", capability: "landing", goal: "Aumentar CVR" } },
    history: [{ at: "15 Set", text: "Detectado (C5)" }], occurrences30d: 1,
  },
  {
    id: "mock-google-budget", type: "opportunity", group: "opportunity", severity: "opportunity", title: "Orçamento ocioso em Google Ads",
    entity: { kind: "account", name: "Google Ads", to: "/performance" }, source: "Google Ads", domain: "Mídia", since: "7d", detectedAt: "12 Set", status: "open",
    summary: "62% do orçamento previsto utilizado · ROAS 5,1x",
    detection: { ruleId: "B2", rule: "Ritmo de gasto abaixo do esperado — gasto < 80% do previsto com ROAS ≥ meta", metric: "Ritmo de gasto", current: "62%", reference: "esperado ≥ 80% · ROAS 5,1x vs meta 4,0x", window: "mês até 19 Set", account: "Norte Google · 884-221", series: series(70, -8, 7), threshold: 80 },
    evidence: { dado: "Investimento R$ 18.000 de R$ 29.000 previstos · ROAS 5,1x", interpretacao: "Há espaço para investir mais com retorno acima da meta." },
    recommendation: { text: "Aumentar o orçamento da Busca | Marca e Genérico em 20% e acompanhar o ROAS por 7 dias.", basis: "DADO · ROAS acima da meta com orçamento subutilizado" },
    actions: { investigateTo: "/performance", adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$ 400/dia (Busca | Marca e Genérico)", proposed: "R$ 480/dia", model: { currentDaily: 400, marginalRoas: 5.0 } } },
    history: [{ at: "12 Set", text: "Detectado (B2)" }], occurrences30d: 1,
  },
]

/** Itens já resolvidos nos últimos 30 dias — mesma forma dos abertos, para a lista colapsada do Feed
 *  mostrar dado real em vez de texto fixo. Não entram nos abertos. */
export const resolvedRecent: { id: string; title: string; entity: string; source: string; at: string }[] = [
  { id: "res-roas-campaign-v", title: "ROAS abaixo da meta", entity: "Advantage+ | Vestido Midi", source: "Meta Ads", at: "09 Set" },
  { id: "res-sync-meta", title: "Sync do Meta Ads atrasado 6h", entity: "Conta Norte Meta 1123", source: "Meta Ads", at: "08 Set" },
  { id: "res-stock-product-k", title: "Tênis Runner Pro com estoque zerado na loja", entity: "Tênis Runner Pro", source: "Shopify", at: "03 Set" },
  { id: "res-cpl-campaign-w", title: "CPL acima da meta", entity: "Shopping | Catálogo", source: "Google Ads", at: "01 Set" },
]

/** Resolvidos em 30d = os registrados acima; o Feed nunca anuncia um número que não consegue listar. */
export const resolved30d = resolvedRecent.length

export const findItem = (id: string | undefined) => items.find((i) => i.id === id)

export const FOLLOW_UP_GROUP = "follow-up" as const

export const GROUP_LABEL: Record<Group, string> = { action: "Precisa de ação", know: "Para saber", opportunity: "Oportunidades" }
export const TYPE_LABEL: Record<ItemType, string> = { alert: "alerta", insight: "achado", opportunity: "oportunidade" }

/** Plataforma em que a mudança teria de ser feita: achados de e-commerce vêm da loja (Shopify). */
export const platformOf = (source: string) => (source === "E-commerce" ? "Shopify" : source)
