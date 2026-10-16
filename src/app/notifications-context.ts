import { createContext } from "react"

import type { Notificacao } from "@/lib/conta/notificacoes"

// Notificações no aplicativo (PD-037 · PD-093): o que chega ao sino do header. Cada aviso é gerado no banco quando o fato
// acontece e é da pessoa; "lida" também fica no banco, então vale em qualquer navegador.

export type NotificationsValue = {
  items: Notificacao[]
  unread: number
  /** `carregando` até a primeira leitura; `erro` só quando nenhuma leitura deu certo ainda. */
  estado: "carregando" | "pronto" | "erro"
  refresh: () => void
  markRead: (id: number) => void
  markAllRead: () => void
}

export const NotificationsContext = createContext<NotificationsValue | null>(null)
