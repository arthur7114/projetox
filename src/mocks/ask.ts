// Seed do Ask AI (mock): sugestões por escopo, respostas roteirizadas no padrão de evidência (PD-016),
// status operacional observável e threads salvas por company (Decision log 05).
import type { AskScreenContext } from "@/components/shell/ask-context"

export type EvidenceBlock = { dado?: string; interpretacao?: string; hipotese?: string; recomendacao?: string }
export type AnswerTable = { columns: string[]; rows: string[][] }
export type AnswerAction = { label: string; to: string }
export type Answer = {
  evidence: EvidenceBlock
  kpis?: { label: string; value: string; delta?: string }[]
  table?: AnswerTable
  actions?: AnswerAction[]
  openInExplorer?: string
  sources: string
}
export type Message = { id: string; role: "user" | "assistant" | "system"; text?: string; answer?: Answer; at: string }
export type Thread = { id: string; title: string; when: string; context: AskScreenContext; company: string; period: string; messages: Message[] }

export const STATUS_STEPS = ["Consultando Meta Ads…", "Comparando períodos…", "Buscando metas…", "Preparando análise…"]

export function suggestionsFor(ctx: AskScreenContext): string[] {
  const s = ctx.scope
  const d = (ctx.details ?? []).join(" ")
  if (/Campanha:/.test(d)) return ["por que o CPL subiu?", "qual conjunto de anúncios está pior?", "comparar com a campanha de Busca"]
  if (/Produto:/.test(d)) return ["onde está o gargalo do funil?", "quais campanhas trazem tráfego para este produto?", "o que mudou nos últimos 7 dias?"]
  if (/Achado:/.test(d)) return ["explique esta detecção", "qual é a evidência mais forte?", "o que acontece se eu não agir?"]
  if (s === "Desempenho") return ["quais campanhas estão acima da meta de CPL?", "onde o ROAS caiu?", "resuma esta visão"]
  if (s === "E-commerce") return ["quais produtos crescem mais?", "onde a conversão caiu?", "qual canal rende mais?"]
  if (s === "Inteligência") return ["resuma o que está aberto", "o que é mais urgente?", "há relação entre os itens?"]
  return ["o que mudou esta semana?", "estou atingindo minhas metas?", "onde estou perdendo eficiência?"]
}

const A = {
  cplX: (): Answer => ({
    evidence: { dado: "CPM +18% · CTR 1,4% (estável) · Conversões -5%", interpretacao: "O custo por clique subiu; como o CTR não mudou, o clique ficou mais caro e não menos eficiente.", hipotese: "A saturação do Lookalike 1% (frequência 3,8) pode estar contribuindo.", recomendacao: "Revisar o conjunto Lookalike 1% (CPL R$ 83): reduzir orçamento ou renovar criativos." },
    table: { columns: ["Conjunto", "CPL", "CPM", "Freq.", "Conversões"], rows: [["Lookalike 1% ⚠", "R$ 83", "R$ 31", "3,8", "60"], ["Interesses moda", "R$ 57", "R$ 24", "2,1", "70"], ["Remarketing 30d", "R$ 60", "R$ 28", "4,2", "50"]] },
    actions: [{ label: "Agente: Criativo", to: "/agents" }, { label: "Abrir achado", to: "/intelligence/mock-cpl-campaign-x" }], openInExplorer: "/performance", sources: "Meta Ads conta 1123 · 7d vs 7d anteriores",
  }),
  worstAdset: (): Answer => ({ evidence: { dado: "Lookalike 1%: CPL R$ 83 · ROAS 2,1x · frequência 3,8", interpretacao: "É o ad set com pior CPL e ROAS da campanha, com 42% do spend." }, actions: [{ label: "Ver Prospecção | Coleção Primavera", to: "/performance/campaigns/campaign-x" }], sources: "Meta Ads · Set 01–19" }),
  compareY: (): Answer => ({ evidence: { dado: "Prospecção | Coleção Primavera: CPL R$ 67 · ROAS 2,9x — Busca | Marca e Genérico: CPL R$ 38 · ROAS 5,1x", interpretacao: "A campanha de Busca converte com metade do custo. Plataformas e objetivos diferentes (Meta Conversões vs Google Vendas), então a comparação é indicativa." }, kpis: [{ label: "CPL Prospecção", value: "R$ 67", delta: "+21%" }, { label: "CPL Busca", value: "R$ 38", delta: "-7%" }], openInExplorer: "/performance", sources: "Meta Ads · Google Ads · Set 01–19" }),
  funnelZ: (): Answer => ({ evidence: { dado: "Sessões 18.000 → Carrinho 2.106 (11,7%) → Pagamento 486 (2,7%) → Pedidos 310 (1,7%)", interpretacao: "A queda está entre carrinho e pagamento (-45% contra o período anterior); a página do produto segue convertendo para o carrinho.", hipotese: "Frete, meio de pagamento ou um erro na finalização podem estar afastando compradores." , recomendacao: "Verificar a finalização de compra do Vestido Midi Linho e comparar com produtos sem queda." }, actions: [{ label: "Abrir achado", to: "/intelligence/mock-cvr-product-z" }], sources: "GA4 e-commerce · Shopify · 7d vs 7d" }),
  trafficProduct: (): Answer => ({ evidence: { dado: "Prospecção | Coleção Primavera (Meta) · Investimento R$ 12.000 · Conversões 180   |   Advantage+ | Vestido Midi (Meta) · Investimento R$ 2.500 · Conversões 35", interpretacao: "Relação por página de destino /vestido-midi-linho e UTM; não é atribuição." }, actions: [{ label: "Prospecção | Coleção Primavera", to: "/performance/campaigns/campaign-x" }], sources: "Meta Ads · GA4 (UTM) · Set 01–19" }),
  insight: (): Answer => ({ evidence: { dado: "Regra G2: CPL R$ 58 vs meta R$ 45 (+15% de tolerância → limite R$ 52)", interpretacao: "A detecção é determinística: o CPL de 7 dias ficou acima do limite em 6 dos 7 dias.", hipotese: "A causa não é confirmada; a evidência mais forte é o CPM +18% com CTR estável." }, sources: "detection-rules.md · Meta Ads · 7d" }),
  performance: (): Answer => ({ evidence: { dado: "Acima da meta de CPL (R$ 45): Prospecção | Coleção Primavera R$ 67 · Prospecção | Dia das Mães R$ 75 · Advantage+ | Vestido Midi R$ 71 · PMax | Lançamentos R$ 67 · Shopping | Catálogo R$ 57 · Display | Público frio R$ 50", interpretacao: "Seis de oito campanhas estão acima da meta; só X tem volume relevante (R$ 12k)." }, table: { columns: ["Campanha", "Investimento", "CPL", "ROAS"], rows: [["Prospecção | Coleção Primavera ⚠", "R$ 12.000", "R$ 67", "2,9x"], ["Advantage+ | Vestido Midi", "R$ 2.500", "R$ 71", "4,4x"], ["Prospecção | Dia das Mães", "R$ 1.500", "R$ 75", "5,7x"]] }, openInExplorer: "/performance", sources: "Meta Ads · Google Ads · Set 01–19" }),
  commerce: (): Answer => ({ evidence: { dado: "Crescem: Cinto Couro Fivela Dourada +22% · Tênis Runner Pro +18% · Camisa Linho Off-white +11%   |   Caem: Vestido Midi Linho -35% · Jaqueta Jeans Oversized -20% · Sandália Tira Fina -12%", interpretacao: "O crescimento está em Acessórios e Calçados; Vestuário puxa para baixo por causa do Vestido Midi Linho." }, actions: [{ label: "Vestido Midi Linho", to: "/commerce/products/mock-product-z" }], openInExplorer: "/commerce", sources: "Shopify · GA4 · Set 01–19 vs período anterior" }),
  intelligence: (): Answer => ({ evidence: { dado: "7 abertos: 2 alta (CPL Prospecção | Coleção Primavera · ROAS Display | Público frio) · 1 média (CVR Vestido Midi Linho) · 2 informativos · 2 oportunidades", interpretacao: "Os dois itens de alta são de mídia e independentes; a queda do Vestido Midi Linho é de pagamento, não de mídia.", recomendacao: "Começar pelo CPL da Prospecção | Coleção Primavera (maior investimento) e pela finalização de compra do Vestido Midi Linho (maior receita em risco)." }, actions: [{ label: "CPL +21%", to: "/intelligence/mock-cpl-campaign-x" }, { label: "CVR Vestido Midi Linho", to: "/intelligence/mock-cvr-product-z" }], sources: "Inteligência · itens abertos" }),
  overview: (): Answer => ({ evidence: { dado: "Receita R$ 180.000 (+12%) · ROAS 4,3x (meta 4,0x) · CPL R$ 50 (meta R$ 45)", interpretacao: "Receita e ROAS acima da meta; o CPL segue 11% acima do alvo, puxado pela Prospecção | Coleção Primavera.", recomendacao: "Manter o orçamento da Busca; agir no Lookalike 1% da Prospecção | Coleção Primavera." }, kpis: [{ label: "Receita", value: "R$ 180.000", delta: "+12%" }, { label: "ROAS", value: "4,3x", delta: "+6%" }, { label: "CPL", value: "R$ 50", delta: "-3%" }], actions: [{ label: "Precisa de ação", to: "/intelligence" }], sources: "Meta Ads · Google Ads · GA4 · Shopify · Set 01–19" }),
}

/** Vocabulário que este mock consegue responder. Fora dele a resposta é "não sei" — nunca um palpite. */
const KNOWN = /cpl|cpm|ctr|roas|conver|cvr|receita|revenue|venda|produto|campanha|ad ?set|funil|checkout|carrinho|sess|tráfego|trafego|meta|budget|gasto|spend|canal|insight|detec|aberto|urgente|eficiên|eficien|mudou|semana|período|periodo|compar|pior|melhor|crescem|caiu|caiu|rende/i

/** "Não sei" honesto: diz o que não tem, sem inventar métrica (PD-016 · princípio 1). */
const unknown = (sources: string): Answer => ({
  evidence: {
    dado: "Não encontrei esse dado nas fontes conectadas desta company.",
    interpretacao: "As fontes ligadas cobrem mídia (Meta Ads · Google Ads), analytics (GA4) e e-commerce (Shopify). Perguntas fora desses dados não têm resposta aqui.",
    recomendacao: "Reformule usando uma métrica destas fontes, ou conecte a fonte que falta em Configurações › Conexões.",
  },
  actions: [{ label: "Ver conexões", to: "/settings" }],
  sources,
})

export function answerFor(ctx: AskScreenContext, question: string, period: string): Answer {
  const q = question.toLowerCase()
  const d = (ctx.details ?? []).join(" ")
  // O período vem da seleção viva do header: a linha de fontes não pode contradizer o chip acima dela.
  const withPeriod = (a: Answer): Answer => ({ ...a, sources: a.sources.replace(/Set 01–19|Set 01–30/g, period) })
  if (!KNOWN.test(q)) return unknown(`fontes conectadas · ${period}`)
  if (/Campanha:/.test(d)) {
    if (/ad ?set|pior/.test(q)) return withPeriod(A.worstAdset())
    if (/compar/.test(q)) return withPeriod(A.compareY())
    return withPeriod(A.cplX())
  }
  if (/Produto:/.test(d)) return withPeriod(/campanha|tráfego|trafego/.test(q) ? A.trafficProduct() : A.funnelZ())
  if (/Achado:/.test(d)) return withPeriod(A.insight())
  if (ctx.scope === "Desempenho") return withPeriod(A.performance())
  if (ctx.scope === "E-commerce") return withPeriod(A.commerce())
  if (ctx.scope === "Inteligência") return withPeriod(A.intelligence())
  return withPeriod(A.overview())
}

export const savedThreads: Thread[] = [
  { id: "t-cpl-x", title: "CPL Prospecção | Coleção Primavera", when: "hoje", company: "Norte", period: "Set 01–30", context: { scope: "Desempenho", details: ["Campanha: Prospecção | Coleção Primavera", "Plataforma: Meta Ads"] }, messages: [{ id: "m1", role: "user", text: "por que o CPL subiu?", at: "09:12" }, { id: "m2", role: "assistant", answer: A.cplX(), at: "09:12" }] },
  { id: "t-produto-z", title: "Vestido Midi Linho", when: "ontem", company: "Norte", period: "Set 01–30", context: { scope: "E-commerce", details: ["Produto: Vestido Midi Linho · VES-MIDI-LIN"] }, messages: [{ id: "m1", role: "user", text: "onde está o gargalo do funil?", at: "17:40" }, { id: "m2", role: "assistant", answer: A.funnelZ(), at: "17:40" }] },
  { id: "t-receita", title: "Receita de setembro", when: "12 Set", company: "Norte", period: "Set 01–30", context: { scope: "Visão geral" }, messages: [{ id: "m1", role: "user", text: "estou atingindo minhas metas?", at: "08:05" }, { id: "m2", role: "assistant", answer: A.overview(), at: "08:05" }] },
]
