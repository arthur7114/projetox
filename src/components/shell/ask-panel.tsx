import type { Chat } from "@ai-sdk/react"
import { Maximize2, Minimize2, Plus, Sparkles, X } from "lucide-react"
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"

import { useAskLive } from "@/app/use-ask-live"
import { useCredits } from "@/app/use-credits"
import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { respondCopilot } from "@/features/ask-ai/runtime/respond"
import { normalizeThread, seedCopilotThreads } from "@/features/ask-ai/runtime/seed"
import type { CopilotEnv, CopilotThread, CopilotUIMessage } from "@/features/ask-ai/runtime/types"
import { usePersistentState } from "@/lib/persist"
import { CUSTO_RESPOSTA } from "@/mocks/credits"
import { ScriptedTransport } from "@/lib/scripted-stream"
import { cn } from "@/lib/utils"

// A conversa (AI Elements · markdown · realce) carrega quando o painel abre pela primeira vez (ADR-001):
// o painel está em toda tela e não pode pesar no carregamento de todas.
const AskConversation = lazy(() => import("@/components/shell/ask-conversation").then((m) => ({ default: m.AskConversation })))

type Session = { chat: Chat<CopilotUIMessage>; transport: ScriptedTransport<CopilotUIMessage, CopilotEnv> }
type ChatClass = (typeof import("@ai-sdk/react"))["Chat"]
const newId = () => `t-${Date.now().toString(36)}`

function Loading() {
  return (
    <div className="flex flex-1 flex-col gap-2 p-4" aria-busy="true" aria-label="Carregando a conversa">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-16 w-full" />
    </div>
  )
}

// 05 Perguntar à IA — contextual: side panel não-modal à direita (a tela continua clicável). Expanded: Sheet
// largo com as conversas da empresa. A conversa é um `Chat` do AI SDK por thread, guardado aqui: abrir,
// fechar ou expandir o painel não interrompe uma resposta nem perde mensagens.
export function AskPanel({ company, period }: { company: string; period: string }) {
  const { open, setOpen, expanded, setExpanded, pinContext, pinned, screen, repin } = useAskContext()
  const live = useAskLive()
  const { gastar, podeGastar } = useCredits()
  // A resposta termina depois do envio, com o saldo daquele momento: a cobrança lê o `gastar` mais recente.
  const gastarRef = useRef(gastar)
  useEffect(() => {
    gastarRef.current = gastar
  }, [gastar])
  const cobradas = useRef(new Set<string>())
  const ctx = pinned ?? screen
  // Conversas da empresa (contrato 05: threads salvas por company), guardadas no navegador (PD-036).
  // Conversas guardadas antes do AI Elements são lidas e convertidas (normalizeThread).
  const [stored, setThreads] = usePersistentState<CopilotThread[]>("perguntar:conversas", seedCopilotThreads)
  const threads = useMemo(() => stored.map(normalizeThread), [stored])

  const makeSession = (ChatImpl: ChatClass, id: string, messages: CopilotUIMessage[], env: CopilotEnv): Session => {
    const transport = new ScriptedTransport<CopilotUIMessage, CopilotEnv>(respondCopilot, env)
    const chat = new ChatImpl<CopilotUIMessage>({
      id,
      messages,
      transport,
      // A resposta termina mesmo com o painel fechado: grava na conversa dela, não na que estiver aberta.
      onFinish: ({ message, messages: all }) => {
        setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, messages: all } : t)))
        // Só a resposta com dado gasta (PD-064): "Não encontrei esse dado" e a resposta interrompida antes do dado não cobram.
        const resposta = message.parts.find((p) => p.type === "data-answer")
        if (resposta?.type !== "data-answer" || resposta.data.semDado || cobradas.current.has(message.id)) return
        cobradas.current.add(message.id)
        const pergunta = [...all].reverse().find((m) => m.role === "user")
        const q = pergunta?.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").trim()
        gastarRef.current({ feature: "perguntar", amount: CUSTO_RESPOSTA, title: `“${q ?? "pergunta"}”` })
      },
    })
    return { chat, transport }
  }
  // O runtime do AI SDK (`Chat`) só carrega quando o painel abre pela primeira vez: ele não pesa nas telas.
  const [ChatImpl, setChatImpl] = useState<ChatClass | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const active = session ? threads.find((t) => t.id === session.chat.id) : undefined

  // O que a próxima resposta lê: contexto fixado, período do header e a fila viva da sessão.
  const env = useRef<CopilotEnv>({ ctx, period, live })
  useEffect(() => {
    env.current = { ctx, period, live }
    session?.transport.update(env.current)
  }, [session, ctx, period, live])
  useEffect(() => {
    if (!open || ChatImpl) return
    let alive = true
    void import("@ai-sdk/react").then(({ Chat }) => {
      if (!alive) return
      setChatImpl(() => Chat)
      setSession((s) => s ?? makeSession(Chat, newId(), [], env.current))
    })
    return () => {
      alive = false
    }
    // `makeSession` só usa o setter das conversas, que é estável.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ChatImpl])

  const panelRef = useRef<HTMLElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)

  // Esc fecha o painel mesmo com o foco fora dele (o painel é não-modal: o foco pode estar na tela).
  useEffect(() => {
    if (!open || expanded) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, expanded, setOpen])

  // Abrir move o foco para dentro do painel e guarda quem abriu; fechar devolve o foco a essa origem.
  // Só ao **fechar** (estava aberto): na carga da página o painel nasce fechado e o efeito levava o foco ao
  // botão do header — o primeiro Tab pulava "Pular para o conteúdo" e a sidebar inteira (PD-025).
  const wasOpen = useRef(false)
  useEffect(() => {
    if (open && !expanded) {
      const ativo = document.activeElement as HTMLElement | null
      if (!returnTo.current && ativo && ativo !== document.body) returnTo.current = ativo
      const panel = panelRef.current
      ;(panel?.querySelector<HTMLElement>("#ask-composer") ?? panel?.querySelector<HTMLElement>("input, button"))?.focus()
    }
    if (!open && wasOpen.current) {
      const alvo = returnTo.current && document.contains(returnTo.current) ? returnTo.current : document.querySelector<HTMLElement>('[aria-label="Perguntar à IA"]')
      alvo?.focus()
      returnTo.current = null
    }
    wasOpen.current = open
  }, [open, expanded])

  if (!open) return null

  const send = (text: string) => {
    const q = text.trim()
    if (!session || !q || session.chat.status === "submitted" || session.chat.status === "streaming") return
    // A resposta com dado gasta um crédito, cobrado quando ela chega (PD-057 · PD-064). Sem saldo a pergunta não sai,
    // porque a resposta pode ter dado, e a nota acima do campo leva à compra.
    if (!podeGastar(CUSTO_RESPOSTA)) return
    if (!active) {
      const titulo = q.charAt(0).toUpperCase() + q.slice(1)
      const id = session.chat.id
      setThreads((ts) => [{ id, title: titulo.length > 42 ? `${titulo.slice(0, 40)}…` : titulo, when: "agora", company, period, context: ctx, messages: [] }, ...ts])
    }
    session.chat.sendMessage({ text: q, metadata: { at: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) } })
  }
  const persist = (messages: CopilotUIMessage[]) => {
    if (active) setThreads((ts) => ts.map((t) => (t.id === active.id ? { ...t, messages } : t)))
  }
  const startNew = () => {
    if (!ChatImpl) return
    setSession(makeSession(ChatImpl, newId(), [], { ctx: screen, period, live }))
    repin()
  }
  const loadThread = (id: string) => {
    const t = threads.find((x) => x.id === id)
    if (!t || !ChatImpl) return
    // A thread carrega o próprio contexto: retomar "CPA Prospecção | Coleção Primavera" não herda os chips da tela atual.
    // As mensagens trazem a avaliação Útil / Não útil de cada resposta (Q44 A), guardada junto com a conversa.
    pinContext(t.context)
    setSession(makeSession(ChatImpl, t.id, t.messages, { ctx: t.context, period, live }))
  }

  const conversation = (wide: boolean) =>
    session ? (
      <Suspense fallback={<Loading />}>
        <AskConversation
          key={session.chat.id}
          chat={session.chat}
          company={company}
          period={period}
          onSend={send}
          onPersist={persist}
          onNewConversation={startNew}
          onNavigate={wide ? () => setOpen(false) : undefined}
          wide={wide}
          autoFocus
        />
      </Suspense>
    ) : (
      <Loading />
    )

  if (expanded) {
    return (
      <Sheet
        open
        onOpenChange={(v) => {
          if (!v) setExpanded(false)
        }}
      >
        <SheetContent side="right" className="gap-0 data-[side=right]:w-[min(1100px,94vw)] data-[side=right]:sm:max-w-none" aria-describedby={undefined}>
          <div className="flex items-center justify-between border-b px-4 py-3">
            <SheetTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4" />
              Perguntar à IA
            </SheetTitle>
            <SheetDescription className="sr-only">Conversa completa com a IA.</SheetDescription>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setExpanded(false)} aria-label="Recolher conversa">
                <Minimize2 data-icon="inline-start" />
                Recolher
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fechar">
                <X />
              </Button>
            </div>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-[220px_minmax(0,1fr)]">
            <aside className="hidden min-h-0 flex-col gap-1 overflow-y-auto border-r p-3 sm:flex" aria-label="Conversas">
              <span className="px-2 pb-1 text-xs font-medium text-muted-foreground">Conversas</span>
              <button type="button" onClick={startNew} className={cn("flex items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted", !active && "bg-muted font-medium")}>
                <Plus aria-hidden className="size-3.5" />
                Nova conversa
              </button>
              {threads.map((t) => (
                <button key={t.id} type="button" onClick={() => loadThread(t.id)} aria-current={active?.id === t.id ? "true" : undefined} className={cn("flex flex-col rounded-md px-2 py-1.5 text-left hover:bg-muted", active?.id === t.id && "bg-muted")}>
                  <span className="truncate text-sm font-medium">{t.title}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {t.when} · {t.context.scope}
                  </span>
                </button>
              ))}
            </aside>
            <div className="flex min-h-0 flex-col">{conversation(true)}</div>
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <aside ref={panelRef} className="fixed inset-y-0 right-0 z-30 flex w-full flex-col border-l bg-popover text-popover-foreground shadow-xl sm:max-w-[360px]" role="complementary" aria-label="Perguntar à IA" data-slot="ask-panel">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4" />
          Perguntar à IA
        </span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setExpanded(true)} aria-label="Expandir conversa">
            <Maximize2 data-icon="inline-start" />
            Expandir
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fechar">
            <X />
          </Button>
        </div>
      </div>
      {conversation(false)}
    </aside>
  )
}
