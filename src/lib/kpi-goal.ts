import { effectiveTarget, formatGoalValue, goalStatus, goalStatusLabel, type GoalStatus } from "@/lib/goal-status"
import { PERIOD_ELAPSED, type Goal } from "@/mocks/misc"

/** Nome da métrica em Metas para cada KPI (o `kpi` da meta é o id do KPI do Início). */
const METRIC_NAME: Record<string, string[]> = {
  spend: ["Orçamento"],
  // A mesma métrica com o nome da empresa (Q35 A): CPA na Norte, CPL na Aurora.
  cpl: ["CPL", "CPA"],
  roas: ["ROAS"],
  leads: ["Leads", "Conversões"],
  revenue: ["Receita"],
  cvr: ["Taxa de conversão"],
  orders: ["Pedidos"],
  aov: ["Ticket médio"],
  sessions: ["Sessões"],
  // Metas por plataforma de CTR e CPM também valem na faixa de Desempenho (PD-049).
  ctr: ["CTR"],
  cpm: ["CPM"],
}

/** KPI de uma métrica de Metas pelo nome, nas duas empresas ("CPA" e "CPL" → `cpl`). */
export const kpiOfMetric = (metric: string): string | undefined => Object.keys(METRIC_NAME).find((k) => METRIC_NAME[k].includes(metric))

/** "orçamento R$ 45.000" · "meta R$ 45": o alvo como o cartão e a faixa o escrevem, lido da meta viva. */
export const goalTargetLabel = (g: Pick<Goal, "metric" | "target" | "unit">) => `${g.metric === "Orçamento" ? "orçamento" : "meta"} ${formatGoalValue(g.target, g.unit)}`

/**
 * A meta que governa um KPI, lida de Metas — a mesma fonte do Início, de Relatórios e do Perguntar à IA.
 * Sem `scope`: a meta da empresa (a que tem `kpi`, como o Início lê). Com `scope` (ex.: "Meta Ads"): a meta
 * daquele recorte, quando existe. Antes, Desempenho e E-commerce liam um alvo fixo do seed: Investimento
 * aparecia "sem meta" com R$ 45.000 definidos em Metas, e a Receita "abaixo da meta" no E-commerce e
 * "no ritmo" no Início (revisão de slop · 2026-09-23).
 */
export function goalFor(goals: Goal[], kpi: string, scope?: string): Goal | undefined {
  if (!scope) return goals.find((g) => g.kpi === kpi)
  const names = METRIC_NAME[kpi] ?? []
  return goals.find((g) => g.scope.label === scope && names.includes(g.metric))
}

/** Status e rótulo de um valor contra a meta, com a leitura por ritmo das métricas que acumulam no mês. */
export function goalReading(g: Goal, value: number, format: (n: number) => string): { label: string; status: GoalStatus; statusLabel: string } {
  const status = goalStatus(value, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter)
  return { label: `${g.metric === "Orçamento" ? "orçamento" : "meta"} ${format(g.target)}`, status, statusLabel: goalStatusLabel(status, g.higherIsBetter, g.cumulative) }
}
