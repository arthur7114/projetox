import { useContext } from "react"

import { NotificationsContext } from "@/app/notifications-context"

/** Notificações no aplicativo (ver `src/app/notifications.tsx`). */
export function useNotifications() {
  const ctx = useContext(NotificationsContext)
  if (!ctx) throw new Error("useNotifications precisa do NotificationsProvider")
  return ctx
}
