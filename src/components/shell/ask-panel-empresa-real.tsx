import type { Chat } from "@ai-sdk/react"
import type { FileUIPart } from "ai"
import { Plus, X } from "lucide-react"
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Link } from "react-router"

import { useAskContext, type AskScreenContext } from "@/components/shell/ask-context"
import { AskPanelSemDado, IaDesligada } from "@/components/shell/ask-panel-sem-dado"
import { PAINEL_FLUTUANTE } from "@/components/shell/bolinha-da-ia"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { enviarAnexo, MAXIMO_DE_ANEXOS, TEXTO_DO_ERRO_DE_ANEXO } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"
import { vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { abrirConversa, gravarConversa, listarConversas, useIa, type ConversaSalva, type EstadoDaIa } from "@/lib/conta/ia"
import { diaCurto, hojeEmBrasilia } from "@/lib/conta/periodo"
import { textoDaMensagem, type MensagemDaIa } from "@/lib/ia/mensagem"
import { sugestoesIniciais } from "@/lib/ia/sugestoes"
import { cn } from "@/lib/utils"

// 05 Perguntar à IA (PD-084 · PD-088 · PD-089): a conversa (AI Elements) com o Copiloto no servidor (server/rotas/ia.ts),
// pela chave e o modelo do espaço (PD-130). As conversas ficam no banco, de quem pergunta (Q88 A); os créditos saíram do
// produto (PD-131): nada de saldo nem custo na tela. A resposta pode trazer widgets (PD-104). A pergunta pode levar imagens (até 4): a tela
// envia antes (`enviarAnexo`) e a mensagem leva só a referência. Sem dado da Meta Ads ou sem a IA ligada, o painel diz
// o que falta.

const AskConversation = lazy(() => import("@/components/shell/ask-conversation").then((m) => ({ default: m.AskConversation })))

type ChatClass = (typeof import("@ai-sdk/react"))["Chat"]
type TransportClass = (typeof import("ai"))["DefaultChatTransport"]
type Env = { ctx: AskScreenContext; periodo: { rotulo: string; de: string; ate: string }; comparar: string }

/** O que a API respondeu quando a pergunta não saiu (a tela escolhe o texto). `ia_sem_configuracao` tem estado próprio. */
const ERROS: Record<string, string> = {
  ia_limite_da_reserva: "A reserva de IA da The Growth acabou este mês. Quem gerencia o espaço conecta a chave em Integrações › Inteligência artificial.",
  sem_dado: "A Meta Ads ainda não tem dado para ler.",
  dados_invalidos: "A pergunta não pôde ser lida. Encurte o texto e tente de novo.",
}

const respondendo = (c: Chat<MensagemDaIa>) => c.status === "submitted" || c.status === "streaming"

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
  const { dados: fontes, erro: erroDasFontes, recarregar: lerFontes } = useConexoes(empresa.id)
  const { dados: ia, erro: erroDaIa, recarregar: lerIa } = useIa(empresa.id)
  // Aberta a conversa, ela fica: se a IA cair no meio (a chave saiu), o aviso vai no lugar do campo e o que já foi
  // respondido continua à vista.
  const [abriu, setAbriu] = useState(false)
  // A IA pode ser ligada e a Meta Ads conectada em Integrações (nesta aba ou em outra): reabrir o painel ou voltar à
  // janela relê as duas.
  const reler = useCallback(() => Promise.all([lerFontes(), lerIa()]), [lerFontes, lerIa])
  const [tentando, setTentando] = useState(false)
  const tentarDeNovo = () => {
    setTentando(true)
    void reler().finally(() => setTentando(false))
  }
  const { open } = useAskContext()
  const primeiraLeitura = useRef(true)
  useEffect(() => {
    if (primeiraLeitura.current) {
      primeiraLeitura.current = false
      return
    }
    if (open) void reler()
  }, [open, reler])
  useEffect(() => {
    const aoVoltar = () => void reler()
    window.addEventListener("focus", aoVoltar)
    return () => window.removeEventListener("focus", aoVoltar)
  }, [reler])
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  const semDado = !!fontes && !temDado(conexao)
  const desligada = !!ia && !ia.ligada
  // Sem a Meta Ads a conversa abre do mesmo jeito (PD-089): a IA responde com o que a pessoa mandar (print, pergunta) e
  // diz que os números da conta entram quando a Meta estiver conectada. Só a IA desligada fecha o painel.
  if (fontes && ia && !desligada && !abriu) setAbriu(true)
  if (abriu && ia) return <Painel empresa={empresa} ia={ia} lerSaldo={lerIa} semMeta={semDado} conexao={conexao} />
  if (desligada) return <AskPanelSemDado empresa={empresa} semDado={semDado} iaDesligada={desligada} gerente={ia?.gerente} />
  // A leitura não voltou (rede, API fora): diz isso e deixa tentar de novo, em vez do esqueleto sem fim.
  if (!tentando && ((!fontes && erroDasFontes) || (!ia && erroDaIa))) return <AskPanelSemDado empresa={empresa} falhou={tentarDeNovo} />
  return <AskPanelSemDado empresa={empresa} carregando />
}

function Painel({ empresa, ia, lerSaldo, semMeta, conexao }: { empresa: EmpresaReal; ia: EstadoDaIa; lerSaldo: () => Promise<void>; semMeta: boolean; conexao: Conexao | undefined }) {
  const { open, setOpen, expanded, setExpanded, pinContext, pinned, screen, repin, conversaPedida, atenderConversa, pergunta, arquivosDaPergunta, perguntar } = useAskContext()
  const { periodo, comparar } = usePeriodoReal()
  const ctx = pinned ?? screen
  const [conversas, setConversas] = useState<ConversaSalva[]>([])
  // O aviso da última pergunta: um texto, ou a IA desligada no meio da conversa (o 503 `ia_sem_configuracao`).
  const [aviso, setAviso] = useState<string | null>(null)
  const [iaCaiu, setIaCaiu] = useState(false)
  const [libs, setLibs] = useState<{ Chat: ChatClass; Transport: TransportClass } | null>(null)
  const [chat, setChat] = useState<Chat<MensagemDaIa> | null>(null)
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
    (l: { Chat: ChatClass; Transport: TransportClass }, id: string, messages: MensagemDaIa[]) =>
      new l.Chat<MensagemDaIa>({
        id,
        messages,
        transport: new l.Transport<MensagemDaIa>({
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
          const codigo = /"erro":"(\w+)"/.exec(e.message)?.[1] ?? ""
          if (codigo === "ia_sem_configuracao") setIaCaiu(true)
          else setAviso(ERROS[codigo] ?? "Não foi possível responder agora. Tente de novo.")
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

  // A IA desligada no espaço bloqueia a pergunta; o 503 no meio da conversa dá o mesmo aviso até a próxima pergunta.
  const desligada = !ia.ligada
  const bloqueado = desligada
  const leImagem = ia.modelo?.imagem !== false

  // Um envio por vez: enquanto as imagens sobem (1 a 3 s), nenhuma sugestão sai e a conversa não troca. Sem isso, a
  // sugestão e a pergunta com imagem iam juntas para o mesmo Chat (duas cobranças, mensagens misturadas), ou a pergunta
  // caía numa conversa que já não estava na tela. As refs leem o valor de agora depois do `await`.
  const [enviando, setEnviando] = useState(false)
  const enviandoRef = useRef(false)
  const chatRef = useRef(chat)
  const bloqueadoRef = useRef(bloqueado)
  useEffect(() => {
    chatRef.current = chat
    bloqueadoRef.current = bloqueado
  }, [chat, bloqueado])
  // As imagens que já subiram numa tentativa que falhou no meio (uma de três deu erro): tentar de novo reaproveita, sem
  // gravar a mesma imagem duas vezes. A chave é o conteúdo (o data URL que o campo entrega).
  const subidas = useRef(new Map<string, FileUIPart>())

  // A conversa começada na caixa do Início (PD-135): o painel continua a mesma, com as mensagens que a tela já tem (a
  // gravação no banco pode ainda não ter terminado) e o contexto dela.
  useEffect(() => {
    if (!libs || !conversaPedida || enviandoRef.current) return
    subidas.current.clear()
    setAviso(null)
    setIaCaiu(false)
    pinContext(conversaPedida.contexto)
    setChat(novoChat(libs, conversaPedida.id, conversaPedida.mensagens))
    atenderConversa()
  }, [libs, conversaPedida, novoChat, pinContext, atenderConversa])

  const subirImagens = async (arquivos: FileUIPart[]): Promise<FileUIPart[]> => {
    const imagens = arquivos.filter((f) => f.mediaType?.startsWith("image/")).slice(0, MAXIMO_DE_ANEXOS)
    const resultados = await Promise.all(
      imagens.map(async (f) => {
        const ja = subidas.current.get(f.url)
        if (ja) return { ok: true as const, parte: ja }
        const r = await enviarAnexo(empresa.id, f)
        if (r.ok) subidas.current.set(f.url, r.parte)
        return r
      }),
    )
    const falha = resultados.find((r) => !r.ok)
    if (falha || !resultados.length) throw new Error(TEXTO_DO_ERRO_DE_ANEXO[falha?.erro ?? ""] ?? "Não foi possível enviar a imagem. Tente de novo.")
    return resultados.flatMap((r) => (r.ok ? [r.parte] : []))
  }

  /**
   * A pergunta, com as imagens enviadas antes (PD-089). Falhou o envio: rejeita com o texto. `false`: não saiu (outro
   * envio subindo, resposta em andamento, sem saldo ou a conversa mudou); o campo guarda tudo nos dois casos.
   */
  const send = async (texto: string, arquivos: FileUIPart[] = []): Promise<boolean> => {
    const q = texto.trim()
    const atual = chat
    if (!atual || enviandoRef.current || respondendo(atual) || bloqueado || (!q && !arquivos.length)) return false
    setAviso(null)
    setIaCaiu(false)
    let imagens: FileUIPart[] = []
    if (arquivos.length) {
      enviandoRef.current = true
      setEnviando(true)
      try {
        imagens = await subirImagens(arquivos)
      } finally {
        enviandoRef.current = false
        setEnviando(false)
      }
      // Enquanto subia, a conversa pode ter mudado ou o saldo acabado: a pergunta não sai.
      if (chatRef.current !== atual || respondendo(atual) || bloqueadoRef.current) return false
      subidas.current.clear()
    }
    const at = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    // Não espera a resposta: o campo já fica livre e o status mostra as consultas.
    void atual.sendMessage({ parts: [...imagens, ...(q ? [{ type: "text" as const, text: q }] : [])], metadata: { at } })
    return true
  }
  // A pergunta que outra tela mandou (a primeira tela de Agentes · PD-141): sai numa conversa nova assim que o painel fica
  // pronto. A conversa em andamento fica na lista.
  useEffect(() => {
    if (!pergunta || !libs || !chat || bloqueado || enviandoRef.current || respondendo(chat)) return
    const q = pergunta.trim().slice(0, 4000)
    const imagens = arquivosDaPergunta
    // Fora do corpo do efeito (e cancelável): no modo estrito o efeito roda duas vezes, e a pergunta sai uma só.
    const t = window.setTimeout(() => {
      perguntar(null)
      if (!q) return
      const alvo = chat.messages.length ? novoChat(libs, crypto.randomUUID(), []) : chat
      if (alvo !== chat) setChat(alvo)
      repin()
      setAviso(null)
      setIaCaiu(false)
      const at = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      void alvo.sendMessage({ parts: [...imagens, { type: "text", text: q }], metadata: { at } })
    }, 0)
    return () => window.clearTimeout(t)
    // `repin` muda a cada tela; só a pergunta nova conta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pergunta, libs, chat, bloqueado, novoChat, perguntar])

  // Troca de contexto e Útil / Não útil: a tela muda as mensagens sem o modelo e grava a conversa inteira.
  const persist = (mensagens: MensagemDaIa[]) => {
    if (!chat) return
    const pergunta = mensagens.find((m) => m.role === "user")
    const primeira = pergunta ? textoDaMensagem(pergunta) : ""
    const titulo = ativa?.titulo ?? (primeira ? primeira.charAt(0).toUpperCase() + primeira.slice(1, 42) : pergunta ? "Imagem anexada" : "Conversa")
    void gravarConversa(empresa.id, chat.id, { titulo, contexto: ativa?.contexto ?? ctx, periodo: periodo.rotulo, mensagens }).then(() => lerConversas())
  }
  const nova = () => {
    if (!libs || enviandoRef.current) return
    subidas.current.clear()
    setAviso(null)
    setIaCaiu(false)
    setChat(novoChat(libs, crypto.randomUUID(), []))
    repin()
  }
  const abrir = async (id: string) => {
    if (!libs || enviandoRef.current) return
    const r = await abrirConversa(id)
    // Uma pergunta com imagem começou a subir enquanto a conversa carregava: fica a que está na tela.
    if (enviandoRef.current) return
    if (!r.ok) return setAviso("Não foi possível abrir a conversa.")
    subidas.current.clear()
    // A conversa carrega o próprio contexto: retomar não herda os chips da tela atual.
    pinContext(r.dados.contexto)
    setAviso(null)
    setChat(novoChat(libs, r.dados.id, r.dados.mensagens))
  }

  const nota = (
    <>
      {desligada || iaCaiu ? (
        <div role="status" className="rounded-xl bg-muted/60 px-3 py-2">
          <IaDesligada empresa={empresa} gerente={ia.gerente} onNavigate={() => setOpen(false)} compacto />
        </div>
      ) : aviso ? (
        <p role="status" className="rounded-xl bg-muted/60 px-3 py-2 text-xs">
          {aviso}
        </p>
      ) : (
        // Sem dado da Meta Ads: importando o histórico (sem ação), ou não conectada (quem conecta é o Administrador; o
        // Membro não tem o botão em Integrações, então lê a quem pedir).
        semMeta && (
          <p role="status" className="rounded-xl bg-muted/60 px-3 py-2 text-xs">
            {conexao?.estado === "primeira_sincronizacao" ? (
              `A Meta Ads está importando o histórico da ${conexao.contaNome ?? "conta"}. Até terminar, a IA responde com o que você mandar, como o print do Gerenciador de Anúncios.`
            ) : empresa.perfil === "administrador" ? (
              <>
                A Meta Ads ainda não está conectada nesta empresa. A IA responde com o que você mandar, como o print do Gerenciador de Anúncios, e passa a ler os números da conta quando ela estiver conectada.{" "}
                <Link to="/integrations?categoria=midia" onClick={() => setOpen(false)} className="text-link underline-offset-2 hover:underline">
                  Conectar a Meta Ads
                </Link>
              </>
            ) : (
              "A Meta Ads ainda não está conectada nesta empresa. A IA responde com o que você mandar, como o print do Gerenciador de Anúncios; peça ao Administrador da empresa para conectá-la em Integrações."
            )}
          </p>
        )
      )}
    </>
  )
  // O modelo que responde (PD-088), discreto abaixo do campo.
  const rodape = ia.modelo && !desligada && !iaCaiu ? `${ia.modelo.nome} responde` : null
  const sugestoes = sugestoesIniciais(ctx, vocabDe(empresa.vocabulario))

  // A conversa é desenhada uma vez só, num nó próprio que muda de lugar entre o painel e a gaveta expandida (e sai da
  // página com o painel fechado). Sem isso, expandir, recolher ou fechar montava a conversa de novo e perdia o rascunho,
  // as imagens escolhidas e o erro de um envio que ainda subia.
  const [no] = useState(() => {
    const d = document.createElement("div")
    d.className = "flex min-h-0 flex-1 flex-col"
    return d
  })
  const composer = useCallback(() => no.querySelector<HTMLElement>("#ask-composer"), [no])
  const hospedar = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el || no.parentElement === el) return
      el.appendChild(no)
      requestAnimationFrame(() => {
        // Mudar o nó de lugar zera a rolagem: a conversa reaberta (abrir, expandir, recolher) volta ao fim, onde estava a
        // última resposta, sem rolar até lá.
        const rolagem = no.querySelector<HTMLElement>('[role="log"]')?.firstElementChild
        if (rolagem instanceof HTMLElement) rolagem.scrollTop = rolagem.scrollHeight
        // Abrir, expandir ou recolher leva o foco ao campo (PD-025), como na primeira abertura.
        composer()?.focus({ preventScroll: true })
      })
    },
    [no, composer],
  )

  const conversa = (largo: boolean) =>
    chat ? (
      <Suspense fallback={<Carregando />}>
        <AskConversation
          key={chat.id}
          chat={chat}
          company={empresa.nome}
          period={periodo.rotulo}
          onSend={send}
          enviando={enviando}
          onPersist={persist}
          onNewConversation={nova}
          onNavigate={largo ? () => setOpen(false) : undefined}
          wide={largo}
          autoFocus
          bloqueado={bloqueado}
          nota={nota}
          sugestoes={sugestoes}
          leImagem={leImagem}
          rodape={rodape}
          soltarNaJanela={open}
        />
      </Suspense>
    ) : (
      <Carregando />
    )

  // O portal fica sempre na mesma posição: trocar entre o painel e a gaveta não desmonta a conversa.
  return (
    <>
      {createPortal(conversa(expanded), no)}
      {open &&
        (expanded ? (
          <Sheet open onOpenChange={(v) => !v && setExpanded(false)}>
            <SheetContent
              side="right"
              showCloseButton={false}
              initialFocus={() => composer() ?? true}
              className="gap-0 data-[side=right]:w-[min(1100px,94vw)] data-[side=right]:sm:max-w-none"
              aria-describedby={undefined}
            >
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
                  <button type="button" onClick={nova} disabled={enviando} className={cn("flex items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:pointer-events-none disabled:opacity-50", !ativa && "bg-muted font-medium")}>
                    <Plus aria-hidden className="size-3.5" />
                    Nova conversa
                  </button>
                  {conversas.map((c) => (
                    <button key={c.id} type="button" onClick={() => void abrir(c.id)} disabled={enviando} aria-current={ativa?.id === c.id ? "true" : undefined} className={cn("flex flex-col rounded-md px-2 py-1.5 text-left hover:bg-muted disabled:pointer-events-none disabled:opacity-50", ativa?.id === c.id && "bg-muted")}>
                      <span className="truncate text-sm font-medium">{c.titulo}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {quando(c.atualizadaEm)} · {c.contexto.scope}
                      </span>
                    </button>
                  ))}
                </aside>
                <div ref={hospedar} className="flex min-h-0 flex-col" />
              </div>
            </SheetContent>
          </Sheet>
        ) : (
          <aside className={PAINEL_FLUTUANTE} role="complementary" aria-label="Perguntar à IA" data-slot="ask-panel">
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
            <div ref={hospedar} className="flex min-h-0 flex-1 flex-col" />
          </aside>
        ))}
    </>
  )
}

/** "hoje, 14:05" · "30 set". */
function quando(instante: string): string {
  const d = new Date(instante)
  const dia = d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
  if (dia === hojeEmBrasilia()) return `hoje, ${d.toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}`
  return diaCurto(dia)
}
