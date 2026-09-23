import { useCallback, useMemo, useState, type ReactNode } from "react"

import { ConnectionsContext } from "@/app/connections-context"
import { hasHistory } from "@/mocks/accounts"
import { activeCompanyId } from "@/mocks/companies"
import { connections as seed, notifications as notifSeed, type Connection, type NotificationPref } from "@/mocks/misc"
import { usePersistentState } from "@/lib/persist"

// Conexões de fonte — ver `connections-context.ts` para o contrato do valor.
export function ConnectionsProvider({ children }: { children: ReactNode }) {
  const [connections, setConnections] = usePersistentState<Connection[]>("integracoes", seed)
  const [notifications, setNotifications] = usePersistentState<NotificationPref[]>("notificacoes:preferencias", notifSeed, "pessoa")
  const [lastChange, setLastChange] = useState<string | null>(null)

  const connectAccount = useCallback((id: string, account: string) => {
    // Só a conta do seed desta empresa tem histórico: reconectá-la traz o dado de volta; qualquer outra é
    // primeira sincronização e fica nela no protótipo (Q33 A).
    const status: Connection["status"] = hasHistory(id, account, activeCompanyId) ? "Ativa" : "Sincronizando"
    setConnections((list) => list.map((c) => (c.id === id ? { ...c, status, account, lastSync: status === "Ativa" ? "agora" : "—" } : c)))
    const name = seed.find((c) => c.id === id)?.name ?? id
    setLastChange(status === "Ativa" ? `${name} conectada · ${account}` : `${name} conectada · ${account} · primeira sincronização em andamento`)
    return status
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
    () => ({ connections, connectAccount, revoke, isActive, activeOf, notifications, toggleNotification, lastChange, clearLastChange }),
    [connections, connectAccount, revoke, isActive, activeOf, notifications, toggleNotification, lastChange, clearLastChange]
  )
  return <ConnectionsContext.Provider value={value}>{children}</ConnectionsContext.Provider>
}
