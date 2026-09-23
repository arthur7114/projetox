// Transporte do chat no protótipo (ADR-001). Implementa o `ChatTransport` do AI SDK: o `useChat` e os
// componentes do AI Elements recebem o mesmo stream de UIMessageChunk que um agente Mastra entregaria.
// Trocar pelo backend real é trocar esta classe por
//   new DefaultChatTransport({ api: `${MASTRA_URL}/chat/${agentId}` })   // chatRoute() do @mastra/ai-sdk
// sem mudar a tela.

import type { ChatTransport, UIMessageChunk } from "ai"

import { respond, type RespondEnv } from "@/features/agents/runtime/respond"
import type { AgentUIMessage } from "@/features/agents/runtime/types"

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (!ms || signal?.aborted) return resolve()
    const t = setTimeout(resolve, ms)
    signal?.addEventListener("abort", () => (clearTimeout(t), resolve()), { once: true })
  })

/** Quem reduz movimento recebe a resposta inteira de uma vez (sem digitação simulada). */
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export class MockAgentTransport implements ChatTransport<AgentUIMessage> {
  private env: RespondEnv
  constructor(env: RespondEnv) {
    this.env = env
  }

  /** Saldo, contexto e período mudam durante a conversa; o transporte lê o valor da próxima mensagem. */
  update(patch: Partial<RespondEnv>) {
    this.env = { ...this.env, ...patch }
  }

  async sendMessages({ messages, abortSignal }: Parameters<ChatTransport<AgentUIMessage>["sendMessages"]>[0]): Promise<ReadableStream<UIMessageChunk>> {
    const steps = respond(messages, this.env)
    const fast = reduced()
    return new ReadableStream<UIMessageChunk>({
      async start(controller) {
        for (const s of steps) {
          if (abortSignal?.aborted) break
          if (!fast) await wait(s.delay, abortSignal)
          controller.enqueue(s.chunk as UIMessageChunk)
        }
        controller.close()
      },
    })
  }

  async reconnectToStream(): Promise<ReadableStream<UIMessageChunk> | null> {
    return null
  }
}
