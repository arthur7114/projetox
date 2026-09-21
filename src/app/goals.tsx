import { useCallback, useMemo, useState, type ReactNode } from "react"

import { GoalsContext } from "@/app/goals-context"
import { goalRules, goals as goalSeed, type Goal, type GoalRule } from "@/mocks/misc"

// Metas e regras de detecção — ver `goals-context.ts` para o contrato do valor.
export function GoalsProvider({ children }: { children: ReactNode }) {
  const [goals, setGoals] = useState<Goal[]>(goalSeed)
  const [rules, setRules] = useState<GoalRule[]>(goalRules)
  const [lastChange, setLastChange] = useState<string | null>(null)

  const addGoal = useCallback((g: Omit<Goal, "id">) => {
    setGoals((list) => [...list, { ...g, id: `g${list.length + 1}` }])
    setLastChange(`Meta criada: ${g.metric} · ${g.scope.label}`)
  }, [])

  const toggleRule = useCallback((id: string) => {
    setRules((list) =>
      list.map((r) => {
        if (r.id !== id) return r
        setLastChange(`Regra ${id} ${r.enabled ? "desligada" : "ligada"}`)
        return { ...r, enabled: !r.enabled }
      })
    )
  }, [])

  // Suprimida pelo produto (Q3 suprime C6) não é o mesmo que desligada por você: a regra segue
  // ligada, mas não roda enquanto a condição de supressão valer (detection-rules.md).
  const isRuleActive = useCallback(
    (id: string) => {
      const r = rules.find((x) => x.id === id)
      if (!r || !r.enabled) return false
      if (!r.suppressedBy) return true
      const by = rules.find((x) => x.id === r.suppressedBy)
      return !(by?.enabled ?? false)
    },
    [rules]
  )

  const clearLastChange = useCallback(() => setLastChange(null), [])

  const value = useMemo(
    () => ({ goals, addGoal, rules, toggleRule, isRuleActive, lastChange, clearLastChange }),
    [goals, addGoal, rules, toggleRule, isRuleActive, lastChange, clearLastChange]
  )
  return <GoalsContext.Provider value={value}>{children}</GoalsContext.Provider>
}
