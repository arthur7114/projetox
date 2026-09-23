// O "modelo" do Copiloto no protótipo (ADR-001): a resposta sai de `answerFor` (o motor do seed, o mesmo
// das Rotinas) e vira o stream do AI SDK. O status operacional do contrato 05 — "Consultando Meta Ads…
// Comparando períodos… Buscando metas… Preparando análise…" — são as ferramentas que ele chama; nada de
// raciocínio interno como conteúdo.

import type { UIMessageChunk } from "ai"

import type { AskScreenContext } from "@/components/shell/ask-context"
import { dataStep, uid, type Step as BaseStep } from "@/lib/scripted-stream"
import { answerFor, statusStepsFor, suggestionsFor } from "@/mocks/ask"
import type { CopilotToolId } from "@/features/ask-ai/runtime/copilot"
import type { CopilotDataParts, CopilotEnv, CopilotMeta, CopilotUIMessage } from "@/features/ask-ai/runtime/types"

type Chunk = UIMessageChunk<CopilotMeta, CopilotDataParts>
type Step = BaseStep<Chunk>

const data = <K extends keyof CopilotDataParts>(name: K, value: CopilotDataParts[K], delay = 0): Step => dataStep<Chunk, CopilotDataParts, K>(name, value, delay)
const stamp = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

/** Onde a pessoa confere a resposta com os próprios olhos: a entidade, ou a tela do escopo. */
export function whereToCheck(ctx: AskScreenContext): { to: string; label: string } {
  const e = ctx.entity
  if (e?.kind === "campaign") return { to: `/performance/campaigns/${e.id}`, label: "Conferir na campanha" }
  if (e?.kind === "product") return { to: `/commerce/products/${e.id}`, label: "Conferir no produto" }
  if (e?.kind === "insight") return { to: `/intelligence/${e.id}`, label: "Conferir no achado" }
  const byScope: Record<string, [string, string]> = { Desempenho: ["/performance", "Desempenho"], "E-commerce": ["/commerce", "E-commerce"], Achados: ["/intelligence", "Achados"], Metas: ["/goals", "Metas"], Integrações: ["/integrations", "Integrações"], Relatórios: ["/reports", "Relatórios"], "Marketing OS": ["/agents", "Marketing OS"] }
  const [to, onde] = byScope[ctx.scope] ?? ["/", "Início"]
  return { to, label: `Conferir em ${onde}` }
}

function toolCall(name: CopilotToolId, title: string, input: Record<string, unknown>, output: Record<string, unknown>): Step[] {
  const id = uid("call")
  return [
    { chunk: { type: "tool-input-available", toolCallId: id, toolName: name, input, title }, delay: 240 },
    { chunk: { type: "tool-output-available", toolCallId: id, output }, delay: 380 },
  ]
}

export function respondCopilot(messages: CopilotUIMessage[], env: CopilotEnv): Step[] {
  const { ctx, period, live } = env
  const last = [...messages].reverse().find((m) => m.role === "user")
  const q = (last?.parts ?? []).map((p) => (p.type === "text" ? p.text : "")).join(" ").trim()
  const answer = answerFor(ctx, q, period, live)
  const [consultando] = statusStepsFor(ctx)
  const fonte = consultando.replace(/^Consultando /, "").replace(/…$/, "")
  const asked = q.toLowerCase()

  return [
    { chunk: { type: "start", messageMetadata: { at: stamp() } }, delay: 0 },
    { chunk: { type: "start-step" }, delay: 0 },
    ...toolCall("consultar-fontes", fonte, { pergunta: q, contexto: ctx.scope, ...(ctx.details?.[0] ? { entidade: ctx.details[0] } : {}) }, { fontes: answer.sources }),
    ...toolCall("comparar-periodos", "Comparação de períodos", { periodo: period }, { periodo: period, comparacao: "vs período anterior" }),
    ...toolCall("buscar-metas", "Metas", { empresa: true }, { metas: `${live.goals.length} cadastradas` }),
    { chunk: { type: "finish-step" }, delay: 0 },
    { chunk: { type: "start-step" }, delay: 0 },
    // "Preparando análise…" é a espera antes da resposta: a tela mostra o status enquanto ela não chega.
    data("answer", answer, 420),
    { chunk: { type: "source-url", sourceId: uid("s"), url: whereToCheck(ctx).to, title: whereToCheck(ctx).label }, delay: 0 },
    data("suggestions", { items: suggestionsFor(ctx).filter((s) => s.toLowerCase() !== asked).slice(0, 3) }),
    { chunk: { type: "finish-step" }, delay: 0 },
    { chunk: { type: "finish", finishReason: "stop" }, delay: 0 },
  ]
}
