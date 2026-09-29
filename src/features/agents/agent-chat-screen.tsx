import { useChat } from "@ai-sdk/react"
import { ChevronDown, ChevronRight, Copy, CopyPlus, ListTree, Lock, MessageSquarePlus, RefreshCcw, Star, Unplug } from "lucide-react"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router"

import { Confirmation, ConfirmationAccepted, ConfirmationAction, ConfirmationActions, ConfirmationRejected, ConfirmationRequest, ConfirmationTitle } from "@/components/ai-elements/confirmation"
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageAction, MessageActions, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import { PromptInput, PromptInputBody, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, PromptInputTools } from "@/components/ai-elements/prompt-input"
import { Reasoning, ReasoningContent, ReasoningTrigger, useReasoning } from "@/components/ai-elements/reasoning"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task"
import { useAgents } from "@/app/use-agents"
import { useAskLive } from "@/app/use-ask-live"
import { useCredits } from "@/app/use-credits"
import { CreditsNote } from "@/components/domain/credits-note"
import { ToolResult } from "@/components/domain/tool-result"
import { useTriage } from "@/app/use-triage"
import { AnswerBlocks } from "@/components/shell/ask-answer"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { planLocked, semFonte } from "@/features/agents/agent-access"
import { AgentAbout } from "@/features/agents/components/agent-about"
import { AgentIcon } from "@/features/agents/components/agent-icon"
import { Deliverable } from "@/features/agents/components/deliverable"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import { TOOLS, consultas, emFrase } from "@/features/agents/runtime/tools"
import { MockAgentTransport } from "@/features/agents/runtime/transport"
import type { AgentUIMessage, PinnedContext, ProposalInput, SuggestionItem } from "@/features/agents/runtime/types"
import { reportLink } from "@/lib/report-link"
import { cn } from "@/lib/utils"
import type { ToolId } from "@/mocks/agent-catalog"
import { findAgent, type Agent, type RunOutput } from "@/mocks/agents"
import { products } from "@/mocks/commerce"
import { activeCompany } from "@/mocks/companies"
import { CUSTO_AGENTE, CUSTO_RESPOSTA, creditos } from "@/mocks/credits"
import { PLANO } from "@/mocks/team"
import { findItem } from "@/mocks/intelligence"
import { assets } from "@/mocks/misc"
import { campaigns } from "@/mocks/performance"

type Part = AgentUIMessage["parts"][number]
type ToolPart = Extract<Part, { toolCallId: string }>

const isTool = (p: Part): p is ToolPart => p.type.startsWith("tool-")
/** Consulta de dado (a proposta de ação tem cartão próprio). */
const isConsulta = (p: Part): p is ToolPart => isTool(p) && p.type !== "tool-propor-redistribuicao"
const voltou = (p: ToolPart) => p.state === "output-available" || p.state === "output-error"
/** O nome atual da ferramenta; conversa salva com o rótulo antigo também lê o novo. */
const nomeDe = (p: ToolPart) => TOOLS[p.type.replace(/^tool-/, "") as ToolId]?.label ?? (p as { title?: string }).title ?? p.type.replace(/^tool-/, "")
const textOf = (m: AgentUIMessage) => m.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").trim()
const PROPOSTA = "tool-propor-redistribuicao"
const LINK = "font-medium text-primary underline-offset-2 hover:underline"

/**
 * O que a mensagem custou: o preço que fecha a resposta ou, se a pessoa parou depois do documento, o do próprio
 * documento ("Parar" descarta o fim do stream, e a entrega que chegou saía de graça).
 */
function custoDe(m: AgentUIMessage) {
  const doc = m.parts.find((p) => p.type === "data-deliverable")
  return m.metadata?.credits ?? (doc?.type === "data-deliverable" ? doc.data.credits : undefined)
}
/** Útil / Não útil em cada entrega e em cada resposta das fontes (PD-056 · PD-058): a pergunta do agente, o "De nada." e o aviso não se avaliam. */
const avaliavel = (m: AgentUIMessage) => !!custoDe(m) || m.parts.some((p) => p.type === "data-deliverable" || p.type === "data-answer")
/** Tem o que copiar: parada antes do texto, a mensagem só tem o raciocínio, e o "Copiar" não copiava nada. */
const temConteudo = (m: AgentUIMessage) => !!textOf(m) || m.parts.some((p) => p.type === "data-deliverable" || p.type === "data-answer")
/** Celular (abaixo de `sm`): as sugestões rolam com a conversa em vez de ficar presas acima do campo (decisão do usuário, 2026-09-29). */
const SM = "(min-width: 640px)"
const onSm = (cb: () => void) => {
  const mq = window.matchMedia(SM)
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}
const useSm = () => useSyncExternalStore(onSm, () => window.matchMedia(SM).matches, () => true)

/** "Pensou por 1 s" com o plano de trabalho ao abrir. Lista em árvore, não o cérebro do registry: cérebro é símbolo óbvio de IA (DESIGN.md › Don't). */
function PensouTrigger() {
  const { isStreaming, isOpen, duration } = useReasoning()
  return (
    <ReasoningTrigger>
      <ListTree aria-hidden className="size-4" />
      {isStreaming || duration === 0 ? <Shimmer duration={1}>Pensando…</Shimmer> : <p>{duration === undefined ? "Pensou por alguns segundos" : `Pensou por ${duration} s`}</p>}
      <ChevronDown aria-hidden className={cn("size-4 transition-transform", isOpen ? "rotate-180" : "rotate-0")} />
    </ReasoningTrigger>
  )
}

function exportText(agent: Agent, o: RunOutput) {
  const md = [
    `# ${o.title ?? agent.name}`,
    `Fontes: ${o.sources}`,
    "",
    `**Dado.** ${o.evidence.dado}`,
    o.evidence.interpretacao && `**Interpretação.** ${o.evidence.interpretacao}`,
    o.evidence.hipotese && `**Hipótese.** ${o.evidence.hipotese}`,
    "",
    ...(o.slides ?? []).map((s, i) => `## Slide ${i + 1} · ${s.title}\n${s.bullets.map((b) => `- ${b}`).join("\n")}`),
    ...(o.pieces ?? []).map((p) => `- Peça ${p.format}: ${p.headline}. ${p.sub}${p.cta ? ` (${p.cta})` : ""}`),
    ...o.sections.map((s) => `## ${s.title}\n${s.items.map((i) => `- ${i}`).join("\n")}`),
  ]
    .filter(Boolean)
    .join("\n")
  const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }))
  const a = document.createElement("a")
  a.href = url
  a.download = `${agent.id}.md`
  a.click()
  URL.revokeObjectURL(url)
}

// 06.1 Conversa com o agente (screen-contracts.md › 06.1 · PD-058 · ADR-001). Chat puro sobre AI Elements:
// o agente pergunta o que falta, consulta as fontes, entrega na própria conversa e propõe ação que só vale
// com confirmação. `?conversa=` retoma; `?campaign=` · `?product=` · `?achado=` · `?material=` fixam o contexto.
export function AgentChatScreen() {
  // Uma conversa por navegação: "Nova conversa" para a mesma URL também recomeça, e fixar `?conversa=` na URL no
  // primeiro envio (sem navegar) não remonta a conversa no meio da resposta.
  const location = useLocation()
  return <AgentChat key={location.key} />
}

function AgentChat() {
  const { agentId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const agent = findAgent(agentId)
  const { threads, saveThread, setFeedback, duplicateThread, favorites, toggleFavorite } = useAgents()
  // Créditos da conta (PD-057): o custo aparece antes, a resposta do agente confere o saldo e só a entrega gasta.
  const { saldo, gastar } = useCredits()
  const gastarRef = useRef(gastar)
  useEffect(() => {
    gastarRef.current = gastar
  }, [gastar])
  const { addRecord, proposalOf } = useTriage()
  const { header } = useAskContext()

  const [threadId] = useState(() => params.get("conversa") ?? `t-${Date.now().toString(36)}`)
  const [focarCampo] = useState(() => window.matchMedia("(pointer: fine)").matches)
  const campoRef = useRef<HTMLTextAreaElement>(null)
  const statusRef = useRef<HTMLParagraphElement>(null)
  const existing = threads.find((t) => t.id === threadId)
  const query = existing?.query ?? new URLSearchParams([...params].filter(([k]) => k !== "conversa")).toString()

  const pinned: PinnedContext = (() => {
    const q = new URLSearchParams(query)
    const want = agent?.inputs.find((i) => i.kind === "entity")?.entity
    const campaign = campaigns.find((c) => c.id === q.get("campaign"))?.name
    const product = products.find((p) => p.id === q.get("product"))?.name
    const origem = findItem(q.get("achado") ?? undefined)
    return {
      // Só a entidade do tipo que o agente pede entra no contexto (contrato 06.1: param errado é recusado).
      campaign: want === "product" ? undefined : campaign,
      product: want === "campaign" ? undefined : product,
      achado: origem ? { id: origem.id, title: origem.title, goal: origem.actions.agent?.goal } : undefined,
      material: assets.find((a) => a.id === q.get("material"))?.title,
    }
  })()

  // Perguntas depois da entrega leem o mesmo estado vivo do Perguntar à IA (achados, metas, conexões).
  const live = useAskLive()
  const sm = useSm()
  const [transport] = useState(() => new MockAgentTransport({ agent: agent!, pinned, period: header.period, balance: saldo.total, live }))
  useEffect(() => {
    transport.update({ balance: saldo.total, period: header.period, live })
  }, [transport, saldo.total, header.period, live])
  const debited = useRef(new Set((existing?.messages ?? []).filter((m) => custoDe(m)).map((m) => m.id)))

  // A resposta à proposta é da tela, e não da aprovação do AI SDK: aquela só vale na última mensagem, e a proposta
  // parava de responder depois de qualquer pergunta (crítica 25/40 · P0).
  const { messages, sendMessage, status, stop, setMessages } = useChat<AgentUIMessage>({
    id: threadId,
    messages: existing?.messages ?? [],
    transport,
    onFinish: ({ message, isAbort }) => {
      if (isAbort) marcarParada.current(message.id)
      const c = custoDe(message)
      if (agent && c && !debited.current.has(message.id)) {
        debited.current.add(message.id)
        // O histórico de Créditos de IA mostra agente e entidade, como as execuções do seed ("Analista de funil · Vestido Midi Linho");
        // a pergunta depois da entrega aparece com o texto dela (PD-061).
        const entrega = message.parts.find((p) => p.type === "data-deliverable")
        const entidade = entrega?.type === "data-deliverable" ? entrega.data.output.entity : undefined
        const pergunta = message.metadata?.pergunta
        gastarRef.current({ feature: "agentes", amount: c, title: entrega ? `${agent.name}${entidade ? ` · ${entidade}` : ""}` : `${agent.name} · “${pergunta ?? "pergunta"}”` })
      }
    },
  })

  // "Parar" corta o stream sem aviso: a mensagem fica marcada e a conversa diz o que houve (e se algo foi cobrado).
  const marcarParada = useRef<(id: string) => void>(() => {})
  useEffect(() => {
    marcarParada.current = (id) => setMessages((list) => list.map((m) => (m.id === id ? { ...m, metadata: { ...m.metadata, parada: true } } : m)))
  })

  const [saved, setSaved] = useState(!!existing?.saved)
  // A resposta a uma proposta muda uma mensagem antiga: a assinatura inclui o estado de cada proposta para regravar.
  const sigOf = (list: AgentUIMessage[], isSaved: boolean) =>
    `${list.length}:${isSaved}:${list[list.length - 1]?.parts.length ?? 0}:${list.filter((m) => m.metadata?.parada).length}:${list.flatMap((m) => m.parts.flatMap((p) => (p.type === PROPOSTA && "state" in p ? [p.state] : []))).join(",")}`
  // Abrir uma conversa salva não a regrava (senão ela pularia para o topo das recentes sem ninguém falar).
  const signature = useRef(existing ? sigOf(existing.messages, !!existing.saved) : "")
  const persist = (list: AgentUIMessage[]) => {
    if (!agent || list.length === 0) return
    const sig = sigOf(list, saved)
    if (sig === signature.current) return
    signature.current = sig
    const first = list.find((m) => m.role === "user")
    saveThread({
      id: threadId,
      agentId: agent.id,
      title: existing?.title ?? (first ? textOf(first).slice(0, 80) : agent.name),
      query,
      updatedAt: new Date().toISOString(),
      messages: list,
      credits: list.reduce((a, m) => a + (custoDe(m) ?? 0), 0),
      saved,
      feedback: existing?.feedback,
    })
  }
  const persistRef = useRef(persist)
  useEffect(() => {
    persistRef.current = persist
  })
  useEffect(() => {
    if (status === "ready") persistRef.current(messages)
  }, [status, messages, saved])

  const ctxChips = [pinned.campaign && `Campanha: ${pinned.campaign}`, pinned.product && `Produto: ${pinned.product}`, pinned.achado && `Origem: ${pinned.achado.title}`, pinned.material && `Material: ${pinned.material}`].filter(Boolean) as string[]
  useAskScreenContext("Marketing OS", agent ? [`Agente: ${agent.name}`, ...ctxChips] : ["Agente: não encontrado"])

  if (!agent)
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Agente não encontrado</h1>
        <Link to="/agents" className="text-sm font-medium underline">
          Voltar ao Marketing OS
        </Link>
      </div>
    )

  const locked = planLocked(agent)
  // Sem a fonte de que depende (loja numa empresa sem loja), o agente não entrega: a conversa abre pelo fato e nada
  // ali mostra preço (crítica 25/40 · P2).
  const falta = semFonte(agent)
  const custo = CUSTO_AGENTE[agent.id]
  const busy = status === "submitted" || status === "streaming"
  // A conversa entra na URL no primeiro envio, sem navegar (a tela não remonta): voltar da prévia ou da compra de
  // créditos reabre esta conversa, e não uma vazia.
  const fixarConversa = () => {
    const url = new URL(window.location.href)
    if (url.searchParams.get("conversa") === threadId) return
    url.searchParams.set("conversa", threadId)
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`)
  }
  // Escrever não gasta antes da entrega; depois dela, só a resposta com dado custa 1 crédito e nada refaz o documento (PD-061).
  const send = (text: string) => {
    if (!text.trim() || busy || locked) return
    fixarConversa()
    sendMessage({ text })
  }
  // Só o gesto com o preço gera: o botão "Gerar plano · 8 créditos", "Gerar de novo" e a sugestão que mostra o preço.
  const gerarAgora = (text: string, via: "botao" | "sugestao", ajuste?: string) => {
    if (busy || locked) return
    fixarConversa()
    manterFoco()
    sendMessage({ text, metadata: { gerar: true, via, ...(ajuste ? { ajuste } : {}) } })
  }
  // A sugestão ou o botão que enviou some enquanto o agente responde, e o foco caía no body: ele vai para o campo, ou,
  // no toque, para a frase de status, sem abrir o teclado (crítica 25/40 · P2).
  function manterFoco() {
    if (document.activeElement === campoRef.current) return
    requestAnimationFrame(() => (focarCampo ? campoRef.current : statusRef.current)?.focus({ preventScroll: true }))
  }
  // A prévia do achado mostra a proposta do agente com os números dele (PD-058); o id é o da proposta, para ela ser
  // registrada uma vez só (PD-062) e a conversa saber que foi.
  const previaDe = (input: Partial<ProposalInput>, id: string) => (input.modelo ? { ...input.modelo, agente: input.agente ?? agent.name, conversa: threadId, agentId: agent.id, id } : true)
  // "Levar para a prévia" (ou "Abrir Desempenho", sem achado) e "Recusar" valem em qualquer mensagem: a resposta fica
  // gravada no cartão da proposta, e a conversa, salva antes de sair para a prévia.
  const responderProposta = (msgId: string, toolCallId: string, aceita: boolean) => {
    let input: Partial<ProposalInput> = {}
    const atualizadas = messages.map((m) =>
      m.id !== msgId
        ? m
        : {
            ...m,
            parts: m.parts.map((x): Part => {
              if (x.type !== PROPOSTA || !("toolCallId" in x) || x.toolCallId !== toolCallId || x.state !== "approval-requested") return x
              input = (x.input ?? {}) as Partial<ProposalInput>
              const approval = { id: x.approval.id, approved: aceita }
              return (aceita ? { ...x, state: "output-available", approval, output: { status: input.destino?.startsWith("/intelligence/") ? "levada para a prévia" : "aberta em Desempenho", aplicado: "nada" } } : { ...x, state: "output-denied", approval }) as Part
            }),
          }
    )
    setMessages(atualizadas)
    persistRef.current(atualizadas)
    if (aceita && input.destino) navigate(input.destino, { state: input.destino.startsWith("/intelligence/") ? { previa: previaDe(input, toolCallId) } : undefined })
    // Recusada, a alternativa do agente aparece no cartão e recebe o foco (o botão clicado some).
    else if (!aceita) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-proposta="${toolCallId}"] a`)?.focus())
  }
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")
  const fav = favorites.includes(agent.id)
  const others = threads.filter((t) => t.agentId === agent.id && t.id !== threadId).slice(0, 5)
  const hasDelivery = messages.some((m) => m.parts.some((p) => p.type === "data-deliverable"))
  const ultimaEntrega = messages.findLastIndex((m) => m.role === "assistant" && m.parts.some((p) => p.type === "data-deliverable"))
  const ultimaEntregaId = messages[ultimaEntrega]?.id
  // Sugestão com preço gera direto; sem a entidade que o agente pede, a sugestão só monta o pedido (PD-061).
  const entityInput = agent.inputs.find((i) => i.kind === "entity")
  const temEntidade = !entityInput || !!entityInput.optional || !!(entityInput.entity === "product" ? pinned.product : pinned.campaign)
  const iniciais: SuggestionItem[] = falta ? [] : agent.starters.map((s) => ({ text: s, acao: temEntidade ? "gerar" : "pedir" }))
  const sugDe = (m?: AgentUIMessage) => m?.parts.findLast((p) => p.type === "data-suggestions")?.data.items
  // Parada no meio, a resposta não chegou às sugestões: voltam as da resposta anterior (ou as iniciais), para pedir de novo.
  const parada = !!lastAssistant?.metadata?.parada
  const anteriores = () => [...messages].reverse().filter((m) => m.role === "assistant" && m !== lastAssistant).map(sugDe).find(Boolean)
  const sugestoes: SuggestionItem[] = (sugDe(lastAssistant) ?? (parada ? (anteriores() ?? iniciais) : messages.length === 0 ? iniciais : [])).map((it) =>
    typeof it === "string" ? { text: it, acao: hasDelivery ? "perguntar" : "pedir" } : it
  )
  const precoDe = (it: SuggestionItem) => (it.acao === "gerar" ? creditos(custo) : it.acao === "perguntar" ? creditos(CUSTO_RESPOSTA) : null)
  const escolher = (it: SuggestionItem) => (it.acao === "gerar" ? gerarAgora(it.text, "sugestao", it.ajuste) : (manterFoco(), send(it.text)))
  // Gesto com preço que o saldo não cobre fica desligado, como o botão "Gerar": o motivo está na nota logo abaixo.
  const semSaldoPara = (it: SuggestionItem) => (it.acao === "gerar" ? saldo.total < custo : it.acao === "perguntar" ? saldo.total < CUSTO_RESPOSTA : false)
  const sugestoesEl =
    !busy && !locked && sugestoes.length > 0 ? (
      <Suggestions role="group" aria-label="Sugestões" className="w-full flex-wrap">
        {sugestoes.map((it) => {
          const preco = precoDe(it)
          return (
            <Suggestion key={it.text} suggestion={it.text} onClick={() => escolher(it)} disabled={semSaldoPara(it)} aria-label={preco ? `${it.text}, ${preco}` : it.text} className="h-auto min-h-7 max-w-full shrink py-1 text-left whitespace-normal">
              {it.text}
              {preco && <span className="whitespace-nowrap text-muted-foreground tabular-nums">· {preco}</span>}
            </Suggestion>
          )
        })}
      </Suggestions>
    ) : null
  // Uma frase por mudança para o leitor de tela; o log da conversa não fala a cada pedaço do texto.
  const entregaNaUltima = lastAssistant?.parts.findLast((p) => p.type === "data-deliverable")
  const frase = busy ? "O agente está respondendo." : lastAssistant ? (parada ? "Você parou a resposta." : entregaNaUltima?.type === "data-deliverable" ? `Entrega pronta: ${entregaNaUltima.data.output.title ?? agent.name}.` : "Resposta pronta.") : ""

  const reportTo = (o: RunOutput) => {
    const e = campaigns.find((c) => c.name === o.entity)
    const p = products.find((x) => x.name === o.entity)
    return reportLink({
      name: `${o.title ?? agent.name} · ${header.period}`,
      scope: agent.area === "E-commerce" && activeCompany.hasStore ? "E-commerce · semanal" : agent.id === "media-plan" ? "Mídia · mensal" : "Empresa · 1–30 set vs anterior",
      sections: ["Resumo executivo", "Recomendações", "Próximas ações"],
      entity: e ? { kind: "campaign", id: e.id } : p ? { kind: "product", id: p.id } : undefined,
    })
  }
  const anexarAoAchado = (o: RunOutput) => {
    if (!pinned.achado) return
    const proposta = o.sections[o.sections.length - 1]?.items[0]
    addRecord(pinned.achado.id, `Agente ${agent.shortName}${o.entity ? ` (${o.entity})` : ""}: ${o.evidence.interpretacao ?? o.evidence.dado}${proposta ? ` Proposta: ${proposta}` : ""}`)
    navigate(`/intelligence/${pinned.achado.id}`, { state: { anexado: agent.name } })
  }

  return (
    <div className="mx-auto flex h-[calc(100svh-7rem)] min-h-[34rem] w-full max-w-6xl flex-col gap-4">
      {/* No celular as ações viram ícones no canto de cima, e o cabeçalho não gasta uma linha só com elas. */}
      <header className="relative flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground max-sm:pr-20">
            <Link to="/agents" className="shrink-0 rounded-sm whitespace-nowrap outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              Marketing OS
            </Link>
            <ChevronRight aria-hidden className="size-3" />
            <span aria-current="page" className="truncate text-foreground">
              {agent.name}
            </span>
          </nav>
          <div className="flex items-center gap-3">
            <AgentIcon icon={agent.icon} active />
            <div className="flex min-w-0 flex-col">
              <h1 className="font-heading text-2xl leading-tight font-semibold tracking-tight">{agent.name}</h1>
              <span className="text-xs text-muted-foreground">
                {agent.category} · {falta ? "precisa de loja conectada" : `${creditos(custo)} por entrega`}
              </span>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={() => toggleFavorite(agent.id)} aria-pressed={fav} aria-label={fav ? "Tirar dos favoritos" : "Favoritar agente"}>
              <Star className={cn(fav && "fill-current text-primary")} />
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-sm:absolute max-sm:top-0 max-sm:right-0">
          {hasDelivery && (
            <Button
              variant="outline"
              size="sm"
              className="max-sm:size-8 max-sm:p-0"
              onClick={() => {
                const id = duplicateThread(threadId)
                if (id) navigate(`/agents/${agent.id}?conversa=${id}`)
              }}
            >
              <CopyPlus data-icon="inline-start" />
              <span className="max-sm:sr-only">Duplicar</span>
            </Button>
          )}
          <Link to={`/agents/${agent.id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "max-sm:size-8 max-sm:p-0")}>
            <MessageSquarePlus data-icon="inline-start" />
            <span className="max-sm:sr-only">Nova conversa</span>
          </Link>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Conversa" className="flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-card">
          {ctxChips.length > 0 && (
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b px-4 py-2">
              <span className="text-xs text-muted-foreground">Contexto fixado</span>
              {ctxChips.map((c) => (
                <span key={c} className="rounded-md border bg-background px-1.5 py-0.5 text-xs text-muted-foreground">
                  {c}
                </span>
              ))}
            </div>
          )}

          {/* Conversa vazia fora do "grudar no fim" (StickToBottom): no celular ela abre pelo começo, com o que o agente
              faz, e não rolada para baixo. A primeira mensagem monta a conversa, que daí em diante acompanha o fim. */}
          {messages.length === 0 ? (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
                {/* O fato (sem loja, plano) ou o convite vem antes de "Como trabalha": no celular o aviso ficava abaixo da dobra. */}
                {falta && !locked ? (
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-amber-300/70 bg-amber-50 px-3 py-2 text-sm">
                    <Unplug aria-hidden className="size-3.5 text-amber-700" />
                    {activeCompany.name} não tem loja conectada. Sem ela, este agente não entrega nem cobra.
                    <Link to="/integrations" className={LINK}>
                      Abrir Integrações
                    </Link>
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {locked
                      ? `Este agente faz parte do plano ${agent.minPlan}, e a conta está no ${PLANO.nome}.`
                      : pinned.achado
                        ? `Aberto a partir do achado "${pinned.achado.title}".`
                        : `Diga o que precisa; se faltar algo, eu pergunto. Leio sozinho: ${emFrase(agent.contexto)}.`}
                  </p>
                )}
                {!sm && sugestoesEl}
                <div className="xl:hidden">
                  <AgentAbout agent={agent} compact heading="Como trabalha" />
                </div>
              </div>
            </div>
          ) : (
            <Conversation className="min-h-0" aria-live="off">
              <ConversationContent className="@container mx-auto w-full max-w-3xl gap-6 px-4 py-6">
                {messages.map((m, mi) => {
                  // As consultas viram uma linha só, como no Perguntar à IA: "Consultou …", com o que cada uma trouxe ao abrir.
                  // Parada no meio ("Parar"), a consulta que não voltou sai do registro em vez de seguir "Consultando…".
                  const aoVivo = busy && m.id === lastAssistant?.id
                  const consultadas = m.parts.filter(isConsulta).filter((p) => aoVivo || voltou(p))
                  const pendente = consultadas.find((p) => !voltou(p))
                  return (
                    <Message key={m.id} from={m.role}>
                      <MessageContent className={cn(m.role === "assistant" && "w-full max-w-full")}>
                        {m.parts.map((p, i) => {
                          const key = `${m.id}-${i}`
                          // Link ou código longo quebra onde precisar: sem isso, o balão da pessoa cortava o que passava da borda.
                          if (p.type === "text") return m.role === "user" ? <p key={key} className="wrap-anywhere">{p.text}</p> : <MessageResponse key={key} className="max-w-prose">{p.text}</MessageResponse>
                          if (p.type === "reasoning")
                            return (
                              <Reasoning key={key} isStreaming={busy && m.id === lastAssistant?.id && i === m.parts.length - 1} defaultOpen={false}>
                                <PensouTrigger />
                                <ReasoningContent>{p.text}</ReasoningContent>
                              </Reasoning>
                            )
                          if (p.type === "data-deliverable")
                            return (
                              <Deliverable
                                key={key}
                                output={p.data.output}
                                credits={p.data.credits}
                                actions={{
                                  saved,
                                  onSave: () => setSaved(true),
                                  onExport: () => exportText(agent, p.data.output),
                                  reportTo: reportTo(p.data.output),
                                  onBackToAchado: pinned.achado ? () => anexarAoAchado(p.data.output) : undefined,
                                }}
                              />
                            )
                          if (p.type === "data-gerar")
                            // O botão só vale na última resposta: um pedido antigo não gera de novo por engano.
                            return m.id === lastAssistant?.id && !busy ? (
                              <div key={key} className="flex flex-wrap items-center gap-3">
                                <Button onClick={() => gerarAgora(p.data.rotulo, "botao", p.data.ajuste)} disabled={saldo.total < p.data.credits} className="tabular-nums">
                                  {p.data.rotulo} · {creditos(p.data.credits)}
                                </Button>
                                <span className="text-xs text-muted-foreground tabular-nums">Saldo: {saldo.total}.</span>
                              </div>
                            ) : null
                          if (p.type === "data-answer") return <AnswerBlocks key={key} a={p.data} />
                          if (p.type === "data-notice")
                            return (
                              <p key={key} className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border px-3 py-2 text-sm", p.data.tone === "warn" ? "border-amber-300/70 bg-amber-50" : "bg-brand-cloud/60")}>
                                {/* Cadeado só para plano; fonte que falta é tomada solta (o saldo tem a própria nota, com moedas). */}
                                {p.data.tone === "warn" && (p.data.icone === "fonte" ? <Unplug aria-hidden className="size-3.5 text-amber-700" /> : <Lock aria-hidden className="size-3.5 text-amber-700" />)}
                                {p.data.text}
                                {p.data.to && (
                                  <Link to={p.data.to} state={p.data.to.startsWith("/intelligence/") ? { previa: true } : undefined} className="font-medium text-primary underline-offset-2 hover:underline">
                                    {p.data.toLabel}
                                  </Link>
                                )}
                              </p>
                            )
                          if (p.type === PROPOSTA && "toolCallId" in p) {
                            const input = (p.input ?? {}) as Partial<ProposalInput>
                            // Com achado, a prévia dele mostra a proposta com os números do agente (PD-058); sem achado (Clínica
                            // Aurora), o destino é Desempenho, e o botão diz isso em vez de prometer uma prévia.
                            const noAchado = !!input.destino?.startsWith("/intelligence/")
                            const registro = proposalOf(p.toolCallId)
                            // Uma entrega mais nova substitui a proposta que ficou sem resposta.
                            const substituida = p.state === "approval-requested" && mi < ultimaEntrega
                            return (
                              <Confirmation key={key} approval={p.approval} state={p.state} data-proposta={p.toolCallId} role="group" aria-labelledby={`proposta-${p.toolCallId}`} className="rounded-xl border-primary/30 bg-primary/5">
                                <ConfirmationTitle className="flex flex-col gap-1">
                                  <span id={`proposta-${p.toolCallId}`} className="font-heading text-[15px] font-semibold text-foreground">{input.acao}</span>
                                  <span className="text-sm">{input.detalhe}</span>
                                  <span className="text-sm text-muted-foreground">{input.impacto}</span>
                                  {p.state === "approval-requested" && (
                                    <span className="text-xs text-muted-foreground">
                                      {substituida ? "Substituída pela proposta da entrega mais nova." : noAchado ? "Nada muda nas plataformas. Na prévia você ajusta o valor e registra a decisão." : "Nada muda nas plataformas. Em Desempenho você ajusta o orçamento de cada uma."}
                                    </span>
                                  )}
                                </ConfirmationTitle>
                                {!substituida && (
                                  <ConfirmationRequest>
                                    <ConfirmationActions className="justify-start self-start">
                                      <ConfirmationAction onClick={() => responderProposta(m.id, p.toolCallId, true)}>{noAchado ? "Levar para a prévia" : (input.rotulo ?? "Abrir Desempenho")}</ConfirmationAction>
                                      <ConfirmationAction variant="outline" onClick={() => responderProposta(m.id, p.toolCallId, false)}>
                                        Recusar
                                      </ConfirmationAction>
                                    </ConfirmationActions>
                                  </ConfirmationRequest>
                                )}
                                <ConfirmationAccepted>
                                  {/* Registrada no achado, a prévia não abre de novo: o link leva ao histórico (PD-062). */}
                                  <span className="text-sm">
                                    {registro ? "Decisão registrada no histórico do achado. " : noAchado ? "Levada para a prévia do achado. " : "Você abriu Desempenho para ajustar. Nada mudou nas plataformas. "}
                                    {input.destino && (
                                      <Link to={input.destino} state={noAchado && !registro ? { previa: previaDe(input, p.toolCallId) } : undefined} className={LINK}>
                                        {registro ? "Ver no achado" : noAchado ? "Abrir a prévia" : (input.rotulo ?? "Abrir Desempenho")}
                                      </Link>
                                    )}
                                  </span>
                                </ConfirmationAccepted>
                                <ConfirmationRejected>
                                  <span className="text-sm text-muted-foreground">Você recusou. Nada mudou.</span>
                                  {input.alternativa && (
                                    <span className="text-sm">
                                      {input.alternativa.texto}{" "}
                                      <Link to={input.alternativa.destino} state={input.alternativa.destino.startsWith("/intelligence/") ? { previa: true } : undefined} className={LINK}>
                                        {input.alternativa.rotulo}
                                      </Link>
                                    </span>
                                  )}
                                </ConfirmationRejected>
                              </Confirmation>
                            )
                          }
                          if (isConsulta(p)) {
                            if (p !== consultadas[0]) return null
                            return pendente ? (
                              <p key={key} className="text-xs">
                                <Shimmer as="span" duration={1.5}>{`Consultando ${emFrase(nomeDe(pendente))}…`}</Shimmer>
                              </p>
                            ) : (
                              <Task key={key} defaultOpen={false}>
                                <TaskTrigger title={`Consultou ${consultas(consultadas.map(nomeDe))}`} className="w-full text-left" />
                                <TaskContent>
                                  {consultadas.map((t) => (
                                    <TaskItem key={t.toolCallId} className="flex flex-col gap-1">
                                      <span className="text-xs font-medium text-foreground">{nomeDe(t)}</span>
                                      {/* Status só na exceção: a consulta que falhou diz o que houve; a que deu certo mostra o que trouxe. */}
                                      {t.state === "output-error" ? <span className="text-xs text-destructive">{t.errorText}</span> : <ToolResult output={t.output} />}
                                    </TaskItem>
                                  ))}
                                </TaskContent>
                              </Task>
                            )
                          }
                          return null
                        })}

                        {m.role === "assistant" && m.parts.some((p) => p.type === "source-url") && (
                          <Sources>
                            <SourcesTrigger count={m.parts.filter((p) => p.type === "source-url").length} className="text-xs text-muted-foreground" />
                            <SourcesContent>
                              {m.parts.map((p) =>
                                p.type === "source-url" ? (
                                  <Source key={p.sourceId} href={p.url} title={p.title} target="_self" onClick={(e) => (e.preventDefault(), navigate(p.url))} className="text-xs">
                                    {p.title}
                                  </Source>
                                ) : null
                              )}
                            </SourcesContent>
                          </Sources>
                        )}
                        {m.metadata?.parada && <p className="text-xs text-muted-foreground">Você parou a resposta.{custoDe(m) ? "" : " Nada foi cobrado."}</p>}
                      </MessageContent>

                      {m.role === "assistant" && !(busy && m.id === lastAssistant?.id) && temConteudo(m) && (
                        <MessageActions>
                          <MessageAction tooltip="Copiar" label="Copiar resposta" onClick={() => navigator.clipboard?.writeText(textOf(m))}>
                            <Copy className="size-3.5" />
                          </MessageAction>
                          {avaliavel(m) && <AnswerFeedback value={existing?.feedback?.[m.id]} onChange={(f) => setFeedback(threadId, m.id, f)} label="Avaliar este resultado" />}
                          {m.id === ultimaEntregaId && !busy && (
                            <Button variant="outline" size="xs" onClick={() => gerarAgora("Gerar de novo", "botao")} disabled={saldo.total < custo} className="ml-1 tabular-nums">
                              <RefreshCcw data-icon="inline-start" />
                              Gerar de novo · {creditos(custo)}
                            </Button>
                          )}
                        </MessageActions>
                      )}
                    </Message>
                  )
                })}

                {status === "submitted" && <Shimmer className="text-sm">Lendo o contexto da empresa…</Shimmer>}
                {!sm && sugestoesEl}
              </ConversationContent>
              <ConversationScrollButton aria-label="Ir para o fim da conversa" />
            </Conversation>
          )}

          <div className="mx-auto flex w-full max-w-3xl shrink-0 flex-col gap-3 px-4 pb-4">
            {sm && sugestoesEl}
            {/* Saldo baixo, insuficiente para uma entrega ou esgotado (PD-057): a nota fica acima do campo. As perguntas do
                agente não gastam, então o campo segue aberto; é a entrega que não sai sem saldo. */}
            <CreditsNote compact falta={{ custo, oque: "Cada entrega" }} />
            <p ref={statusRef} role="status" tabIndex={-1} className="sr-only">
              {frase}
            </p>
            <PromptInput onSubmit={({ text }) => send(text)} className="rounded-xl bg-background">
              <PromptInputBody>
                <PromptInputTextarea ref={campoRef} placeholder={locked ? `Disponível a partir do plano ${agent.minPlan}` : hasDelivery ? "Pergunte sobre a entrega…" : `Peça ao ${agent.name.charAt(0).toLowerCase()}${agent.name.slice(1)}…`} disabled={locked} autoFocus={focarCampo && !locked} aria-label={`Mensagem para ${agent.name}`} />
              </PromptInputBody>
              <PromptInputFooter>
                <PromptInputTools>
                  <span className="px-2 text-xs text-muted-foreground tabular-nums">
                    {falta ? "Sem loja conectada, este agente não entrega nem cobra." : hasDelivery ? `Cada resposta com dado custa ${creditos(CUSTO_RESPOSTA)} e não refaz a entrega.` : `Pedir não gasta. A entrega custa ${creditos(custo)}.`} Saldo: {saldo.total}.
                  </span>
                </PromptInputTools>
                <PromptInputSubmit status={status} disabled={locked} onClick={busy ? (e) => (e.preventDefault(), stop()) : undefined} aria-label={busy ? "Parar" : "Enviar"} />
              </PromptInputFooter>
            </PromptInput>
          </div>
        </section>

        <aside aria-label="Sobre o agente" className="hidden min-h-0 flex-col gap-6 overflow-y-auto rounded-2xl border bg-card p-5 xl:flex">
          <AgentAbout agent={agent} headingLevel={2} compact heading="Como trabalha" />
          {others.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-medium text-muted-foreground">Conversas com este agente</h3>
              <ul className="-mx-2 flex flex-col">
                {others.map((t) => (
                  <li key={t.id}>
                    <Link to={`/agents/${agent.id}?conversa=${t.id}`} className="flex flex-col rounded-lg px-2 py-1.5 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="truncate">{t.title}</span>
                      {/* Relógio do protótipo parado em 21 set: conversa da sessão é "agora", como no hub. */}
                      <span className="text-xs text-muted-foreground">
                        {t.when ?? "agora"}
                        {t.saved ? " · salva" : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
