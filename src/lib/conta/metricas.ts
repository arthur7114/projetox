import { effectiveTarget, formatGoalDistance, goalStatus, goalStatusLabel, type GoalStatus } from "@/lib/goal-status"
import type { IdDaMeta, Somas } from "@/lib/conta/dados"
import { hojeEmBrasilia } from "@/lib/conta/periodo"
import { vocabDe } from "@/lib/conta/empresa-aberta"
import type { Vocabulario } from "@/lib/conta/tipos"

// Métricas da empresa real a partir das somas da API (fase 3 · PD-081 · PD-083): as mesmas fórmulas dos exemplos e
// do Gerenciador de Anúncios. CPA ou CPL = investimento ÷ resultado · ROAS = valor ÷ investimento · CTR = cliques ÷
// impressões · CPM = investimento ÷ impressões × 1.000 · CPC = investimento ÷ cliques · taxa de conversão = resultado ÷
// cliques no link. A receita atribuída é o valor das compras que a Meta Ads atribui aos anúncios (não é a da loja).

export type IdDaMetrica = IdDaMeta | "impressions" | "clicks" | "linkClicks" | "cpc" | "taxa" | "receita"
export type Unidade = "brl" | "int" | "x" | "pct" | "dec"

export type DefinicaoDaMetrica = { id: IdDaMetrica; rotulo: string; unidade: Unidade; maiorMelhor: boolean; cumulativa: boolean; meta?: string }

/** As métricas no vocabulário da empresa (PD-048): conversões e CPA para quem vende, leads e CPL para quem capta. */
export function metricas(vocabulario: Vocabulario): Record<IdDaMetrica, DefinicaoDaMetrica> {
  return {
    spend: { id: "spend", rotulo: "Investimento", unidade: "brl", maiorMelhor: false, cumulativa: true, meta: "Orçamento" },
    leads: { id: "leads", rotulo: vocabDe(vocabulario).resultado, unidade: "int", maiorMelhor: true, cumulativa: true },
    cpl: { id: "cpl", rotulo: vocabDe(vocabulario).custo, unidade: "brl", maiorMelhor: false, cumulativa: false },
    roas: { id: "roas", rotulo: "ROAS", unidade: "x", maiorMelhor: true, cumulativa: false },
    ctr: { id: "ctr", rotulo: "CTR", unidade: "pct", maiorMelhor: true, cumulativa: false },
    cpm: { id: "cpm", rotulo: "CPM", unidade: "brl", maiorMelhor: false, cumulativa: false },
    impressions: { id: "impressions", rotulo: "Impressões", unidade: "int", maiorMelhor: true, cumulativa: true },
    clicks: { id: "clicks", rotulo: "Cliques", unidade: "int", maiorMelhor: true, cumulativa: true },
    linkClicks: { id: "linkClicks", rotulo: "Cliques no link", unidade: "int", maiorMelhor: true, cumulativa: true },
    cpc: { id: "cpc", rotulo: "CPC", unidade: "brl", maiorMelhor: false, cumulativa: false },
    taxa: { id: "taxa", rotulo: "Taxa de conversão", unidade: "pct", maiorMelhor: true, cumulativa: false },
    receita: { id: "receita", rotulo: "Receita atribuída", unidade: "brl", maiorMelhor: true, cumulativa: true },
  }
}

/** As métricas da faixa, na ordem: ROAS só para quem vende (sem valor de compra, não há ROAS). */
export const metricasDaFaixa = (vocabulario: Vocabulario): IdDaMetrica[] =>
  vocabulario === "venda" ? ["spend", "leads", "cpl", "roas", "ctr", "cpm"] : ["spend", "leads", "cpl", "ctr", "cpm", "cpc"]

/** As métricas que aceitam meta (PD-054), no vocabulário da empresa. */
export const metricasComMeta = (vocabulario: Vocabulario): IdDaMeta[] =>
  vocabulario === "venda" ? ["spend", "leads", "cpl", "roas", "ctr", "cpm"] : ["spend", "leads", "cpl", "ctr", "cpm"]

export const VAZIO: Somas = { investimento: 0, impressoes: 0, cliques: 0, cliquesNoLink: 0, resultado: 0, valor: 0 }

export function somar(linhas: Somas[]): Somas {
  return linhas.reduce(
    (a, l) => ({
      investimento: a.investimento + l.investimento,
      impressoes: a.impressoes + l.impressoes,
      cliques: a.cliques + l.cliques,
      cliquesNoLink: a.cliquesNoLink + l.cliquesNoLink,
      resultado: a.resultado + l.resultado,
      valor: a.valor + l.valor,
    }),
    VAZIO
  )
}

/** Valor da métrica; `null` quando a conta não fecha (CPA sem conversão, CTR sem impressão). */
export function valorDe(id: IdDaMetrica, s: Somas): number | null {
  switch (id) {
    case "spend":
      return s.investimento
    case "leads":
      return s.resultado
    case "impressions":
      return s.impressoes
    case "clicks":
      return s.cliques
    case "linkClicks":
      return s.cliquesNoLink
    // Venda sem valor de compra (o pixel não manda o valor) não é ROAS zero: é receita que a conta não mede (L-003).
    case "receita":
      return s.resultado > 0 && s.valor === 0 ? null : s.valor
    case "taxa":
      return s.cliquesNoLink > 0 ? (s.resultado / s.cliquesNoLink) * 100 : null
    case "cpl":
      return s.resultado > 0 ? s.investimento / s.resultado : null
    case "roas":
      return s.investimento > 0 && !(s.resultado > 0 && s.valor === 0) ? s.valor / s.investimento : null
    case "ctr":
      return s.impressoes > 0 ? (s.cliques / s.impressoes) * 100 : null
    case "cpm":
      return s.impressoes > 0 ? (s.investimento / s.impressoes) * 1000 : null
    case "cpc":
      return s.cliques > 0 ? s.investimento / s.cliques : null
  }
}

const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 })
const moedas = new Map<string, [Intl.NumberFormat, Intl.NumberFormat]>()
function moeda(codigo: string): [Intl.NumberFormat, Intl.NumberFormat] {
  const pronto = moedas.get(codigo)
  if (pronto) return pronto
  const par: [Intl.NumberFormat, Intl.NumberFormat] = [
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: codigo, maximumFractionDigits: 0 }),
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: codigo, minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  ]
  moedas.set(codigo, par)
  return par
}

/** "R$ 12.300" · "R$ 39,70" (custo unitário com centavos abaixo de R$ 100) · "310" · "3,2x" · "1,4%". `—` sem valor. */
export function formatar(unidade: Unidade, v: number | null, codigoDaMoeda = "BRL"): string {
  if (v === null || !Number.isFinite(v)) return "—"
  if (unidade === "brl") {
    const [cheio, centavos] = moeda(codigoDaMoeda)
    return (Math.abs(v) < 100 && v !== 0 ? centavos : cheio).format(v)
  }
  if (unidade === "int") return inteiro.format(Math.round(v))
  if (unidade === "x") return `${v.toFixed(1).replace(".", ",")}x`
  if (unidade === "dec") return v.toFixed(1).replace(".", ",")
  return `${v.toFixed(1).replace(".", ",")}%`
}

export type Delta = { texto: string; tom: "good" | "bad" | "neutral" }

/** Δ em % contra o período de comparação, com o tom pelo sentido da métrica. Sem base, sem Δ. */
export function deltaDe(def: DefinicaoDaMetrica, atual: number | null, anterior: number | null): Delta | null {
  if (atual === null || anterior === null || anterior === 0) return null
  const d = (atual / anterior - 1) * 100
  const r = Math.round(d)
  if (r === 0) return { texto: "0%", tom: "neutral" }
  // Investimento não é bom nem ruim por subir ou cair: o que diz isso é o ritmo do orçamento (B1 · B2).
  if (def.id === "spend") return { texto: `${d > 0 ? "+" : "−"}${Math.abs(r)}%`, tom: "neutral" }
  const melhor = def.maiorMelhor ? d > 0 : d < 0
  return { texto: `${d > 0 ? "+" : "−"}${Math.abs(r)}%`, tom: melhor ? "good" : "bad" }
}

/**
 * Por que não há Δ quando a comparação está ligada (L-006): sem base, a frase diz em vez de a comparação sumir.
 * "Resultado" serve aos três vocabulários (venda, lead, conversa). Com Δ, ou sem comparação, devolve null.
 */
export function semBaseDaComparacao(def: DefinicaoDaMetrica, atual: number | null, anterior: number | null, comparacao: string | null): string | null {
  if (!comparacao || deltaDe(def, atual, anterior)) return null
  const quando = comparacao.includes("ano anterior") ? "no mesmo período do ano anterior" : "no período anterior"
  if (atual === null) return "sem resultado neste período"
  return `${def.id === "spend" ? "sem investimento" : "sem resultado"} ${quando}`
}

/** Quanto do mês já passou, em Brasília, contando as horas de hoje (o dia corrente entra parcial · PD-082). */
export function decorridoDoMes(agora = new Date()): { fracao: number; dia: number; diasNoMes: number; mes: string } {
  const hoje = hojeEmBrasilia(agora)
  const [ano, mes, dia] = hoje.split("-").map(Number)
  const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate()
  const horas = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" }).format(agora))
  return { fracao: Math.min(1, (dia - 1 + horas / 24) / diasNoMes), dia, diasNoMes, mes: `${hoje.slice(0, 8)}01` }
}

/**
 * O mês pelos dias fechados, até ontem (L-008): a Meta Ads atribui com atraso e a sincronização é de hora em hora, então
 * o dia de hoje entra parcial e não conta para o ritmo nem para a projeção (como em `interno.detectar`).
 */
export function fechadosDoMes(agora = new Date()): { fracao: number; fechados: number; dia: number; diasNoMes: number; mes: string; hoje: string } {
  const hoje = hojeEmBrasilia(agora)
  const [ano, mes, dia] = hoje.split("-").map(Number)
  const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate()
  return { fracao: (dia - 1) / diasNoMes, fechados: dia - 1, dia, diasNoMes, mes: `${hoje.slice(0, 8)}01`, hoje }
}

export type LeituraDaMeta = {
  status: GoalStatus
  rotulo: string
  /** "projeção R$ 15.900" nas cumulativas; "−R$ 5,30" nas taxas. */
  leitura: string
  /** "orçamento R$ 15.000" · "meta 400". */
  alvo: string
  projecao: number | null
}

/**
 * A meta lida como em Metas e no Início (PD-047 · PD-054): cumulativa pelo ritmo (alvo proporcional ao mês decorrido)
 * e com a projeção do mês; taxa direto contra o alvo. Com `fechado` (o mês até ontem e a fração dos dias fechados, de
 * `fechadosDoMes`), o ritmo e a projeção saem só dos dias fechados (L-008): o dia de hoje chega parcial e a Meta Ads
 * atribui com atraso. No dia 1, sem dia fechado, fica o mês decorrido.
 */
export function lerMeta(
  def: DefinicaoDaMetrica,
  alvo: number,
  atual: number | null,
  fracao: number,
  codigoDaMoeda = "BRL",
  fechado?: { atual: number | null; fracao: number },
): LeituraDaMeta | null {
  if (atual === null) return null
  const base = fechado && fechado.fracao > 0 && fechado.atual !== null ? { atual: fechado.atual, fracao: fechado.fracao } : { atual, fracao }
  const status = goalStatus(base.atual, effectiveTarget(alvo, def.cumulativa, base.fracao), def.maiorMelhor)
  const projecao = def.cumulativa && base.fracao > 0 ? base.atual / base.fracao : null
  const nome = def.id === "spend" ? "orçamento" : "meta"
  return {
    status,
    rotulo: goalStatusLabel(status, def.maiorMelhor, def.cumulativa),
    leitura: projecao !== null ? `projeção ${formatar(def.unidade, projecao, codigoDaMoeda)}` : distancia(def, base.atual, alvo, codigoDaMoeda),
    alvo: `${nome} ${formatar(def.unidade, alvo, codigoDaMoeda)}`,
    projecao,
  }
}

/** "+R$ 5,30" · "−R$ 2.000" (na moeda da conta) · "+0,3x" · "−0,2pp". */
function distancia(def: DefinicaoDaMetrica, atual: number, alvo: number, codigoDaMoeda: string) {
  const d = atual - alvo
  if (d === 0) return "na meta"
  if (def.unidade === "brl") return `${d > 0 ? "+" : "−"}${formatar("brl", Math.abs(d), codigoDaMoeda)}`
  return formatGoalDistance(atual, alvo, def.unidade === "dec" ? "x" : def.unidade)
}

/** Regras de detecção que a Meta Ads sustenta (Q82 A), com os nomes da tela de Metas dos exemplos. */
export const REGRAS: { id: string; nome: string; familia: "Meta" | "Variação" | "Orçamento" | "Qualidade" }[] = [
  { id: "G1", nome: "Métrica de resultado abaixo da meta", familia: "Meta" },
  { id: "G2", nome: "Métrica de custo acima da meta máxima", familia: "Meta" },
  { id: "G3", nome: "Meta atingida ou no ritmo", familia: "Meta" },
  // As metas por tipo de campanha e as das métricas suas (PD-213): a métrica do achado é `recorte:<id da meta>`.
  { id: "G4", nome: "Meta por recorte fora do alvo", familia: "Meta" },
  { id: "G5", nome: "Meta por recorte atingida ou acima do ritmo", familia: "Meta" },
  { id: "D1", nome: "Queda em métrica de resultado", familia: "Variação" },
  { id: "D2", nome: "Alta em métrica de custo", familia: "Variação" },
  { id: "D3", nome: "Variação positiva", familia: "Variação" },
  { id: "B1", nome: "Ritmo de gasto acima do previsto", familia: "Orçamento" },
  { id: "B2", nome: "Ritmo de gasto abaixo do previsto", familia: "Orçamento" },
  { id: "Q1", nome: "Fonte desatualizada", familia: "Qualidade" },
  { id: "Q2", nome: "Erro de sincronização ou autorização", familia: "Qualidade" },
  { id: "Q3", nome: "Histórico insuficiente", familia: "Qualidade" },
]
