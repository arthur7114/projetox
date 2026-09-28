// Seed de Desempenho por empresa (PD-040) · 1–30 set, dados até 19 set · vs período anterior.
// Norte: Investimento R$ 42.000 · Conversões 840 · CPA R$ 50 · ROAS 4,3x (receita R$ 180.600) · CTR 1,4% · CPM R$ 32.
// Clínica Aurora: Investimento R$ 18.600 · Leads 465 · CPL R$ 40 · CTR 1,6% · CPM R$ 24 · sem receita, então sem ROAS.

import { fmt, parseDelta } from "@/lib/format"
import { activeCompany, activeCompanyId, COMPANIES, type CompanyId, type ResultVocab } from "@/mocks/companies"

export type Platform = "Meta Ads" | "Google Ads"
export type CampaignStatus = "Ativa" | "Pausada" | "Em aprendizado"
/** Resultado (investimento · conversões · custo · ROAS) e mídia (impressões · cliques · CTR · CPM · custo por clique, Q36 A). */
export type MetricKey = "spend" | "conversions" | "cpl" | "roas" | "impressions" | "clicks" | "ctr" | "cpm" | "cpc"

export type Level = {
  id: string
  name: string
  spend: number
  conversions: number
  revenue: number
  /** Impressões e cliques existem em todo nível e nas duas plataformas (Q36 A). */
  impressions: number
  clicks: number
  /** Pessoas alcançadas. Só a Meta Ads informa; o Google Ads não traz alcance destas campanhas. Não soma entre níveis. */
  reach?: number
}

/** `ctr` em %, sempre cliques ÷ impressões do anúncio. */
export type Ad = Level & { ctr: number }

export type LevelWithAds = Level & {
  /** Item ativo de Intelligence ligado ao nível (ex.: ad set saturado). */
  attention?: { id: string; label: string }
  ads: Ad[]
}

export type Deltas = Record<MetricKey, { delta: string; tone: "good" | "bad" | "neutral" }>

/**
 * Funil da página de destino no GA4, para empresa sem loja (Clínica Aurora): o equivalente do funil do
 * produto. Sem ele, "o CPL subiu" não separa o que acontece antes do clique (criativo, público) do que
 * acontece depois (página, formulário) — e é isso que decide qual agente chamar.
 */
export type PageFunnel = {
  sessions: number
  formStarts: number
  leads: number
  prev?: { sessions: number; formStarts: number; leads: number }
  /** Variação do envio (lead ÷ formulário iniciado) por dispositivo vs período anterior, em %. */
  device?: { mobile: number; desktop: number }
}

/**
 * Variação da mídia de uma campanha vs período anterior, em %: CPM e CTR, ou cliques e CTR quando a história do
 * achado é o clique ("cliques +2% com o CTR estável"). O CTR varia em relação a ele mesmo (−28% é 1,8% → 1,3%).
 * Campanha sem ela entra no resíduo que fecha o total da empresa, como o investimento (`calibration`).
 */
export type MediaVs = { ctr: number } & ({ cpm: number } | { clicks: number })

export type Campaign = Level & {
  platform: Platform
  status: CampaignStatus
  objective: string
  /** Budget diário em R$. */
  dailyBudget: number
  landing?: string
  /** Item ativo de Intelligence ligado à campanha. */
  attention?: { id: string; label: string }
  /** Meta Ads → Conjuntos de anúncios · Google Ads → Grupos de anúncios (PD-015 · PD-023). */
  childLabel: "Conjuntos de anúncios" | "Grupos de anúncios"
  children: LevelWithAds[]
  /** Δ vs período anterior por métrica (quando ausente, usa metricMeta). */
  deltas?: Partial<Deltas>
  /** Δ da mídia vs período anterior; sem ele, o resíduo da empresa. */
  mediaVs?: MediaVs
  /** Desde quando está Paused / Learning (estado "período limitado" do contrato 02.3). */
  statusSince?: string
  /** Relação com produtos via UTM / landing (PD-019). "insufficient" = sem tracking confiável. */
  tracking: "ok" | "insufficient"
  relatedProducts?: { id: string; name: string }[]
  pageFunnel?: PageFunnel
}

export const PLATFORMS: Platform[] = ["Meta Ads", "Google Ads"]
export const STATUSES: CampaignStatus[] = ["Ativa", "Pausada", "Em aprendizado"]

/** `higherIsBetter: null` = volume sem lado bom (impressões): o Δ fica neutro. */
type MetricMeta = Record<MetricKey, { label: string; goal?: number; higherIsBetter: boolean | null; delta: string; deltaTone: "good" | "bad" | "neutral" }>

/** Vocabulário de cada empresa (Q35 A): a Norte fala conversões e CPA, a clínica leads e CPL. */
const VOCAB = Object.fromEntries(COMPANIES.map((c) => [c.id, c.vocab])) as Record<CompanyId, ResultVocab>

// Os Δ de mídia são os do Início (seed.ts › kpis): CTR e CPM de lá; impressões, cliques e custo por clique saem
// deles e do investimento (Norte: +8% com CPM +9% → impressões −1%; Aurora: +5% com CPM +3% → impressões +2%).
const METRIC_META: Record<CompanyId, MetricMeta> = {
  norte: {
    spend: { label: "Investimento", higherIsBetter: false, delta: "+8%", deltaTone: "neutral" },
    conversions: { label: VOCAB.norte.resultado, higherIsBetter: true, delta: "+11%", deltaTone: "good" },
    cpl: { label: VOCAB.norte.custo, goal: 45, higherIsBetter: false, delta: "−3%", deltaTone: "good" },
    roas: { label: "ROAS", goal: 4.0, higherIsBetter: true, delta: "+6%", deltaTone: "good" },
    impressions: { label: "Impressões", higherIsBetter: null, delta: "−1%", deltaTone: "neutral" },
    clicks: { label: "Cliques", higherIsBetter: true, delta: "−1%", deltaTone: "bad" },
    ctr: { label: "CTR", higherIsBetter: true, delta: "0,0pp", deltaTone: "neutral" },
    cpm: { label: "CPM", higherIsBetter: false, delta: "+9%", deltaTone: "bad" },
    cpc: { label: "Custo por clique", higherIsBetter: false, delta: "+9%", deltaTone: "bad" },
  },
  // Conversão da clínica é lead (formulário). Sem receita o ROAS não existe: fica fora de METRICS, e o
  // Δ neutro aqui só mantém a calibração da série sem dividir por nada.
  aurora: {
    spend: { label: "Investimento", higherIsBetter: false, delta: "+5%", deltaTone: "neutral" },
    conversions: { label: VOCAB.aurora.resultado, higherIsBetter: true, delta: "−8%", deltaTone: "bad" },
    cpl: { label: VOCAB.aurora.custo, goal: 42, higherIsBetter: false, delta: "+14%", deltaTone: "bad" },
    roas: { label: "ROAS", higherIsBetter: true, delta: "0%", deltaTone: "neutral" },
    impressions: { label: "Impressões", higherIsBetter: null, delta: "+2%", deltaTone: "neutral" },
    clicks: { label: "Cliques", higherIsBetter: true, delta: "−7%", deltaTone: "bad" },
    ctr: { label: "CTR", higherIsBetter: true, delta: "−0,2pp", deltaTone: "bad" },
    cpm: { label: "CPM", higherIsBetter: false, delta: "+3%", deltaTone: "bad" },
    cpc: { label: "Custo por clique", higherIsBetter: false, delta: "+13%", deltaTone: "bad" },
  },
}

export const metricMeta = METRIC_META[activeCompanyId]

/** Métricas de resultado que a empresa mede. Sem receita (empresa sem loja) o ROAS sai: 0,0x seria um número falso. */
export const METRICS: MetricKey[] = activeCompany.hasStore ? ["spend", "conversions", "cpl", "roas"] : ["spend", "conversions", "cpl"]
/** Métricas de mídia (Q36 A), as mesmas nas duas plataformas: do volume (impressões, cliques) ao custo (CPM, custo por clique). */
export const MEDIA_METRICS: MetricKey[] = ["impressions", "clicks", "ctr", "cpm", "cpc"]
/** O que o Explorador oferece (métricas, colunas, faixa e gráfico): resultado e depois mídia. */
export const EXPLORER_METRICS: MetricKey[] = [...METRICS, ...MEDIA_METRICS]
export const hasMetric = (m: MetricKey) => EXPLORER_METRICS.includes(m)

/**
 * KPI do Início e de Metas que cada métrica lê (`lib/kpi-goal`). Impressões, cliques e custo por clique não
 * existem em Metas: não têm meta nem "Definir meta".
 */
export const GOAL_KPI: Partial<Record<MetricKey, string>> = { spend: "spend", conversions: "leads", cpl: "cpl", roas: "roas", ctr: "ctr", cpm: "cpm" }

function split(total: number, parts: number[]): number[] {
  const sum = parts.reduce((a, b) => a + b, 0)
  const out = parts.map((p) => Math.round((total * p) / sum))
  out[out.length - 1] += total - out.reduce((a, b) => a + b, 0)
  return out
}

// Seed sem mídia: impressões, cliques e alcance saem do investimento em `withMedia`.
type Seed<T> = Omit<T, "impressions" | "clicks" | "reach">
type AdSeed = Seed<Level>
type LevelSeed = Seed<Level> & { attention?: LevelWithAds["attention"]; ads: AdSeed[] }
type CampaignSeed = Omit<Campaign, "impressions" | "clicks" | "reach" | "children" | "mediaVs"> & { children: LevelSeed[]; media: MediaSpec }

/**
 * Mídia de uma campanha. CPM (R$) e CTR (%) de partida: impressões = investimento ÷ CPM, cliques = impressões ×
 * CTR, e a escala da empresa ajusta todas para os totais fecharem com o Início (`MEDIA_TOTAL`).
 */
type MediaSpec = {
  cpm: number
  ctr: number
  vs?: MediaVs
  /** CPM e CTR de cada conjunto ou grupo relativos à campanha (1 = a média dela), na ordem dos filhos. */
  sets?: { cpm: number; ctr: number }[]
  /** Frequência dos conjuntos (Meta Ads): uma para todos ou uma por conjunto. */
  frequency?: number | number[]
}

const AD_NAMES = ["Vídeo 15s", "Carrossel", "Imagem estática", "Texto responsivo"]

function adsFor(level: Seed<Level>, count = 2): AdSeed[] {
  const w = count === 2 ? [3, 2] : [3, 2, 2]
  const s = split(level.spend, w)
  const c = split(level.conversions, w.map((x, i) => x * [0.8, 1.2, 1][i % 3]))
  const r = split(level.revenue, w.map((x, i) => x * [0.8, 1.2, 1][i % 3]))
  return Array.from({ length: count }, (_, i) => ({
    id: `${level.id}-ad-${i + 1}`, name: `${AD_NAMES[i % AD_NAMES.length]} ${String.fromCharCode(65 + i)}`, spend: s[i], conversions: c[i], revenue: r[i],
  }))
}

function children(id: string, names: string[], spend: number, conversions: number, revenue: number, weights: number[]): LevelSeed[] {
  const s = split(spend, weights)
  const c = split(conversions, weights.map((w, i) => w * [0.75, 1.1, 1.15, 1][i % 4]))
  const r = split(revenue, weights.map((w, i) => w * [0.7, 1.15, 1.2, 1][i % 4]))
  return names.map((name, i) => {
    const level = { id: `${id}-${i + 1}`, name, spend: s[i], conversions: c[i], revenue: r[i] }
    return { ...level, ads: adsFor(level) }
  })
}

/** Conjuntos de anúncios da Prospecção | Coleção Primavera com valores explícitos (contrato 02.3). */
function explicit(id: string, rows: [string, number, number, number][]): LevelSeed[] {
  return rows.map(([name, spend, conversions, revenue], i) => {
    const level = { id: `${id}-${i + 1}`, name, spend, conversions, revenue }
    return { ...level, ads: adsFor(level) }
  })
}

// CPM e CTR por campanha no tipo de inventário: busca com CTR alto e CPM alto; display e YouTube com CPM baixo e
// CTR baixo; remarketing com CPM mais alto que prospecção (público menor). A Prospecção | Coleção Primavera
// tem o CPM +18% com o CTR estável em 1,4% do achado, e o Lookalike 1% a frequência 3,8.
const NORTE_SEED: CampaignSeed[] = [
  { id: "campaign-x", name: "Prospecção | Coleção Primavera", platform: "Meta Ads", status: "Ativa", objective: "Conversões", dailyBudget: 500, landing: "/vestido-midi-linho",
    spend: 12_000, conversions: 180, revenue: 34_800,
    attention: { id: "mock-cpl-campaign-x", label: "CPA +21% em 7 dias" }, childLabel: "Conjuntos de anúncios",
    children: (() => {
      const sets = explicit("campaign-x", [["Lookalike 1%", 5_000, 60, 10_500], ["Interesses moda", 4_000, 70, 13_200], ["Remarketing 30d", 3_000, 50, 11_100]])
      sets[0].attention = { id: "mock-cpl-campaign-x", label: "CPA R$\u00a083 · frequência 3,8" }
      return sets
    })(),
    deltas: { spend: { delta: "+15%", tone: "neutral" }, conversions: { delta: "−5%", tone: "bad" }, cpl: { delta: "+21%", tone: "bad" }, roas: { delta: "−17%", tone: "bad" } },
    // Lookalike 1% saturado: CPM mais alto, CTR mais baixo e a frequência do achado.
    media: { cpm: 31.5, ctr: 1.4, vs: { cpm: 18, ctr: 0 }, sets: [{ cpm: 1.12, ctr: 0.93 }, { cpm: 0.92, ctr: 1.03 }, { cpm: 1, ctr: 1.1 }], frequency: [3.8, 2.1, 3.2] },
    tracking: "ok", relatedProducts: [{ id: "mock-product-z", name: "Vestido Midi Linho" }, { id: "mock-product-w", name: "Bolsa Tote Couro" }] },
  { id: "campaign-y", name: "Busca | Marca e Genérico", platform: "Google Ads", status: "Ativa", objective: "Vendas", dailyBudget: 400, spend: 10_000, conversions: 260, revenue: 51_000, childLabel: "Grupos de anúncios",
    deltas: { spend: { delta: "+6%", tone: "neutral" }, conversions: { delta: "+14%", tone: "good" }, cpl: { delta: "−7%", tone: "good" }, roas: { delta: "+9%", tone: "good" } }, tracking: "insufficient",
    children: children("campaign-y", ["Pesquisa Marca", "Pesquisa Genérico", "Performance Max"], 10_000, 260, 51_000, [3, 4, 3]),
    // A marca clica mais que o genérico; o Performance Max do grupo entrega em display, com CPM e CTR baixos.
    media: { cpm: 100, ctr: 3.7, sets: [{ cpm: 1.6, ctr: 1.9 }, { cpm: 1.25, ctr: 0.95 }, { cpm: 0.5, ctr: 0.6 }] } },
  { id: "campaign-z", name: "Remarketing | Carrinho 7d", platform: "Meta Ads", status: "Ativa", objective: "Conversões", dailyBudget: 300, landing: "/colecao", tracking: "ok", relatedProducts: [{ id: "mock-product-k", name: "Tênis Runner Pro" }], spend: 8_000, conversions: 200, revenue: 35_200, childLabel: "Conjuntos de anúncios",
    children: children("campaign-z", ["Interesses 25–44", "Retargeting 7d"], 8_000, 200, 35_200, [5, 3]),
    media: { cpm: 42, ctr: 1.9, sets: [{ cpm: 0.9, ctr: 0.92 }, { cpm: 1.2, ctr: 1.12 }], frequency: [2.4, 4.1] } },
  { id: "campaign-w", name: "Shopping | Catálogo", platform: "Google Ads", status: "Ativa", objective: "Vendas", dailyBudget: 150, tracking: "ok", relatedProducts: [{ id: "mock-product-w", name: "Bolsa Tote Couro" }], spend: 4_000, conversions: 70, revenue: 23_800, childLabel: "Grupos de anúncios",
    children: children("campaign-w", ["Shopping | Bolsa Tote Couro", "Shopping | Catálogo"], 4_000, 70, 23_800, [3, 2]),
    media: { cpm: 20, ctr: 1.1 } },
  // Display | Público frio: cliques +2% com o custo por clique estável (achado mock-roas-google).
  { id: "campaign-k", name: "Display | Público frio", platform: "Google Ads", status: "Ativa", objective: "Alcance", dailyBudget: 120, tracking: "insufficient", spend: 3_000, conversions: 60, revenue: 10_200,
    attention: { id: "mock-roas-google", label: "ROAS 3,4x abaixo da meta 4,0x" }, childLabel: "Grupos de anúncios",
    children: children("campaign-k", ["Display Prospecção", "YouTube In-stream"], 3_000, 60, 10_200, [1, 1]),
    media: { cpm: 12, ctr: 0.6, vs: { clicks: 2, ctr: 0 }, sets: [{ cpm: 0.8, ctr: 1.15 }, { cpm: 1.25, ctr: 0.8 }] } },
  { id: "campaign-v", name: "Advantage+ | Vestido Midi", platform: "Meta Ads", status: "Ativa", objective: "Vendas", dailyBudget: 100, tracking: "ok", relatedProducts: [{ id: "mock-product-z", name: "Vestido Midi Linho" }], spend: 2_500, conversions: 35, revenue: 11_000, childLabel: "Conjuntos de anúncios",
    children: children("campaign-v", ["Advantage+ Shopping"], 2_500, 35, 11_000, [1]),
    media: { cpm: 28, ctr: 1.3, frequency: 1.9 } },
  { id: "campaign-r", name: "Prospecção | Dia das Mães", platform: "Meta Ads", status: "Pausada", statusSince: "12 set", objective: "Conversões", dailyBudget: 80, tracking: "insufficient", spend: 1_500, conversions: 20, revenue: 8_600, childLabel: "Conjuntos de anúncios",
    children: children("campaign-r", ["Remarketing 30d", "Carrinho abandonado"], 1_500, 20, 8_600, [1, 1]),
    media: { cpm: 30, ctr: 1.2, frequency: [2.8, 3.4] } },
  { id: "campaign-t", name: "PMax | Lançamentos", platform: "Google Ads", status: "Em aprendizado", statusSince: "17 set", objective: "Vendas", dailyBudget: 60, tracking: "insufficient", spend: 1_000, conversions: 15, revenue: 6_000, childLabel: "Grupos de anúncios",
    children: children("campaign-t", ["PMax Teste"], 1_000, 15, 6_000, [1]),
    media: { cpm: 22, ctr: 0.9 } },
]

// Clínica Aurora · 1–19 set: 465 leads por R$ 18.600 (CPL R$ 40), sem receita. As duas campanhas maiores
// da Meta perdem lead pelo mesmo sintoma (CPL alto) com causas diferentes: em Alinhadores o CTR caiu
// (antes do clique — criativo); em Implante o clique segue e o envio do formulário caiu (depois do clique —
// página). A Pesquisa | Implante Dentário do Google compensa parte da queda.
// Cliques seguem as sessões do funil (a UTM perde uma parte no caminho): Alinhadores −26% com as sessões −27%,
// Implante +2% com as sessões +2%, Pesquisa +27% com as sessões +27%.
const AURORA_SEED: CampaignSeed[] = [
  { id: "aurora-alinhadores", name: "Leads | Alinhadores Invisíveis", platform: "Meta Ads", status: "Ativa", objective: "Cadastros", dailyBudget: 280, landing: "/alinhadores",
    spend: 5_300, conversions: 96, revenue: 0,
    attention: { id: "aurora-cpl-alinhadores", label: "CPL +38% em 7 dias" }, childLabel: "Conjuntos de anúncios",
    children: (() => {
      const sets = explicit("aurora-alinhadores", [["Interesse ortodontia 25–45", 2_900, 41, 0], ["Semelhante a pacientes 1%", 1_500, 33, 0], ["Remarketing site 30d", 900, 22, 0]])
      sets[0].attention = { id: "aurora-cpl-alinhadores", label: "CPL R$\u00a071 · frequência 4,6" }
      return sets
    })(),
    deltas: { spend: { delta: "+6%", tone: "neutral" }, conversions: { delta: "−23%", tone: "bad" }, cpl: { delta: "+38%", tone: "bad" } },
    // CTR −28% com CPM +3% (achado aurora-cpl-alinhadores); o conjunto cansado tem o pior CTR e a frequência 4,6.
    media: { cpm: 16.5, ctr: 0.92, vs: { cpm: 3, ctr: -28 }, sets: [{ cpm: 0.97, ctr: 0.85 }, { cpm: 1.02, ctr: 1.15 }, { cpm: 1.1, ctr: 1.3 }], frequency: [4.6, 2.3, 3.4] },
    tracking: "ok",
    // Menos sessões com a mesma taxa de envio: quem chega converte igual, chega menos gente (CTR −28%).
    pageFunnel: { sessions: 2_150, formStarts: 292, leads: 96, prev: { sessions: 2_950, formStarts: 405, leads: 125 } } },
  { id: "aurora-implante-meta", name: "Leads | Implante Dentário", platform: "Meta Ads", status: "Ativa", objective: "Cadastros", dailyBudget: 250, landing: "/implante-dentario",
    spend: 4_700, conversions: 118, revenue: 0,
    attention: { id: "aurora-cpl-implante", label: "CPL +40% · envios −27%" }, childLabel: "Conjuntos de anúncios",
    children: explicit("aurora-implante-meta", [["Interesse implante 40–65", 2_600, 60, 0], ["Semelhante a pacientes 3%", 1_300, 37, 0], ["Remarketing vídeo 50%", 800, 21, 0]]),
    deltas: { spend: { delta: "+2%", tone: "neutral" }, conversions: { delta: "−27%", tone: "bad" }, cpl: { delta: "+40%", tone: "bad" } },
    // Cliques +2% com o CTR estável em 1,8% (achado aurora-cpl-implante): a perda é depois do clique.
    media: { cpm: 20, ctr: 1.8, vs: { clicks: 2, ctr: 0 }, frequency: [2.4, 2, 3.1] },
    tracking: "ok",
    // Sessões e formulários iniciados estáveis; o envio cai de 29% para 22% (−27%), quase todo no celular.
    pageFunnel: { sessions: 3_980, formStarts: 548, leads: 118, prev: { sessions: 3_900, formStarts: 552, leads: 162 }, device: { mobile: -44, desktop: -6 } } },
  { id: "aurora-remarketing", name: "Remarketing | Visitantes 30d", platform: "Meta Ads", status: "Ativa", objective: "Cadastros", dailyBudget: 90, landing: "/avaliacao", tracking: "ok",
    spend: 2_100, conversions: 66, revenue: 0, childLabel: "Conjuntos de anúncios",
    children: explicit("aurora-remarketing", [["Visitantes do site 30d", 1_300, 43, 0], ["Engajamento Instagram 60d", 800, 23, 0]]),
    media: { cpm: 18, ctr: 0.95, frequency: [3.6, 2.8] },
    pageFunnel: { sessions: 1_060, formStarts: 245, leads: 66, prev: { sessions: 1_020, formStarts: 238, leads: 64 } } },
  { id: "aurora-pesquisa-implante", name: "Pesquisa | Implante Dentário", platform: "Google Ads", status: "Ativa", objective: "Leads", dailyBudget: 220, landing: "/implante-avaliacao", tracking: "ok",
    spend: 4_100, conversions: 124, revenue: 0, childLabel: "Grupos de anúncios",
    children: explicit("aurora-pesquisa-implante", [["Implante dentário preço", 1_900, 58, 0], ["Implante dentário zona oeste", 1_400, 44, 0], ["Prótese protocolo", 800, 22, 0]]),
    deltas: { spend: { delta: "+8%", tone: "neutral" }, conversions: { delta: "+27%", tone: "good" }, cpl: { delta: "−15%", tone: "good" } },
    media: { cpm: 103, ctr: 6.5, vs: { clicks: 27, ctr: 0 } },
    // Mais sessões com as mesmas taxas: a página aguenta mais tráfego, o limite é o orçamento.
    pageFunnel: { sessions: 2_480, formStarts: 421, leads: 124, prev: { sessions: 1_950, formStarts: 331, leads: 98 } } },
  { id: "aurora-marca", name: "Pesquisa | Marca Clínica Aurora", platform: "Google Ads", status: "Ativa", objective: "Leads", dailyBudget: 100, tracking: "ok",
    spend: 1_950, conversions: 55, revenue: 0, childLabel: "Grupos de anúncios",
    children: explicit("aurora-marca", [["Marca exata", 1_200, 36, 0], ["Marca + unidade", 750, 19, 0]]),
    media: { cpm: 146, ctr: 11, sets: [{ cpm: 1.05, ctr: 1.1 }, { cpm: 0.93, ctr: 0.85 }] } },
  // Nova desde 15 set: R$ 450 em 5 dias fica abaixo do volume mínimo das regras (R$ 500 em 7 dias), então o
  // CPL alto do aprendizado não abre item (detection-rules.md › Convenções).
  { id: "aurora-pmax-clareamento", name: "Performance Max | Clareamento", platform: "Google Ads", status: "Em aprendizado", statusSince: "15 set", objective: "Leads", dailyBudget: 90, tracking: "insufficient",
    spend: 450, conversions: 6, revenue: 0, childLabel: "Grupos de anúncios",
    children: explicit("aurora-pmax-clareamento", [["Grupo de recursos Clareamento", 450, 6, 0]]),
    media: { cpm: 9, ctr: 0.5 } },
]

// ---------------------------------------------------------------- mídia (Q36 A)

/**
 * Totais de mídia do Início (seed.ts › kpis), na precisão em que ele mostra: CTR com uma casa e CPM em reais
 * inteiros. Norte CTR 1,4% (0,0pp) e CPM R$ 32 (+9%); Aurora CTR 1,6% (−0,2pp) e CPM R$ 24 (+3%). Na Aurora o
 * CTR fica em 1,64% contra 1,80% e o CPM em +2,6%, a menor queda de cliques que ainda mostra −0,2pp e +3%: as
 * campanhas com história (Alinhadores −26%, Implante +2%, Pesquisa +27%) quase se compensam, e as outras três
 * fecham o total com cliques −15%.
 */
const MEDIA_TOTAL: Record<CompanyId, { ctr: number; cpm: number; prevCtr: number; cpmVs: number }> = {
  norte: { ctr: 1.4, cpm: 32, prevCtr: 1.4, cpmVs: 9 },
  aurora: { ctr: 1.64, cpm: 24, prevCtr: 1.8, cpmVs: 2.6 },
}

/** Variação de CPM e CTR dos conjuntos sem valor próprio, e dos anúncios dentro do conjunto. */
const SET_MEDIA = [{ cpm: 1.06, ctr: 0.94 }, { cpm: 0.95, ctr: 1.07 }, { cpm: 1.02, ctr: 1.03 }, { cpm: 0.97, ctr: 1 }]
const AD_MEDIA = [{ cpm: 1.04, ctr: 0.93 }, { cpm: 0.95, ctr: 1.09 }, { cpm: 1, ctr: 1 }]
/** Parte do alcance dos conjuntos que é gente diferente: a campanha alcança menos que a soma deles. */
const OVERLAP = 0.9
/** Frequência do anúncio sobre a do conjunto: quem vê o conjunto vê mais de um anúncio. */
const AD_FREQUENCY = 0.72

function withMedia(seeds: CampaignSeed[], total: (typeof MEDIA_TOTAL)[CompanyId]): Campaign[] {
  const spend = seeds.reduce((a, c) => a + c.spend, 0)
  const impressions = Math.round((spend / total.cpm) * 1000)
  const clicks = Math.round((impressions * total.ctr) / 100)
  // Impressões de partida (investimento ÷ CPM) e cliques (× CTR), escalados para os totais do Início.
  const imp = split(impressions, seeds.map((c) => c.spend / c.media.cpm))
  const clk = split(clicks, seeds.map((c) => (c.spend / c.media.cpm) * c.media.ctr))
  return seeds.map(({ media, children: kids, ...seed }, i) => {
    const meta = seed.platform === "Meta Ads"
    const freq = (j: number) => (Array.isArray(media.frequency) ? media.frequency[j] : media.frequency) ?? 2.2
    const sets = kids.map((_, j) => media.sets?.[j] ?? SET_MEDIA[j % SET_MEDIA.length])
    const si = split(imp[i], kids.map((k, j) => k.spend / sets[j].cpm))
    const sc = split(clk[i], kids.map((_, j) => si[j] * sets[j].ctr))
    const levels: LevelWithAds[] = kids.map(({ ads, ...k }, j) => {
      const reach = meta ? Math.round(si[j] / freq(j)) : undefined
      const ai = split(si[j], ads.map((a, n) => a.spend / AD_MEDIA[n % AD_MEDIA.length].cpm))
      const ac = split(sc[j], ads.map((_, n) => ai[n] * AD_MEDIA[n % AD_MEDIA.length].ctr))
      return {
        ...k, impressions: si[j], clicks: sc[j], reach,
        ads: ads.map((a, n) => ({
          ...a, impressions: ai[n], clicks: ac[n], ctr: ai[n] ? (100 * ac[n]) / ai[n] : 0,
          reach: reach === undefined ? undefined : Math.min(reach, Math.round(ai[n] / (freq(j) * AD_FREQUENCY))),
        })),
      }
    })
    const reach = meta ? Math.round(levels.reduce((a, l) => a + (l.reach ?? 0), 0) * (levels.length > 1 ? OVERLAP : 1)) : undefined
    return { ...seed, impressions: imp[i], clicks: clk[i], reach, children: levels, mediaVs: media.vs }
  })
}

const NORTE: Campaign[] = withMedia(NORTE_SEED, MEDIA_TOTAL.norte)
const AURORA: Campaign[] = withMedia(AURORA_SEED, MEDIA_TOTAL.aurora)

const CAMPAIGNS: Record<CompanyId, Campaign[]> = { norte: NORTE, aurora: AURORA }

/** Campanhas cujo nome não diz o tratamento (remarketing, marca): o texto dos agentes fala do tratamento em geral. */
export const TEMA_GERAL: Record<string, string> = { "aurora-remarketing": "tratamento odontológico", "aurora-marca": "tratamento odontológico" }

/** Campanhas de uma empresa qualquer — o resumo do seletor lê a outra empresa sem trocar de empresa. */
export const campaignsFor = (id: CompanyId) => CAMPAIGNS[id]
export const campaigns: Campaign[] = CAMPAIGNS[activeCompanyId]

export type Totals = {
  spend: number
  conversions: number
  revenue: number
  cpl: number
  roas: number
  impressions: number
  clicks: number
  /** Em %: cliques ÷ impressões. */
  ctr: number
  /** Custo por clique em R$. */
  cpc: number
  /** Custo por mil impressões em R$. */
  cpm: number
}

type Sums = Pick<Level, "spend" | "conversions" | "revenue"> & Partial<Pick<Level, "impressions" | "clicks">>

export function aggregate(levels: Sums[]): Totals {
  const spend = levels.reduce((a, l) => a + l.spend, 0)
  const conversions = levels.reduce((a, l) => a + l.conversions, 0)
  const revenue = levels.reduce((a, l) => a + l.revenue, 0)
  const impressions = levels.reduce((a, l) => a + (l.impressions ?? 0), 0)
  const clicks = levels.reduce((a, l) => a + (l.clicks ?? 0), 0)
  return {
    spend, conversions, revenue, cpl: conversions ? spend / conversions : 0, roas: spend ? revenue / spend : 0,
    impressions, clicks, ctr: impressions ? (100 * clicks) / impressions : 0, cpc: clicks ? spend / clicks : 0, cpm: impressions ? (1000 * spend) / impressions : 0,
  }
}

export function metricValue(t: Totals, m: MetricKey): number {
  return t[m]
}

/** Frequência = impressões ÷ alcance; sem alcance (Google Ads), não existe. */
export const frequencyOf = (l: Pick<Level, "impressions" | "reach">): number | undefined => (l.reach ? l.impressions / l.reach : undefined)

// ---------------------------------------------------------------- séries diárias
export const DAYS = 19 // dados até 19 set
export const period = { label: "1–30 set", dataUntil: "19 set" }

// Formato diário determinístico (dia da semana + pequena variação por campanha).
const shape = [5.2, 5.8, 6.1, 4.9, 5.5, 7.2, 8.1, 6.4, 6.0, 6.6, 7.0, 6.2, 5.9, 7.4, 8.8, 9.1, 7.7, 7.0, 6.3]
const prevShape = [6.0, 5.1, 5.4, 6.3, 5.8, 6.9, 7.3, 6.8, 5.7, 6.1, 6.5, 7.2, 6.4, 6.9, 7.8, 8.2, 7.1, 6.6, 6.0]

function weights(base: number[], salt: number): number[] {
  const w = base.map((v, i) => v * (1 + 0.12 * Math.sin(i * 1.3 + salt)))
  const s = w.reduce((a, b) => a + b, 0)
  return w.map((v) => v / s)
}

/** Pesos que acompanham outros com uma oscilação pequena: o CPM e o CTR do dia variam alguns por cento. */
function wobble(base: number[], amplitude: number, salt: number): number[] {
  const w = base.map((v, i) => v * (1 + amplitude * Math.sin(i * 0.8 + salt)))
  const s = w.reduce((a, b) => a + b, 0)
  return w.map((v) => v / s)
}

export type DayPoint = {
  day: string
  spend: number; conversions: number; revenue: number
  prevSpend: number; prevConversions: number; prevRevenue: number
  impressions: number; clicks: number
  prevImpressions: number; prevClicks: number
}

function pct(delta: string): number {
  return parseDelta(delta) / 100
}

// Fatores do período anterior a partir dos deltas dos KPIs da empresa (Norte: Spend +8% · Conversions +11% · ROAS +6%).
const PREV = { spend: 1 / (1 + pct(metricMeta.spend.delta)), conversions: 1 / (1 + pct(metricMeta.conversions.delta)), roas: 1 / (1 + pct(metricMeta.roas.delta)) }

/** Fatores do período anterior: da campanha (deltas próprios) ou calibrados para o agregado fechar com os KPIs globais. */
function prevFactors(c: Campaign) {
  const d = c.deltas
  const cal = calibration()
  return {
    spend: d?.spend ? 1 / (1 + pct(d.spend.delta)) : cal.spend,
    conversions: d?.conversions ? 1 / (1 + pct(d.conversions.delta)) : cal.conversions,
    roas: d?.roas ? 1 / (1 + pct(d.roas.delta)) : cal.roas,
  }
}

// Campanhas com deltas próprios (Prospecção | Coleção Primavera +21% CPA etc.) não somam os deltas globais (Spend +8% · Conversions +11% · ROAS +6%).
// Para o Explorer sem filtro fechar com a Home, as campanhas SEM deltas próprios recebem fatores residuais.
let _cal: { spend: number; conversions: number; roas: number } | null = null
function calibration() {
  if (_cal) return _cal
  const all = campaigns
  const own = (c: Campaign) => c.deltas ?? {}
  const tot = aggregate(all)
  const target = { spend: tot.spend * PREV.spend, conversions: tot.conversions * PREV.conversions, revenue: tot.spend * PREV.spend * tot.roas * PREV.roas }
  const ownPrev = { spend: 0, conversions: 0, revenue: 0 }
  const rest = { spend: 0, conversions: 0, revenue: 0 }
  for (const c of all) {
    const d = own(c)
    const fs = d.spend ? 1 / (1 + pct(d.spend.delta)) : null
    const fc = d.conversions ? 1 / (1 + pct(d.conversions.delta)) : null
    const fr = d.roas ? 1 / (1 + pct(d.roas.delta)) : null
    if (fs !== null) ownPrev.spend += c.spend * fs
    else rest.spend += c.spend
    if (fc !== null) ownPrev.conversions += c.conversions * fc
    else rest.conversions += c.conversions
    // revenue anterior = spend anterior × ROAS atual × fator ROAS; sem fator próprio de spend usa o residual (resolvido abaixo)
    if (fr !== null) ownPrev.revenue += c.spend * (fs ?? 0) * (c.revenue / c.spend) * fr
    else rest.revenue += c.revenue
  }
  const spend = rest.spend ? (target.spend - ownPrev.spend) / rest.spend : PREV.spend
  const conversions = rest.conversions ? (target.conversions - ownPrev.conversions) / rest.conversions : PREV.conversions
  // Campanhas com fator ROAS próprio mas sem fator de spend próprio usam o spend residual: recalcula a parte "own" de revenue.
  let ownRev = 0
  let restRev = 0
  for (const c of all) {
    const d = own(c)
    const fs = d.spend ? 1 / (1 + pct(d.spend.delta)) : spend
    const fr = d.roas ? 1 / (1 + pct(d.roas.delta)) : null
    if (fr !== null) ownRev += c.spend * fs * (c.revenue / c.spend) * fr
    else restRev += c.spend * fs * (c.revenue / c.spend)
  }
  const roas = restRev ? (target.revenue - ownRev) / restRev : PREV.roas
  _cal = { spend, conversions, roas }
  return _cal
}

/** Impressões e cliques do período anterior de uma campanha com história própria (`mediaVs`). */
function storyPrev(c: Campaign, v: MediaVs): { impressions: number; clicks: number } {
  const ctrPrev = (c.impressions ? (100 * c.clicks) / c.impressions : 0) / (1 + v.ctr / 100)
  if ("cpm" in v) {
    // Mesmo investimento anterior a um CPM menor (ou maior): impressões = investimento anterior ÷ CPM anterior.
    const impressions = c.impressions * prevFactors(c).spend * (1 + v.cpm / 100)
    return { impressions, clicks: (impressions * ctrPrev) / 100 }
  }
  const clicks = c.clicks / (1 + v.clicks / 100)
  return { impressions: ctrPrev ? (100 * clicks) / ctrPrev : 0, clicks }
}

// Mesma lógica do investimento: as campanhas com história de mídia (achado ou funil) têm o anterior próprio; as
// outras recebem um fator residual de impressões e um de cliques, e o total fecha com o CTR e o CPM do Início.
let _mcal: { impressions: number; clicks: number } | null = null
function mediaCalibration() {
  if (_mcal) return _mcal
  const t = MEDIA_TOTAL[activeCompanyId]
  const prevSpend = campaigns.reduce((a, c) => a + c.spend * prevFactors(c).spend, 0)
  const impressions = (prevSpend / (t.cpm / (1 + t.cpmVs / 100))) * 1000
  const target = { impressions, clicks: (impressions * t.prevCtr) / 100 }
  const own = { impressions: 0, clicks: 0 }
  const rest = { impressions: 0, clicks: 0 }
  for (const c of campaigns) {
    if (c.mediaVs) {
      const p = storyPrev(c, c.mediaVs)
      own.impressions += p.impressions
      own.clicks += p.clicks
    } else {
      rest.impressions += c.impressions * prevFactors(c).spend
      rest.clicks += c.clicks * prevFactors(c).spend
    }
  }
  _mcal = {
    impressions: rest.impressions ? (target.impressions - own.impressions) / rest.impressions : 1,
    clicks: rest.clicks ? (target.clicks - own.clicks) / rest.clicks : 1,
  }
  return _mcal
}

/** Impressões e cliques da campanha no período anterior. */
function mediaPrev(c: Campaign): { impressions: number; clicks: number } {
  if (c.mediaVs) return storyPrev(c, c.mediaVs)
  const s = prevFactors(c).spend
  const cal = mediaCalibration()
  return { impressions: c.impressions * s * cal.impressions, clicks: c.clicks * s * cal.clicks }
}

export function dailySeries(selected: Campaign[]): DayPoint[] {
  const points: DayPoint[] = Array.from({ length: DAYS }, (_, i) => ({
    day: `${i + 1} set`, spend: 0, conversions: 0, revenue: 0, prevSpend: 0, prevConversions: 0, prevRevenue: 0, impressions: 0, clicks: 0, prevImpressions: 0, prevClicks: 0,
  }))
  selected.forEach((c, idx) => {
    const w = weights(shape, idx)
    const wc = weights(shape.map((v, i) => v * (1 + 0.1 * Math.cos(i * 0.9 + idx))), idx + 2)
    const pw = weights(prevShape, idx + 0.5)
    const pwc = weights(prevShape.map((v, i) => v * (1 + 0.09 * Math.sin(i * 1.1 + idx))), idx + 2.5)
    // Impressões acompanham o investimento e cliques as impressões, com oscilação pequena: CPM e CTR do dia variam.
    const wi = wobble(w, 0.06, idx + 1)
    const wk = wobble(wi, 0.07, idx + 3)
    const pwi = wobble(pw, 0.06, idx + 1.5)
    const pwk = wobble(pwi, 0.07, idx + 3.5)
    const f = prevFactors(c)
    const prevSpend = c.spend * f.spend
    const prevConv = c.conversions * f.conversions
    const prevRev = prevSpend * (c.revenue / c.spend) * f.roas
    const m = mediaPrev(c)
    points.forEach((p, i) => {
      p.spend += c.spend * w[i]
      p.conversions += c.conversions * wc[i]
      p.revenue += c.revenue * wc[i]
      p.prevSpend += prevSpend * pw[i]
      p.prevConversions += prevConv * pwc[i]
      p.prevRevenue += prevRev * pwc[i]
      p.impressions += c.impressions * wi[i]
      p.clicks += c.clicks * wk[i]
      p.prevImpressions += m.impressions * pwi[i]
      p.prevClicks += m.clicks * pwk[i]
    })
  })
  return points
}

export function metricFromDay(p: DayPoint, m: MetricKey, which: "current" | "previous"): number {
  const cur = which === "current"
  const t = aggregate([cur
    ? { spend: p.spend, conversions: p.conversions, revenue: p.revenue, impressions: p.impressions, clicks: p.clicks }
    : { spend: p.prevSpend, conversions: p.prevConversions, revenue: p.prevRevenue, impressions: p.prevImpressions, clicks: p.prevClicks }])
  return t[m]
}

type Tone = "good" | "bad" | "neutral"

/** Δ de todas as métricas entre dois totais: CTR em pontos percentuais, o resto em %. Investimento e impressões não têm lado bom. */
function deltasBetween(c: Totals, p: Totals): Deltas {
  const out = {} as Deltas
  for (const m of Object.keys(METRIC_META[activeCompanyId]) as MetricKey[]) {
    const pp = m === "ctr"
    const v = pp ? c.ctr - p.ctr : p[m] ? ((c[m] - p[m]) / p[m]) * 100 : 0
    const dir = m === "spend" ? null : metricMeta[m].higherIsBetter
    // Neutro quando o Δ arredonda a zero: "0%" e "0,0pp" nunca aparecem em verde ou vermelho.
    const tone: Tone = dir === null || Math.abs(v) < (pp ? 0.05 : 0.5) ? "neutral" : (v > 0) === dir ? "good" : "bad"
    out[m] = { delta: fmt.delta(v, pp ? "pp" : "%"), tone }
  }
  return out
}

export function campaignDeltas(c: Campaign): Deltas {
  const base = Object.fromEntries((Object.keys(metricMeta) as MetricKey[]).map((m) => [m, { delta: metricMeta[m].delta, tone: metricMeta[m].deltaTone }])) as Deltas
  // Mídia vem do anterior da própria campanha; os Δ de resultado, dos deltas próprios ou dos da conta.
  const media = deltasBetween(aggregate([c]), aggregate([{ spend: c.spend * prevFactors(c).spend, conversions: 0, revenue: 0, ...mediaPrev(c) }]))
  const own = Object.fromEntries(MEDIA_METRICS.map((k) => [k, media[k]]))
  return { ...base, ...own, ...(c.deltas ?? {}) }
}

export const findCampaign = (id: string | undefined) => campaigns.find((c) => c.id === id)

/** Δ vs período anterior calculado do conjunto filtrado (soma da série diária), não dos deltas globais. */
export function deltasFromSeries(points: DayPoint[]): Deltas | undefined {
  const sum = (k: keyof Omit<DayPoint, "day">) => points.reduce((a, p) => a + p[k], 0)
  const cur = aggregate([{ spend: sum("spend"), conversions: sum("conversions"), revenue: sum("revenue"), impressions: sum("impressions"), clicks: sum("clicks") }])
  const prev = aggregate([{ spend: sum("prevSpend"), conversions: sum("prevConversions"), revenue: sum("prevRevenue"), impressions: sum("prevImpressions"), clicks: sum("prevClicks") }])
  if (!cur.spend || !prev.spend) return undefined
  return deltasBetween(cur, prev)
}

// ---------------------------------------------------------------- funil da página (empresa sem loja)

export type PageStep = { key: "sessions" | "formStarts" | "leads"; label: string; value: number; rate: number | null; prevRate: number | null; vsPrev: number | null }

/**
 * Diagnóstico do funil da página de destino: cada etapa sobre a anterior, contra o período anterior. Uma
 * função só para o detalhe da campanha, o Perguntar à IA e o agente de Página de destino. A etapa
 * destacada é a que mais cai, a partir de 20% (mesma régua do funil do produto).
 */
export function pageFunnelDiagnosis(f: PageFunnel): { steps: PageStep[]; weakest: PageStep | null } {
  const LABEL = { sessions: "Sessões", formStarts: "Formulário iniciado", leads: "Lead enviado" } as const
  const keys = ["sessions", "formStarts", "leads"] as const
  const steps: PageStep[] = keys.map((key, i) => {
    if (i === 0) return { key, label: LABEL[key], value: f[key], rate: null, prevRate: null, vsPrev: null }
    const before = keys[i - 1]
    const rate = f[before] ? f[key] / f[before] : null
    const prevRate = f.prev && f.prev[before] ? f.prev[key] / f.prev[before] : null
    return { key, label: LABEL[key], value: f[key], rate, prevRate, vsPrev: rate !== null && prevRate ? (rate / prevRate - 1) * 100 : null }
  })
  const pior = [...steps].filter((x) => x.vsPrev !== null).sort((a, b) => (a.vsPrev ?? 0) - (b.vsPrev ?? 0))[0]
  return { steps, weakest: pior && (pior.vsPrev ?? 0) <= -20 ? pior : null }
}
