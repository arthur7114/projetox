// Conversas do seed e do formato antigo, no formato do AI SDK. As do seed são montadas pelo mesmo
// `respondCopilot` da conversa; as antigas (guardadas no navegador antes do AI Elements) são convertidas
// sem perder pergunta, resposta nem o turno de "Contexto atualizado".

import { respondCopilot } from "@/features/ask-ai/runtime/respond"
import type { CopilotThread, CopilotUIMessage } from "@/features/ask-ai/runtime/types"
import { stepsToMessage } from "@/lib/scripted-stream"
import { seedLive, seedThreads, type LegacyMessage } from "@/mocks/ask"
import { activeCompany } from "@/mocks/companies"
import { period } from "@/mocks/seed"

export function seedCopilotThreads(): CopilotThread[] {
  return seedThreads.map((t) => {
    const user: CopilotUIMessage = { id: `${t.id}-q`, role: "user", parts: [{ type: "text", text: t.question }], metadata: { at: t.at } }
    const steps = respondCopilot([user], { ctx: t.context, period: period.label, live: seedLive })
    const answer = stepsToMessage<CopilotUIMessage>(`${t.id}-a`, steps)
    return { id: t.id, title: t.title, when: t.when, context: t.context, company: activeCompany.name, period: period.label, messages: [user, { ...answer, metadata: { at: t.at } }] }
  })
}

function fromLegacy(m: LegacyMessage | CopilotUIMessage): CopilotUIMessage {
  if ("parts" in m) return m
  const at = { at: m.at, ...(m.feedback ? { feedback: m.feedback } : {}) }
  if (m.role === "assistant" && m.answer) return { id: m.id, role: "assistant", parts: [{ type: "data-answer", data: m.answer }], metadata: at }
  return { id: m.id, role: m.role, parts: [{ type: "text", text: m.text ?? "" }], metadata: at }
}

/** Conversa guardada antes do AI Elements (`messages` sem `parts`) passa a ler no formato novo. */
export function normalizeThread(t: CopilotThread | (Omit<CopilotThread, "messages"> & { messages: (LegacyMessage | CopilotUIMessage)[] })): CopilotThread {
  return { ...t, messages: t.messages.map(fromLegacy) }
}
