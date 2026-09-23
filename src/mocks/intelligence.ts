// Seed de Intelligence por empresa (PD-040). Regras e limites seguem docs/product/detection-rules.md (PROVISIONAL DEFAULTS).
// A severidade de cada item é a que a regra citada produz — mudar o número sem revisar a regra cria
// uma tela que se contradiz (o usuário lê "alta" e lê a regra que diz "média").
// Ids são referenciados por Home, Performance e Campaign Detail — manter estáveis.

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

const NORTE: IntelligenceItem[] = [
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
    // B1 (PD-038): gasto projetado do mês acima do orçamento. R$ 42.000 em 19 de 30 dias → R$ 66.300
    // no ritmo atual, +47% sobre R$ 45.000; alta a partir de 25%. Quem puxa é Meta Ads: R$ 24.000 gastos
    // contra R$ 9.000 previstos no mês (Metas). O Início dizia "acima do ritmo" sem nenhum achado.
    id: "mock-budget-pacing", type: "alert", group: "action", severity: "high", title: "Investimento projetado 47% acima do orçamento",
    entity: { kind: "account", name: "Orçamento de mídia", to: "/performance" }, source: "Meta Ads · Google Ads", domain: "Mídia", since: "2d", detectedAt: "17 Set", status: "open",
    summary: "R$ 42.000 gastos no dia 19 de 30 · o mês fecha em R$ 66.300 no ritmo atual",
    detection: { ruleId: "B1", rule: "Ritmo de gasto acima do previsto — gasto projetado do mês acima do orçamento em ≥ 10%", metric: "Investimento projetado", current: "R$ 66.300", reference: "orçamento do mês R$ 45.000 · R$ 42.000 gastos até 19 Set", window: "mês até 19 Set", account: "Norte Meta · 1123 · Norte Google · 884-221", series: series(58_000, 8_300, 8), threshold: 49_500, goal: 45_000 },
    evidence: { dado: "Gasto R$ 42.000 até 19 Set (63% do mês) · projeção R$ 66.300 · orçamento R$ 45.000 · Meta Ads R$ 24.000 de R$ 9.000 previstos · Google Ads R$ 18.000 de R$ 36.000", interpretacao: "O excesso vem da Meta Ads, que já gastou 2,7 vezes o previsto para o mês inteiro; o Google está abaixo do próprio ritmo. Para fechar em R$ 45.000 restam R$ 3.000 para 11 dias.", hipotese: "Os orçamentos diários das campanhas da Meta não foram ajustados ao plano do mês: sem teto na conta, a plataforma gasta o que cada campanha permite." },
    recommendation: { text: "Decidir hoje entre rever o orçamento do mês ou reduzir o investimento diário da Meta Ads; se o plano valer, mover para o Google só o que ele rende acima da meta.", basis: "DADO · R$ 42.000 gastos em 19 de 30 dias; Meta Ads em 267% do previsto" },
    actions: { investigateTo: "/performance", agent: { label: "Agente: Plano de mídia", capability: "media-plan", goal: "ROAS 4,0x" }, adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$ 2.210/dia (ritmo da conta)", proposed: "R$ 1.500/dia", model: { currentDaily: 2_210, marginalRoas: 3.5, month: { spentToDate: 42_000, daysLeft: 11, budget: 45_000 } } } },
    history: [{ at: "17 Set", text: "Detectado (B1)" }, { at: "12 Set", text: "Rotina \"Alerta de orçamento\" avisou: Meta Ads passou de 90% do previsto · rotina pausada em seguida" }], occurrences30d: 1,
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
    // B2 recalibrado (PD-038): "62% do orçamento" no dia 19 de 30 era estar no ritmo — não passava na própria
    // regra. Plano do Google no mês = R$ 36.000 (Metas); esperado até 19 Set = R$ 22.800; gasto R$ 18.000 = 79%.
    id: "mock-google-budget", type: "opportunity", group: "opportunity", severity: "opportunity", title: "Orçamento ocioso em Google Ads",
    entity: { kind: "account", name: "Google Ads", to: "/performance" }, source: "Google Ads", domain: "Mídia", since: "7d", detectedAt: "12 Set", status: "open",
    summary: "79% do ritmo previsto · ROAS 5,1x",
    detection: { ruleId: "B2", rule: "Ritmo de gasto abaixo do esperado — gasto < 80% do previsto para a data, com ROAS ≥ meta", metric: "Ritmo de gasto", current: "79%", reference: "esperado ≥ 80% · R$ 18.000 de R$ 22.800 previstos até 19 Set · ROAS 5,1x vs meta 4,0x", window: "mês até 19 Set", account: "Norte Google · 884-221", series: series(85, -6, 7), threshold: 80 },
    evidence: { dado: "Investimento R$ 18.000 de R$ 22.800 previstos até 19 Set (plano do mês R$ 36.000) · ROAS 5,1x", interpretacao: "O Google rende acima da meta e está abaixo do próprio plano, enquanto a conta inteira passa do orçamento puxada pela Meta Ads." },
    recommendation: { text: "Mover verba da Meta Ads para a Busca | Marca e Genérico (ROAS 5,1x) em vez de aumentar o total da conta, e acompanhar o ROAS por 7 dias.", basis: "DADO · Google em 79% do ritmo com ROAS 5,1x; conta 47% acima do orçamento" },
    actions: { investigateTo: "/performance", adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$ 400/dia (Busca | Marca e Genérico)", proposed: "R$ 480/dia", model: { currentDaily: 400, marginalRoas: 5.0 } } },
    history: [{ at: "12 Set", text: "Detectado (B2)" }], occurrences30d: 1,
  },
]

// Clínica Aurora (PD-040). Duas altas com o mesmo sintoma — CPL subindo na Meta — e causas opostas: em
// Alinhadores o CTR caiu (antes do clique · Criativo); em Implante o clique segue e o envio do formulário
// caiu (depois do clique · Página de destino). D2 é alta a partir de +35%. Sem ROAS, B2 não vira
// oportunidade (a regra pede ROAS ≥ meta) e C* não se aplicam: a clínica não tem oportunidade aberta.
const AURORA: IntelligenceItem[] = [
  {
    id: "aurora-cpl-implante", type: "alert", group: "action", severity: "high", title: "CPL +40%",
    entity: { kind: "campaign", name: "Leads | Implante Dentário", to: "/performance/campaigns/aurora-implante-meta" }, source: "Meta Ads", domain: "Mídia", since: "4d", detectedAt: "17 Set", status: "open",
    summary: "Cliques estáveis, envios do formulário −27%",
    detection: { ruleId: "D2", rule: "Alta em métrica de custo — CPL sobe ≥ 20% em 7 dias", metric: "CPL", current: "R$ 53", reference: "R$ 38 (7d anteriores) · meta R$ 42", window: "7d vs 7d anteriores", account: "Aurora Meta · 5520", series: series(38, 15, 9), threshold: 46, goal: 42 },
    evidence: { dado: "Cliques +2% · CTR estável em 1,8% · formulários iniciados −3% · envios −27% (celular −44%, computador −6%)", interpretacao: "O anúncio segue trazendo as mesmas pessoas: a queda está depois do clique, no envio do formulário, e quase toda no celular.", hipotese: "Uma mudança no formulário de /implante-dentario (campo obrigatório novo ou erro no envio pelo celular) pode estar barrando quem já decidiu pedir a avaliação." },
    recommendation: { text: "Testar o envio do formulário de /implante-dentario no celular e corrigir antes de mexer em anúncio ou orçamento.", basis: "DADO · cliques estáveis e envios −27%, concentrados no celular" },
    actions: { investigateTo: "/performance/campaigns/aurora-implante-meta", agent: { label: "Agente: Página de destino", capability: "landing", goal: "Aumentar envios do formulário" } },
    history: [{ at: "17 Set", text: "Detectado (D2)" }], occurrences30d: 1,
  },
  {
    id: "aurora-cpl-alinhadores", type: "alert", group: "action", severity: "high", title: "CPL +38%",
    entity: { kind: "campaign", name: "Leads | Alinhadores Invisíveis", to: "/performance/campaigns/aurora-alinhadores" }, source: "Meta Ads", domain: "Mídia", since: "6d", detectedAt: "15 Set", status: "open",
    summary: "CTR −28% com CPM estável",
    detection: { ruleId: "D2", rule: "Alta em métrica de custo — CPL sobe ≥ 20% em 7 dias", metric: "CPL", current: "R$ 62", reference: "R$ 45 (7d anteriores) · meta R$ 42", window: "7d vs 7d anteriores", account: "Aurora Meta · 5520", series: series(45, 17, 10), threshold: 54, goal: 42 },
    evidence: { dado: "CTR −28% · CPM +3% · frequência 4,6 no conjunto Interesse ortodontia 25–45 · leads −23%", interpretacao: "O leilão não ficou mais caro (CPM +3%): o anúncio perdeu atenção. Menos gente clica, e cada lead custa mais.", hipotese: "O mesmo vídeo roda há 5 semanas no conjunto Interesse ortodontia 25–45, que concentra o pior CPL da campanha (R$ 71)." },
    recommendation: { text: "Renovar os criativos do conjunto Interesse ortodontia 25–45 e segurar o orçamento dele até o CTR voltar.", basis: "DADO · CTR −28% com CPM estável; frequência 4,6" },
    actions: { investigateTo: "/performance/campaigns/aurora-alinhadores", agent: { label: "Agente: Criativo", capability: "creative", goal: "Aumentar CTR" }, adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$ 280/dia", proposed: "R$ 200/dia", model: { currentDaily: 280, cpl: 62 } } },
    history: [{ at: "15 Set", text: "Detectado (D2)" }, { at: "02 Set", text: "Ocorrência anterior resolvida: o CTR voltou depois da troca da imagem" }], occurrences30d: 2,
  },
  {
    id: "aurora-leads-pesquisa", type: "insight", group: "know", severity: "info", title: "Leads +27% na Pesquisa | Implante Dentário",
    entity: { kind: "campaign", name: "Pesquisa | Implante Dentário", to: "/performance/campaigns/aurora-pesquisa-implante" }, source: "Google Ads", domain: "Mídia", since: "7d", detectedAt: "18 Set", status: "open",
    summary: "CPL R$ 33 · orçamento diário atingido em 6 de 7 dias",
    detection: { ruleId: "D3", rule: "Variação positiva — métrica de resultado sobe ≥ 20%", metric: "Leads", current: "124", reference: "98 (período anterior)", window: "Set 01–19 vs período anterior", account: "Aurora Google · 310-775", series: series(5, 2.4, 11) },
    evidence: { dado: "Leads 124 (+27%) · CPL R$ 33 (−15%) · orçamento diário de R$ 220 atingido em 6 dos últimos 7 dias", interpretacao: "É a campanha mais barata por lead da empresa, e o orçamento corta a entrega justamente nos dias de mais busca." },
    recommendation: { text: "Avaliar um aumento gradual do orçamento da Pesquisa | Implante Dentário com a verba que a Meta perde em CPL alto.", basis: "DADO · CPL R$ 33 com orçamento limitando a entrega" },
    actions: { investigateTo: "/performance/campaigns/aurora-pesquisa-implante", adjust: { label: "Ajustar orçamento", kind: "budget", current: "R$ 220/dia", proposed: "R$ 260/dia", model: { currentDaily: 220, cpl: 33 } } },
    history: [{ at: "18 Set", text: "Detectado (D3)" }], occurrences30d: 1,
  },
  {
    // Q3: rastreamento insuficiente é info e chama o agente de Rastreamento (detection-rules.md).
    id: "aurora-whatsapp", type: "insight", group: "know", severity: "info", title: "Cliques no WhatsApp sem evento no GA4",
    entity: { kind: "source", name: "Site clinicaaurora.com.br", to: "/integrations" }, source: "GA4", domain: "Dados", since: "30d", detectedAt: "08 Set", status: "open",
    summary: "Quem começa pelo WhatsApp não vira lead em nenhuma fonte",
    detection: { ruleId: "Q3", rule: "Rastreamento ou histórico insuficiente — caminho de contato sem evento de conversão", metric: "Caminhos de contato com evento", current: "1 de 2", reference: "formulário e WhatsApp", window: "30d", account: "clinicaaurora.com.br · 1 fluxo", series: [] },
    evidence: { dado: "O botão de WhatsApp aparece em todas as páginas; o GA4 registra como conversão só o envio do formulário", interpretacao: "Os leads que chegam pelo WhatsApp não entram no CPL nem nas metas: o custo por lead real é menor que o medido, mas não dá para saber quanto." },
    recommendation: { text: "Criar no GA4 o evento de clique no WhatsApp e marcá-lo como conversão.", basis: "DADO · 1 de 2 caminhos de contato com evento" },
    actions: { investigateTo: "/integrations", agent: { label: "Agente: Rastreamento", capability: "tracking" } },
    history: [{ at: "08 Set", text: "Detectado (Q3)" }], occurrences30d: 1,
  },
]

const ITEMS: Record<CompanyId, IntelligenceItem[]> = { norte: NORTE, aurora: AURORA }

/** Achados de uma empresa qualquer (o seletor conta o que precisa de ação na outra empresa). */
export const itemsFor = (id: CompanyId) => ITEMS[id]
export const items: IntelligenceItem[] = ITEMS[activeCompanyId]

type Resolved = { id: string; title: string; entity: string; source: string; at: string }
const RESOLVED: Record<CompanyId, Resolved[]> = {
  norte: [
    { id: "res-roas-campaign-v", title: "ROAS abaixo da meta", entity: "Advantage+ | Vestido Midi", source: "Meta Ads", at: "09 Set" },
    { id: "res-sync-meta", title: "Sync do Meta Ads atrasado 6h", entity: "Conta Norte Meta 1123", source: "Meta Ads", at: "08 Set" },
    { id: "res-stock-product-k", title: "Tênis Runner Pro com estoque zerado na loja", entity: "Tênis Runner Pro", source: "Shopify", at: "03 Set" },
    { id: "res-cpl-campaign-w", title: "CPL acima da meta", entity: "Shopping | Catálogo", source: "Google Ads", at: "01 Set" },
  ],
  aurora: [
    { id: "res-aurora-google-auth", title: "Autorização do Google Ads expirada", entity: "Conta Aurora Google 310-775", source: "Google Ads", at: "10 Set" },
    { id: "res-aurora-cpl-marca", title: "CPL acima da meta", entity: "Pesquisa | Marca Clínica Aurora", source: "Google Ads", at: "04 Set" },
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
export const TYPE_LABEL: Record<ItemType, string> = { alert: "alerta", insight: "achado", opportunity: "oportunidade" }

/** Plataforma em que a mudança teria de ser feita: achados de e-commerce vêm da loja (Shopify). */
export const platformOf = (source: string) => (source === "E-commerce" ? "Shopify" : source.replace(" · ", " e "))

const MES: Record<string, number> = { Jan: 1, Fev: 2, Mar: 3, Abr: 4, Mai: 5, Jun: 6, Jul: 7, Ago: 8, Set: 9, Out: 10, Nov: 11, Dez: 12 }
/** "17 Set" → 917: ordena datas curtas do seed. */
export const dayValue = (d: string) => {
  const m = d.match(/(\d{1,2}) (\w{3})/)
  return m ? (MES[m[2]] ?? 0) * 100 + Number(m[1]) : 0
}
const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, info: 2, opportunity: 3 }
/** Prioridade da fila (detection-rules.md › Convenções): severidade, depois o mais recente. */
export const byPriority = (a: IntelligenceItem, b: IntelligenceItem) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || dayValue(b.detectedAt) - dayValue(a.detectedAt)
