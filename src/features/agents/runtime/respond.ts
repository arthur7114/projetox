// O "modelo" do mock: decide o que o agente responde e em que ordem. Com Mastra (ADR-001) isto é o LLM
// rodando `agent.stream()` com as instruções e as ferramentas do agente; o front não muda, porque ele só
// lê o stream de UIMessageChunk que sai daqui (ou do `chatRoute` do `@mastra/ai-sdk`).

import type { UIMessageChunk } from "ai"

import type { AskScreenContext } from "@/components/shell/ask-context"
import { runAgent, type Agent, type AgentId, type ProposedAction, type RunOutput } from "@/mocks/agents"
import { answerFor, seedLive, type AskLive } from "@/mocks/ask"
import { CUSTO_AGENTE, CUSTO_RESPOSTA, creditos } from "@/mocks/credits"
import { activeCompany } from "@/mocks/companies"
import { PLANO } from "@/mocks/team"
import { planLocked, semFonte } from "@/features/agents/agent-access"
import { products } from "@/mocks/commerce"
import { campaigns } from "@/mocks/performance"
import { TOOLS, consultas, emFrase, lista, readTools, type ToolCtx } from "@/features/agents/runtime/tools"
import { dataStep, textSteps, uid, type Step as BaseStep } from "@/lib/scripted-stream"
import type { AgentDataParts, AgentMessageMeta, AgentUIMessage, PinnedContext, ProposalInput, SuggestionItem } from "@/features/agents/runtime/types"

type Chunk = UIMessageChunk<AgentMessageMeta, AgentDataParts>
export type Step = BaseStep<Chunk>

const textOf = (m: AgentUIMessage | undefined) => (m?.parts ?? []).map((p) => (p.type === "text" ? p.text : "")).join(" ").trim()
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
const streamText = (text: string) => textSteps<Chunk>(text)

function streamReasoning(text: string): Step[] {
  const id = uid("r")
  const out: Step[] = [{ chunk: { type: "reasoning-start", id }, delay: 120 }]
  for (const s of text.split(/(?<=\.)\s/)) out.push({ chunk: { type: "reasoning-delta", id, delta: `${s} ` }, delay: 220 })
  out.push({ chunk: { type: "reasoning-end", id }, delay: 0 })
  return out
}

const data = <K extends keyof AgentDataParts>(name: K, value: AgentDataParts[K], delay = 0): Step => dataStep<Chunk, AgentDataParts, K>(name, value, delay)

/**
 * Passos que chegam juntos, depois de uma pausa: "Parar" não separa a frase do que ela anuncia ("Pronto: …" da
 * entrega, "Tenho uma proposta de ajuste:" da proposta, "escolha uma" da lista). Antes a frase ficava sozinha.
 */
const juntos = (pausa: number, ...partes: (Step | Step[])[]): Step[] => partes.flat().map((s, i) => ({ ...s, delay: i === 0 ? pausa : 0 }))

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

/** A opção que o pedido cita. `ignorar`: palavra que o pedido usa sem escolher a opção ("desperdiçando orçamento" não faz do orçamento a meta). */
function pickOption(text: string, options: string[] | undefined, fallback?: string, ignorar: string[] = []) {
  const n = norm(text)
  return options?.find((o) => norm(o).split(/\s+/).some((w) => w.length > 3 && !ignorar.includes(w) && n.includes(w))) ?? fallback ?? options?.[0] ?? ""
}

const saudacao = (t: string) => /^(oi|ola|bom dia|boa tarde|boa noite|ajuda|o que voce faz)\b/.test(norm(t)) && t.length < 40
/** Agradecimento ou confirmação ("Obrigado!", "ok, valeu"), sem pergunta junto: não gasta (PD-061). */
const cortesia = (t: string) =>
  !t.includes("?") &&
  /^(muito )?(obrigad[oa]|valeu|ok|okay|beleza|perfeito|otimo|show|entendi|combinado|certo|legal|top|boa)( (obrigad[oa]|valeu|demais|mesmo|pela ajuda))*$/.test(
    norm(t).replace(/[!.,;]/g, " ").replace(/\s+/g, " ").trim()
  )

/** "da Meta Ads", "do Google Ads". */
const da = (plataforma: string) => `${/^Meta/.test(plataforma) ? "da" : "do"} ${plataforma}`

/** Sem a fonte, o agente diz o que falta e leva a Integrações, sem cobrar (o texto vem da saída bloqueada do agente). */
function semFonteSteps(output: RunOutput): Step[] {
  return [
    ...streamText(`${output.evidence.dado} ${output.evidence.interpretacao ?? ""} Sem essa fonte não há número para dar, e esta resposta não consome crédito.`),
    dataStep<Chunk, AgentDataParts, "notice">("notice", { tone: "warn", icone: "fonte", text: output.sections[0]?.items[0] ?? "Fonte indisponível.", to: "/integrations", toLabel: "Abrir Integrações" }),
  ]
}

/** A proposta do agente como entrada da ferramenta, com a alternativa que ele oferece se a pessoa recusar. */
function proposalInput(action: ProposedAction, agent: Agent): ProposalInput {
  const noAchado = action.to.startsWith("/intelligence/")
  const pior = action.redistribuicao?.de.plataforma
  return {
    acao: action.title,
    detalhe: action.detail,
    impacto: action.impact,
    destino: action.to,
    rotulo: action.toLabel,
    agente: agent.name,
    ...(action.redistribuicao ? { modelo: action.redistribuicao } : {}),
    ...(pior
      ? {
          alternativa: noAchado
            ? { texto: `A alternativa sem mover verba entre plataformas é reduzir só o ritmo diário ${da(pior)}, que é o ajuste do achado de orçamento.`, destino: action.to, rotulo: "Ver o ajuste na prévia" }
            : { texto: `A alternativa sem mover verba entre plataformas é reduzir só o ritmo diário ${da(pior)}.`, destino: "/performance", rotulo: "Abrir Desempenho" },
        }
      : {}),
  }
}

export type RespondEnv = { agent: Agent; pinned: PinnedContext; period: string; balance: number; live?: AskLive }

/** O verbo do botão que gasta (PD-061): diz o que sai dele ("Gerar plano · 8 créditos"). */
const ROTULO: Partial<Record<AgentId, string>> = {
  "media-plan": "Gerar plano",
  "campaign-plan": "Gerar plano",
  "marketing-plan": "Gerar plano",
  "content-plan": "Gerar pauta",
  "growth-plan": "Gerar backlog",
  creative: "Gerar análise",
  landing: "Gerar análise",
  commerce: "Gerar análise",
  "offer-review": "Gerar revisão",
  content: "Gerar textos",
  tracking: "Gerar diagnóstico",
  crm: "Gerar cadência",
  "report-builder": "Gerar relatório",
  "design-brief": "Gerar briefing",
}
export const rotuloGerar = (a: Agent) => ROTULO[a.id] ?? (a.kind === "apresentacao" ? "Gerar apresentação" : a.kind === "design" ? "Gerar peças" : "Gerar entrega")

const pedir = (text: string): SuggestionItem => ({ text, acao: "pedir" })
const perguntar = (text: string): SuggestionItem => ({ text, acao: "perguntar" })
const gerarItem = (text: string, ajuste?: string): SuggestionItem => ({ text, acao: "gerar", ...(ajuste ? { ajuste } : {}) })

/** Depois de uma entrega: um ajuste (gera de novo, com preço), uma pergunta (1 crédito) e outro pedido do agente. */
function followUps(agent: Agent, used: string[]): SuggestionItem[] {
  const ajuste = agent.kind === "apresentacao" ? "Deixar em 5 slides" : agent.kind === "design" ? "Mais sóbrio, menos texto" : "Transformar em plano de 7 dias"
  const outro = agent.starters.find((s) => !used.includes(s))
  return [gerarItem(ajuste, ajuste), perguntar("O que é dado e o que é hipótese aqui?"), ...(outro ? [gerarItem(outro)] : [])]
}

/** Pedido de ajuste ("Deixar em 5 slides", "tom mais formal") ou pergunta ("Qual o CPA da Meta Ads?"). */
const ehAjuste = (t: string) =>
  !/\?\s*$/.test(t) && /^(deix|troc|transform|mud|refa|faz|fac|foc|inclu|tir|us[ae]|traz|trag|adicion|remov|reduz|aument|mais|menos|versao|em \d+|com |sem |tom )/.test(norm(t).trim())

/** Pergunta sobre a própria entrega: responde com o que está nela, sem refazer (PD-061). */
function sobreAEntrega(q: string, out: RunOutput): string | null {
  const n = norm(q)
  if (/\bdado\b|hipotese|interpreta/.test(n))
    return [`dado: ${out.evidence.dado}`, out.evidence.interpretacao && `interpretação: ${out.evidence.interpretacao}`, `hipótese: ${out.evidence.hipotese ?? "esta entrega não traz hipótese; o que é projeção está marcado como estimativa"}`].filter(Boolean).join("\n\n")
  if (/resum|3 linhas|tres linhas/.test(n)) return out.sections.slice(0, 3).map((s, i) => `${i + 1}. **${s.title}:** ${s.items[0]}`).join("\n")
  if (/quando|revis|acompanh|prazo|medir/.test(n)) {
    const s = out.sections.find((x) => /proximos passos|criterio|como medir|janela/.test(norm(x.title)))
    return s ? `**${s.title}:** ${lista.format(s.items)}` : "Revisar em 7 dias, com a mesma janela das fontes que consultei."
  }
  if (/fonte|de onde|onde confer/.test(n)) return `Fontes desta entrega: ${out.sources}.`
  return null
}

export function respond(messages: AgentUIMessage[], env: RespondEnv): Step[] {
  const { agent, pinned, period } = env
  const steps: Step[] = [{ chunk: { type: "start", messageMetadata: { at: new Date().toISOString() } }, delay: 0 }]
  const end = (credits?: number, extra?: Partial<AgentMessageMeta>): Step[] => [{ chunk: { type: "finish", finishReason: "stop", messageMetadata: { ...(credits ? { credits } : {}), ...extra } }, delay: 0 }]
  const custo = CUSTO_AGENTE[agent.id]
  // A resposta da pessoa à proposta (levar para a prévia, recusar) é da tela e fica gravada no cartão, em qualquer
  // mensagem: o agente não é chamado de novo para isso (crítica 25/40 · P0).

  const users = messages.filter((m) => m.role === "user")
  const lastUser = users[users.length - 1]
  const text = textOf(lastUser)
  const gerar = !!lastUser?.metadata?.gerar
  const ajuste = lastUser?.metadata?.ajuste
  // O pedido é a última mensagem que não é o rótulo de um botão ("Gerar plano" gera o que foi pedido antes).
  const pedidoMsg = [...users].reverse().find((m) => !(m.metadata?.gerar && m.metadata.via === "botao"))
  const pedido = textOf(pedidoMsg)
  const userTexts = users.map(textOf).reverse()
  const entregas = messages.flatMap((m) => (m.role === "assistant" ? m.parts.filter((p) => p.type === "data-deliverable") : []))
  const ultima = entregas[entregas.length - 1]
  const delivered = !!ultima

  // 2 · Plano: apresentações e imagens a partir de Crescimento (PRD § 13).
  if (planLocked(agent)) {
    steps.push(
      ...streamText(`Este agente faz parte do plano **${agent.minPlan}**, e a conta está no ${PLANO.nome}. Sem o plano, não executo.`),
      data("notice", { tone: "warn", icone: "plano", text: `Disponível a partir do plano ${agent.minPlan}.`, to: "/settings?secao=billing", toLabel: "Ver plano" }),
      ...end()
    )
    return steps
  }

  // 2b · Sem a fonte de que depende (loja numa empresa sem loja): qualquer mensagem recebe o fato e o caminho para
  //      Integrações, sem botão com preço (crítica 25/40 · P2).
  if (semFonte(agent)) {
    const bloqueado = runAgent(agent, { pedido: text }, period)
    if (bloqueado.blocked) {
      steps.push(...semFonteSteps(bloqueado), ...end())
      return steps
    }
  }

  const entityInput = agent.inputs.find((i) => i.kind === "entity")
  const campaign = pinned.campaign ?? findEntity(userTexts, "campaign")
  const product = pinned.product ?? findEntity(userTexts, "product")
  const entity = entityInput?.entity === "product" ? product : entityInput?.entity === "campaign" ? campaign : undefined
  const podeGerar = !entityInput || !!entityInput.optional || !!entity

  // 3 · Saudação ou pergunta sobre o agente: apresenta e sugere, sem gastar crédito.
  if (!gerar && saudacao(text)) {
    steps.push(
      ...juntos(
        0,
        streamText(`Sou o **${agent.name}**. ${agent.description} Leio sozinho: ${emFrase(agent.contexto)}. Para começar, me diga ${lista.format(agent.entrada.map((e) => e.toLowerCase()))}, ou escolha uma sugestão.`),
        data("suggestions", { items: agent.starters.map((s) => (podeGerar ? gerarItem(s) : pedir(s))) })
      ),
      ...end()
    )
    return steps
  }

  // 4 · Mensagem depois da entrega (PD-061 · PD-063): responde sem refazer o documento. Só a resposta com dado custa 1 crédito;
  //     agradecimento, pedido de ajuste e pergunta sem o dado nas fontes não gastam. O ajuste vira a ação "Gerar de
  //     novo com o ajuste", com o preço no botão.
  if (delivered && !gerar) {
    if (cortesia(text)) {
      steps.push(...streamText("De nada. Pergunte o que quiser sobre a entrega, ou peça outra versão."), data("suggestions", { items: followUps(agent, userTexts) }), ...end())
      return steps
    }
    if (ehAjuste(text)) {
      steps.push(
        ...juntos(
          0,
          streamText(`Entendi o ajuste: ${text.charAt(0).toLowerCase() + text.slice(1).replace(/\.$/, "")}. Para aplicar, gero a entrega de novo com ele.`),
          data("gerar", { rotulo: "Gerar de novo com o ajuste", credits: custo, ajuste: text })
        ),
        ...end()
      )
      return steps
    }
    const sobre = sobreAEntrega(text, ultima.data.output)
    const campanha = campaigns.find((c) => c.name === campaign)
    const produto = products.find((p) => p.name === product)
    // A pergunta de dado lê a área do agente, como o Perguntar à IA leria na tela dela: a loja no Analista de
    // e-commerce, a mídia nos demais.
    const ctx: AskScreenContext = {
      scope: agent.area === "E-commerce" && activeCompany.hasStore ? "E-commerce" : "Desempenho",
      details: [`Agente: ${agent.name}`, ...(campanha ? [`Campanha: ${campanha.name}`] : []), ...(produto ? [`Produto: ${produto.name}`] : [])],
      entity: campanha ? { kind: "campaign", id: campanha.id } : produto ? { kind: "product", id: produto.id } : undefined,
    }
    const resposta = sobre ? null : answerFor(ctx, text, period, env.live ?? seedLive)
    const cobra = !resposta?.semDado
    if (cobra && env.balance < CUSTO_RESPOSTA) {
      steps.push(
        // Uma frase só, como na entrega: a nota de saldo acima do campo leva a Comprar créditos.
        ...streamText(`Esta resposta custa **${creditos(CUSTO_RESPOSTA)}** e restam ${env.balance}. Não respondi.`),
        ...end()
      )
      return steps
    }
    steps.push(...(sobre ? streamText(sobre) : [data("answer", resposta!, 500)]), data("suggestions", { items: followUps(agent, userTexts) }), ...(cobra ? end(CUSTO_RESPOSTA, { pergunta: text }) : end()))
    return steps
  }

  // 5 · Falta a entidade que a capacidade exige: pergunta na conversa (chat puro), sem gastar crédito.
  if (!podeGerar) {
    const kind = entityInput?.entity === "product" ? "produto" : "campanha"
    const options = kind === "produto" ? [...products].sort((a, b) => b.sessions - a.sessions).map((p) => p.name) : [...campaigns].sort((a, b) => b.spend - a.spend).map((c) => c.name)
    steps.push(
      ...juntos(
        0,
        streamText(kind === "produto" ? "Para isso preciso saber qual produto. Estes são os de maior tráfego no período: escolha um ou escreva o nome." : "Para isso preciso saber qual campanha. Estas são as de maior investimento no período: escolha uma ou escreva o nome."),
        data("suggestions", { items: options.slice(0, 4).map(pedir) })
      ),
      ...end()
    )
    return steps
  }

  const alvo = entity ?? campaign ?? product

  // 6 · Pedido escrito (PD-061): escrever não gasta. O agente diz o que vai fazer e só o botão com o preço gera.
  if (!gerar) {
    const fazer = agent.processo.charAt(0).toLowerCase() + agent.processo.slice(1)
    const pergunta = /\?\s*$/.test(text) ? " Para só consultar um número, o Perguntar à IA responde por 1 crédito." : ""
    steps.push(
      ...juntos(0, streamText(`Vou ${fazer}${alvo ? ` para ${alvo}` : ""}. Leio ${emFrase(agent.contexto)}.${pergunta}`), data("gerar", { rotulo: rotuloGerar(agent), credits: custo })),
      ...end()
    )
    return steps
  }

  // 7 · Saldo (PRD § 22 · PD-057): avisa antes de executar, não depois.
  if (env.balance < custo) {
    steps.push(
      // Uma frase só: a nota de saldo acima do campo já diz que faltou e leva a Comprar créditos.
      ...streamText(`Esta entrega custa **${creditos(custo)}** e restam ${env.balance}. Não executei nada.`),
      ...end()
    )
    return steps
  }

  // 8 · Execução: raciocínio → ferramentas → resposta → entregável → próximos passos.
  const inputs: Record<string, string> = {
    pedido,
    ...(campaign ? { campaign } : {}),
    ...(product ? { product } : {}),
    goal: pickOption(pedido, agent.inputs.find((i) => i.key === "goal")?.options, pinned.achado?.goal, ["orcamento"]),
    channel: pickOption(pedido, agent.inputs.find((i) => i.key === "channel")?.options),
    convention: agent.inputs.find((i) => i.key === "convention")?.options?.[0] ?? "",
    budget: pedido.match(/R\$\s?[\d.]+/)?.[0] ?? "",
    ...(delivered && ajuste ? { refino: ajuste } : {}),
  }
  const output = runAgent(agent, inputs, period)
  const ctx: ToolCtx = { agent, campaign, product, period }

  steps.push(
    { chunk: { type: "start-step" }, delay: 0 },
    ...streamReasoning(
      delivered
        ? ajuste
          ? `A pessoa pediu um ajuste: "${ajuste}". Refaço a entrega mantendo os números da mesma fonte.`
          : "A pessoa pediu uma nova versão. Refaço a entrega com os números da mesma fonte."
        : `Tarefa: ${agent.processo.toLowerCase()}${alvo ? ` para ${alvo}` : ""}. Leio ${consultas(readTools(agent).map((t) => TOOLS[t].label))}. Separo o que é dado medido do que é interpretação e hipótese.`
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
    steps.push(...semFonteSteps(output), ...end())
    return steps
  }

  const titulo = output.title ?? `${agent.shortName}${output.entity ? ` · ${output.entity}` : ""}`
  steps.push(
    ...juntos(
      200,
      streamText(`${delivered ? (ajuste ? "Refeito com o ajuste" : "Nova versão") : "Pronto"}: **${titulo}**.`),
      // O documento leva o próprio preço: parar depois dele mantém a entrega e cobra; parar antes não gasta.
      data("deliverable", { agentId: agent.id, output: { ...output, title: titulo }, credits: custo })
    )
  )
  for (const s of sourcesOf(agent)) steps.push({ chunk: { type: "source-url", sourceId: uid("s"), url: s.to, title: s.title }, delay: 0 })

  if (output.action && agent.tools.includes("propor-redistribuicao")) {
    const id = uid("call")
    steps.push(
      ...juntos(
        300,
        streamText("Tenho uma proposta de ajuste:"),
        { chunk: { type: "tool-input-available", toolCallId: id, toolName: "propor-redistribuicao", input: proposalInput(output.action, agent), title: TOOLS["propor-redistribuicao"].label }, delay: 0 },
        { chunk: { type: "tool-approval-request", approvalId: uid("aprov"), toolCallId: id }, delay: 0 }
      ),
      // Perguntar antes de mover dinheiro é o caminho esperado: a proposta segue de pé enquanto a pessoa pergunta.
      data("suggestions", { items: followUps(agent, userTexts) }),
      { chunk: { type: "finish-step" }, delay: 0 },
      ...end(custo)
    )
    return steps
  }

  steps.push(
    ...streamText("Pergunte o que quiser sobre a entrega, ou peça outra versão."),
    data("suggestions", { items: followUps(agent, userTexts) }),
    { chunk: { type: "finish-step" }, delay: 0 },
    ...end(custo)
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
