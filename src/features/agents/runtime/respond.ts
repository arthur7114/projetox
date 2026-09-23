// O "modelo" do mock: decide o que o agente responde e em que ordem. Com Mastra (ADR-001) isto é o LLM
// rodando `agent.stream()` com as instruções e as ferramentas do agente; o front não muda, porque ele só
// lê o stream de UIMessageChunk que sai daqui (ou do `chatRoute` do `@mastra/ai-sdk`).

import type { UIMessageChunk } from "ai"

import { runAgent, type Agent } from "@/mocks/agents"
import { PLANS, activeCompany } from "@/mocks/companies"
import { products } from "@/mocks/commerce"
import { campaigns } from "@/mocks/performance"
import { TOOLS, readTools, type ToolCtx } from "@/features/agents/runtime/tools"
import type { AgentDataParts, AgentMessageMeta, AgentUIMessage, PinnedContext } from "@/features/agents/runtime/types"

type Chunk = UIMessageChunk<AgentMessageMeta, AgentDataParts>
export type Step = { chunk: Chunk; delay: number }

let seq = 0
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${++seq}`

const textOf = (m: AgentUIMessage | undefined) => (m?.parts ?? []).map((p) => (p.type === "text" ? p.text : "")).join(" ").trim()
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

/** Texto em pedaços, como um modelo transmite. */
function streamText(text: string, speed = 14): Step[] {
  const id = uid("t")
  const words = text.split(/(\s+)/)
  const out: Step[] = [{ chunk: { type: "text-start", id }, delay: 0 }]
  for (let i = 0; i < words.length; i += 3) out.push({ chunk: { type: "text-delta", id, delta: words.slice(i, i + 3).join("") }, delay: speed })
  out.push({ chunk: { type: "text-end", id }, delay: 0 })
  return out
}

function streamReasoning(text: string): Step[] {
  const id = uid("r")
  const out: Step[] = [{ chunk: { type: "reasoning-start", id }, delay: 120 }]
  for (const s of text.split(/(?<=\.)\s/)) out.push({ chunk: { type: "reasoning-delta", id, delta: `${s} ` }, delay: 220 })
  out.push({ chunk: { type: "reasoning-end", id }, delay: 0 })
  return out
}

const data = <K extends keyof AgentDataParts>(name: K, value: AgentDataParts[K], delay = 0): Step => ({ chunk: { type: `data-${name}`, data: value } as Chunk, delay })

/** Entidade citada na conversa: o nome da campanha (ou o tema dela) e o do produto. */
function findEntity(texts: string[], kind: "campaign" | "product"): string | undefined {
  const names = kind === "campaign" ? campaigns.map((c) => c.name) : products.map((p) => p.name)
  for (const t of texts) {
    const n = norm(t)
    const hit = names.find((name) => n.includes(norm(name)) || n.includes(norm(name.split(" | ")[1] ?? "~~")))
    if (hit) return hit
  }
  return undefined
}

function pickOption(text: string, options: string[] | undefined, fallback?: string) {
  const n = norm(text)
  return options?.find((o) => norm(o).split(/\s+/).some((w) => w.length > 3 && n.includes(w))) ?? fallback ?? options?.[0] ?? ""
}

const saudacao = (t: string) => /^(oi|ola|bom dia|boa tarde|boa noite|ajuda|o que voce faz)\b/.test(norm(t)) && t.length < 40

export type RespondEnv = { agent: Agent; pinned: PinnedContext; period: string; balance: number }

/** Próximos passos depois de uma entrega, por tipo de agente. */
function followUps(agent: Agent, used: string[]): string[] {
  const base =
    agent.kind === "apresentacao" ? ["Deixar em 5 slides", "Trocar o público para o time"] : agent.kind === "design" ? ["Mais sóbrio, menos texto", "Versão para stories"] : ["Transformar em plano de 7 dias", "O que é dado e o que é hipótese aqui?"]
  return [...agent.starters.filter((s) => !used.includes(s)), ...base].slice(0, 3)
}

export function respond(messages: AgentUIMessage[], env: RespondEnv): Step[] {
  const { agent, pinned, period } = env
  const last = messages[messages.length - 1]
  const steps: Step[] = [{ chunk: { type: "start", messageMetadata: { at: new Date().toISOString() } }, delay: 0 }]
  const end = (credits?: number): Step[] => [{ chunk: { type: "finish", finishReason: "stop", messageMetadata: credits ? { credits } : {} }, delay: 0 }]

  // 1 · Resposta à ação proposta (aprovação humana): continua a mesma mensagem do agente.
  if (last?.role === "assistant") {
    const part = last.parts.find((p) => p.type === "tool-propor-redistribuicao")
    if (part && "state" in part && part.state === "approval-responded") {
      const ok = !!part.approval?.approved
            steps[0] = { chunk: { type: "start" }, delay: 0 }
      steps.push(
        ok
          ? { chunk: { type: "tool-output-available", toolCallId: part.toolCallId, output: { status: "enviada para a prévia", aplicado: "nada — aplicar é na prévia" } }, delay: 350 }
          : { chunk: { type: "tool-output-denied", toolCallId: part.toolCallId }, delay: 200 },
        ...streamText(
          ok
            ? `Combinado. Levei a proposta para a prévia do ajuste — lá você vê o impacto calculado e decide aplicar. **Nada foi alterado nas plataformas.**`
            : "Entendido: nada muda. Se quiser, proponho outra divisão — por exemplo, mantendo o Google Ads intacto e cortando só o ritmo diário da Meta."
        ),
        data("suggestions", { items: ok ? ["Resumir o plano em 3 linhas", "Quando revisar o resultado?"] : ["Propor outra divisão", "Manter tudo e só acompanhar"] }),
        ...end()
      )
      return steps
    }
  }

  const userTexts = messages.filter((m) => m.role === "user").map(textOf).reverse()
  const text = userTexts[0] ?? ""

  // 2 · Plano: apresentações e imagens a partir de Crescimento (PRD § 13).
  if (PLANS.indexOf(activeCompany.plan) < PLANS.indexOf(agent.minPlan)) {
    steps.push(
      ...streamText(`Este agente faz parte do plano **${agent.minPlan}**. ${activeCompany.name} está no plano ${activeCompany.plan}, então não consigo executar aqui — e não vou fingir uma entrega.`),
      data("notice", { tone: "warn", text: `Disponível a partir do plano ${agent.minPlan}.`, to: "/settings", toLabel: "Ver plano" }),
      ...end()
    )
    return steps
  }

  // 3 · Saudação ou pergunta sobre o agente: apresenta e sugere, sem gastar crédito.
  if (saudacao(text)) {
    steps.push(
      ...streamText(`Sou o **${agent.name}**. ${agent.description} Leio sozinho: ${agent.contexto}. Para começar, me diga ${agent.entrada.map((e) => e.toLowerCase()).join(", ")} — ou escolha uma das sugestões.`),
      data("suggestions", { items: agent.starters }),
      ...end()
    )
    return steps
  }

  // 4 · Falta a entidade que a capacidade exige: pergunta na conversa (chat puro), sem gastar crédito.
  const entityInput = agent.inputs.find((i) => i.kind === "entity")
  const campaign = pinned.campaign ?? findEntity(userTexts, "campaign")
  const product = pinned.product ?? findEntity(userTexts, "product")
  const entity = entityInput?.entity === "product" ? product : entityInput?.entity === "campaign" ? campaign : undefined
  if (entityInput && !entityInput.optional && !entity) {
    const kind = entityInput.entity === "product" ? "produto" : "campanha"
    const options = entityInput.entity === "product" ? [...products].sort((a, b) => b.sessions - a.sessions).map((p) => p.name) : [...campaigns].sort((a, b) => b.spend - a.spend).map((c) => c.name)
    steps.push(
      ...streamText(`Para isso preciso saber qual ${kind}. Estas são as de maior ${kind === "produto" ? "tráfego" : "investimento"} no período — escolha uma ou escreva o nome.`),
      data("suggestions", { items: options.slice(0, 4) }),
      ...end()
    )
    return steps
  }

  // 5 · Saldo (PRD § 22): avisa antes de executar, não depois.
  if (env.balance < agent.credits) {
    steps.push(
      ...streamText(`Esta entrega consome cerca de **${agent.credits} créditos** e restam ${env.balance}. Não executei nada.`),
      data("notice", { tone: "warn", text: "Saldo de créditos insuficiente.", to: "/settings", toLabel: "Ver créditos" }),
      ...end()
    )
    return steps
  }

  // 6 · Execução: raciocínio → ferramentas → resposta → entregável → próximos passos.
  const delivered = messages.some((m) => m.role === "assistant" && m.parts.some((p) => p.type === "data-deliverable"))
  const inputs: Record<string, string> = {
    pedido: text,
    ...(campaign ? { campaign } : {}),
    ...(product ? { product } : {}),
    goal: pickOption(text, agent.inputs.find((i) => i.key === "goal")?.options, pinned.achado?.goal),
    channel: pickOption(text, agent.inputs.find((i) => i.key === "channel")?.options),
    convention: agent.inputs.find((i) => i.key === "convention")?.options?.[0] ?? "",
    budget: text.match(/R\$\s?[\d.]+/)?.[0] ?? "",
    ...(delivered ? { refino: text } : {}),
  }
  const output = runAgent(agent, inputs, period)
  const ctx: ToolCtx = { agent, campaign, product, period }
  const alvo = entity ?? campaign ?? product

  steps.push(
    { chunk: { type: "start-step" }, delay: 0 },
    ...streamReasoning(
      delivered
        ? `A pessoa pediu um ajuste: "${text}". Refaço a entrega mantendo os números da mesma fonte.`
        : `Tarefa: ${agent.processo.toLowerCase()}${alvo ? ` para ${alvo}` : ""}. Leio ${readTools(agent).map((t) => TOOLS[t].label.toLowerCase()).join(", ")}. Separo o que é dado medido do que é interpretação e hipótese.`
    )
  )
  for (const t of readTools(agent)) {
    const id = uid("call")
    steps.push(
      { chunk: { type: "tool-input-available", toolCallId: id, toolName: t, input: { empresa: activeCompany.name, periodo: period, ...(alvo ? { entidade: alvo } : {}) }, title: TOOLS[t].label }, delay: 260 },
      { chunk: { type: "tool-output-available", toolCallId: id, output: TOOLS[t].execute(ctx) }, delay: 420 }
    )
  }
  steps.push({ chunk: { type: "finish-step" }, delay: 0 }, { chunk: { type: "start-step" }, delay: 0 })

  if (output.blocked) {
    steps.push(
      ...streamText(`${output.evidence.dado} ${output.evidence.interpretacao ?? ""} Sem essa fonte, qualquer número aqui seria inventado — então não cobro crédito por esta resposta.`),
      data("notice", { tone: "warn", text: output.sections[0]?.items[0] ?? "Fonte indisponível.", to: "/integrations", toLabel: "Abrir Integrações" }),
      ...end()
    )
    return steps
  }

  const titulo = output.title ?? `${agent.shortName}${output.entity ? ` · ${output.entity}` : ""}`
  steps.push(
    ...streamText(`${delivered ? "Refeito com o ajuste." : "Pronto."} **${titulo}** — ${output.evidence.interpretacao ?? output.evidence.dado}`),
    data("deliverable", { agentId: agent.id, output: { ...output, title: titulo }, credits: agent.credits }, 200)
  )
  for (const s of sourcesOf(agent)) steps.push({ chunk: { type: "source-url", sourceId: uid("s"), url: s.to, title: s.title }, delay: 0 })

  if (output.action && agent.tools.includes("propor-redistribuicao")) {
    const id = uid("call")
    steps.push(
      ...streamText("Tenho uma proposta de ajuste. Ela só vale com a sua confirmação:"),
      { chunk: { type: "tool-input-available", toolCallId: id, toolName: "propor-redistribuicao", input: { acao: output.action.title, detalhe: output.action.detail, impacto: output.action.impact, destino: output.action.to, rotulo: output.action.toLabel }, title: TOOLS["propor-redistribuicao"].label }, delay: 300 },
      { chunk: { type: "tool-approval-request", approvalId: uid("aprov"), toolCallId: id }, delay: 100 },
      { chunk: { type: "finish-step" }, delay: 0 },
      ...end(agent.credits)
    )
    return steps
  }

  steps.push(
    ...streamText("Quer que eu ajuste algo? Posso refazer com outro objetivo, outro tom ou outro escopo."),
    data("suggestions", { items: followUps(agent, userTexts) }),
    { chunk: { type: "finish-step" }, delay: 0 },
    ...end(agent.credits)
  )
  return steps
}

/** Fontes que a pessoa pode abrir para conferir (as ferramentas que o agente consultou). */
function sourcesOf(agent: Agent) {
  const seen = new Set<string>()
  return readTools(agent)
    .map((t) => TOOLS[t].source)
    .filter((s): s is { title: string; to: string } => !!s && !seen.has(s.to) && !!seen.add(s.to))
}
