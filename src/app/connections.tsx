import { useCallback, useMemo, useState, type ReactNode } from "react"

import { ConnectionsContext } from "@/app/connections-context"
import { connections as seed, notifications as notifSeed, type Connection, type NotificationPref } from "@/mocks/misc"
import { usePersistentState } from "@/lib/persist"

// Conexões de fonte — ver `connections-context.ts` para o contrato do valor.
export function ConnectionsProvider({ children }: { children: ReactNode }) {
  const [connections, setConnections] = usePersistentState<Connection[]>("integracoes", seed)
  const [notifications, setNotifications] = usePersistentState<NotificationPref[]>("notificacoes:preferencias", notifSeed, "pessoa")
  const [lastChange, setLastChange] = useState<string | null>(null)

  const connect = useCallback((id: string) => {
    setConnections((list) =>
      // Conta nova: a primeira loja da empresa é a principal (Clínica Aurora); a segunda, secundária (Nuvemshop na Norte).
      list.map((c) => (c.id === id ? { ...c, status: "Ativa", account: c.account === "—" ? (list.some((x) => x.domain === "E-commerce" && x.status === "Ativa") ? "loja secundária" : "loja principal") : c.account, lastSync: "agora" } : c))
    )
    setLastChange(`Fonte conectada: ${seed.find((c) => c.id === id)?.name ?? id}`)
  }, [setConnections])

  const revoke = useCallback((id: string) => {
    setConnections((list) => list.map((c) => (c.id === id ? { ...c, status: "Desconectada", lastSync: "—" } : c)))
    setLastChange(`Fonte desconectada: ${seed.find((c) => c.id === id)?.name ?? id}`)
  }, [setConnections])

  const isActive = useCallback((id: string) => connections.find((c) => c.id === id)?.status === "Ativa", [connections])
  const activeOf = useCallback((domain: Connection["domain"]) => connections.filter((c) => c.domain === domain && c.status === "Ativa"), [connections])
  const toggleNotification = useCallback((label: string, canal: "inApp" | "email") => {
    setNotifications((list) =>
      list.map((n) => {
        if (n.label !== label) return n
        setLastChange(`${label} · ${canal === "inApp" ? "no aplicativo" : "e-mail"} ${n[canal] ? "desligado" : "ligado"}`)
        return { ...n, [canal]: !n[canal] }
      })
    )
  }, [setNotifications])

  const clearLastChange = useCallback(() => setLastChange(null), [])

  const value = useMemo(
    () => ({ connections, connect, revoke, isActive, activeOf, notifications, toggleNotification, lastChange, clearLastChange }),
    [connections, connect, revoke, isActive, activeOf, notifications, toggleNotification, lastChange, clearLastChange]
  )
  return <ConnectionsContext.Provider value={value}>{children}</ConnectionsContext.Provider>
}
