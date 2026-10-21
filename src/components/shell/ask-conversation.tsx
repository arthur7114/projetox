import { useChat, type Chat } from "@ai-sdk/react"
import type { FileUIPart } from "ai"
import { ChevronDownIcon, Copy, ImageIcon } from "lucide-react"
import { nanoid } from "nanoid"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { useNavigate } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageAction, MessageAttachment, MessageAttachments, MessageContent } from "@/components/ai-elements/message"
import { resumoDoWidget } from "@shared/widgets/resumo"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources"
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task"
import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { ToolResult } from "@/components/domain/tool-result"
import { AnswerBlocks, ContextChips } from "@/components/shell/ask-answer"
import { sameContext, useAskContext, type AskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { WidgetCartao } from "@/components/widgets/widget"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import { MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM, useAnexo } from "@/lib/conta/anexos"
import { imagensDaMensagem, textoDaMensagem, type MensagemDaIa } from "@/lib/ia/mensagem"
import type { Answer, Feedback } from "@/lib/ia/resposta"
import { cn } from "@/lib/utils"

type Part = MensagemDaIa["parts"][number]
type ToolPart = Extract<Part, { toolCallId: string }>
const isTool = (p: Part): p is ToolPart => p.type.startsWith("tool-")
const titleOf = (p: ToolPart) => (p as { title?: string }).title ?? p.type.replace(/^tool-/, "")
const stamp = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
const describe = (c: AskScreenContext) => [c.scope, ...(c.details ?? []).slice(0, 1)].join(" · ")
/** Lista em prosa (PD-046): "Meta Ads, comparação de períodos e metas". */
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })
const emFrase = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) && !/Ads|GA4|Shopify/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)

/** De quem a tela fala, para o placeholder: a entidade ou a visão; senão, o nome da tela (revisão · 2026-09-23). */
const assunto = (ctx: AskScreenContext) => ctx.details?.[0]?.match(/^(?:Visão|Campanha|Produto|Achado|Formação|Playbook): (.+)$/u)?.[1] ?? ctx.scope

/** A resposta em texto corrido, para copiar: as camadas de evidência e as fontes. */
const answerText = (a: Answer, widgets: string[] = []) =>
  [a.note, a.evidence.dado && `Dado: ${a.evidence.dado}`, a.evidence.interpretacao && `Interpretação: ${a.evidence.interpretacao}`, a.evidence.hipotese && `Hipótese: ${a.evidence.hipotese}`, a.evidence.recomendacao && `Recomendação: ${a.evidence.recomendacao}`, `Fontes: ${a.sources}`]
    .concat(widgets)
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
  /** Sem a IA ligada: a pergunta não sai (PD-088). */
  bloqueado: boolean
  /** Acima do campo: o aviso da última pergunta. */
  nota: ReactNode
  /** Sugestões da conversa vazia, por tela e no vocabulário da empresa. */
  sugestoes: string[]
  /** O modelo do espaço lê imagem (PD-089). */
  leImagem: boolean
  /** Abaixo do campo, discreto: o modelo que responde. */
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

  const enviar = async ({ text, files }: MensagemDaCaixa) => {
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
  /** "Tentar de novo" numa resposta que falhou: a mesma pergunta, de novo (sem as imagens, que já foram lidas antes). */
  const tentarDeNovo = (id: string) => {
    const i = messages.findIndex((m) => m.id === id)
    const pergunta = [...messages.slice(0, i)].reverse().find((m) => m.role === "user")
    const texto = pergunta ? textoDaMensagem(pergunta) : ""
    if (texto) perguntar(texto)
  }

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
        <ConversationContent className={cn("gap-5 px-4 py-4", wide && COLUNA_DA_CONVERSA)}>
          {messages.length === 0 && (
            // Sugestões iniciais em linhas, como na conversa do agente (PD-076): a pílula larga saía cortada no painel de 360px.
            <div role="group" aria-labelledby="ask-sugestoes" className="flex flex-col gap-1">
              <span id="ask-sugestoes" className="text-xs font-medium text-muted-foreground">
                Sugestões
              </span>
              <div className="-mx-2 flex flex-col">
                {sugestoes.map((s) => (
                  <Button key={s} type="button" onClick={() => perguntar(s)} disabled={bloqueado || enviando} variant="ghost" className="h-auto min-h-9 w-full justify-start rounded-md px-2 py-1.5 text-left font-normal whitespace-normal">
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </Button>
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
            const widgets = m.parts.flatMap((p) => (p.type === "data-widget" ? [p.data] : []))
            const sources = m.parts.filter((p) => p.type === "source-url")
            const desenhos =
              widgets.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {widgets.map((w, i) => (
                    <WidgetCartao key={`${w.tipo}-${i}`} w={w} cx={{ moeda: w.moeda ?? "BRL", somenteLeitura: false, compacto: !wide }} className="gap-3 py-3 [--card-spacing:--spacing(3)]" />
                  ))}
                </div>
              ) : null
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
                  {answer ? <AnswerBlocks a={answer} onNavigate={onNavigate} showRelated showSources={false} widgets={desenhos} onRetry={!busy ? () => tentarDeNovo(m.id) : undefined} /> : desenhos}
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
                        <MessageAction tooltip="Copiar" label="Copiar resposta" onClick={() => navigator.clipboard?.writeText(answerText(answer, widgets.map(resumoDoWidget)))}>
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

      <div className={cn("flex shrink-0 flex-col gap-2 border-t px-4 py-3", wide && cn(COLUNA_DA_CONVERSA, "border-t-0"))}>
        {/* A caixa de conversa única (PD-105): campo, microfone, imagens e as próximas perguntas. */}
        <CaixaDeConversa
          id="ask-composer"
          valor={rascunho}
          onValor={setRascunho}
          onEnviar={enviar}
          status={status}
          onParar={stop}
          enviando={enviando}
          bloqueado={bloqueado}
          rotulo="Pergunte sobre os dados desta tela"
          placeholder={`Pergunte sobre ${assunto(ctx)}…`}
          sugestoes={followUps}
          onSugestao={perguntar}
          acima={
            <>
              {nota}
              {erroDoAnexo && (
                <p role="alert" className="text-xs text-destructive">
                  {erroDoAnexo}
                </p>
              )}
            </>
          }
          anexos={{
            aceita: TIPOS_DE_IMAGEM,
            maximo: MAXIMO_DE_ANEXOS,
            tamanho: TAMANHO_MAXIMO,
            leImagem,
            semLeitura: SEM_LEITURA_DE_IMAGEM,
            onErro: (codigo, mensagem) => setErroDoAnexo(leImagem ? (TEXTO_DO_ERRO_DE_ANEXO[codigo] ?? mensagem) : SEM_LEITURA_DE_IMAGEM),
            alvo: raiz,
          }}
          rodape={rodape}
          dica
        />
      </div>
    </div>
  )
}
