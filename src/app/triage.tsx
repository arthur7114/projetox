import { useCallback, useMemo, useState, type ReactNode } from "react"

import { TriageContext, type TriageChange } from "@/app/triage-context"
import { useGoals } from "@/app/use-goals"
import { items as seed, type IntelligenceItem, type ItemStatus } from "@/mocks/intelligence"

/** Verificação da decisão: 7 dias após o último dia de dado do seed (19 Set). */
const FOLLOW_UP = "26 Set"

// Estado de triagem de Intelligence — ver `triage-context.ts` para o contrato do valor.
export function TriageProvider({ children }: { children: ReactNode }) {
  // Uma regra desligada em Goals não produz item: o on/off de PD-020 precisa ser observável no feed.
  const { isRuleActive } = useGoals()
  const [statuses, setStatuses] = useState<Record<string, ItemStatus>>(() => Object.fromEntries(seed.map((i) => [i.id, i.status])))
  const [lastChange, setLastChange] = useState<TriageChange | null>(null)
  // O produto promete "nada executa, mas tudo fica registrado": o registro não pode morrer ao navegar.
  const [records, setRecords] = useState<Record<string, { at: string; text: string }[]>>({})
  // Decisão registrada tem data de verificação: 7 dias depois do dia dos dados (19 Set no seed).
  const [followUps, setFollowUps] = useState<Record<string, string>>({})

  const statusOf = useCallback((id: string) => statuses[id] ?? "open", [statuses])

  const setStatus = useCallback(
    (item: Pick<IntelligenceItem, "id" | "title">, to: ItemStatus) => {
      setStatuses((m) => {
        const from = m[item.id] ?? "open"
        setLastChange({ id: item.id, title: item.title, from, to })
        return { ...m, [item.id]: to }
      })
      setFollowUps((m) => (to === "decided" ? { ...m, [item.id]: FOLLOW_UP } : m))
    },
    []
  )

  const undoLast = useCallback(() => {
    setLastChange((c) => {
      if (c) setStatuses((m) => ({ ...m, [c.id]: c.from }))
      return null
    })
  }, [])

  const clearLastChange = useCallback(() => setLastChange(null), [])

  const recordsOf = useCallback((id: string) => records[id] ?? [], [records])
  const addRecord = useCallback((id: string, text: string) => {
    setRecords((m) => ({ ...m, [id]: [{ at: "hoje", text }, ...(m[id] ?? [])] }))
  }, [])

  const allItems = useMemo(() => seed.filter((i) => isRuleActive(i.detection.ruleId)), [isRuleActive])
  const openItems = useMemo(() => allItems.filter((i) => (statuses[i.id] ?? "open") === "open"), [allItems, statuses])
  const decidedItems = useMemo(() => allItems.filter((i) => statuses[i.id] === "decided"), [allItems, statuses])
  const followUpOf = useCallback((id: string) => followUps[id] ?? null, [followUps])

  const value = useMemo(
    () => ({ statusOf, setStatus, lastChange, undoLast, clearLastChange, allItems, openItems, decidedItems, followUpOf, recordsOf, addRecord }),
    [statusOf, setStatus, lastChange, undoLast, clearLastChange, allItems, openItems, decidedItems, followUpOf, recordsOf, addRecord]
  )
  return <TriageContext.Provider value={value}>{children}</TriageContext.Provider>
}
