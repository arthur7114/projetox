import { useChat, type Chat } from "@ai-sdk/react"
import type { FileUIPart } from "ai"
import { ArrowUp, ChevronDownIcon, Copy, ImageIcon, Paperclip, X } from "lucide-react"
import { nanoid } from "nanoid"
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react"
import { useNavigate } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageAction, MessageAttachment, MessageAttachments, MessageContent } from "@/components/ai-elements/message"
import {
  PromptInput,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task"
import { ToolResult } from "@/components/domain/tool-result"
import { AnswerBlocks, ContextChips } from "@/components/shell/ask-answer"
import { sameContext, useAskContext, type AskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import { MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM, useAnexo } from "@/lib/conta/anexos"
import { imagensDaMensagem, textoDaMensagem, type MensagemDaIa } from "@/lib/ia/mensagem"
import type { Answer, Feedback } from "@/lib/ia/resposta"
import { cn } from "@/lib/utils"

type Part = MensagemDaIa["parts"][number]
type ToolPart = Extract<Part, { toolCallId: string }>
const isTool = (p: Part): p is ToolPart => p.type.startsWith("tool-")
/** A sugestão aparece com inicial maiúscula (PD-046: ação em caixa inicial); o texto enviado é o mesmo. */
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

/**
 * O status operacional (contrato 05): o que a IA está fazendo agora, lido das consultas que chegam no stream. Antes da
 * primeira consulta, a leitura da pergunta (ou da imagem); depois da última, a resposta sendo montada.
 */
function statusDaResposta(resposta: MensagemDaIa | undefined, comImagem: boolean): string {
  const consultas = resposta?.parts.filter(isTool) ?? []
  const aberta = consultas.find((p) => p.state === "input-streaming" || p.state === "input-available")
  if (aberta) return `Consultando ${emFrase(titleOf(aberta))}…`
  if (consultas.length) return "Preparando a resposta…"
  return comImagem ? "Lendo a imagem…" : "Lendo a pergunta…"
}

const SEM_LEITURA_DE_IMAGEM = "O modelo que responde neste espaço não lê imagem."
const ERRO_NO_ENVIO = "Não foi possível enviar a imagem. Tente de novo."
/** O envio não sai (resposta em andamento, sem saldo): o campo guarda o texto e as imagens, sem aviso. */
const NAO_SAIU = new Error("nao_saiu")

/** Imagem anexada a uma pergunta (PD-089): a referência `anexo:<id>` vira a imagem buscada com a sessão. */
function ImagemAnexada({ parte }: { parte: FileUIPart }) {
  const { url, falhou } = useAnexo(parte.url)
  const nome = parte.filename || "Imagem anexada"
  if (!url)
    return (
      <div role="img" aria-label={falhou ? `${nome} indisponível` : nome} title={falhou ? "Imagem indisponível" : undefined} className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg bg-muted px-1 text-center text-[11px] leading-tight text-muted-foreground">
        <ImageIcon aria-hidden className="size-4" />
        {falhou && <span>Imagem indisponível</span>}
      </div>
    )
  return (
    <a href={url} target="_blank" rel="noreferrer" aria-label={`Abrir ${nome}`} className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <MessageAttachment data={{ ...parte, url }} className="size-20 border" />
    </a>
  )
}

/** As imagens escolhidas, antes de enviar: miniaturas com o botão de tirar sempre visível (toque e teclado). */
function Miniaturas({ desligadas }: { desligadas: boolean }) {
  const { files, remove } = usePromptInputAttachments()
  if (!files.length) return null
  return (
    <PromptInputHeader className="px-3 pt-3">
      <PromptInputAttachments className="gap-2 p-0" aria-label="Imagens anexadas">
        {(f) => (
          <div className="relative size-14 overflow-hidden rounded-md border bg-muted">
            <img src={f.url} alt={f.filename || "Imagem anexada"} className="size-full object-cover" />
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              disabled={desligadas}
              onClick={() => remove(f.id)}
              aria-label={`Tirar ${f.filename || "a imagem"}`}
              className="absolute top-0.5 right-0.5 size-5 rounded-full bg-background/90 shadow-xs"
            >
              <X className="size-3" />
            </Button>
          </div>
        )}
      </PromptInputAttachments>
    </PromptInputHeader>
  )
}

/** O clipe: escolhe imagens (até 4). Com um modelo que não lê imagem, fica desligado e diz por quê. */
function BotaoDeAnexar({ leImagem, desligado }: { leImagem: boolean; desligado: boolean }) {
  const { openFileDialog } = usePromptInputAttachments()
  const dica = leImagem ? `Anexar imagens (até ${MAXIMO_DE_ANEXOS}). Também dá para colar ou arrastar.` : SEM_LEITURA_DE_IMAGEM
  const inativo = !leImagem || desligado
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            // `aria-disabled` e não `disabled`: o botão desligado continua focável e mostra a dica.
            <PromptInputButton aria-label="Anexar imagem" aria-disabled={inativo || undefined} onClick={() => !inativo && openFileDialog()} className={cn(inativo && "cursor-not-allowed opacity-50")}>
              <Paperclip className="size-4" />
            </PromptInputButton>
          }
        />
        <TooltipContent>{dica}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

/**
 * Soltar a imagem em qualquer ponto da conversa, não só no campo (PD-089): o alvo maior é a área das mensagens, e sem
 * isso o navegador abria o arquivo no lugar do app. Vale só dentro do painel; o campo cuida do que cai nele mesmo.
 * Subindo as imagens, o que cair é ignorado (o envio limpa o campo ao terminar).
 */
function SoltarNaConversa({ alvo, desligado }: { alvo: RefObject<HTMLElement | null>; desligado: boolean }) {
  const { add } = usePromptInputAttachments()
  useEffect(() => {
    const el = alvo.current
    if (!el) return
    const comArquivo = (e: DragEvent) => e.dataTransfer?.types?.includes("Files") ?? false
    const sobre = (e: DragEvent) => {
      if (comArquivo(e)) e.preventDefault()
    }
    const soltar = (e: DragEvent) => {
      // O campo já tratou (ele cancela o padrão): não anexa duas vezes.
      if (!comArquivo(e) || e.defaultPrevented) return
      e.preventDefault()
      if (!desligado && e.dataTransfer?.files.length) add(e.dataTransfer.files)
    }
    el.addEventListener("dragover", sobre)
    el.addEventListener("drop", soltar)
    return () => {
      el.removeEventListener("dragover", sobre)
      el.removeEventListener("drop", soltar)
    }
  }, [alvo, add, desligado])
  return null
}

export type AskConversationProps = {
  chat: Chat<MensagemDaIa>
  company: string
  period: string
  /**
   * Envia a pergunta. Com imagens, resolve depois de enviá-las e rejeita com o texto do erro. `false`: não saiu (outro
   * envio em andamento, sem saldo, a conversa mudou); nos dois casos o campo guarda o texto e as imagens.
   */
  onSend: (texto: string, imagens?: FileUIPart[]) => Promise<boolean>
  /** As imagens da pergunta estão subindo: nada mais sai e a conversa não troca até terminar. */
  enviando: boolean
  /** Grava a conversa quando a tela muda as mensagens sem o modelo (turno de contexto, avaliação). */
  onPersist: (messages: MensagemDaIa[]) => void
  onNewConversation: () => void
  /** No expandido, abrir uma entidade citada fecha a conversa (a tela atrás não aparece). */
  onNavigate?: () => void
  wide?: boolean
  autoFocus?: boolean
  /** Sem saldo para a resposta ou sem a IA ligada: a pergunta não sai (PD-057 · PD-088). */
  bloqueado: boolean
  /** Acima do campo: o aviso da última pergunta e a nota de créditos. */
  nota: ReactNode
  /** Sugestões da conversa vazia, por tela e no vocabulário da empresa. */
  sugestoes: string[]
  /** O modelo do espaço lê imagem (PD-089). */
  leImagem: boolean
  /** Abaixo do campo, discreto: o modelo que responde e o custo. */
  rodape: string | null
}

// 05 Perguntar à IA sobre AI Elements (screen-contracts.md › 05 · PD-012 · ADR-001). O contrato segue igual:
// contexto fixado na abertura, [Atualizar contexto] deixa rastro, status operacional (as consultas) em vez
// de raciocínio, resposta no padrão de evidência com "Para aprofundar" e avaliação (PD-056), "não sei" honesto.
// A pergunta pode levar imagens (PD-089): colar, arrastar ou o clipe, até 4.
export function AskConversation({ chat, company, period, onSend, enviando, onPersist, onNewConversation, onNavigate, wide = false, autoFocus = false, bloqueado, nota, sugestoes, leImagem, rodape }: AskConversationProps) {
  const { messages, status, stop, setMessages } = useChat<MensagemDaIa>({ chat })
  const { screen, pinned, repin } = useAskContext()
  const navigate = useNavigate()
  const ctx = pinned ?? screen
  const stale = !sameContext(pinned, screen)
  const busy = status === "submitted" || status === "streaming"
  // O campo é controlado: se as imagens não sobem, o texto fica para tentar de novo.
  const [rascunho, setRascunho] = useState("")
  const [erroDoAnexo, setErroDoAnexo] = useState<string | null>(null)
  const raiz = useRef<HTMLDivElement>(null)

  // Abrir o painel leva o foco ao campo (PD-025); ele volta ao campo quando a resposta chega, senão quem
  // clicou numa sugestão fica no body (a sugestão some).
  useEffect(() => {
    if (autoFocus) document.getElementById("ask-composer")?.focus()
  }, [autoFocus])
  useEffect(() => {
    if (status === "ready" && document.activeElement === document.body) document.getElementById("ask-composer")?.focus()
  }, [status])

  const enviar = async ({ text, files }: PromptInputMessage) => {
    if (busy || enviando || bloqueado) throw NAO_SAIU
    if (!text.trim() && files.length === 0) return
    setErroDoAnexo(null)
    try {
      if (!(await onSend(text, files))) throw NAO_SAIU
      setRascunho("")
    } catch (e) {
      if (e !== NAO_SAIU) setErroDoAnexo(e instanceof Error && e.message ? e.message : ERRO_NO_ENVIO)
      throw e
    }
  }

  const trocarMensagens = (next: MensagemDaIa[]) => {
    setMessages(next)
    onPersist(next)
  }
  const updateContext = () => {
    // Sem este turno, as respostas antigas ficariam sob chips de outra tela: o passado mudaria de assunto.
    if (messages.length > 0 && pinned) {
      trocarMensagens([...messages, { id: nanoid(), role: "system", parts: [{ type: "text", text: `Contexto trocado para ${describe(screen)}. As respostas acima são sobre ${describe(pinned)}.` }], metadata: { at: stamp() } }])
    }
    repin()
  }
  /** Útil / Não útil fica na própria mensagem: a conversa salva guarda a avaliação junto (Q44 A). */
  const avaliar = (id: string, feedback: Feedback | undefined) => trocarMensagens(messages.map((m) => (m.id === id ? { ...m, metadata: { ...m.metadata, feedback } } : m)))

  const tail = messages[messages.length - 1]
  const streamingAnswer = busy && tail?.role === "assistant" ? tail : undefined
  const ultimaPergunta = [...messages].reverse().find((m) => m.role === "user")
  const statusLabel = busy && !streamingAnswer?.parts.some((p) => p.type === "data-answer") ? statusDaResposta(streamingAnswer, !!ultimaPergunta && imagensDaMensagem(ultimaPergunta).length > 0) : null
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")
  const followUps = !busy ? (lastAssistant?.parts.findLast((p) => p.type === "data-suggestions")?.data.items ?? []) : []
  const perguntar = (s: string) => void onSend(s).catch(() => undefined)

  return (
    <div ref={raiz} className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2 border-b px-4 py-3">
        <div className="flex min-h-6 items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Contexto</span>
          {messages.length > 0 && (
            <Button type="button" variant="ghost" size="xs" onClick={onNewConversation} disabled={enviando}>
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
              <Button size="xs" variant="ghost" onClick={onNewConversation} disabled={enviando}>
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
                {sugestoes.map((s) => (
                  <Suggestion key={s} suggestion={s} onClick={perguntar} disabled={bloqueado || enviando} variant="ghost" className="h-auto min-h-9 w-full justify-start rounded-md px-2 py-1.5 text-left font-normal whitespace-normal">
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
                  {textoDaMensagem(m)}
                </p>
              )
            if (m.role === "user") {
              const texto = textoDaMensagem(m)
              const imagens = imagensDaMensagem(m)
              return (
                <Message key={m.id} from="user">
                  {imagens.length > 0 && (
                    <MessageAttachments>
                      {imagens.map((p, i) => (
                        <ImagemAnexada key={`${p.url}-${i}`} parte={p} />
                      ))}
                    </MessageAttachments>
                  )}
                  {texto && (
                    <MessageContent>
                      <p>{texto}</p>
                    </MessageContent>
                  )}
                </Message>
              )
            }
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
                        {/* Sem dado, nada foi consultado com sucesso: o link é só onde conferir. */}
                        <SourcesTrigger count={Math.max(1, sources.length)} className="pt-1 text-xs text-muted-foreground">
                          {answer.semDado ? (
                            <>
                              <span className="font-medium">Onde conferir</span>
                              <ChevronDownIcon aria-hidden className="size-4" />
                            </>
                          ) : undefined}
                        </SourcesTrigger>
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
              <Suggestion key={s} suggestion={s} onClick={perguntar} disabled={bloqueado || enviando} size="xs" className="rounded-md px-2.5 font-normal">
                {inicial(s)}
              </Suggestion>
            ))}
          </Suggestions>
        )}
        {/* Saldo baixo ou esgotado (PD-057) e o aviso da última pergunta: uma nota só, acima do campo. */}
        {nota}
        {erroDoAnexo && (
          <p role="alert" className="text-xs text-destructive">
            {erroDoAnexo}
          </p>
        )}
        <PromptInput
          onSubmit={enviar}
          accept={TIPOS_DE_IMAGEM}
          multiple
          maxFiles={leImagem ? MAXIMO_DE_ANEXOS : 0}
          maxFileSize={TAMANHO_MAXIMO}
          onError={(e) => setErroDoAnexo(leImagem ? (TEXTO_DO_ERRO_DE_ANEXO[e.code] ?? e.message) : SEM_LEITURA_DE_IMAGEM)}
          className="rounded-xl bg-background shadow-xs"
        >
          <SoltarNaConversa alvo={raiz} desligado={enviando} />
          <Miniaturas desligadas={enviando} />
          <PromptInputBody>
            <PromptInputTextarea
              id="ask-composer"
              value={rascunho}
              onChange={(e) => setRascunho(e.currentTarget.value)}
              aria-label="Pergunte sobre os dados desta tela"
              placeholder={`Pergunte sobre ${assunto(ctx)}…`}
              className="min-h-10 text-sm"
            />
          </PromptInputBody>
          <PromptInputFooter className="py-1">
            <PromptInputTools>
              <BotaoDeAnexar leImagem={leImagem} desligado={enviando} />
              <span className="px-1 text-[11px] text-muted-foreground">Enter envia; Shift+Enter quebra a linha</span>
            </PromptInputTools>
            {/* Subindo as imagens, o botão mostra o andamento; com a resposta em andamento, vira Parar. */}
            <PromptInputSubmit
              status={enviando ? "submitted" : status}
              disabled={enviando || (bloqueado && !busy)}
              onClick={busy ? (e) => (e.preventDefault(), stop()) : undefined}
              aria-label={enviando ? "Enviando as imagens" : busy ? "Parar" : "Enviar"}
              className="rounded-full"
            >
              {busy || enviando ? undefined : <ArrowUp className="size-4" />}
            </PromptInputSubmit>
          </PromptInputFooter>
        </PromptInput>
        {rodape && <p className="text-center text-[11px] text-muted-foreground">{rodape}</p>}
      </div>
    </div>
  )
}
