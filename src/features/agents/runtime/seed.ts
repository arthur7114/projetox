// Conversas de exemplo do seed: as execuções recentes (`mocks/agents.ts › recentRuns`) viram threads de
// verdade, montadas pelo mesmo `respond` que a conversa usa — o Hub não mostra um resumo que a conversa
// não sustenta.

import { findAgent, recentRuns } from "@/mocks/agents"
import { products } from "@/mocks/commerce"
import { CUSTO_AGENTE } from "@/mocks/credits"
import { campaigns, period } from "@/mocks/performance"
import { respond } from "@/features/agents/runtime/respond"
import type { AgentUIMessage, PinnedContext } from "@/features/agents/runtime/types"
import type { AgentThread } from "@/app/agents-context"
import { stepsToMessage } from "@/lib/scripted-stream"

/** Ordem do seed = mais recente primeiro; a data só ordena, o rótulo visível é o `when` do seed. */
const isoFrom = (i: number) => new Date(Date.UTC(2026, 8, 19 - i, 12)).toISOString()

export function pinnedFromQuery(query: string): PinnedContext {
  const q = new URLSearchParams(query)
  return {
    campaign: campaigns.find((c) => c.id === q.get("campaign"))?.name,
    product: products.find((p) => p.id === q.get("product"))?.name,
  }
}

export function seedThreads(): AgentThread[] {
  return recentRuns.flatMap((r, i) => {
    const agent = findAgent(r.agent)
    if (!agent) return []
    const pinned = pinnedFromQuery(r.query)
    const ask = agent.starters[0] ?? agent.name
    // A sugestão com preço gera direto (PD-060): o seed é a execução que já aconteceu.
    const user: AgentUIMessage = { id: `${r.id}-u`, role: "user", parts: [{ type: "text", text: ask }], metadata: { gerar: true, via: "sugestao" } }
    const steps = respond([user], { agent, pinned, period: period.label, balance: 999 })
    const assistant = stepsToMessage<AgentUIMessage>(`${r.id}-a`, steps)
    return [{ id: r.id, agentId: r.agent, title: r.summary, query: r.query, updatedAt: isoFrom(i), when: r.when, messages: [user, assistant], credits: CUSTO_AGENTE[agent.id], saved: true }]
  })
}
