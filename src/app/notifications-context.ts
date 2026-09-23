import { createContext } from "react"

import type { Severity } from "@/mocks/intelligence"

// Notificações no aplicativo (PD-037): o que chega ao sino do header. Não é um estado novo do produto,
// é uma leitura dos que já existem — achados (pelas preferências de Configurações), leituras de rotina
// entregues no aplicativo, relatórios prontos, falha de integração (PD-055) e saldo de créditos de IA baixo ou
// esgotado (PD-057). Só "lida" é guardado (PD-036).

export type NotificationKind = "achado" | "rotina" | "relatorio" | "conexao" | "creditos"

export type AppNotification = {
  /** `achado:<id>` · `rotina:<execução>` · `relatorio:<execução>` · `conexao:<fonte>:<status>:<falha>` · `creditos:<limite>:<lançamento>` */
  id: string
  kind: NotificationKind
  /** O tipo para o leitor de tela ("Achado, alta, decidido" · "Resultado de rotina" · "Falha de integração"). */
  label: string
  title: string
  detail: string
  /** Como a data aparece ("hoje, 07:30" · "ontem, 07:30" · "17 set" · "agora"). */
  when: string
  /** Chave de ordenação (mais recente primeiro). */
  sort: number
  to: string
  unread: boolean
  severity?: Severity
}

export type NotificationsValue = {
  items: AppNotification[]
  unread: number
  markRead: (id: string) => void
  markAllRead: () => void
}

export const NotificationsContext = createContext<NotificationsValue | null>(null)
