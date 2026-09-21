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
