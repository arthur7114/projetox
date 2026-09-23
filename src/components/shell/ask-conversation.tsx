import { useChat, type Chat } from "@ai-sdk/react"
import { Copy, ThumbsDown, ThumbsUp } from "lucide-react"
import { useEffect } from "react"
import { useNavigate } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageAction, MessageActions, MessageContent } from "@/components/ai-elements/message"
import { PromptInput, PromptInputBody, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, PromptInputTools } from "@/components/ai-elements/prompt-input"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task"
import { ToolResult } from "@/components/domain/tool-result"
import { AnswerBlocks, ContextChips } from "@/components/shell/ask-answer"
import { sameContext, useAskContext, type AskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import type { CopilotUIMessage } from "@/features/ask-ai/runtime/types"
import { uid } from "@/lib/scripted-stream"
import { cn } from "@/lib/utils"
import { statusStepsFor, suggestionsFor, type Answer } from "@/mocks/ask"

type Part = CopilotUIMessage["parts"][number]
type ToolPart = Extract<Part, { toolCallId: string }>
const isTool = (p: Part): p is ToolPart => p.type.startsWith("tool-")
const titleOf = (p: ToolPart) => (p as { title?: string }).title ?? p.type.replace(/^tool-/, "")
const stamp = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
const describe = (c: AskScreenContext) => [c.scope, ...(c.details ?? []).slice(0, 1)].join(" · ")

/** A resposta em texto corrido, para copiar: as camadas de evidência e as fontes. */
const answerText = (a: Answer) =>
  [a.note, a.evidence.dado && `Dado: ${a.evidence.dado}`, a.evidence.interpretacao && `Interpretação: ${a.evidence.interpretacao}`, a.evidence.hipotese && `Hipótese: ${a.evidence.hipotese}`, a.evidence.recomendacao && `Recomendação: ${a.evidence.recomendacao}`, `Fontes: ${a.sources}`]
    .filter(Boolean)
    .join("\n")

export type AskConversationProps = {
  chat: Chat<CopilotUIMessage>
  company: string
  period: string
  onSend: (text: string) => void
  /** Grava a conversa quando a tela muda as mensagens sem o modelo (turno de "Contexto atualizado"). */
  onPersist: (messages: CopilotUIMessage[]) => void
  onNewConversation: () => void
  feedback?: Record<string, "util" | "nao-util">
  onFeedback?: (messageId: string, v: "util" | "nao-util") => void
  /** No expandido, abrir uma entidade citada fecha a conversa (a tela atrás não aparece). */
  onNavigate?: () => void
  wide?: boolean
  autoFocus?: boolean
}

// 05 Perguntar à IA sobre AI Elements (screen-contracts.md › 05 · PD-012 · ADR-001). O contrato segue igual:
// contexto fixado na abertura, [Atualizar contexto] deixa rastro, status operacional (as consultas) em vez
// de raciocínio, resposta no padrão de evidência, fontes com o lugar de conferir, "não sei" honesto.
export function AskConversation({ chat, company, period, onSend, onPersist, onNewConversation, feedback, onFeedback, onNavigate, wide = false, autoFocus = false }: AskConversationProps) {
  const { messages, status, stop, setMessages } = useChat<CopilotUIMessage>({ chat })
  const { screen, pinned, repin } = useAskContext()
  const navigate = useNavigate()
  const ctx = pinned ?? screen
  const stale = !sameContext(pinned, screen)
  const busy = status === "submitted" || status === "streaming"

  // Abrir o painel leva o foco ao campo (PD-025); ele volta ao campo quando a resposta chega, senão quem
  // clicou numa sugestão fica no body (a sugestão some).
  useEffect(() => {
    if (autoFocus) document.getElementById("ask-composer")?.focus()
  }, [autoFocus])
  useEffect(() => {
    if (status === "ready" && document.activeElement === document.body) document.getElementById("ask-composer")?.focus()
  }, [status])

  const updateContext = () => {
    // Sem este turno, as respostas antigas ficariam sob chips de outra tela — o passado mudaria de assunto.
    if (messages.length > 0 && pinned) {
      const next: CopilotUIMessage[] = [
        ...messages,
        { id: uid("s"), role: "system", parts: [{ type: "text", text: `Contexto atualizado: ${describe(pinned)} → ${describe(screen)}. As respostas acima seguem valendo para o contexto anterior.` }], metadata: { at: stamp() } },
      ]
      setMessages(next)
      onPersist(next)
    }
    repin()
  }

  const tail = messages[messages.length - 1]
  const streamingAnswer = busy && tail?.role === "assistant" ? tail : undefined
  const steps = statusStepsFor(ctx)
  const consultasFeitas = streamingAnswer ? streamingAnswer.parts.filter((p) => isTool(p) && p.state === "output-available").length : 0
  const statusLabel = busy && !streamingAnswer?.parts.some((p) => p.type === "data-answer") ? steps[Math.min(consultasFeitas, steps.length - 1)] : null
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")
  const followUps = !busy ? (lastAssistant?.parts.findLast((p) => p.type === "data-suggestions")?.data.items ?? []) : []

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2 border-b px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Contexto fixado</span>
          {messages.length > 0 && (
            <button type="button" className="rounded-sm text-[11px] text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring" onClick={onNewConversation}>
              nova conversa
            </button>
          )}
        </div>
        <ContextChips ctx={ctx} company={company} period={period} />
        {stale && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/60 px-2.5 py-2 text-xs" data-slot="stale-banner">
            <span className="text-muted-foreground">
              Tela atual: <span className="text-foreground">{describe(screen)}</span>
            </span>
            <span className="flex gap-1">
              <Button size="xs" variant="outline" onClick={updateContext}>
                Atualizar contexto
              </Button>
              <Button size="xs" variant="ghost" onClick={onNewConversation}>
                Nova conversa
              </Button>
            </span>
          </div>
        )}
      </div>

      {/* A conversa é uma região viva: sem isso a resposta nunca é anunciada a quem usa leitor de tela. */}
      <Conversation className="min-h-0" aria-live="polite" aria-label="Conversa">
        <ConversationContent className={cn("gap-5 px-4 py-4", wide && "mx-auto w-full max-w-3xl")}>
          {messages.length === 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Sugestões</span>
              <div className="flex flex-wrap gap-1.5">
                {suggestionsFor(ctx).map((s) => (
                  <Suggestion key={s} suggestion={s} onClick={onSend} className="h-auto min-h-7 px-3 py-1 text-left whitespace-normal" />
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => {
            if (m.role === "system")
              return (
                <p key={m.id} className="rounded-md bg-muted/60 px-2.5 py-1.5 text-xs text-muted-foreground">
                  {m.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ")}
                </p>
              )
            if (m.role === "user")
              return (
                <Message key={m.id} from="user">
                  <MessageContent>
                    <p>{m.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ")}</p>
                  </MessageContent>
                </Message>
              )
            const tools = m.parts.filter(isTool)
            const answer = m.parts.find((p) => p.type === "data-answer")?.data
            const sources = m.parts.filter((p) => p.type === "source-url")
            const vote = feedback?.[m.id]
            const done = !(busy && m.id === tail?.id)
            return (
              <Message key={m.id} from="assistant" className="max-w-full">
                <MessageContent className="w-full gap-3">
                  {/* Durante a resposta o status é a linha "Consultando…"; terminada, fica o registro do que foi lido. */}
                  {done && tools.length > 0 && (
                    <Task defaultOpen={false}>
                      <TaskTrigger title={`Consultou ${tools.map(titleOf).join(" · ")}`} className="text-xs" />
                      <TaskContent>
                        {tools.map((p) => (
                          <TaskItem key={p.toolCallId} className="flex flex-col gap-1">
                            <span className="text-xs font-medium text-foreground">{titleOf(p)}</span>
                            <ToolResult output={p.output} />
                          </TaskItem>
                        ))}
                      </TaskContent>
                    </Task>
                  )}
                  {answer && <AnswerBlocks a={answer} onNavigate={onNavigate} showSources={false} />}
                  {sources.length > 0 && (
                    <Sources>
                      <SourcesTrigger count={sources.length} className="text-xs text-muted-foreground" />
                      <SourcesContent>
                        {sources.map((s) => (
                          <Source
                            key={s.sourceId}
                            href={s.url}
                            target="_self"
                            className="text-xs underline-offset-2 hover:underline"
                            onClick={(e) => {
                              e.preventDefault()
                              navigate(s.url)
                              onNavigate?.()
                            }}
                          >
                            {s.title} · conferir
                          </Source>
                        ))}
                      </SourcesContent>
                    </Sources>
                  )}
                </MessageContent>
                {done && answer && (
                  <MessageActions>
                    <MessageAction tooltip="Copiar" label="Copiar resposta" onClick={() => navigator.clipboard?.writeText(answerText(answer))}>
                      <Copy className="size-3.5" />
                    </MessageAction>
                    {onFeedback && (
                      <>
                        <MessageAction tooltip="Útil" label="Resposta útil" aria-pressed={vote === "util"} onClick={() => onFeedback(m.id, "util")}>
                          <ThumbsUp className={cn("size-3.5", vote === "util" && "fill-current")} />
                        </MessageAction>
                        <MessageAction tooltip="Não útil" label="Resposta não útil" aria-pressed={vote === "nao-util"} onClick={() => onFeedback(m.id, "nao-util")}>
                          <ThumbsDown className={cn("size-3.5", vote === "nao-util" && "fill-current")} />
                        </MessageAction>
                      </>
                    )}
                  </MessageActions>
                )}
              </Message>
            )
          })}

          {statusLabel && (
            <p role="status" data-slot="status" className="text-xs">
              <Shimmer as="span" duration={1.5}>
                {statusLabel}
              </Shimmer>
            </p>
          )}
        </ConversationContent>
        <ConversationScrollButton aria-label="Ir para o fim da conversa" />
      </Conversation>

      <div className={cn("flex shrink-0 flex-col gap-2 border-t px-4 py-3", wide && "mx-auto w-full max-w-3xl border-t-0")}>
        {followUps.length > 0 && (
          <Suggestions aria-label="Próximas perguntas">
            {followUps.map((s) => (
              <Suggestion key={s} suggestion={s} onClick={onSend} size="xs" />
            ))}
          </Suggestions>
        )}
        <PromptInput onSubmit={({ text }) => onSend(text)} className="rounded-xl bg-background">
          <PromptInputBody>
            <PromptInputTextarea
              id="ask-composer"
              aria-label="Pergunte sobre os dados desta tela"
              placeholder={`Pergunte sobre ${ctx.details?.[0]?.replace(/^\w+: /, "") ?? ctx.scope}…`}
              className="min-h-10 text-sm"
            />
          </PromptInputBody>
          <PromptInputFooter className="py-1">
            <PromptInputTools>
              <span className="px-2 text-[11px] text-muted-foreground">Enter envia · Shift+Enter quebra a linha</span>
            </PromptInputTools>
            <PromptInputSubmit status={status} onClick={busy ? (e) => (e.preventDefault(), stop()) : undefined} aria-label={busy ? "Parar" : "Enviar"} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  )
}
