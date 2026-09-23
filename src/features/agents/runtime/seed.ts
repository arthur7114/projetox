// Conversas de exemplo do seed: as execuções recentes (`mocks/agents.ts › recentRuns`) viram threads de
// verdade, montadas pelo mesmo `respond` que a conversa usa — o Hub não mostra um resumo que a conversa
// não sustenta.

import type { UIMessageChunk } from "ai"

import { findAgent, recentRuns } from "@/mocks/agents"
import { products } from "@/mocks/commerce"
import { campaigns, period } from "@/mocks/performance"
import { respond } from "@/features/agents/runtime/respond"
import type { AgentUIMessage, PinnedContext } from "@/features/agents/runtime/types"
import type { AgentThread } from "@/app/agents-context"

type Part = AgentUIMessage["parts"][number]

/** Reduz o stream a uma mensagem pronta (o que o `useChat` faria ao terminar). */
export function chunksToMessage(id: string, chunks: UIMessageChunk[]): AgentUIMessage {
  const parts: Part[] = []
  const open = new Map<string, number>()
  let metadata: AgentUIMessage["metadata"] = {}
  for (const c of chunks) {
    switch (c.type) {
      case "text-start":
      case "reasoning-start":
        open.set(c.id, parts.push(c.type === "text-start" ? { type: "text", text: "", state: "done" } : { type: "reasoning", text: "", state: "done" }) - 1)
        break
      case "text-delta":
      case "reasoning-delta": {
        const p = parts[open.get(c.id) ?? -1] as { text: string } | undefined
        if (p) p.text += c.delta
        break
      }
      case "tool-input-available":
        parts.push({ type: `tool-${c.toolName}`, toolCallId: c.toolCallId, state: "input-available", input: c.input, title: c.title } as Part)
        break
      case "tool-output-available": {
        const p = parts.find((x) => "toolCallId" in x && x.toolCallId === c.toolCallId) as Record<string, unknown> | undefined
        if (p) Object.assign(p, { state: "output-available", output: c.output })
        break
      }
      case "tool-approval-request": {
        const p = parts.find((x) => "toolCallId" in x && x.toolCallId === c.toolCallId) as Record<string, unknown> | undefined
        if (p) Object.assign(p, { state: "approval-requested", approval: { id: c.approvalId } })
        break
      }
      case "source-url":
        parts.push({ type: "source-url", sourceId: c.sourceId, url: c.url, title: c.title })
        break
      case "start-step":
        parts.push({ type: "step-start" })
        break
      case "start":
      case "finish":
        metadata = { ...metadata, ...(c.messageMetadata as object) }
        break
      default:
        if (c.type.startsWith("data-")) parts.push({ type: c.type, data: (c as { data: unknown }).data } as Part)
    }
  }
  return { id, role: "assistant", parts, metadata }
}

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
    const user: AgentUIMessage = { id: `${r.id}-u`, role: "user", parts: [{ type: "text", text: ask }] }
    const steps = respond([user], { agent, pinned, period: period.label, balance: 999 })
    const assistant = chunksToMessage(`${r.id}-a`, steps.map((s) => s.chunk as UIMessageChunk))
    return [{ id: r.id, agentId: r.agent, title: r.summary, query: r.query, updatedAt: isoFrom(i), when: r.when, messages: [user, assistant], credits: agent.credits, saved: true }]
  })
}
