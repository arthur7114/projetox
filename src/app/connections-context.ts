import { createContext } from "react"

import type { Connection, NotificationPref } from "@/mocks/misc"

// Conexões de fonte. Configurações e Onboarding partiam do mesmo seed em `useState` local e o
// mutavam em direções opostas: o Onboarding dizia "1 de 5 conectadas" enquanto Configurações dizia
// 4 ativas, sobre o mesmo dado (critique 11/12 · 2026-09-21). Conectar num lado não via o outro.
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

export type ConnectionsValue = {
  connections: Connection[]
  /**
   * Conecta (ou troca) a conta de uma fonte — uma por fonte na empresa (PD-043). A conta com histórico
   * nesta empresa volta "Ativa" com o dado; qualquer outra fica "Sincronizando" (Q33 A). Devolve o status.
   */
  connectAccount: (id: string, account: string) => Connection["status"]
  revoke: (id: string) => void
  isActive: (id: string) => boolean
  /** Fontes ativas de um domínio, para a tela dizer de onde o número veio. */
  activeOf: (domain: Connection["domain"]) => Connection[]
  notifications: NotificationPref[]
  toggleNotification: (label: string, canal: "inApp" | "email") => void
  lastChange: string | null
  clearLastChange: () => void
}

export const ConnectionsContext = createContext<ConnectionsValue | null>(null)
