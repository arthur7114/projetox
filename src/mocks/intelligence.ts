// Seed de Intelligence por empresa (PD-040). Regras e limites seguem docs/product/detection-rules.md (PROVISIONAL DEFAULTS).
// A severidade de cada item é a que a regra citada produz — mudar o número sem revisar a regra cria
// uma tela que se contradiz (o usuário lê "alta" e lê a regra que diz "média").
// Ids são referenciados por Home, Performance e Campaign Detail — manter estáveis.
//
// `detection.rule` guarda só a condição da regra; o nome dela vem de `goalRules` (misc.ts) pelo `ruleId`.
// `detection.account` é o mesmo rótulo da conexão (misc.ts) e da conta (accounts.ts): "Norte Meta (1123)".

import type { AdjustModel } from "@/lib/adjust-impact"
import { activeCompanyId, type CompanyId } from "@/mocks/companies"

export type ItemType = "alert" | "insight" | "opportunity"
export type Group = "action" | "know" | "opportunity"
export type Severity = "high" | "medium" | "info" | "opportunity"
/** Rótulo curto de severidade, o mesmo em Início, Achados, sino e Relatórios ("info" aparece como "para saber"). */
export const SEVERITY_LABEL: Record<Severity, string> = { high: "alta", medium: "média", opportunity: "oportunidade", info: "para saber" }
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
  /** Há quanto tempo, já por extenso ("há 7 dias" · "hoje"): as telas mostram como está. */
  since: string
  detectedAt: string
  status: ItemStatus
  /** Resumo para listas (Home · Feed · rails). */
  summary: string
  detection: {
    ruleId: string
    /** Condição da regra, sem o nome (o nome está em `goalRules`, pelo `ruleId`). */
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
  /** `basis` = a evidência que sustenta a recomendação, sem prefixo de camada. */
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
  Array.from({ length: 14 }, (_, i) => ({ day: `${6 + i} set`, value: Math.round((base + drift * (i / 13) + Math.sin(i * 1.3 + salt) * base * 0.05) * 100) / 100 }))

const NORTE: IntelligenceItem[] = [
  {
    // G2: alta só com ≥ 30% acima da meta. R$ 58 vs meta R$ 45 = +29% → média.
    // A Norte vende: o custo por resultado é o CPA (Q35 A). O id segue `mock-cpl-…` (Home, Desempenho e sino linkam).
    id: "mock-cpl-campaign-x", type: "alert", group: "action", severity: "medium", title: "CPA +21%",
    entity: { kind: "campaign", name: "Prospecção | Coleção Primavera", to: "/performance/campaigns/campaign-x" }, source: "Meta Ads", domain: "Mídia", since: "há 7 dias", detectedAt: "12 set", status: "open",
    summary: "CPM +18% nos últimos 7 dias",
    detection: { ruleId: "G2", rule: "CPA ≥ 15% acima da meta em 7 dias", metric: "CPA", current: "R$\u00a058", reference: "R$\u00a048 (7 dias anteriores) · meta R$\u00a045", window: "7d vs 7d anteriores", account: "Norte Meta (1123)", series: series(48, 10, 1), threshold: 52, goal: 45 },
    evidence: { dado: "CPM +18% · CTR estável em 1,4% · Conversões −5%", interpretacao: "A alta do CPM acompanha a piora do CPA. Com o CTR estável, o custo por clique subiu.", hipotese: "O público Lookalike 1% pode ter saturado (frequência 3,8) e encarecido o CPM." },
    recommendation: { text: "Revisar o conjunto de anúncios Lookalike 1% (CPA R$\u00a083) e reduzir o orçamento dele ou renovar os criativos.", basis: "CPM +18% com CTR estável, e o Lookalike 1% concentra o pior CPA" },
    actions: { investigateTo: "/performance/campaigns/campaign-x", agent: { label: "Agente: Criativo", capability: "creative", goal: "Reduzir CPA" }, adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$\u00a0500/dia", proposed: "R$\u00a0400/dia", model: { currentDaily: 500, cpl: 58 } } },
    history: [{ at: "12 set", text: "Detectado" }, { at: "5 set", text: "Ocorrência anterior resolvida automaticamente" }], occurrences30d: 2,
  },
  {
    // G1: alta com gap ≥ 20% ou < 7d para o fim do período. Gap 3,4x vs 4,0x = 15%, faltam 11 dias → média.
    id: "mock-roas-google", type: "alert", group: "action", severity: "medium", title: "ROAS 3,4x abaixo da meta 4,0x",
    entity: { kind: "campaign", name: "Display | Público frio", to: "/performance/campaigns/campaign-k" }, source: "Google Ads", domain: "Mídia", since: "há 3 dias", detectedAt: "16 set", status: "open",
    summary: "Taxa de conversão −0,4pp com cliques estáveis",
    detection: { ruleId: "G1", rule: "ROAS ≥ 10% abaixo da meta", metric: "ROAS", current: "3,4x", reference: "meta 4,0x · 3,9x (7 dias anteriores)", window: "7d vs 7d anteriores", account: "Norte Google (884-221)", series: series(3.9, -0.5, 2), threshold: 3.6, goal: 4.0 },
    evidence: { dado: "Taxa de conversão −0,4pp · cliques +2% · custo por clique estável", interpretacao: "Os cliques subiram sem mais conversões, então a perda acontece depois do clique.", hipotese: "A página de destino de Display/YouTube pode não converter o tráfego frio." },
    recommendation: { text: "Analisar a página de destino da Display | Público frio e testar um público de remarketing antes de cortar orçamento.", basis: "cliques estáveis e taxa de conversão em queda" },
    actions: { investigateTo: "/performance/campaigns/campaign-k", agent: { label: "Agente: Página de destino", capability: "landing", goal: "Alinhar promessa do anúncio" }, adjust: { label: "Pausar campanha", kind: "pause", current: "Ativa · R$\u00a0120/dia", proposed: "Pausada", model: { currentDaily: 120, conversionsPerWeek: 60 } } },
    history: [{ at: "16 set", text: "Detectado" }], occurrences30d: 1,
  },
  {
    // C2: queda de CVR ≥ 25% com sessões estáveis é sempre alta. A etapa que cai é carrinho → pagamento
    // (42% → 23%, a mesma de commerce.ts › prevFunnel); pagamento → pedido fica estável.
    id: "mock-cvr-product-z", type: "insight", group: "action", severity: "high", title: "Conversão do Vestido Midi Linho −40%",
    entity: { kind: "product", name: "Vestido Midi Linho", to: "/commerce/products/mock-product-z" }, source: "E-commerce", domain: "E-commerce", since: "há 5 dias", detectedAt: "14 set", status: "open",
    summary: "Sessões estáveis, pagamento −45%",
    detection: { ruleId: "C2", rule: "Taxa de conversão cai ≥ 25% com sessões dentro de ±10%", metric: "Taxa de conversão", current: "1,7%", reference: "2,8% (7 dias anteriores)", window: "7d vs 7d anteriores", account: "Loja Norte (lojanorte.myshopify.com)", series: series(2.8, -1.1, 3), threshold: 2.1 },
    evidence: { dado: "Sessões 18k (estáveis) · carrinho 11,7% (estável) · pagamento 2,7% das sessões (etapa −45%)", interpretacao: "A queda está na etapa de pagamento. A página do produto leva ao carrinho como antes.", hipotese: "Frete, meio de pagamento ou um erro na finalização podem afastar compradores." },
    recommendation: { text: "Verificar a finalização de compra do Vestido Midi Linho (frete e meios de pagamento) e comparar com produtos sem queda.", basis: "queda concentrada entre carrinho e pagamento" },
    actions: { investigateTo: "/commerce/products/mock-product-z", agent: { label: "Agente: Página de destino", capability: "landing", goal: "Reduzir abandono no pagamento" } },
    history: [{ at: "14 set", text: "Detectado" }], occurrences30d: 1,
  },
  {
    // B1 (PD-038): gasto projetado do mês acima do orçamento. R$ 42.000 em 19 de 30 dias → R$ 66.300
    // no ritmo atual, +47% sobre R$ 45.000; alta a partir de 25%. Quem puxa é Meta Ads: R$ 24.000 gastos
    // contra R$ 9.000 previstos no mês (Metas). O Início dizia "acima do ritmo" sem nenhum achado.
    id: "mock-budget-pacing", type: "alert", group: "action", severity: "high", title: "Investimento projetado 47% acima do orçamento",
    entity: { kind: "account", name: "Orçamento de mídia", to: "/performance" }, source: "Meta Ads · Google Ads", domain: "Mídia", since: "há 2 dias", detectedAt: "17 set", status: "open",
    summary: "R$\u00a042.000 gastos no dia 19 de 30 · o mês fecha em R$\u00a066.300 no ritmo atual",
    detection: { ruleId: "B1", rule: "Gasto projetado do mês ≥ 10% acima do orçamento", metric: "Investimento projetado", current: "R$\u00a066.300", reference: "orçamento do mês R$\u00a045.000 · R$\u00a042.000 gastos até 19 set", window: "mês até 19 set", account: "Norte Meta (1123) e Norte Google (884-221)", series: series(58_000, 8_300, 8), threshold: 49_500, goal: 45_000 },
    evidence: { dado: "R$\u00a042.000 gastos até 19 set (63% do mês), com projeção de R$\u00a066.300 para um orçamento de R$\u00a045.000. Meta Ads: R$\u00a024.000 de R$\u00a09.000 previstos. Google Ads: R$\u00a018.000 de R$\u00a036.000.", interpretacao: "A Meta Ads já gastou 2,7 vezes o previsto para o mês, e o Google Ads está abaixo do próprio ritmo. Para fechar em R$\u00a045.000, sobram R$\u00a03.000 para 11 dias.", hipotese: "Os orçamentos diários da Meta Ads podem não ter acompanhado o plano do mês, e a conta pode estar sem limite de gastos." },
    recommendation: { text: "Decidir hoje entre rever o orçamento do mês e cortar o orçamento diário da Meta Ads. Se o plano valer, mover para o Google Ads só a verba que ele absorve com ROAS acima da meta.", basis: "R$\u00a042.000 gastos em 19 de 30 dias; Meta Ads em 267% do previsto" },
    actions: { investigateTo: "/performance", agent: { label: "Agente: Plano de mídia", capability: "media-plan", goal: "ROAS 4,0x" }, adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$\u00a02.210/dia (ritmo da conta)", proposed: "R$\u00a01.500/dia", model: { currentDaily: 2_210, marginalRoas: 3.5, month: { spentToDate: 42_000, daysLeft: 11, budget: 45_000 } } } },
    history: [{ at: "17 set", text: "Detectado" }, { at: "12 set", text: "A rotina \"Alerta de orçamento\" avisou que a Meta Ads passou de 90% do previsto e foi pausada em seguida" }], occurrences30d: 1,
  },
  {
    id: "mock-budget-campaign-x", type: "insight", group: "know", severity: "info", title: "Orçamento diário atingido em 6 dos últimos 7 dias",
    entity: { kind: "campaign", name: "Prospecção | Coleção Primavera", to: "/performance/campaigns/campaign-x" }, source: "Meta Ads", domain: "Mídia", since: "há 6 dias", detectedAt: "13 set", status: "open",
    summary: "Gasto médio R$\u00a0498/dia contra orçamento de R$\u00a0500",
    detection: { ruleId: "B1", rule: "Orçamento diário atingido", metric: "Investimento/dia", current: "R$\u00a0498", reference: "orçamento R$\u00a0500", window: "7d", account: "Norte Meta (1123)", series: series(470, 28, 4), threshold: 500 },
    evidence: { dado: "Gasto médio R$\u00a0498/dia · orçamento R$\u00a0500", interpretacao: "A campanha gasta quase todo o orçamento e fica limitada por ele em 6 de 7 dias." },
    actions: { investigateTo: "/performance/campaigns/campaign-x" },
    history: [{ at: "13 set", text: "Detectado" }], occurrences30d: 1,
  },
  {
    id: "mock-revenue-up", type: "insight", group: "know", severity: "info", title: "Receita +12% vs período anterior",
    entity: { kind: "store", name: "Loja Norte", to: "/commerce" }, source: "E-commerce", domain: "E-commerce", since: "hoje", detectedAt: "19 set", status: "open",
    summary: "Busca | Marca e Genérico contribuiu com +R$\u00a014k",
    detection: { ruleId: "D3", rule: "Resultado ≥ +20% ou receita acima da tendência", metric: "Receita", current: "R$\u00a0180.000", reference: "R$\u00a0160.700 (período anterior)", window: "1–19 set vs período anterior", account: "Loja Norte (lojanorte.myshopify.com)", series: series(150000, 30000, 5) },
    evidence: { dado: "Receita +12% · Pedidos +9% · Ticket médio +3%", interpretacao: "O crescimento veio de mais pedidos e de um ticket um pouco maior. A Busca | Marca e Genérico concentrou a maior parte." },
    // A conta está 47% acima do orçamento (B1): a recomendação move verba, não aumenta o total.
    recommendation: { text: "Avaliar mover para a Busca | Marca e Genérico parte da verba da Meta Ads, sem aumentar o total.", basis: "ROAS 5,1x no Google Ads, abaixo do próprio ritmo; conta 47% acima do orçamento" },
    actions: { investigateTo: "/commerce" },
    history: [{ at: "19 set", text: "Detectado" }], occurrences30d: 1,
  },
  {
    id: "mock-product-w", type: "opportunity", group: "opportunity", severity: "opportunity", title: "Bolsa Tote Couro: sessões +30%, conversão 0,8%",
    entity: { kind: "product", name: "Bolsa Tote Couro", to: "/commerce/products/mock-product-w" }, source: "E-commerce", domain: "E-commerce", since: "há 4 dias", detectedAt: "15 set", status: "open",
    summary: "média da loja 2,1%",
    detection: { ruleId: "C5", rule: "Sessões ≥ 2× a mediana e taxa de conversão ≤ 50% da média", metric: "Taxa de conversão", current: "0,8%", reference: "média da loja 2,1%", window: "7d", account: "Loja Norte (lojanorte.myshopify.com)", series: series(0.9, -0.1, 6), threshold: 1.05 },
    evidence: { dado: "Sessões 21k (+30%) · taxa de conversão 0,8% · carrinho 6%", interpretacao: "Muito tráfego chega e pouco avança para o carrinho.", hipotese: "Preço, fotos ou avaliações da página podem não sustentar o que o anúncio promete." },
    recommendation: { text: "Revisar a página do produto Bolsa Tote Couro com o agente de Página de destino antes de aumentar a verba de mídia.", basis: "tráfego alto com carrinho baixo" },
    actions: { investigateTo: "/commerce/products/mock-product-w", agent: { label: "Agente: Página de destino", capability: "landing", goal: "Aumentar a conversão" } },
    history: [{ at: "15 set", text: "Detectado" }], occurrences30d: 1,
  },
  {
    // B2 recalibrado (PD-038): "62% do orçamento" no dia 19 de 30 era estar no ritmo — não passava na própria
    // regra. Plano do Google no mês = R$ 36.000 (Metas); esperado até 19 set = R$ 22.800; gasto R$ 18.000 = 79%.
    // Título "Entidade: …": o cartão de oportunidade do Início corta o prefixo (seed.ts › toOpportunity).
    id: "mock-google-budget", type: "opportunity", group: "opportunity", severity: "opportunity", title: "Google Ads: orçamento ocioso",
    entity: { kind: "account", name: "Google Ads", to: "/performance" }, source: "Google Ads", domain: "Mídia", since: "há 7 dias", detectedAt: "12 set", status: "open",
    summary: "79% do ritmo previsto, com ROAS 5,1x",
    detection: { ruleId: "B2", rule: "Gasto < 80% do previsto para a data, com ROAS ≥ meta", metric: "Ritmo de gasto", current: "79%", reference: "esperado ≥ 80% (R$\u00a018.000 de R$\u00a022.800 até 19 set), com ROAS 5,1x e meta 4,0x", window: "mês até 19 set", account: "Norte Google (884-221)", series: series(85, -6, 7), threshold: 80 },
    evidence: { dado: "Investimento R$\u00a018.000 de R$\u00a022.800 previstos até 19 set (plano do mês R$\u00a036.000) · ROAS 5,1x", interpretacao: "O Google Ads rende acima da meta e gasta abaixo do próprio plano, enquanto a conta passa do orçamento puxada pela Meta Ads." },
    recommendation: { text: "Mover verba da Meta Ads para a Busca | Marca e Genérico (ROAS 5,1x) em vez de aumentar o total da conta, e acompanhar o ROAS por 7 dias.", basis: "Google Ads em 79% do ritmo com ROAS 5,1x; conta 47% acima do orçamento" },
    actions: { investigateTo: "/performance", adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$\u00a0400/dia (Busca | Marca e Genérico)", proposed: "R$\u00a0480/dia", model: { currentDaily: 400, marginalRoas: 5.0 } } },
    history: [{ at: "12 set", text: "Detectado" }], occurrences30d: 1,
  },
  // Auditoria da loja (Q70 A · PD-075): cada verificação com problema em E-commerce › Auditoria é um destes achados.
  {
    // Q4: link quebrado em área de destaque é média. O banner é o primeiro clique da página inicial.
    id: "norte-banner-404", type: "alert", group: "action", severity: "medium", title: "Banner da página inicial leva a uma página que não existe",
    entity: { kind: "store", name: "Loja Norte", to: "/commerce/auditoria" }, source: "Shopify", domain: "E-commerce", since: "há 4 dias", detectedAt: "15 set", status: "open",
    summary: "Coleção Primavera aponta para uma coleção fora do ar",
    detection: { ruleId: "Q4", rule: "Link da loja com erro em área de destaque", metric: "Cliques no banner com erro", current: "1.940", reference: "destino /collections/primavera-26, página não encontrada", window: "desde 15 set", account: "Loja Norte (lojanorte.myshopify.com)", series: [] },
    evidence: { dado: "O banner principal leva a /collections/primavera-26, que responde página não encontrada. Foram 1.940 cliques desde 15 set.", interpretacao: "Quem clica no banner sai da loja sem ver a coleção. A coleção publicada está em /collections/primavera." },
    recommendation: { text: "Apontar o banner Coleção Primavera para /collections/primavera.", basis: "1.940 cliques numa página que não existe" },
    actions: { investigateTo: "/commerce/auditoria" },
    history: [{ at: "15 set", text: "Detectado" }], occurrences30d: 1,
  },
  {
    // C7: produto esgotado em destaque é média; só com visitas, sem destaque, fica para saber (Produtos › Estoque).
    id: "norte-esgotado-vitrine", type: "alert", group: "action", severity: "medium", title: "Sandália Tira Fina esgotada segue em destaque",
    entity: { kind: "product", name: "Sandália Tira Fina", to: "/commerce/products/mock-product-e" }, source: "Shopify · GA4", domain: "E-commerce", since: "há 8 dias", detectedAt: "11 set", status: "open",
    summary: "780 visitas desde 11 set sem poder ir ao carrinho",
    detection: { ruleId: "C7", rule: "Produto esgotado em destaque na vitrine", metric: "Visitas sem estoque", current: "780", reference: "esgotada desde 11 set · vitrine Mais vendidos", window: "desde 11 set", account: "Loja Norte (lojanorte.myshopify.com)", series: [] },
    evidence: { dado: "Esgotada desde 11 set, a Sandália Tira Fina segue na vitrine Mais vendidos e recebeu 780 visitas desde então.", interpretacao: "O destaque leva gente a uma página em que não dá para comprar. É o carrinho −15% do funil do produto." },
    recommendation: { text: "Tirar a Sandália Tira Fina da vitrine até a reposição e ligar o aviso de volta ao estoque.", basis: "780 visitas sem estoque vindas do destaque" },
    actions: { investigateTo: "/commerce/produtos" },
    history: [{ at: "11 set", text: "Detectado" }], occurrences30d: 1,
  },
  {
    // Q3: rastreamento insuficiente é info e chama o agente de Rastreamento (detection-rules.md).
    id: "norte-whatsapp-evento", type: "insight", group: "know", severity: "info", title: "Clique no WhatsApp sem evento no carrinho",
    entity: { kind: "source", name: "Loja Norte", to: "/commerce/auditoria" }, source: "GA4", domain: "Dados", since: "há 19 dias", detectedAt: "1 set", status: "open",
    summary: "Medido só nas páginas de produto",
    detection: { ruleId: "Q3", rule: "Caminho de contato sem evento de conversão", metric: "Páginas com o botão medido", current: "1 de 3", reference: "página inicial, produto e carrinho", window: "30d", account: "lojanorte.com.br (1 fluxo)", series: [] },
    evidence: { dado: "O GA4 registra 1.180 cliques no WhatsApp nas páginas de produto. No carrinho e na página inicial o botão não tem evento.", interpretacao: "Os cliques do carrinho, onde a dúvida sobre frete e troca aparece, ficam de fora do número." },
    recommendation: { text: "Criar no GA4 o evento de clique no WhatsApp do carrinho e da página inicial.", basis: "1 de 3 páginas com o botão medido" },
    actions: { investigateTo: "/commerce/auditoria", agent: { label: "Agente: Rastreamento", capability: "tracking" } },
    history: [{ at: "1 set", text: "Detectado" }], occurrences30d: 1,
  },
]

// Clínica Aurora (PD-040). Duas altas com o mesmo sintoma — CPL subindo na Meta Ads — e causas opostas: em
// Alinhadores o CTR caiu (antes do clique · Criativo); em Implante o clique segue e o envio do formulário
// caiu (depois do clique · Página de destino). D2 é alta a partir de +35%. Sem ROAS, B2 não vira
// oportunidade (a regra pede ROAS ≥ meta) e C* não se aplicam: a clínica não tem oportunidade aberta.
const AURORA: IntelligenceItem[] = [
  {
    id: "aurora-cpl-implante", type: "alert", group: "action", severity: "high", title: "CPL +40%",
    entity: { kind: "campaign", name: "Leads | Implante Dentário", to: "/performance/campaigns/aurora-implante-meta" }, source: "Meta Ads", domain: "Mídia", since: "há 2 dias", detectedAt: "17 set", status: "open",
    summary: "Cliques estáveis, envios do formulário −27%",
    detection: { ruleId: "D2", rule: "CPL sobe ≥ 20% em 7 dias", metric: "CPL", current: "R$\u00a053", reference: "R$\u00a038 (7 dias anteriores) · meta R$\u00a042", window: "7d vs 7d anteriores", account: "Aurora Meta (5520)", series: series(38, 15, 9), threshold: 46, goal: 42 },
    evidence: { dado: "Cliques +2% com CTR estável em 1,8% · formulários iniciados −3% · envios −27%", interpretacao: "Os cliques se mantiveram. A queda está no envio do formulário, quase toda no celular (−44% no celular, −6% no computador).", hipotese: "Um campo obrigatório novo ou um erro de envio no celular pode travar o formulário de /implante-dentario." },
    recommendation: { text: "Testar o envio do formulário de /implante-dentario no celular e corrigir antes de mexer em anúncio ou orçamento.", basis: "cliques estáveis e envios −27%, concentrados no celular" },
    actions: { investigateTo: "/performance/campaigns/aurora-implante-meta", agent: { label: "Agente: Página de destino", capability: "landing", goal: "Aumentar envios do formulário" } },
    history: [{ at: "17 set", text: "Detectado" }], occurrences30d: 1,
  },
  {
    id: "aurora-cpl-alinhadores", type: "alert", group: "action", severity: "high", title: "CPL +38%",
    entity: { kind: "campaign", name: "Leads | Alinhadores Invisíveis", to: "/performance/campaigns/aurora-alinhadores" }, source: "Meta Ads", domain: "Mídia", since: "há 4 dias", detectedAt: "15 set", status: "open",
    summary: "CTR −28% com CPM estável",
    detection: { ruleId: "D2", rule: "CPL sobe ≥ 20% em 7 dias", metric: "CPL", current: "R$\u00a062", reference: "R$\u00a045 (7 dias anteriores) · meta R$\u00a042", window: "7d vs 7d anteriores", account: "Aurora Meta (5520)", series: series(45, 17, 10), threshold: 54, goal: 42 },
    evidence: { dado: "CTR −28% com CPM +3% · frequência 4,6 no conjunto Interesse ortodontia 25–45 · leads −23%", interpretacao: "Com CPM quase estável (+3%), menos gente clica no anúncio e cada lead custa mais.", hipotese: "O vídeo no ar há 5 semanas no Interesse ortodontia 25–45, conjunto de pior CPL (R$\u00a071), pode ter cansado o público." },
    recommendation: { text: "Renovar os criativos do conjunto Interesse ortodontia 25–45 e segurar o orçamento dele até o CTR voltar.", basis: "CTR −28% com CPM estável; frequência 4,6" },
    actions: { investigateTo: "/performance/campaigns/aurora-alinhadores", agent: { label: "Agente: Criativo", capability: "creative", goal: "Aumentar CTR" }, adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$\u00a0280/dia", proposed: "R$\u00a0200/dia", model: { currentDaily: 280, cpl: 62 } } },
    history: [{ at: "15 set", text: "Detectado" }, { at: "2 set", text: "Ocorrência anterior resolvida: o CTR voltou depois da troca da imagem" }], occurrences30d: 2,
  },
  {
    id: "aurora-leads-pesquisa", type: "insight", group: "know", severity: "info", title: "Leads +27% na Pesquisa | Implante Dentário",
    entity: { kind: "campaign", name: "Pesquisa | Implante Dentário", to: "/performance/campaigns/aurora-pesquisa-implante" }, source: "Google Ads", domain: "Mídia", since: "há 1 dia", detectedAt: "18 set", status: "open",
    summary: "CPL R$\u00a033 · orçamento diário atingido em 6 de 7 dias",
    detection: { ruleId: "D3", rule: "Métrica de resultado sobe ≥ 20%", metric: "Leads", current: "124", reference: "98 (período anterior)", window: "1–19 set vs período anterior", account: "Aurora Google (310-775)", series: series(5, 2.4, 11) },
    evidence: { dado: "Leads 124 (+27%) · CPL R$\u00a033 (−15%) · orçamento diário de R$\u00a0220 atingido em 6 dos últimos 7 dias", interpretacao: "É a campanha de menor CPL da empresa, e o orçamento esgota em 6 de 7 dias." },
    recommendation: { text: "Aumentar aos poucos o orçamento da Pesquisa | Implante Dentário, com verba das campanhas da Meta Ads de CPL mais alto.", basis: "CPL R$\u00a033, com o orçamento esgotado em 6 de 7 dias" },
    actions: { investigateTo: "/performance/campaigns/aurora-pesquisa-implante", adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$\u00a0220/dia", proposed: "R$\u00a0260/dia", model: { currentDaily: 220, cpl: 33 } } },
    history: [{ at: "18 set", text: "Detectado" }], occurrences30d: 1,
  },
  {
    // Q3: rastreamento insuficiente é info e chama o agente de Rastreamento (detection-rules.md).
    id: "aurora-whatsapp", type: "insight", group: "know", severity: "info", title: "Cliques no WhatsApp sem evento no GA4",
    entity: { kind: "source", name: "Site clinicaaurora.com.br", to: "/integrations" }, source: "GA4", domain: "Dados", since: "há 11 dias", detectedAt: "8 set", status: "open",
    summary: "Quem começa pelo WhatsApp não vira lead em nenhuma fonte",
    detection: { ruleId: "Q3", rule: "Caminho de contato sem evento de conversão", metric: "Caminhos de contato com evento", current: "1 de 2", reference: "formulário e WhatsApp", window: "30d", account: "clinicaaurora.com.br (1 fluxo)", series: [] },
    evidence: { dado: "O botão de WhatsApp aparece em todas as páginas, e o GA4 registra como conversão só o envio do formulário", interpretacao: "Os leads que chegam pelo WhatsApp não entram no CPL nem nas metas. O custo por lead real é menor que o medido, mas não dá para saber quanto." },
    recommendation: { text: "Criar no GA4 o evento de clique no WhatsApp e marcá-lo como conversão.", basis: "1 de 2 caminhos de contato com evento" },
    actions: { investigateTo: "/integrations", agent: { label: "Agente: Rastreamento", capability: "tracking" } },
    history: [{ at: "8 set", text: "Detectado" }], occurrences30d: 1,
  },
]

const ITEMS: Record<CompanyId, IntelligenceItem[]> = { norte: NORTE, aurora: AURORA }

/** Achados de uma empresa qualquer (o seletor conta o que precisa de ação na outra empresa). */
export const itemsFor = (id: CompanyId) => ITEMS[id]
export const items: IntelligenceItem[] = ITEMS[activeCompanyId]

type Resolved = { id: string; title: string; entity: string; source: string; at: string }
const RESOLVED: Record<CompanyId, Resolved[]> = {
  norte: [
    { id: "res-roas-campaign-v", title: "ROAS abaixo da meta", entity: "Advantage+ | Vestido Midi", source: "Meta Ads", at: "9 set" },
    { id: "res-sync-meta", title: "Sincronização da Meta Ads atrasada 6h", entity: "Norte Meta (1123)", source: "Meta Ads", at: "8 set" },
    { id: "res-stock-product-k", title: "Tênis Runner Pro com estoque zerado na loja", entity: "Tênis Runner Pro", source: "Shopify", at: "3 set" },
    { id: "res-cpl-campaign-w", title: "CPA acima da meta", entity: "Shopping | Catálogo", source: "Google Ads", at: "1 set" },
  ],
  aurora: [
    { id: "res-aurora-google-auth", title: "Autorização do Google Ads expirada", entity: "Aurora Google (310-775)", source: "Google Ads", at: "10 set" },
    { id: "res-aurora-cpl-marca", title: "CPL acima da meta", entity: "Pesquisa | Marca Clínica Aurora", source: "Google Ads", at: "4 set" },
  ],
}

/** Itens já resolvidos nos últimos 30 dias — mesma forma dos abertos, para a lista colapsada do Feed
 *  mostrar dado real em vez de texto fixo. Não entram nos abertos. */
export const resolvedRecent: Resolved[] = RESOLVED[activeCompanyId]

/** Resolvidos em 30d = os registrados acima; o Feed nunca anuncia um número que não consegue listar. */
export const resolved30d = resolvedRecent.length

export const findItem = (id: string | undefined) => items.find((i) => i.id === id)

export const FOLLOW_UP_GROUP = "follow-up" as const

export const GROUP_LABEL: Record<Group, string> = { action: "Precisa de ação", know: "Para saber", opportunity: "Oportunidades" }
export const TYPE_LABEL: Record<ItemType, string> = { alert: "Alerta", insight: "Achado", opportunity: "Oportunidade" }

/** Plataforma em que a mudança teria de ser feita: achados de e-commerce vêm da loja (Shopify). */
export const platformOf = (source: string) => (source === "E-commerce" ? "Shopify" : source.replace(" · ", " e "))

const MES: Record<string, number> = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 }
/** "17 set" → 917: ordena datas curtas do seed (aceita "17 set" de estado antigo guardado no navegador). */
export const dayValue = (d: string) => {
  const m = d.match(/(\d{1,2}) (\w{3})/)
  return m ? (MES[m[2].toLowerCase()] ?? 0) * 100 + Number(m[1]) : 0
}
const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, info: 2, opportunity: 3 }
/** Prioridade da fila (detection-rules.md › Convenções): severidade, depois o mais recente. */
export const byPriority = (a: IntelligenceItem, b: IntelligenceItem) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || dayValue(b.detectedAt) - dayValue(a.detectedAt)
