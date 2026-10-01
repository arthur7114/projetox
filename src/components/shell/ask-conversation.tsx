import { useChat, type Chat } from "@ai-sdk/react"
import { ArrowUp, Copy } from "lucide-react"
import { useEffect, type ReactNode } from "react"
import { useNavigate } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageAction, MessageContent } from "@/components/ai-elements/message"
import { PromptInput, PromptInputBody, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, PromptInputTools } from "@/components/ai-elements/prompt-input"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task"
import { useCredits } from "@/app/use-credits"
import { CreditsNote } from "@/components/domain/credits-note"
import { ToolResult } from "@/components/domain/tool-result"
import { AnswerBlocks, ContextChips } from "@/components/shell/ask-answer"
import { sameContext, useAskContext, type AskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import type { CopilotUIMessage } from "@/features/ask-ai/runtime/types"
import { uid } from "@/lib/scripted-stream"
import { cn } from "@/lib/utils"
import { statusStepsFor, suggestionsFor, type Answer, type Feedback } from "@/mocks/ask"
import { CUSTO_RESPOSTA } from "@/mocks/credits"

type Part = CopilotUIMessage["parts"][number]
type ToolPart = Extract<Part, { toolCallId: string }>
const isTool = (p: Part): p is ToolPart => p.type.startsWith("tool-")
/** A sugestão aparece com inicial maiúscula (PD-046: ação em caixa inicial); o texto enviado é o do seed. */
const inicial = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const titleOf = (p: ToolPart) => (p as { title?: string }).title ?? p.type.replace(/^tool-/, "")
const stamp = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
const describe = (c: AskScreenContext) => [c.scope, ...(c.details ?? []).slice(0, 1)].join(" · ")
/** Lista em prosa (PD-046): "Meta Ads, comparação de períodos e metas". */
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })
const emFrase = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) && !/Ads|GA4|Shopify/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)

/** De quem a tela fala, para o placeholder: a entidade ou a visão; senão, o nome da tela (revisão · 2026-09-23). */
const assunto = (ctx: AskScreenContext) => ctx.details?.[0]?.match(/^(?:Visão|Campanha|Produto|Achado|Formação|Playbook): (.+)$/u)?.[1] ?? ctx.scope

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
  /** Grava a conversa quando a tela muda as mensagens sem o modelo (turno de contexto, avaliação). */
  onPersist: (messages: CopilotUIMessage[]) => void
  onNewConversation: () => void
  /** No expandido, abrir uma entidade citada fecha a conversa (a tela atrás não aparece). */
  onNavigate?: () => void
  wide?: boolean
  autoFocus?: boolean
  /** Empresa real (fase 4 · PD-084): o saldo, a nota de créditos, as sugestões e o status vêm da API, não do seed. */
  real?: { semSaldo: boolean; nota: ReactNode; sugestoes: string[]; passos: string[] }
}

// 05 Perguntar à IA sobre AI Elements (screen-contracts.md › 05 · PD-012 · ADR-001). O contrato segue igual:
// contexto fixado na abertura, [Atualizar contexto] deixa rastro, status operacional (as consultas) em vez
// de raciocínio, resposta no padrão de evidência com "Para aprofundar" e avaliação (PD-056), "não sei" honesto.
export function AskConversation({ chat, company, period, onSend, onPersist, onNewConversation, onNavigate, wide = false, autoFocus = false, real }: AskConversationProps) {
  const { messages, status, stop, setMessages } = useChat<CopilotUIMessage>({ chat })
  const { screen, pinned, repin } = useAskContext()
  const navigate = useNavigate()
  const ctx = pinned ?? screen
  const stale = !sameContext(pinned, screen)
  const busy = status === "submitted" || status === "streaming"
  // A resposta com dado gasta um crédito (PD-057 · PD-064); sem saldo a pergunta não sai e a nota acima do campo leva à compra.
  const { podeGastar } = useCredits()
  const semSaldo = real ? real.semSaldo : !podeGastar(CUSTO_RESPOSTA)

  // Abrir o painel leva o foco ao campo (PD-025); ele volta ao campo quando a resposta chega, senão quem
  // clicou numa sugestão fica no body (a sugestão some).
  useEffect(() => {
    if (autoFocus) document.getElementById("ask-composer")?.focus()
  }, [autoFocus])
  useEffect(() => {
    if (status === "ready" && document.activeElement === document.body) document.getElementById("ask-composer")?.focus()
  }, [status])

  const trocarMensagens = (next: CopilotUIMessage[]) => {
    setMessages(next)
    onPersist(next)
  }
  const updateContext = () => {
    // Sem este turno, as respostas antigas ficariam sob chips de outra tela: o passado mudaria de assunto.
    if (messages.length > 0 && pinned) {
      trocarMensagens([...messages, { id: uid("s"), role: "system", parts: [{ type: "text", text: `Contexto trocado para ${describe(screen)}. As respostas acima são sobre ${describe(pinned)}.` }], metadata: { at: stamp() } }])
    }
    repin()
  }
  /** Útil / Não útil fica na própria mensagem: a conversa salva (PD-036) guarda a avaliação junto (Q44 A). */
  const avaliar = (id: string, feedback: Feedback | undefined) => trocarMensagens(messages.map((m) => (m.id === id ? { ...m, metadata: { ...m.metadata, feedback } } : m)))

  const tail = messages[messages.length - 1]
  const streamingAnswer = busy && tail?.role === "assistant" ? tail : undefined
  const steps = real?.passos ?? statusStepsFor(ctx)
  const consultasFeitas = streamingAnswer ? streamingAnswer.parts.filter((p) => isTool(p) && p.state === "output-available").length : 0
  const statusLabel = busy && !streamingAnswer?.parts.some((p) => p.type === "data-answer") ? steps[Math.min(consultasFeitas, steps.length - 1)] : null
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")
  const followUps = !busy ? (lastAssistant?.parts.findLast((p) => p.type === "data-suggestions")?.data.items ?? []) : []

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2 border-b px-4 py-3">
        <div className="flex min-h-6 items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Contexto</span>
          {messages.length > 0 && (
            <Button type="button" variant="ghost" size="xs" onClick={onNewConversation}>
              Nova conversa
            </Button>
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
      {/* O StickToBottom reserva a calha da barra de rolagem nas duas bordas; no painel ela fica só à direita, para
          "Sugestões" e as respostas alinharem com "Contexto" na borda esquerda. */}
      <Conversation className="min-h-0 [&>div]:[scrollbar-gutter:stable]!" aria-live="polite" aria-label="Conversa">
        <ConversationContent className={cn("gap-5 px-4 py-4", wide && "mx-auto w-full max-w-3xl")}>
          {messages.length === 0 && (
            // Sugestões iniciais em linhas, como na conversa do agente (PD-076): a pílula larga saía cortada no painel de 360px.
            <div role="group" aria-labelledby="ask-sugestoes" className="flex flex-col gap-1">
              <span id="ask-sugestoes" className="text-xs font-medium text-muted-foreground">
                Sugestões
              </span>
              <div className="-mx-2 flex flex-col">
                {(real?.sugestoes ?? suggestionsFor(ctx)).map((s) => (
                  <Suggestion key={s} suggestion={s} onClick={onSend} disabled={semSaldo} variant="ghost" className="h-auto min-h-9 w-full justify-start rounded-md px-2 py-1.5 text-left font-normal whitespace-normal">
                    {inicial(s)}
                  </Suggestion>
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
            // Parada no meio ("Parar"), a consulta que não voltou não entra no "Consultou".
            const tools = m.parts.filter(isTool).filter((p) => p.state === "output-available")
            const answer = m.parts.find((p) => p.type === "data-answer")?.data
            const sources = m.parts.filter((p) => p.type === "source-url")
            const done = !(busy && m.id === tail?.id)
            return (
              <Message key={m.id} from="assistant" className="max-w-full">
                <MessageContent className="w-full gap-3">
                  {/* Durante a resposta o status é a linha "Consultando…"; terminada, fica o registro do que foi lido. */}
                  {done && tools.length > 0 && (
                    <Task defaultOpen={false}>
                      <TaskTrigger title={`Consultou ${lista.format(tools.map((p) => emFrase(titleOf(p))))}`} className="w-full text-left" />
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
                  {answer && <AnswerBlocks a={answer} onNavigate={onNavigate} showRelated showSources={false} />}
                  {done && answer && (
                    // A avaliação fecha a resposta na linha das fontes: quieta, à direita, sem frase própria (PD-056).
                    <div className="flex items-start justify-between gap-2">
                      <Sources className="mb-0 min-w-0 text-xs">
                        <SourcesTrigger count={Math.max(1, sources.length)} className="pt-1 text-xs text-muted-foreground" />
                        <SourcesContent className="mt-2 gap-1">
                          <span className="text-[11px] text-muted-foreground">fontes: {answer.sources}</span>
                          {sources.map((s) => (
                            <Source
                              key={s.sourceId}
                              href={s.url}
                              target="_self"
                              className="text-xs font-medium underline-offset-2 hover:underline"
                              onClick={(e) => {
                                e.preventDefault()
                                navigate(s.url)
                                onNavigate?.()
                              }}
                            >
                              {s.title}
                            </Source>
                          ))}
                        </SourcesContent>
                      </Sources>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <MessageAction tooltip="Copiar" label="Copiar resposta" onClick={() => navigator.clipboard?.writeText(answerText(answer))}>
                          <Copy className="size-3.5" />
                        </MessageAction>
                        <AnswerFeedback value={m.metadata?.feedback} onChange={(f) => avaliar(m.id, f)} label="Avaliar esta resposta" />
                      </div>
                    </div>
                  )}
                </MessageContent>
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
              <Suggestion key={s} suggestion={s} onClick={onSend} disabled={semSaldo} size="xs" className="rounded-md px-2.5 font-normal">
                {inicial(s)}
              </Suggestion>
            ))}
          </Suggestions>
        )}
        {/* Saldo baixo ou esgotado (PD-057): uma nota só, acima do campo, em vez de uma a cada resposta. */}
        {real ? real.nota : <CreditsNote compact />}
        <PromptInput onSubmit={({ text }) => onSend(text)} className="rounded-xl bg-background shadow-xs">
          <PromptInputBody>
            <PromptInputTextarea id="ask-composer" aria-label="Pergunte sobre os dados desta tela" placeholder={`Pergunte sobre ${assunto(ctx)}…`} className="min-h-10 text-sm" />
          </PromptInputBody>
          <PromptInputFooter className="py-1">
            <PromptInputTools>
              <span className="px-1 text-[11px] text-muted-foreground">Enter envia; Shift+Enter quebra a linha</span>
            </PromptInputTools>
            <PromptInputSubmit status={status} disabled={semSaldo && !busy} onClick={busy ? (e) => (e.preventDefault(), stop()) : undefined} aria-label={busy ? "Parar" : "Enviar"} className="rounded-full">
              {busy ? undefined : <ArrowUp className="size-4" />}
            </PromptInputSubmit>
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  )
}
