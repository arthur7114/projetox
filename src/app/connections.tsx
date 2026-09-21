import { useCallback, useMemo, useState, type ReactNode } from "react"

import { ConnectionsContext } from "@/app/connections-context"
import { connections as seed, type Connection } from "@/mocks/misc"

// Conexões de fonte — ver `connections-context.ts` para o contrato do valor.
export function ConnectionsProvider({ children }: { children: ReactNode }) {
  const [connections, setConnections] = useState<Connection[]>(seed)
  const [lastChange, setLastChange] = useState<string | null>(null)

  const connect = useCallback((id: string) => {
    setConnections((list) =>
      list.map((c) => (c.id === id ? { ...c, status: "Ativa", account: c.account === "—" ? "loja secundária" : c.account, lastSync: "agora" } : c))
    )
    setLastChange(`Fonte conectada: ${seed.find((c) => c.id === id)?.name ?? id}`)
  }, [])

  const revoke = useCallback((id: string) => {
    setConnections((list) => list.map((c) => (c.id === id ? { ...c, status: "Desconectada", lastSync: "—" } : c)))
    setLastChange(`Fonte desconectada: ${seed.find((c) => c.id === id)?.name ?? id}`)
  }, [])

  const isActive = useCallback((id: string) => connections.find((c) => c.id === id)?.status === "Ativa", [connections])
  const activeOf = useCallback((domain: Connection["domain"]) => connections.filter((c) => c.domain === domain && c.status === "Ativa"), [connections])
  const clearLastChange = useCallback(() => setLastChange(null), [])

  const value = useMemo(
    () => ({ connections, connect, revoke, isActive, activeOf, lastChange, clearLastChange }),
    [connections, connect, revoke, isActive, activeOf, lastChange, clearLastChange]
  )
  return <ConnectionsContext.Provider value={value}>{children}</ConnectionsContext.Provider>
}
