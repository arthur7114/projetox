import { useCallback, useMemo, useState, type ReactNode } from "react"

import { GoalsContext } from "@/app/goals-context"
import { goalRules, goals as goalSeed, type Goal, type GoalRule } from "@/mocks/misc"
import { usePersistentState } from "@/lib/persist"

/** "Empresa", "Empresa · Loja Norte" e "Empresa · todas as plataformas" são o mesmo escopo de empresa. */
const sameScope = (a: string, b: string) => a === b || (a.startsWith("Empresa") && b.startsWith("Empresa"))

// Metas e regras de detecção — ver `goals-context.ts` para o contrato do valor.
export function GoalsProvider({ children }: { children: ReactNode }) {
  const [goals, setGoals] = usePersistentState<Goal[]>("metas", goalSeed)
  const [rules, setRules] = usePersistentState<GoalRule[]>("metas:regras", goalRules)
  const [lastChange, setLastChange] = useState<string | null>(null)
  const [undo, setUndo] = useState<(() => void) | null>(null)

  const note = useCallback((msg: string, undoFn: (() => void) | null = null) => {
    setLastChange(msg)
    setUndo(undoFn ? () => () => { undoFn(); setLastChange(null); setUndo(null) } : null)
  }, [])

  const addGoal = useCallback(
    (g: Omit<Goal, "id">) => {
      setGoals((list) => [...list, { ...g, id: `g${Date.now()}` }])
      note(`Meta criada: ${g.metric} · ${g.scope.label}`)
    },
    [note, setGoals]
  )

  // Refazer a configuração inicial criava uma segunda linha por métrica (8 → 11) com "sem dado da
  // fonte · conectar" apontando para uma fonte que não existe (critique geral · 2026-09-22).
  const upsertGoal = useCallback((g: Omit<Goal, "id">) => {
    setGoals((list) => {
      const i = list.findIndex((x) => x.metric === g.metric && sameScope(x.scope.label, g.scope.label))
      if (i === -1) return [...list, { ...g, id: `g${Date.now()}${list.length}` }]
      // Meta que já existe só tem o alvo atualizado: escopo, fonte e dado atual continuam sendo os de lá.
      const atual = list[i]
      return [...list.slice(0, i), { ...atual, target: g.target, higherIsBetter: g.higherIsBetter, cumulative: g.cumulative, unit: g.unit }, ...list.slice(i + 1)]
    })
  }, [setGoals])

  const updateGoal = useCallback(
    (id: string, patch: Partial<Omit<Goal, "id">>) => {
      setGoals((list) => list.map((g) => (g.id === id ? { ...g, ...patch } : g)))
      const g = goals.find((x) => x.id === id)
      note(`Meta salva: ${patch.metric ?? g?.metric} · ${patch.scope?.label ?? g?.scope.label}`)
    },
    [note, goals, setGoals]
  )

  const removeGoal = useCallback(
    (id: string) => {
      const index = goals.findIndex((x) => x.id === id)
      const removed = goals[index]
      if (!removed) return
      setGoals((list) => list.filter((g) => g.id !== id))
      note(`Meta excluída: ${removed.metric} · ${removed.scope.label}`, () => setGoals((list) => [...list.slice(0, index), removed, ...list.slice(index)]))
    },
    [note, goals, setGoals]
  )

  const toggleRule = useCallback((id: string) => {
    setRules((list) =>
      list.map((r) => {
        if (r.id !== id) return r
        note(`Regra ${id} ${r.enabled ? "desligada" : "ligada"}`)
        return { ...r, enabled: !r.enabled }
      })
    )
  }, [note, setRules])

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

  const clearLastChange = useCallback(() => {
    setLastChange(null)
    setUndo(null)
  }, [])

  const value = useMemo(
    () => ({ goals, addGoal, upsertGoal, updateGoal, removeGoal, rules, toggleRule, isRuleActive, lastChange, undo, clearLastChange }),
    [goals, addGoal, upsertGoal, updateGoal, removeGoal, rules, toggleRule, isRuleActive, lastChange, undo, clearLastChange]
  )
  return <GoalsContext.Provider value={value}>{children}</GoalsContext.Provider>
}
