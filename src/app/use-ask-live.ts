import { useConnections } from "@/app/use-connections"
import { useGoals } from "@/app/use-goals"
import { useTriage } from "@/app/use-triage"
import type { AskLive } from "@/mocks/ask"

/** Estado vivo que as leituras da IA consultam (Perguntar à IA · Rotinas · Relatórios). */
export function useAskLive(): AskLive {
  const { allItems, statusOf, followUpOf } = useTriage()
  const { goals } = useGoals()
  const { connections } = useConnections()
  return { items: allItems, statusOf, followUpOf, goals, connections }
}
