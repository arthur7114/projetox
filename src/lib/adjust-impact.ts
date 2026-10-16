import { vocab } from "@/lib/conta/empresa-aberta"

/**
 * Impacto estimado de um ajuste, derivado do valor que a pessoa propõe (PD-034).
 *
 * Antes o impacto era uma string fixa no seed: digitar R$ 50/dia onde a sugestão era R$ 400/dia
 * mantinha "−R$ 700/semana · CPL estimado R$ 52–56", o número calculado para a sugestão. Era o único
 * momento do produto em que alguém decide, e o número que justifica a decisão estava errado para
 * qualquer valor fora do sugerido (critique geral · 2ª rodada, 2026-09-22).
 *
 * As duas partes têm naturezas diferentes e a interface precisa dizer isso:
 * - **investimento** é aritmética: (proposto − atual) × 7. Exato.
 * - **resultado** (CPA ou CPL, receita, conversões ou leads) é projeção sobre o histórico, com faixa, nunca um ponto.
 *
 * O texto usa o vocabulário da empresa (Q35 A): "CPA estimado" e "conversões" na Norte, "CPL" e "leads" na clínica.
 */

/** Dados que a regra de detecção já conhece e que sustentam a projeção. */
export type AdjustModel = {
  /** Investimento diário atual em R$. */
  currentDaily: number
  /** Custo por resultado atual em R$ (CPA ou CPL) — projeta o novo quando o ajuste é de orçamento. */
  cpl?: number
  /** ROAS marginal esperado no acréscimo (menor que o médio: o retorno decai na margem). */
  marginalRoas?: number
  /** Resultados por semana hoje (conversões ou leads) — o que se perde ao pausar. */
  conversionsPerWeek?: number
  /** Ritmo da conta no mês (B1 · PD-038): gasto até hoje, dias que faltam e orçamento — o fechamento é conta. */
  month?: { spentToDate: number; daysLeft: number; budget: number }
}

export type ImpactEstimate = {
  /** Variação de investimento por semana, já formatada ("−R$ 700 por semana"). */
  spend: string
  /** Efeito projetado no resultado, com faixa ("CPA estimado R$ 50–54"); vazio quando não há modelo. */
  outcome: string
  /** `true` quando a proposta é igual ao estado atual. */
  unchanged: boolean
  /** Fechamento do mês no valor proposto ("Mês fecha em R$ 58.500 · +30% sobre o orçamento"), quando há ritmo de mês. */
  monthEnd?: string
}

// Espaço sem quebra entre "R$" e o número: a linha nunca deixa o símbolo sozinho no fim.
const brl = (v: number) => `R$\u00a0${Math.round(Math.abs(v)).toLocaleString("pt-BR")}`
const sign = (v: number) => (v > 0 ? "+" : "−")

/** Lê "R$ 500/dia" · "R$ 400/dia (Busca | Marca e Genérico)" · "1.200" → 500 · 400 · 1200. */
export function parseDaily(text: string): number | null {
  const m = text.replace(/\./g, "").match(/-?\d+(,\d+)?/)
  if (!m) return null
  const n = Number(m[0].replace(",", "."))
  return Number.isFinite(n) ? n : null
}

/**
 * Elasticidade do custo: metade da variação do orçamento, no mesmo sentido — gastar mais pressiona
 * o mesmo público e encarece o resultado; gastar menos alivia. A faixa de ±4% existe para a projeção não
 * fingir precisão que ela não tem.
 */
const CPL_ELASTICITY = 0.5
const BAND = 0.04

export function estimateImpact(model: AdjustModel, proposedDaily: number, kind: "budget" | "pause" | "bid"): ImpactEstimate {
  if (kind === "pause") {
    const semana = -model.currentDaily * 7
    return {
      spend: `${sign(semana)}${brl(semana)} por semana`,
      outcome: model.conversionsPerWeek ? `−${Math.round(model.conversionsPerWeek)} ${vocab.resultados} por semana` : "",
      unchanged: false,
    }
  }

  const deltaDaily = proposedDaily - model.currentDaily
  const semana = deltaDaily * 7
  if (deltaDaily === 0) return { spend: "sem mudança", outcome: "", unchanged: true, monthEnd: monthEndOf(model, proposedDaily) }

  const variacao = deltaDaily / model.currentDaily
  let outcome = ""
  if (model.cpl) {
    const novo = model.cpl * (1 + CPL_ELASTICITY * variacao)
    // Faixa com um "R$" só: "CPA estimado R$ 50–54".
    outcome = `${vocab.custo} estimado ${brl(novo * (1 - BAND))}–${Math.round(novo * (1 + BAND)).toLocaleString("pt-BR")}`
  } else if (model.marginalRoas) {
    const receita = semana * model.marginalRoas
    outcome = `${sign(receita)}${brl(receita)} de receita por semana`
  }

  return { spend: `${sign(semana)}${brl(semana)} por semana`, outcome, unchanged: false, monthEnd: monthEndOf(model, proposedDaily) }
}

/**
 * Fechamento do mês se o valor proposto valer até o fim: gasto até hoje + proposta × dias que faltam.
 * Aritmética, não projeção (PD-034): é o número que mostra se o ajuste resolve o estouro ou só o reduz.
 */
function monthEndOf(model: AdjustModel, proposedDaily: number): string | undefined {
  const c = monthClose(model, proposedDaily)
  if (!c) return undefined
  return c.gap > 0 ? `${c.frase}. Para caber: até ${brl(c.cabe)}/dia.` : `${c.frase}.`
}

/**
 * O fechamento do mês em números, para quem precisa da frase sem a dica de ritmo: a prévia da proposta do agente
 * (PD-062) mostra que mover verba entre plataformas não muda o total.
 */
export function monthClose(model: AdjustModel, daily: number) {
  const m = model.month
  if (!m) return undefined
  const fim = m.spentToDate + daily * m.daysLeft
  const gap = Math.round((100 * fim) / m.budget - 100)
  const cabe = Math.max(0, Math.floor((m.budget - m.spentToDate) / m.daysLeft))
  const frase = gap > 0 ? `Mês fecha em ${brl(fim)}, ${gap}% acima do orçamento de ${brl(m.budget)}` : `Mês fecha em ${brl(fim)}, dentro do orçamento de ${brl(m.budget)}`
  return { fim, gap, cabe, frase }
}

/**
 * Redistribuição entre plataformas proposta pelo Analista de mídia paga (PD-058): mover parte do investimento do
 * mês de uma plataforma para outra. A prévia do achado mostra a proposta do agente e recalcula a cada valor.
 */
export type RedistributionModel = {
  de: { plataforma: string; investimento: number; roas: number; cpl: number }
  para: { plataforma: string; investimento: number; roas: number; cpl: number }
  /** Valor sugerido pelo agente, no mês (10% da base do plano). */
  valor: number
  /** Com receita (loja) o efeito sai em receita pelo ROAS; sem receita, em resultados pelo custo de cada um. */
  porReceita: boolean
}

/**
 * O investimento de cada plataforma depois de mover é conta; o efeito é projeção pelo retorno atual de cada uma,
 * dito com a condição ("se o ROAS de cada plataforma se mantiver") e com faixa, como toda projeção (PD-034).
 */
export function estimateRedistribution(m: RedistributionModel, valor: number) {
  const ganho = m.porReceita ? valor * (m.para.roas - m.de.roas) : valor / m.para.cpl - valor / m.de.cpl
  const [baixo, alto] = [Math.abs(ganho) * (1 - BAND), Math.abs(ganho) * (1 + BAND)].map((v) => Math.round(v).toLocaleString("pt-BR"))
  // Faixa com um "R$" só ("+R$ 5.645–6.115"); quando os dois extremos arredondam igual, vale um número.
  const faixa = baixo === alto ? baixo : `${baixo}–${alto}`
  return {
    de: m.de.investimento - valor,
    para: m.para.investimento + valor,
    outcome: m.porReceita ? `${sign(ganho)}R$\u00a0${faixa} de receita no mês` : `${sign(ganho)}${faixa} ${vocab.resultados} no mês`,
    condicao: `se o ${m.porReceita ? "ROAS" : vocab.custo} de cada plataforma se mantiver`,
  }
}
