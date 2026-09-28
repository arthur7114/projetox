export type GoalStatus = "on-track" | "at-risk" | "below"

/**
 * Status de uma meta a partir do valor medido. Uma regra só para as três superfícies que mostram
 * meta (Home · faixas de KPI · Goals): antes disso a Home dizia "on-track" e Goals "at-risk" para
 * o mesmo budget no mesmo período (critique 07 · 2026-09-21).
 *
 * `higherIsBetter = false` é métrica de custo (CPL · Spend): atingir a meta é ficar **abaixo** dela.
 * A faixa de tolerância é a mesma dos KPIs: 5% para cada lado do alvo.
 */
export function goalStatus(value: number, target: number, higherIsBetter: boolean): GoalStatus {
  const ok = higherIsBetter ? value >= target : value <= target
  if (ok) return "on-track"
  const near = higherIsBetter ? value >= target * 0.95 : value <= target * 1.05
  return near ? "at-risk" : "below"
}

/**
 * Quanto da meta foi atingido, em %. Em métrica de custo a conta inverte (alvo / atual), senão um
 * CPL pior que a meta apareceria como progresso maior.
 */
export function goalProgress(value: number, target: number, higherIsBetter: boolean): number {
  if (!target || !value) return 0
  return Math.round(100 * (higherIsBetter ? value / target : target / value))
}

/**
 * Alvo efetivo no ponto do período. Métrica cumulativa (Revenue · budget) não pode ser comparada ao
 * alvo cheio no dia 19 de 30: 90% da receita nesse ponto é estar adiantado, não atrasado. Rate
 * (ROAS · CPL · CVR) compara direto. É a mesma leitura por ritmo que as regras G1/B1/B2 usam.
 */
export function effectiveTarget(target: number, cumulative: boolean, elapsed: number): number {
  return cumulative ? target * elapsed : target
}

// O rótulo depende da direção da métrica e de ela acumular ou não: num CPL, "abaixo" seria o
// oposto do fato, e num Revenue no dia 19 de 30 o que importa é o ritmo, não o alvo cheio (PD-014).
// Uma tabela só para Metas, Home e Relatórios.
const LABEL: Record<"higher" | "lower" | "higherPace" | "lowerPace", Record<GoalStatus, string>> = {
  higher: { "on-track": "no alvo", "at-risk": "quase no alvo", below: "abaixo da meta" },
  lower: { "on-track": "dentro do teto", "at-risk": "no limite", below: "acima do teto" },
  higherPace: { "on-track": "no ritmo", "at-risk": "ritmo apertado", below: "abaixo do ritmo" },
  lowerPace: { "on-track": "dentro do ritmo", "at-risk": "no limite do ritmo", below: "acima do ritmo" },
}

export function goalStatusLabel(status: GoalStatus, higherIsBetter: boolean, cumulative: boolean): string {
  const key = cumulative ? (higherIsBetter ? "higherPace" : "lowerPace") : higherIsBetter ? "higher" : "lower"
  return LABEL[key][status]
}

export type GoalUnitKind = "brl" | "x" | "pct" | "int"

/** Valor na unidade da meta ("R$ 45.000" · "4,0x" · "2,0%" · "720"), o mesmo formato de Metas e do Início. */
export function formatGoalValue(value: number, unit: GoalUnitKind): string {
  if (unit === "brl") return `R$\u00a0${Math.round(value).toLocaleString("pt-BR")}`
  if (unit === "x") return `${value.toFixed(1).replace(".", ",")}x`
  if (unit === "int") return Math.round(value).toLocaleString("pt-BR")
  return `${value.toFixed(1).replace(".", ",")}%`
}

/**
 * Distância ao alvo com sinal e unidade ("+R$ 5" · "−R$ 20.000" · "+0,3x" · "+0,1pp"). Substitui o
 * "%" do anel e da barra: 90% significava coisas opostas em custo (alvo/atual) e em resultado
 * (atual/alvo), e a cor invertia junto (critique 2026-09-22). A cor do status já diz se é bom.
 */
export function formatGoalDistance(value: number, target: number, unit: GoalUnitKind): string {
  const d = value - target
  const sign = d > 0 ? "+" : d < 0 ? "−" : "="
  const abs = Math.abs(d)
  if (d === 0) return "na meta"
  if (unit === "brl") return `${sign}R$\u00a0${Math.round(abs).toLocaleString("pt-BR")}`
  if (unit === "x") return `${sign}${abs.toFixed(1).replace(".", ",")}x`
  if (unit === "int") return `${sign}${Math.round(abs).toLocaleString("pt-BR")}`
  return `${sign}${abs.toFixed(1).replace(".", ",")}pp`
}
