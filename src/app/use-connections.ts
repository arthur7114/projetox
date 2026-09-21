import { useContext } from "react"

import { ConnectionsContext } from "@/app/connections-context"

/** Acesso às conexões de fonte (ver `src/app/connections.tsx`). */
export function useConnections() {
  const ctx = useContext(ConnectionsContext)
  if (!ctx) throw new Error("useConnections precisa do ConnectionsProvider")
  return ctx
}
