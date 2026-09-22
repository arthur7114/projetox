import { effectiveTarget, goalStatus } from "@/lib/goal-status"
import { loadState } from "@/lib/persist"
import type { CompanyId } from "@/mocks/companies"
import { itemsFor, type IntelligenceItem, type ItemStatus } from "@/mocks/intelligence"
import { PERIOD_ELAPSED, goalRules, goalsFor, type Goal, type GoalRule } from "@/mocks/misc"

/** Resumo de uma empresa no seletor do header (PD-041): por onde a agência começa o dia. */
export type CompanySummary = { needsAction: number; goalsOff: number }

/**
 * Regra ligada e não suprimida. Suprimida pelo produto (Q3 suprime C6) não é o mesmo que desligada por
 * você: a regra segue ligada, mas não roda enquanto a condição de supressão valer (detection-rules.md).
 */
export function ruleActive(rules: GoalRule[], id: string): boolean {
  const r = rules.find((x) => x.id === id)
  if (!r || !r.enabled) return false
  if (!r.suppressedBy) return true
  const by = rules.find((x) => x.id === r.suppressedBy)
  return !(by?.enabled ?? false)
}

/**
 * A mesma conta do Início e de Metas, para as duas empresas: "precisa de ação" = aberto, de ação, com a
 * regra ligada; "meta fora" = com dado e fora do alvo ou do ritmo. O seletor nunca anuncia um número que
 * a tela da empresa desminta.
 */
export function summarize(items: IntelligenceItem[], statusOf: (id: string) => ItemStatus, isRuleActive: (ruleId: string) => boolean, goals: Goal[]): CompanySummary {
  return {
    needsAction: items.filter((i) => isRuleActive(i.detection.ruleId) && statusOf(i.id) === "open" && i.group === "action").length,
    goalsOff: goals.filter((g) => g.current !== null && goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter) !== "on-track").length,
  }
}

/** Resumo de uma empresa que não é a ativa: o seed dela mais o que ficou guardado para ela neste navegador. */
export function storedSummary(id: CompanyId): CompanySummary {
  const items = itemsFor(id)
  const statuses = loadState<Record<string, ItemStatus>>("triagem:status", {}, "empresa", id)
  const rules = loadState<GoalRule[]>("metas:regras", goalRules, "empresa", id)
  const goals = loadState<Goal[]>("metas", goalsFor(id), "empresa", id)
  return summarize(items, (itemId) => statuses[itemId] ?? items.find((i) => i.id === itemId)?.status ?? "open", (ruleId) => ruleActive(rules, ruleId), goals)
}

/** "2 precisam de ação · 1 meta fora" · "Nada precisa de ação · metas no ritmo". */
export function summaryLine(s: CompanySummary): string {
  const acao = s.needsAction === 0 ? "Nada precisa de ação" : `${s.needsAction} ${s.needsAction === 1 ? "precisa" : "precisam"} de ação`
  const metas = s.goalsOff === 0 ? "metas no ritmo" : `${s.goalsOff} ${s.goalsOff === 1 ? "meta fora" : "metas fora"}`
  return `${acao} · ${metas}`
}
