import { useCallback, useMemo, useState, type ReactNode } from "react"

import { TriageContext, type TriageChange } from "@/app/triage-context"
import { items as seed, type IntelligenceItem, type ItemStatus } from "@/mocks/intelligence"

// Estado de triagem de Intelligence — ver `triage-context.ts` para o contrato do valor.
export function TriageProvider({ children }: { children: ReactNode }) {
  const [statuses, setStatuses] = useState<Record<string, ItemStatus>>(() => Object.fromEntries(seed.map((i) => [i.id, i.status])))
  const [lastChange, setLastChange] = useState<TriageChange | null>(null)

  const statusOf = useCallback((id: string) => statuses[id] ?? "open", [statuses])

  const setStatus = useCallback(
    (item: Pick<IntelligenceItem, "id" | "title">, to: ItemStatus) => {
      setStatuses((m) => {
        const from = m[item.id] ?? "open"
        setLastChange({ id: item.id, title: item.title, from, to })
        return { ...m, [item.id]: to }
      })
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

  const openItems = useMemo(() => seed.filter((i) => (statuses[i.id] ?? "open") === "open"), [statuses])

  const value = useMemo(
    () => ({ statusOf, setStatus, lastChange, undoLast, clearLastChange, openItems }),
    [statusOf, setStatus, lastChange, undoLast, clearLastChange, openItems]
  )
  return <TriageContext.Provider value={value}>{children}</TriageContext.Provider>
}
