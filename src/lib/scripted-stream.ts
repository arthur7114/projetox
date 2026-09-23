// Stream roteirizado do protótipo (ADR-001): o mesmo `UIMessageChunk` do AI SDK que um agente Mastra
// entrega pelo `chatRoute()` do `@mastra/ai-sdk`, montado aqui a partir do seed. As duas conversas do
// produto — Perguntar à IA e Marketing OS — usam esta peça; trocar pelo backend real é trocar o
// `ScriptedTransport` por `new DefaultChatTransport({ api })` sem mudar a tela.

import type { ChatTransport, UIMessage, UIMessageChunk } from "ai"

/** Um pedaço do stream e quanto esperar antes de mandá-lo (simula a latência do modelo e das fontes). */
export type Step<C = UIMessageChunk> = { chunk: C; delay: number }

let seq = 0
export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++seq}`

/** Texto em pedaços, como um modelo transmite. `C` é o tipo de chunk da conversa que recebe. */
export function textSteps<C = UIMessageChunk>(text: string, speed = 14): Step<C>[] {
  const id = uid("t")
  const words = text.split(/(\s+)/)
  const out: UIMessageChunk[] = [{ type: "text-start", id }]
  for (let i = 0; i < words.length; i += 3) out.push({ type: "text-delta", id, delta: words.slice(i, i + 3).join("") })
  out.push({ type: "text-end", id })
  return out.map((chunk, i) => ({ chunk: chunk as C, delay: i === 0 || i === out.length - 1 ? 0 : speed }))
}

/** Parte `data-<nome>`: o que a tela renderiza com componente próprio de domínio (entregável, resposta). */
export const dataStep = <C, D, K extends keyof D & string = keyof D & string>(name: K, value: D[K], delay = 0): Step<C> => ({
  chunk: { type: `data-${name}`, data: value } as C,
  delay,
})

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (!ms || signal?.aborted) return resolve()
    const t = setTimeout(resolve, ms)
    signal?.addEventListener("abort", () => (clearTimeout(t), resolve()), { once: true })
  })

/** Quem reduz movimento recebe a resposta inteira de uma vez (sem digitação simulada). */
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/**
 * `ChatTransport` do AI SDK que toca um roteiro. `script` decide a resposta a partir das mensagens e do
 * ambiente (contexto da tela, período, saldo…); `update` troca o ambiente sem recriar a conversa.
 */
export class ScriptedTransport<M extends UIMessage, E> implements ChatTransport<M> {
  private env: E
  private readonly script: (messages: M[], env: E) => Step<unknown>[]

  constructor(script: (messages: M[], env: E) => Step<unknown>[], env: E) {
    this.script = script
    this.env = env
  }

  /** O ambiente muda durante a conversa (saldo, período, contexto); vale a partir da próxima mensagem. */
  update(patch: Partial<E>) {
    this.env = { ...this.env, ...patch }
  }

  async sendMessages({ messages, abortSignal }: Parameters<ChatTransport<M>["sendMessages"]>[0]): Promise<ReadableStream<UIMessageChunk>> {
    const steps = this.script(messages, this.env)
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

/** Reduz o roteiro a uma mensagem pronta (o que o `useChat` faria ao terminar) — para conversas do seed. */
export function stepsToMessage<M extends UIMessage>(id: string, steps: Step<unknown>[]): M {
  type Part = M["parts"][number]
  const parts: Record<string, unknown>[] = []
  const open = new Map<string, number>()
  let metadata: Record<string, unknown> = {}
  const tool = (callId: string) => parts.find((x) => x.toolCallId === callId)
  for (const { chunk } of steps) {
    const c = chunk as UIMessageChunk
    switch (c.type) {
      case "text-start":
      case "reasoning-start":
        open.set(c.id, parts.push({ type: c.type === "text-start" ? "text" : "reasoning", text: "", state: "done" }) - 1)
        break
      case "text-delta":
      case "reasoning-delta": {
        const p = parts[open.get(c.id) ?? -1]
        if (p) p.text = `${p.text as string}${c.delta}`
        break
      }
      case "tool-input-available":
        parts.push({ type: `tool-${c.toolName}`, toolCallId: c.toolCallId, state: "input-available", input: c.input, title: c.title })
        break
      case "tool-output-available":
        Object.assign(tool(c.toolCallId) ?? {}, { state: "output-available", output: c.output })
        break
      case "tool-approval-request":
        Object.assign(tool(c.toolCallId) ?? {}, { state: "approval-requested", approval: { id: c.approvalId } })
        break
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
        if (c.type.startsWith("data-")) parts.push({ type: c.type, data: (c as { data: unknown }).data })
    }
  }
  return { id, role: "assistant", parts: parts as Part[], metadata } as M
}
