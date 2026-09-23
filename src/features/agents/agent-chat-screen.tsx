import { useChat } from "@ai-sdk/react"
import { lastAssistantMessageIsCompleteWithApprovalResponses } from "ai"
import { ChevronRight, Copy, CopyPlus, Lock, MessageSquarePlus, RefreshCcw, Star } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router"

import { Confirmation, ConfirmationAccepted, ConfirmationAction, ConfirmationActions, ConfirmationRejected, ConfirmationRequest, ConfirmationTitle } from "@/components/ai-elements/confirmation"
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageAction, MessageActions, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import { PromptInput, PromptInputBody, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, PromptInputTools } from "@/components/ai-elements/prompt-input"
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Tool, ToolContent, ToolHeader, ToolOutput } from "@/components/ai-elements/tool"
import { useAgents } from "@/app/use-agents"
import { useCredits } from "@/app/use-credits"
import { CreditsNote } from "@/components/domain/credits-note"
import { ToolResult } from "@/components/domain/tool-result"
import { useTriage } from "@/app/use-triage"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { planLocked } from "@/features/agents/agent-access"
import { AgentAbout } from "@/features/agents/components/agent-about"
import { AgentIcon } from "@/features/agents/components/agent-icon"
import { Deliverable } from "@/features/agents/components/deliverable"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import { MockAgentTransport } from "@/features/agents/runtime/transport"
import type { AgentUIMessage, PinnedContext } from "@/features/agents/runtime/types"
import type { RedistributionModel } from "@/lib/adjust-impact"
import { reportLink } from "@/lib/report-link"
import { cn } from "@/lib/utils"
import { findAgent, type Agent, type RunOutput } from "@/mocks/agents"
import { products } from "@/mocks/commerce"
import { activeCompany } from "@/mocks/companies"
import { CUSTO_AGENTE, creditos } from "@/mocks/credits"
import { PLANO } from "@/mocks/team"
import { findItem } from "@/mocks/intelligence"
import { assets } from "@/mocks/misc"
import { campaigns } from "@/mocks/performance"

type Part = AgentUIMessage["parts"][number]
type ToolPart = Extract<Part, { toolCallId: string }>

const isTool = (p: Part): p is ToolPart => p.type.startsWith("tool-")
const textOf = (m: AgentUIMessage) => m.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").trim()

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
  const { agentId } = useParams()
  const [params] = useSearchParams()
  return <AgentChat key={`${agentId}-${params.get("conversa") ?? params.toString()}`} />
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
  const { addRecord } = useTriage()
  const { header } = useAskContext()

  const [threadId] = useState(() => params.get("conversa") ?? `t-${Date.now().toString(36)}`)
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

  const [transport] = useState(() => new MockAgentTransport({ agent: agent!, pinned, period: header.period, balance: saldo.total }))
  useEffect(() => {
    transport.update({ balance: saldo.total, period: header.period })
  }, [transport, saldo.total, header.period])
  const debited = useRef(new Set((existing?.messages ?? []).filter((m) => m.metadata?.credits).map((m) => m.id)))

  const { messages, sendMessage, status, stop, addToolApprovalResponse, regenerate } = useChat<AgentUIMessage>({
    id: threadId,
    messages: existing?.messages ?? [],
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    onFinish: ({ message }) => {
      const c = message.metadata?.credits
      if (agent && c && !debited.current.has(message.id)) {
        debited.current.add(message.id)
        // O histórico de Créditos de IA mostra agente e entidade, como as execuções do seed ("Analista de funil · Vestido Midi Linho").
        const entrega = message.parts.find((p) => p.type === "data-deliverable")
        const entidade = entrega?.type === "data-deliverable" ? entrega.data.output.entity : undefined
        gastarRef.current({ feature: "agentes", amount: c, title: `${agent.name}${entidade ? ` · ${entidade}` : ""}` })
      }
    },
  })

  const [saved, setSaved] = useState(!!existing?.saved)
  const sigOf = (list: AgentUIMessage[], isSaved: boolean) => `${list.length}:${isSaved}:${list[list.length - 1]?.parts.length ?? 0}`
  // Abrir uma conversa salva não a regrava (senão ela pularia para o topo das recentes sem ninguém falar).
  const signature = useRef(existing ? sigOf(existing.messages, !!existing.saved) : "")
  useEffect(() => {
    if (!agent || status !== "ready" || messages.length === 0) return
    const sig = sigOf(messages, saved)
    if (sig === signature.current) return
    signature.current = sig
    const first = messages.find((m) => m.role === "user")
    saveThread({
      id: threadId,
      agentId: agent.id,
      title: existing?.title ?? (first ? textOf(first).slice(0, 80) : agent.name),
      query,
      updatedAt: new Date().toISOString(),
      messages,
      credits: messages.reduce((a, m) => a + (m.metadata?.credits ?? 0), 0),
      saved,
      feedback: existing?.feedback,
    })
  }, [status, messages, saved, agent, threadId, query, existing, saveThread])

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
  const custo = CUSTO_AGENTE[agent.id]
  const busy = status === "submitted" || status === "streaming"
  const send = (text: string) => {
    if (!text.trim() || busy || locked) return
    sendMessage({ text })
  }
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")
  const fav = favorites.includes(agent.id)
  const others = threads.filter((t) => t.agentId === agent.id && t.id !== threadId).slice(0, 5)
  const hasDelivery = messages.some((m) => m.parts.some((p) => p.type === "data-deliverable"))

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
      <header className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
            <Link to="/agents" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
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
                {agent.category} · {creditos(custo)} por entrega
              </span>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={() => toggleFavorite(agent.id)} aria-pressed={fav} aria-label={fav ? "Tirar dos favoritos" : "Favoritar agente"}>
              <Star className={cn(fav && "fill-current text-primary")} />
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasDelivery && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const id = duplicateThread(threadId)
                if (id) navigate(`/agents/${agent.id}?conversa=${id}`)
              }}
            >
              <CopyPlus data-icon="inline-start" />
              Duplicar
            </Button>
          )}
          <Button variant="outline" size="sm" nativeButton={false} render={<Link to={`/agents/${agent.id}`} />}>
            <MessageSquarePlus data-icon="inline-start" />
            Nova conversa
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Conversa" className="flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-card">
          {ctxChips.length > 0 && (
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b px-4 py-2">
              <span className="text-[11px] text-muted-foreground">Contexto fixado</span>
              {ctxChips.map((c) => (
                <span key={c} className="rounded-md border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground">
                  {c}
                </span>
              ))}
            </div>
          )}

          <Conversation className="min-h-0">
            <ConversationContent className="@container mx-auto w-full max-w-3xl gap-6 px-4 py-6">
              {messages.length === 0 && (
                <div className="flex flex-col gap-6 py-2">
                  <div className="xl:hidden">
                    <AgentAbout agent={agent} compact />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {locked
                      ? `Este agente faz parte do plano ${agent.minPlan}, e a conta está no ${PLANO.nome}.`
                      : pinned.achado
                        ? `Aberto a partir do achado "${pinned.achado.title}".`
                        : `Diga o que precisa; se faltar algo, eu pergunto. Leio sozinho: ${agent.contexto}.`}
                  </p>
                </div>
              )}

              {messages.map((m) => (
                <Message key={m.id} from={m.role}>
                  <MessageContent className={cn(m.role === "assistant" && "w-full max-w-full")}>
                    {m.parts.map((p, i) => {
                      const key = `${m.id}-${i}`
                      if (p.type === "text") return m.role === "user" ? <p key={key}>{p.text}</p> : <MessageResponse key={key}>{p.text}</MessageResponse>
                      if (p.type === "reasoning")
                        return (
                          <Reasoning key={key} isStreaming={busy && m.id === lastAssistant?.id && i === m.parts.length - 1} defaultOpen={false}>
                            <ReasoningTrigger />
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
                      if (p.type === "data-notice")
                        return (
                          <p key={key} className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border px-3 py-2 text-sm", p.data.tone === "warn" ? "border-amber-300/70 bg-amber-50" : "bg-brand-cloud/60")}>
                            {p.data.tone === "warn" && <Lock aria-hidden className="size-3.5 text-amber-700" />}
                            {p.data.text}
                            {p.data.to && (
                              <Link to={p.data.to} state={p.data.to.startsWith("/intelligence/") ? { previa: true } : undefined} className="font-medium text-primary underline-offset-2 hover:underline">
                                {p.data.toLabel}
                              </Link>
                            )}
                          </p>
                        )
                      if (p.type === "tool-propor-redistribuicao") {
                        const input = (p.input ?? {}) as { acao?: string; detalhe?: string; impacto?: string; destino?: string; rotulo?: string; agente?: string; modelo?: RedistributionModel }
                        // A prévia do achado mostra a proposta do agente, com os números dele (PD-058); fora de um achado não há prévia.
                        const previa = input.destino?.startsWith("/intelligence/") ? (input.modelo ? { ...input.modelo, agente: input.agente ?? agent.name } : true) : undefined
                        return (
                          <Confirmation key={key} approval={p.approval} state={p.state} className="rounded-xl border-primary/30 bg-primary/5">
                            <ConfirmationTitle className="flex flex-col gap-1">
                              <span className="font-heading text-[15px] font-semibold text-foreground">{input.acao}</span>
                              <span className="text-sm">{input.detalhe}</span>
                              <span className="text-sm text-muted-foreground">{input.impacto}</span>
                              <span className="text-xs text-muted-foreground">Nada muda nas plataformas. Na prévia você ajusta o valor e registra a decisão.</span>
                            </ConfirmationTitle>
                            <ConfirmationRequest>
                              <ConfirmationActions className="justify-start">
                                <ConfirmationAction onClick={() => addToolApprovalResponse({ id: p.approval!.id, approved: true })}>Levar para a prévia</ConfirmationAction>
                                <ConfirmationAction variant="outline" onClick={() => addToolApprovalResponse({ id: p.approval!.id, approved: false })}>
                                  Recusar
                                </ConfirmationAction>
                              </ConfirmationActions>
                            </ConfirmationRequest>
                            <ConfirmationAccepted>
                              <span className="text-sm">
                                Você aprovou revisar.{" "}
                                {input.destino && (
                                  <Link to={input.destino} state={previa ? { previa } : undefined} className="font-medium text-primary underline-offset-2 hover:underline">
                                    {input.rotulo ?? "Revisar na prévia"}
                                  </Link>
                                )}
                              </span>
                            </ConfirmationAccepted>
                            <ConfirmationRejected>
                              <span className="text-sm text-muted-foreground">Você recusou. Nada mudou.</span>
                            </ConfirmationRejected>
                          </Confirmation>
                        )
                      }
                      if (isTool(p))
                        return (
                          <Tool key={key} className="mb-0 rounded-xl">
                            <ToolHeader type={p.type as `tool-${string}`} state={p.state} title={(p as { title?: string }).title} />
                            <ToolContent className="border-t px-4 py-3">
                              <ToolOutput output={<ToolResult output={p.output} />} errorText={p.errorText} className="p-0" />
                            </ToolContent>
                          </Tool>
                        )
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
                  </MessageContent>

                  {m.role === "assistant" && !(busy && m.id === lastAssistant?.id) && (
                    <MessageActions>
                      <MessageAction tooltip="Copiar" label="Copiar resposta" onClick={() => navigator.clipboard?.writeText(textOf(m))}>
                        <Copy className="size-3.5" />
                      </MessageAction>
                      <AnswerFeedback value={existing?.feedback?.[m.id]} onChange={(f) => setFeedback(threadId, m.id, f)} label="Avaliar este resultado" />
                      {m.id === lastAssistant?.id && (
                        <MessageAction tooltip="Refazer" label="Refazer resposta" onClick={() => regenerate()}>
                          <RefreshCcw className="size-3.5" />
                        </MessageAction>
                      )}
                    </MessageActions>
                  )}
                </Message>
              ))}

              {status === "submitted" && <Shimmer className="text-sm">Lendo o contexto da empresa…</Shimmer>}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          <div className="mx-auto flex w-full max-w-3xl shrink-0 flex-col gap-3 px-4 pb-4">
            {!busy && !locked && (
              <Suggestions aria-label="Sugestões">
                {(lastAssistant?.parts.findLast((p) => p.type === "data-suggestions")?.data.items ?? (messages.length === 0 ? agent.starters : [])).map((s) => (
                  <Suggestion key={s} suggestion={s} onClick={send} />
                ))}
              </Suggestions>
            )}
            {/* Saldo baixo, insuficiente para uma entrega ou esgotado (PD-057): a nota fica acima do campo. As perguntas do
                agente não gastam, então o campo segue aberto; é a entrega que não sai sem saldo. */}
            <CreditsNote compact falta={{ custo, oque: "Cada entrega" }} />
            <PromptInput onSubmit={({ text }) => send(text)} className="rounded-xl bg-background">
              <PromptInputBody>
                <PromptInputTextarea placeholder={locked ? `Disponível a partir do plano ${agent.minPlan}` : `Peça ao ${agent.name.toLowerCase()}…`} disabled={locked} aria-label={`Mensagem para ${agent.name}`} />
              </PromptInputBody>
              <PromptInputFooter>
                <PromptInputTools>
                  <span className="px-2 text-[11px] text-muted-foreground tabular-nums">
                    Cada entrega custa {creditos(custo)}. Saldo: {saldo.total}.
                  </span>
                </PromptInputTools>
                <PromptInputSubmit status={status} disabled={locked} onClick={busy ? (e) => (e.preventDefault(), stop()) : undefined} aria-label={busy ? "Parar" : "Enviar"} />
              </PromptInputFooter>
            </PromptInput>
          </div>
        </section>

        <aside aria-label="Sobre o agente" className="hidden min-h-0 flex-col gap-6 overflow-y-auto rounded-2xl border bg-card p-5 xl:flex">
          <AgentAbout agent={agent} headingLevel={2} compact />
          {others.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-medium text-muted-foreground">Conversas com este agente</h3>
              <ul className="-mx-2 flex flex-col">
                {others.map((t) => (
                  <li key={t.id}>
                    <Link to={`/agents/${agent.id}?conversa=${t.id}`} className="flex flex-col rounded-lg px-2 py-1.5 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="truncate">{t.title}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {t.when ?? new Date(t.updatedAt).toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(".", "")}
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
