import type { Chat } from "@ai-sdk/react"
import { Plus, X } from "lucide-react"
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"

import { CreditsNote } from "@/components/domain/credits-note"
import { useAskContext, type AskScreenContext } from "@/components/shell/ask-context"
import { AskPanelSemDado } from "@/components/shell/ask-panel-sem-dado"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import type { CopilotUIMessage } from "@/features/ask-ai/runtime/types"
import { temDado, useConexoes } from "@/features/integrations/conexoes-dados"
import { supabase } from "@/lib/conta/cliente"
import { abrirConversa, gravarConversa, listarConversas, renovaEm, useIa, type ConversaSalva, type EstadoDaIa } from "@/lib/conta/ia"
import { diaCurto, hojeEmBrasilia } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/mocks/companies"

// 05 Perguntar à IA na empresa real (fase 4 · PD-084): a mesma conversa (AI Elements) e o mesmo contrato, com o
// Copiloto de verdade no servidor (server/rotas/ia.ts). As conversas ficam no banco, de quem pergunta (Q88 A); a resposta
// com dado gasta 1 crédito do espaço, cobrado no servidor quando chega (PD-064). Sem dado da Meta Ads, a nota de sempre.

const AskConversation = lazy(() => import("@/components/shell/ask-conversation").then((m) => ({ default: m.AskConversation })))

type ChatClass = (typeof import("@ai-sdk/react"))["Chat"]
type TransportClass = (typeof import("ai"))["DefaultChatTransport"]
type Env = { ctx: AskScreenContext; periodo: { rotulo: string; de: string; ate: string }; comparar: string }

const PASSOS = ["Consultando Meta Ads…", "Comparando períodos…", "Buscando metas e achados…", "Preparando análise…"]

/** Sugestões do contexto, no vocabulário da empresa (PD-048). */
function sugestoes(ctx: AskScreenContext, custo: string): string[] {
  if (ctx.entity?.kind === "campaign") return [`por que o ${custo} mudou nesta campanha?`, "qual conjunto está pior?", "como foi a última semana?"]
  if (ctx.entity?.kind === "insight") return ["explique esta detecção", "qual conjunto puxa o número?", "o que acontece se eu não agir?"]
  if (ctx.scope === "Desempenho") return [`qual campanha tem o melhor ${custo}?`, "o que mudou nos últimos 7 dias?", "onde o investimento rende menos?"]
  if (ctx.scope === "Metas") return ["vou bater as metas do mês?", `o que puxa o ${custo} para cima?`, "qual meta está mais longe?"]
  return ["como está o mês até agora?", `qual campanha tem o melhor ${custo}?`, "o que mudou nos últimos 7 dias?"]
}

const ERROS: Record<string, string> = {
  sem_saldo: "Créditos de IA esgotados.",
  sem_dado: "A Meta Ads ainda não tem dado para ler.",
  ia_sem_configuracao: "O Perguntar à IA não está disponível agora.",
}

function Carregando() {
  return (
    <div className="flex flex-1 flex-col gap-2 p-4" aria-busy="true" aria-label="Carregando a conversa">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-16 w-full" />
    </div>
  )
}

export function AskPanelDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { open } = useAskContext()
  // Aberto uma vez, o painel fica montado: fechar ou expandir não interrompe uma resposta nem perde a conversa.
  const [montado, setMontado] = useState(open)
  if (open && !montado) setMontado(true)
  if (!montado) return null
  return <PainelAberto empresa={empresa} />
}

function PainelAberto({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes } = useConexoes(empresa.id)
  const { dados: ia, recarregar } = useIa(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (fontes && !temDado(conexao)) return <AskPanelSemDado empresa={empresa} />
  if (ia && !ia.ligada) return <AskPanelSemDado empresa={empresa} texto={`O Perguntar à IA ainda não está disponível para a ${empresa.nome}.`} />
  if (!fontes || !ia) return <AskPanelSemDado empresa={empresa} texto={null} />
  return <Painel empresa={empresa} ia={ia} lerSaldo={recarregar} />
}

function Painel({ empresa, ia, lerSaldo }: { empresa: EmpresaReal; ia: EstadoDaIa; lerSaldo: () => Promise<void> }) {
  const { open, setOpen, expanded, setExpanded, pinContext, pinned, screen, repin } = useAskContext()
  const { periodo, comparar } = usePeriodoReal()
  const ctx = pinned ?? screen
  const custo = empresa.vocabulario === "lead" ? "CPL" : "CPA"
  const [conversas, setConversas] = useState<ConversaSalva[]>([])
  const [aviso, setAviso] = useState<string | null>(null)
  const [libs, setLibs] = useState<{ Chat: ChatClass; Transport: TransportClass } | null>(null)
  const [chat, setChat] = useState<Chat<CopilotUIMessage> | null>(null)
  const ativa = chat ? conversas.find((c) => c.id === chat.id) : undefined

  // O que a próxima pergunta leva: o contexto fixado e o período do topo (as datas, não só o rótulo).
  const env = useRef<Env>({ ctx, periodo, comparar })
  useEffect(() => {
    env.current = { ctx, periodo, comparar }
  }, [ctx, periodo, comparar])

  const lerConversas = useCallback(async () => {
    const r = await listarConversas(empresa.id)
    if (r.ok) setConversas(r.dados.conversas)
  }, [empresa.id])

  const novoChat = useCallback(
    (l: { Chat: ChatClass; Transport: TransportClass }, id: string, messages: CopilotUIMessage[]) =>
      new l.Chat<CopilotUIMessage>({
        id,
        messages,
        transport: new l.Transport<CopilotUIMessage>({
          api: `/api/empresas/${empresa.id}/perguntar`,
          prepareSendMessagesRequest: async ({ id: conversa, messages: todas }) => {
            const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined
            const headers: Record<string, string> = {}
            if (token) headers.Authorization = `Bearer ${token}`
            return {
              headers,
              body: { id: conversa, messages: todas, contexto: env.current.ctx, periodo: env.current.periodo, comparar: env.current.comparar },
            }
          },
        }),
        // A conversa e o débito ficam no servidor; aqui só a lista e o saldo voltam a ser lidos.
        onFinish: () => {
          void lerConversas()
          void lerSaldo()
        },
        onError: (e) => {
          const codigo = /"erro":"(\w+)"/.exec(e.message)?.[1]
          setAviso(ERROS[codigo ?? ""] ?? "Não foi possível responder agora. Tente de novo.")
          void lerSaldo()
        },
      }),
    [empresa.id, lerConversas, lerSaldo],
  )

  // O AI SDK (Chat e o transporte) só carrega quando o painel abre: ele não pesa nas telas.
  useEffect(() => {
    let vivo = true
    void Promise.all([import("@ai-sdk/react"), import("ai")]).then(([react, ai]) => {
      if (!vivo) return
      const l = { Chat: react.Chat, Transport: ai.DefaultChatTransport }
      setLibs(l)
      setChat((c) => c ?? novoChat(l, crypto.randomUUID(), []))
    })
    void listarConversas(empresa.id).then((r) => {
      if (vivo && r.ok) setConversas(r.dados.conversas)
    })
    return () => {
      vivo = false
    }
  }, [novoChat, empresa.id])

  // Conversa ainda vazia: o contexto é o da tela em que o painel abriu, não o de uma abertura anterior.
  useEffect(() => {
    if (open && chat && chat.messages.length === 0) repin()
    // `repin` muda a cada tela; só a abertura e a conversa nova contam.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chat])

  const semSaldo = ia.saldo < ia.custo
  const send = (texto: string) => {
    const q = texto.trim()
    if (!chat || !q || chat.status === "submitted" || chat.status === "streaming" || semSaldo) return
    setAviso(null)
    chat.sendMessage({ text: q, metadata: { at: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) } })
  }
  // Troca de contexto e Útil / Não útil: a tela muda as mensagens sem o modelo e grava a conversa inteira.
  const persist = (mensagens: CopilotUIMessage[]) => {
    if (!chat) return
    const primeira = mensagens.find((m) => m.role === "user")?.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").trim()
    const titulo = ativa?.titulo ?? (primeira ? primeira.charAt(0).toUpperCase() + primeira.slice(1, 42) : "Conversa")
    void gravarConversa(empresa.id, chat.id, { titulo, contexto: ativa?.contexto ?? ctx, periodo: periodo.rotulo, mensagens }).then(() => lerConversas())
  }
  const nova = () => {
    if (!libs) return
    setAviso(null)
    setChat(novoChat(libs, crypto.randomUUID(), []))
    repin()
  }
  const abrir = async (id: string) => {
    if (!libs) return
    const r = await abrirConversa(id)
    if (!r.ok) return setAviso("Não foi possível abrir a conversa.")
    // A conversa carrega o próprio contexto: retomar não herda os chips da tela atual.
    pinContext(r.dados.contexto)
    setAviso(null)
    setChat(novoChat(libs, r.dados.id, r.dados.mensagens))
  }

  const nota = (
    <>
      {aviso && (
        <p role="status" className="rounded-xl bg-muted/60 px-3 py-2 text-xs">
          {aviso}
        </p>
      )}
      <CreditsNote compact real={{ saldo: ia.saldo, renova: renovaEm() }} />
    </>
  )
  const real = { semSaldo, nota, sugestoes: sugestoes(ctx, custo), passos: PASSOS }

  const conversa = (largo: boolean) =>
    chat ? (
      <Suspense fallback={<Carregando />}>
        <AskConversation
          key={chat.id}
          chat={chat}
          company={empresa.nome}
          period={periodo.rotulo}
          onSend={send}
          onPersist={persist}
          onNewConversation={nova}
          onNavigate={largo ? () => setOpen(false) : undefined}
          wide={largo}
          autoFocus
          real={real}
        />
      </Suspense>
    ) : (
      <Carregando />
    )

  if (!open) return null
  if (expanded) {
    return (
      <Sheet open onOpenChange={(v) => !v && setExpanded(false)}>
        <SheetContent side="right" className="gap-0 data-[side=right]:w-[min(1100px,94vw)] data-[side=right]:sm:max-w-none" aria-describedby={undefined}>
          <div className="flex items-center justify-between border-b px-4 py-3">
            <SheetTitle className="text-sm font-semibold">Perguntar à IA</SheetTitle>
            <SheetDescription className="sr-only">Conversa completa com a IA.</SheetDescription>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setExpanded(false)} aria-label="Recolher conversa">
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
              <button type="button" onClick={nova} className={cn("flex items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted", !ativa && "bg-muted font-medium")}>
                <Plus aria-hidden className="size-3.5" />
                Nova conversa
              </button>
              {conversas.map((c) => (
                <button key={c.id} type="button" onClick={() => void abrir(c.id)} aria-current={ativa?.id === c.id ? "true" : undefined} className={cn("flex flex-col rounded-md px-2 py-1.5 text-left hover:bg-muted", ativa?.id === c.id && "bg-muted")}>
                  <span className="truncate text-sm font-medium">{c.titulo}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {quando(c.atualizadaEm)} · {c.contexto.scope}
                  </span>
                </button>
              ))}
            </aside>
            <div className="flex min-h-0 flex-col">{conversa(true)}</div>
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <aside className="fixed inset-y-0 right-0 z-30 flex w-full flex-col border-l bg-popover text-popover-foreground shadow-xl sm:max-w-[360px]" role="complementary" aria-label="Perguntar à IA" data-slot="ask-panel">
      <div className="flex h-12 shrink-0 items-center justify-between border-b px-4">
        <span className="text-sm font-semibold">Perguntar à IA</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setExpanded(true)} aria-label="Expandir conversa">
            Expandir
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fechar">
            <X />
          </Button>
        </div>
      </div>
      {conversa(false)}
    </aside>
  )
}

/** "hoje, 14:05" · "30 set". */
function quando(instante: string): string {
  const d = new Date(instante)
  const dia = d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
  if (dia === hojeEmBrasilia()) return `hoje, ${d.toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}`
  return diaCurto(dia)
}
