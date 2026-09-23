import { useCallback, useMemo, useState, type ReactNode } from "react"

import { ConnectionsContext, type ConnectionFailure, type FailureKind } from "@/app/connections-context"
import { gapTitle } from "@/lib/sources"
import { hasHistory } from "@/mocks/accounts"
import { activeCompanyId } from "@/mocks/companies"
import { connections as seed, notifications as notifSeed, type Connection, type NotificationPref } from "@/mocks/misc"
import { usePersistentState } from "@/lib/persist"

// Hora da falha simulada (Q43 B): o protótipo vive em 21 set, 07:45, como Rotinas e o sino. O erro de
// sincronização falhou há pouco e o sistema tenta de novo em meia hora; a autorização expirada não tem tentativa,
// espera a pessoa reconectar.
const FALHOU_EM = "21 set · 07:40"
const PROXIMA_TENTATIVA = "08:10"

const nameOf = (id: string) => seed.find((c) => c.id === id)?.name ?? id
/** Preferência nova do seed (PD-057: saldo de créditos) chega a quem já tinha as preferências guardadas, no fim da lista. */
const comSeed = (list: NotificationPref[]) => [...list, ...notifSeed.filter((n) => !list.some((s) => s.label === n.label))]

// Conexões de fonte — ver `connections-context.ts` para o contrato do valor.
export function ConnectionsProvider({ children }: { children: ReactNode }) {
  const [connections, setConnections] = usePersistentState<Connection[]>("integracoes", seed)
  // O detalhe da falha fica ao lado das conexões, não no tipo `Connection` (misc.ts): hora e próxima tentativa.
  const [failures, setFailures] = usePersistentState<Record<string, ConnectionFailure>>("integracoes:falhas", {})
  const [guardadas, setNotifications] = usePersistentState<NotificationPref[]>("notificacoes:preferencias", notifSeed, "pessoa")
  const notifications = useMemo(() => comSeed(guardadas), [guardadas])
  const [lastChange, setLastChange] = useState<string | null>(null)

  const clearFailure = useCallback(
    (id: string) =>
      setFailures((m) => {
        if (!(id in m)) return m
        const next = { ...m }
        delete next[id]
        return next
      }),
    [setFailures]
  )

  const connectAccount = useCallback((id: string, account: string) => {
    // Só a conta do seed desta empresa tem histórico: reconectá-la traz o dado de volta; qualquer outra é
    // primeira sincronização e fica nela no protótipo (Q33 A).
    const status: Connection["status"] = hasHistory(id, account, activeCompanyId) ? "Ativa" : "Sincronizando"
    const antes = connections.find((c) => c.id === id)?.status
    setConnections((list) => list.map((c) => (c.id === id ? { ...c, status, account, lastSync: status === "Ativa" ? "agora" : "—" } : c)))
    // Reconectar resolve a falha, com a mesma conta ou com outra (PD-055).
    clearFailure(id)
    const verbo = antes === "Erro" || antes === "Autorização expirada" ? "reconectada" : "conectada"
    setLastChange(status === "Ativa" ? `${nameOf(id)} ${verbo}: ${account}.` : `${nameOf(id)} ${verbo}. Importando o histórico de ${account}.`)
    return status
  }, [connections, setConnections, clearFailure])

  const revoke = useCallback((id: string) => {
    setConnections((list) => list.map((c) => (c.id === id ? { ...c, status: "Desconectada", lastSync: "—" } : c)))
    clearFailure(id)
    setLastChange(`Fonte desconectada: ${nameOf(id)}`)
  }, [setConnections, clearFailure])

  // Q43 B: a fonte sai do ar como numa falha real, e toda tela reage como a qualquer fonte fora do ar (PD-030).
  // A conta e o último sincronismo ficam: é a mesma conta, que parou de entregar.
  const simulateFailure = useCallback((id: string, kind: FailureKind) => {
    const alvo = connections.find((c) => c.id === id)
    if (alvo?.status !== "Ativa") return
    setConnections((list) => list.map((c) => (c.id === id ? { ...c, status: kind } : c)))
    setFailures((m) => ({ ...m, [id]: { kind, at: FALHOU_EM, ...(kind === "Erro" ? { nextAttempt: PROXIMA_TENTATIVA } : {}), seq: Date.now() } }))
    setLastChange(`${gapTitle([{ ...alvo, status: kind }])}.`)
  }, [connections, setConnections, setFailures])

  // "Tentar agora" só resolve o erro de sincronização; a autorização expirada pede reconectar.
  const retry = useCallback((id: string) => {
    if (connections.find((c) => c.id === id)?.status !== "Erro") return
    setConnections((list) => list.map((c) => (c.id === id ? { ...c, status: "Ativa", lastSync: "agora" } : c)))
    clearFailure(id)
    setLastChange(`${nameOf(id)} sincronizado agora.`)
  }, [connections, setConnections, clearFailure])

  const failureOf = useCallback((id: string) => failures[id] ?? null, [failures])

  const isActive = useCallback((id: string) => connections.find((c) => c.id === id)?.status === "Ativa", [connections])
  const activeOf = useCallback((domain: Connection["domain"]) => connections.filter((c) => c.domain === domain && c.status === "Ativa"), [connections])
  const toggleNotification = useCallback((label: string, canal: "inApp" | "email") => {
    setNotifications((list) =>
      comSeed(list).map((n) => {
        if (n.label !== label) return n
        setLastChange(`${label}: ${canal === "inApp" ? "no aplicativo" : "e-mail"} ${n[canal] ? "desligado" : "ligado"}.`)
        return { ...n, [canal]: !n[canal] }
      })
    )
  }, [setNotifications])

  const clearLastChange = useCallback(() => setLastChange(null), [])

  const value = useMemo(
    () => ({ connections, connectAccount, revoke, isActive, activeOf, simulateFailure, retry, failureOf, notifications, toggleNotification, lastChange, clearLastChange }),
    [connections, connectAccount, revoke, isActive, activeOf, simulateFailure, retry, failureOf, notifications, toggleNotification, lastChange, clearLastChange]
  )
  return <ConnectionsContext.Provider value={value}>{children}</ConnectionsContext.Provider>
}
