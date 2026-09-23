import { createContext } from "react"

import type { Connection, NotificationPref } from "@/mocks/misc"

// Conexões de fonte. Configurações e Onboarding partiam do mesmo seed em `useState` local e o
// mutavam em direções opostas: o Onboarding dizia "1 de 5 conectadas" enquanto Configurações dizia
// 4 ativas, sobre o mesmo dado (critique 11/12 · 2026-09-21). Conectar num lado não via o outro.
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

/** Os dois jeitos de uma fonte com conta sair do ar (Q43 B · PD-055): o que Dados de exemplo simula. */
export type FailureKind = Extract<Connection["status"], "Autorização expirada" | "Erro">

/**
 * O que a falha deixa registrado, além do status da conexão (o tipo `Connection` não muda): quando aconteceu e,
 * no erro de sincronização, quando o sistema tenta de novo. `seq` distingue uma falha da outra na mesma fonte:
 * a falha nova chega ao sino como notificação nova, não lida.
 */
export type ConnectionFailure = {
  kind: FailureKind
  /** "21 set · 07:40" */
  at: string
  /** "08:10": só no erro de sincronização; a autorização expirada espera a pessoa reconectar. */
  nextAttempt?: string
  seq: number
}

export type ConnectionsValue = {
  connections: Connection[]
  /**
   * Conecta (ou troca) a conta de uma fonte — uma por fonte na empresa (PD-043). A conta com histórico
   * nesta empresa volta "Ativa" com o dado; qualquer outra fica "Sincronizando" (Q33 A). Devolve o status.
   * Reconectar uma autorização expirada é isto, com a mesma conta (PD-055).
   */
  connectAccount: (id: string, account: string) => Connection["status"]
  revoke: (id: string) => void
  isActive: (id: string) => boolean
  /** Fontes ativas de um domínio, para a tela dizer de onde o número veio. */
  activeOf: (domain: Connection["domain"]) => Connection[]
  /** Tira do ar uma fonte ativa, como numa falha real (Configurações › Dados de exemplo · Q43 B). */
  simulateFailure: (id: string, kind: FailureKind) => void
  /** "Tentar agora" do erro de sincronização: a fonte volta a "Ativa", sincronizada agora. */
  retry: (id: string) => void
  /** Detalhe da falha em curso (hora, próxima tentativa); `null` sem falha registrada. */
  failureOf: (id: string) => ConnectionFailure | null
  notifications: NotificationPref[]
  toggleNotification: (label: string, canal: "inApp" | "email") => void
  lastChange: string | null
  clearLastChange: () => void
}

export const ConnectionsContext = createContext<ConnectionsValue | null>(null)
