import { Chat, useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type FileUIPart } from "ai"
import { ChevronDown, Copy } from "lucide-react"
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react"
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageAction, MessageActions, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task"
import { COMPRAR_CREDITOS, CreditsNote, PECA_CREDITOS } from "@/components/domain/credits-note"
import { ToolResult } from "@/components/domain/tool-result"
import { AnswerBlocks } from "@/components/shell/ask-answer"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import { AgentAbout } from "@/features/agents/components/agent-about"
import { AvisoDaIa } from "@/features/agents/components/aviso-da-ia"
import { Campo, type ChipDoCampo } from "@/features/agents/components/campo"
import { Deliverable } from "@/features/agents/components/deliverable"
import { Proposta } from "@/features/agents/components/proposta"
import { Topo } from "@/features/agents/components/topo"
import { baixarEntrega, entregaEmMarkdown } from "@/features/agents/exportar"
import { useMarketingOs, type ValorDoMarketingOs } from "@/features/agents/use-marketing-os"
import {
  abrirConversaDoAgente,
  anexarEntregaAoAchado,
  avaliarMensagem,
  chipsDoContexto,
  contextoDaUrl,
  creditosEm,
  paramsDoContexto,
  responderProposta,
  temContexto,
  urlDaConversa,
  useNomesDoContexto,
  type AgenteNaTela,
  type ContextoFixado,
  type EstadoDaMeta,
  type FaltaDoAgente,
  type MensagemDoAgente,
  type MetadadosDoAgente,
  type SugestaoDoAgente,
} from "@/lib/conta/agentes"
import { enviarAnexos, TEXTO_DO_ERRO_DE_ANEXO, useUrlDoAnexo } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"
import { renovaEm } from "@/lib/conta/ia"
import type { Feedback } from "@/lib/ia/resposta"
import { cn } from "@/lib/utils"

// 06.1 Conversa com o agente (PD-085 · PD-090 · contrato 06.1): o agente roda no servidor (server/rotas/agentes.ts) e fala
// com a tela pelo transporte padrão do AI SDK, com o token da sessão. A tela manda só a mensagem nova: o histórico é o que o
// servidor gravou, e o turno está gravado quando a resposta termina. Pedir e responder às perguntas dele não gastam; o
// botão "Gerar … · N créditos" gera a entrega (cobrada no servidor quando chega); depois dela, só a resposta com dado custa
// 1 crédito. `?conversa=` abre uma conversa da barra; `?campanha=` · `?achado=` · `?material=` fixam o contexto da nova.

type Parte = MensagemDoAgente["parts"][number]
type ParteDeFerramenta = Extract<Parte, { toolCallId: string }>

const LINK = "font-medium text-link underline-offset-2 hover:underline"
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })
/** O que cada leitura é, para a linha "Consultou …" (o servidor manda o mesmo título; conversa antiga pode não ter). */
const NOMES: Record<string, string> = {
  consultar_midia: "Meta Ads",
  detalhar_midia: "Campanhas, conjuntos e anúncios",
  buscar_metas: "Metas",
  buscar_achados: "Achados",
  contexto_da_empresa: "Contexto da empresa",
  anuncios: "Anúncios",
}

const ehFerramenta = (p: Parte): p is ParteDeFerramenta => "toolCallId" in p
const voltou = (p: ParteDeFerramenta) => p.state === "output-available" || p.state === "output-error"
const nomeDe = (p: ParteDeFerramenta) => p.title ?? NOMES[p.type === "dynamic-tool" ? p.toolName : p.type.slice(5)] ?? "Consulta"
const emFrase = (s: string) => (/^[A-Z]{2,}|^Meta/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))

const ERROS: Record<string, string> = {
  ia_sem_configuracao: "A IA do espaço não está conectada. Quem gerencia o espaço conecta em Integrações.",
  dados_invalidos: "A mensagem não pôde ser enviada. Confira o texto e as imagens e tente de novo.",
  nao_encontrado: "Esta conversa não existe mais ou é de outro agente.",
  sem_permissao: "Você não tem acesso a esta empresa.",
  sem_sessao: "A sessão expirou. Entre de novo para continuar.",
  conversa_longa: "Esta conversa chegou ao tamanho máximo. Continue numa conversa nova com este agente; esta fica guardada na barra.",
}
/** Erros em que tentar de novo não adianta. */
const SEM_REPETIR = new Set(["nao_encontrado", "sem_permissao", "conversa_longa", "dados_invalidos"])

type AvisoDaConversa = { texto: string; repetir?: boolean; acao?: { to: string; rotulo: string } }
function codigoDoErro(e: Error): string {
  return /"erro":"(\w+)"/.exec(e.message)?.[1] ?? (/fetch|network/i.test(e.message) ? "sem_conexao" : "erro")
}

/** Título provisório na barra, o mesmo do servidor (o título da IA chega com a primeira resposta). */
function tituloProvisorio(texto: string, a: AgenteNaTela): string {
  const t = texto.replace(/\s+/g, " ").trim().replace(/[?!.]+$/, "")
  if (!t) return `Conversa com o ${a.nome.charAt(0).toLowerCase()}${a.nome.slice(1)}`
  return t.length > 60 ? `${t.charAt(0).toUpperCase()}${t.slice(1, 59).trimEnd()}…` : t.charAt(0).toUpperCase() + t.slice(1)
}

/** O contexto como o servidor aceita (sem o agente que a conversa gravou junto). */
function paraServidor(c: ContextoFixado | null | undefined): ContextoFixado {
  if (!c) return {}
  return {
    ...(c.campanha?.id ? { campanha: { id: c.campanha.id, ...(c.campanha.nome ? { nome: c.campanha.nome.slice(0, 200) } : {}) } } : {}),
    ...(c.achado?.id ? { achado: { id: c.achado.id, ...(c.achado.titulo ? { titulo: c.achado.titulo.slice(0, 200) } : {}) } } : {}),
    ...(c.material?.id ? { material: { id: c.material.id, ...(c.material.titulo ? { titulo: c.material.titulo.slice(0, 200) } : {}) } } : {}),
  }
}

async function cabecalhos(): Promise<Record<string, string>> {
  const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function textoDaMensagem(m: MensagemDoAgente, agente: string): string {
  return m.parts
    .map((p) => {
      if (p.type === "text") return p.text
      if (p.type === "data-deliverable") return entregaEmMarkdown(p.data.entrega, agente)
      if (p.type === "data-answer") return [p.data.note, p.data.evidence.dado, p.data.evidence.interpretacao, p.data.evidence.hipotese, p.data.evidence.recomendacao].filter(Boolean).join("\n")
      return ""
    })
    .filter(Boolean)
    .join("\n\n")
}

// ─── A rota ──────────────────────────────────────────────────────────────────────────────────────────────────────

export function ConversaComAgente() {
  const mos = useMarketingOs()
  const { agentId } = useParams()
  const agente = mos.agenteDe(agentId)

  if (!mos.catalogo)
    return (
      <>
        <Topo>
          <span className="truncate text-sm font-medium">Marketing OS</span>
        </Topo>
        {mos.erroDoCatalogo ? (
          <p className="p-6 text-sm text-muted-foreground">Não foi possível carregar o agente. Recarregue a página.</p>
        ) : (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-6" aria-busy="true" aria-label="Carregando o agente">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}
      </>
    )
  if (!agente)
    return (
      <>
        <Topo>
          <span className="truncate text-sm font-medium">Marketing OS</span>
        </Topo>
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 p-6">
          <h1 className="font-display text-2xl font-semibold">Agente não encontrado</h1>
          <Link to="/agents" className={cn(LINK, "text-sm")}>
            Escolher um agente
          </Link>
        </div>
      </>
    )
  return <Sessao mos={mos} agente={agente} />
}

// ─── A sessão: qual conversa está aberta ─────────────────────────────────────────────────────────────────────────

type EstadoDaSessao = {
  /** A conversa da URL, ou "nova:<chave da navegação>" para uma conversa nova. */
  alvo: string
  /** O id da conversa: o da URL, ou o que a nova ganha no primeiro envio. */
  id: string | null
  chat: Chat<MensagemDoAgente> | null
  carregando: boolean
  erro: string | null
  contexto: ContextoFixado
}

function inicial(alvo: string, conversa: string | null, params: URLSearchParams): EstadoDaSessao {
  return conversa
    ? { alvo, id: conversa, chat: null, carregando: true, erro: null, contexto: {} }
    : { alvo, id: null, chat: null, carregando: false, erro: null, contexto: contextoDaUrl(params) }
}

function Sessao({ mos, agente }: { mos: ValorDoMarketingOs; agente: AgenteNaTela }) {
  const { empresa, ia, catalogo, anotarConversa, lerConversas, lerIa, favoritos, alternarFavorito } = mos
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const conversaDaUrl = params.get("conversa")
  const alvo = conversaDaUrl ?? `nova:${location.key}`

  const [s, setS] = useState<EstadoDaSessao>(() => inicial(alvo, conversaDaUrl, params))
  // Outra conversa (ou Nova conversa) pela URL: a sessão recomeça. A conversa nova que acabou de pôr o próprio id na URL
  // (no primeiro envio) segue a mesma, sem recarregar no meio da resposta.
  if (alvo !== s.alvo && !(conversaDaUrl && conversaDaUrl === s.id)) setS(inicial(alvo, conversaDaUrl, params))

  const [aviso, setAviso] = useState<AvisoDaConversa | null>(null)
  const [sobre, setSobre] = useState(false)
  const [enviandoAnexos, setEnviandoAnexos] = useState(false)
  const campoRef = useRef<HTMLTextAreaElement>(null)
  // A barra relê a lista depois da resposta (e de novo um pouco depois, para o título da IA que chega atrasado). Saindo da
  // conversa, a releitura atrasada pendente para, e a resposta que terminar depois não agenda outra.
  const releituras = useRef<{ vivo: boolean; timers: number[] }>({ vivo: true, timers: [] })
  useEffect(() => {
    const r = releituras.current
    r.vivo = true
    return () => {
      r.vivo = false
      r.timers.forEach((x) => window.clearTimeout(x))
      r.timers = []
    }
  }, [])

  const contexto = useNomesDoContexto(empresa.id, s.contexto)
  const saldo = ia?.saldo ?? catalogo?.saldo ?? 0
  const custoResposta = catalogo?.custoResposta ?? 1
  const aceitaImagem = ia?.modelo?.imagem !== false
  const iaDesligada = !!ia && !ia.ligada
  const falta = agente.precisa ?? null

  const criarChat = useCallback(
    (agenteId: string, id: string, mensagens: MensagemDoAgente[], ctx: ContextoFixado) =>
      new Chat<MensagemDoAgente>({
        id,
        messages: mensagens,
        transport: new DefaultChatTransport<MensagemDoAgente>({
          api: urlDaConversa(empresa.id, agenteId),
          // Só a mensagem nova: o servidor conversa a partir do histórico gravado.
          prepareSendMessagesRequest: async ({ id: conversa, messages }) => ({
            headers: await cabecalhos(),
            body: { id: conversa, message: messages[messages.length - 1], ...(temContexto(ctx) ? { contexto: paraServidor(ctx) } : {}) },
          }),
        }),
        // O título gerado pela IA chega junto com a primeira resposta e troca o provisório na barra.
        onData: (parte) => {
          if (parte.type === "data-titulo") anotarConversa({ id, titulo: parte.data.titulo })
        },
        // O débito e a gravação são do servidor (o turno já está gravado quando a resposta termina): aqui o saldo e a barra
        // voltam a ser lidos.
        onFinish: () => {
          void lerIa()
          lerConversas()
          if (releituras.current.vivo) releituras.current.timers.push(window.setTimeout(lerConversas, 5000))
        },
        onError: (e) => {
          const codigo = codigoDoErro(e)
          setAviso({
            texto: ERROS[codigo] ?? "Não foi possível responder agora. Nada foi cobrado.",
            repetir: !SEM_REPETIR.has(codigo),
            ...(codigo === "conversa_longa" ? { acao: { to: `/agents/${agenteId}`, rotulo: "Nova conversa" } } : {}),
          })
          void lerIa()
        },
      }),
    [empresa.id, anotarConversa, lerConversas, lerIa],
  )

  // Conversa da barra: lê do servidor e cria o chat com as mensagens. De outro agente, a URL passa a dizer o certo.
  useEffect(() => {
    if (!s.carregando || !s.id) return
    const id = s.id
    let vivo = true
    void abrirConversaDoAgente(id).then((r) => {
      if (!vivo) return
      const d = r.ok ? r.dados : null
      if (!d || !d.agente) {
        setS((x) => (x.id === id ? { ...x, carregando: false, erro: r.ok ? "nao_encontrado" : r.erro } : x))
        return
      }
      const ctx = paraServidor(d.contexto)
      setS((x) => (x.id === id ? { ...x, carregando: false, chat: criarChat(d.agente as string, id, Array.isArray(d.mensagens) ? d.mensagens : [], ctx), contexto: ctx } : x))
      if (d.agente !== agente.id) navigate(`/agents/${d.agente}?conversa=${encodeURIComponent(id)}`, { replace: true })
    })
    return () => {
      vivo = false
    }
  }, [s.carregando, s.id, agente.id, criarChat, navigate])

  useAskScreenContext("Marketing OS", [`Agente: ${agente.nome}`, ...chipsDoContexto(contexto).map((c) => c.texto)])

  /** A conversa nova ganha id e chat no primeiro envio, e o id vai para a URL (voltar da compra de créditos reabre ela). */
  const iniciar = (): Chat<MensagemDoAgente> => {
    if (s.chat) return s.chat
    const id = crypto.randomUUID()
    const chat = criarChat(agente.id, id, [], contexto)
    setS((x) => ({ ...x, id, chat }))
    navigate(`/agents/${agente.id}?conversa=${id}`, { replace: true })
    return chat
  }

  const ocupado = (c: Chat<MensagemDoAgente> | null) => enviandoAnexos || c?.status === "submitted" || c?.status === "streaming"

  const mandar = (texto: string | undefined, arquivos: FileUIPart[], meta: Partial<MetadadosDoAgente> = {}) => {
    const nova = !s.chat
    const chat = iniciar()
    const agora = new Date().toISOString()
    anotarConversa(nova ? { id: chat.id, titulo: tituloProvisorio(texto ?? "", agente), agente: agente.id, atualizada: agora, criada: agora, fixada: false, salva: false } : { id: chat.id, atualizada: agora })
    setAviso(null)
    const metadata: MetadadosDoAgente = { at: agora, ...meta }
    if (texto) void chat.sendMessage({ text: texto, ...(arquivos.length ? { files: arquivos } : {}), metadata })
    else void chat.sendMessage({ files: arquivos, metadata })
  }

  /** O envio do campo: sobe as imagens primeiro (a mensagem leva só a referência · PD-089). Falhou: texto e imagens ficam. */
  const enviar = async ({ text, files }: PromptInputMessage) => {
    const devolver = () => {
      const campo = campoRef.current
      if (campo && !campo.value) campo.value = text
    }
    const texto = text.trim()
    if (ocupado(s.chat) || falta || iaDesligada) {
      devolver()
      throw new Error("ocupado")
    }
    if (!texto && files.length === 0) return
    if (texto.length > 4000) {
      setAviso({ texto: "A mensagem passa de 4.000 caracteres. Divida em duas." })
      devolver()
      throw new Error("longa")
    }
    let partes: FileUIPart[] = []
    if (files.length) {
      if (!aceitaImagem) {
        setAviso({ texto: "O modelo de IA escolhido pelo espaço não lê imagens. Envie o texto, ou troque o modelo em Integrações." })
        devolver()
        throw new Error("sem_imagem")
      }
      setEnviandoAnexos(true)
      const r = await enviarAnexos(empresa.id, files)
      setEnviandoAnexos(false)
      if (r.erro || r.partes.length === 0) {
        setAviso({ texto: TEXTO_DO_ERRO_DE_ANEXO[r.erro ?? ""] ?? "Não foi possível enviar a imagem. Tente de novo." })
        devolver()
        throw new Error(r.erro ?? "anexo")
      }
      partes = r.partes
    }
    mandar(texto || undefined, partes)
  }

  const chips: ChipDoCampo[] = chipsDoContexto(contexto)
  // Antes do primeiro envio, o contexto que veio da URL ainda pode sair.
  const tirarChip = s.chat ? undefined : (k: ChipDoCampo["chave"]) => setS((x) => ({ ...x, contexto: { ...x.contexto, [k]: undefined } }))

  const avisoDeFalta = falta && <AvisoDeFalta falta={falta} />
  const avisoSemMidia = !falta && agente.semMidia && <AvisoSemMidia meta={catalogo?.meta} />
  const dicaAntes = falta ? undefined : `Pedir não gasta. A entrega custa ${creditosEm(agente.custo)}.`
  const fav = favoritos.includes(agente.id)
  const campoComum = {
    campoRef,
    rotulo: `Mensagem para ${agente.nome}`,
    desligado: !!falta || iaDesligada,
    aceitaImagem,
    chips,
    onTirarChip: tirarChip,
    onEnviar: enviar,
    onErroDeAnexo: (texto: string) => setAviso({ texto }),
  }

  let corpo: ReactNode
  if (s.carregando)
    corpo = (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-6" aria-busy="true" aria-label="Carregando a conversa">
        <Skeleton className="ml-auto h-10 w-64" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  else if (!s.chat && s.erro)
    corpo = (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 p-6 text-sm">
        <p className="font-medium">{s.erro === "nao_encontrado" ? "Conversa não encontrada." : "Não foi possível abrir a conversa."}</p>
        <p className="text-muted-foreground">
          {s.erro === "nao_encontrado" ? "Ela pode ter sido excluída, ou é de outra pessoa. " : "Confira a conexão e tente de novo. "}
          <Link to={`/agents/${agente.id}`} className={LINK}>
            Começar uma conversa nova
          </Link>
        </p>
      </div>
    )
  else if (s.chat)
    corpo = (
      <ConversaAtiva
        key={s.chat.id}
        chat={s.chat}
        agente={agente}
        mos={mos}
        saldo={saldo}
        custoResposta={custoResposta}
        contexto={contexto}
        aviso={aviso}
        onAviso={setAviso}
        avisoDeFalta={avisoDeFalta}
        iaDesligada={iaDesligada}
        enviandoAnexos={enviandoAnexos}
        mandar={mandar}
        campo={campoComum}
      />
    )
  else
    corpo = (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center gap-5 px-4 py-10">
          <div className="flex flex-col items-center gap-2 text-center">
            <p className="text-xl font-semibold text-balance">{agente.nome}</p>
            <p className="max-w-lg text-sm text-pretty text-muted-foreground">
              {contexto.achado?.titulo ? `Aberto a partir do achado "${contexto.achado.titulo}". ` : ""}
              {agente.resumo} Lê sozinho: {agente.leSozinho.charAt(0).toLowerCase() + agente.leSozinho.slice(1)}.
            </p>
            {agente.semNumero && <p className="text-xs text-muted-foreground">Sem CRM conectado, este agente entrega o modelo sem número.</p>}
          </div>
          {avisoDeFalta}
          {avisoSemMidia}
          {iaDesligada && <AvisoDaIa empresa={empresa} />}
          {!falta && !iaDesligada && <CreditsNote compact falta={{ custo: agente.custo, oque: "Cada entrega" }} real={{ saldo, renova: renovaEm() }} />}
          {aviso && <Aviso aviso={aviso} />}
          <Campo {...campoComum} placeholder={`Peça ao ${agente.nome.charAt(0).toLowerCase()}${agente.nome.slice(1)}…`} dica={iaDesligada ? undefined : dicaAntes} status={enviandoAnexos ? "submitted" : "ready"} ocupado={enviandoAnexos} onParar={() => undefined} autoFocus={window.matchMedia("(pointer: fine)").matches} alto />
          {!falta && !iaDesligada && agente.starters.length > 0 && (
            <div role="group" aria-label="Sugestões para começar" className="flex flex-col">
              {agente.starters.map((t) => (
                <Suggestion
                  key={t}
                  suggestion={t}
                  onClick={() => mandar(t, [])}
                  disabled={enviandoAnexos}
                  variant="ghost"
                  className="h-auto min-h-10 w-full justify-start rounded-md border-b px-3 py-2 text-left font-normal whitespace-normal last:border-b-0"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    )

  return (
    <>
      <Topo direita={<span className="max-sm:hidden">Entrega: {creditosEm(agente.custo)}</span>}>
        <h1 className="min-w-0">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="max-w-full gap-1 px-2 font-medium" />}>
              <span className="truncate">{agente.nome}</span>
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-72">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="font-normal text-foreground/80">{agente.resumo}</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSobre(true)}>Sobre o agente</DropdownMenuItem>
              <DropdownMenuItem onClick={() => alternarFavorito(agente.id)}>{fav ? "Tirar dos favoritos" : "Favoritar agente"}</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate(`/agents/${agente.id}`)}>Nova conversa com este agente</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate(s.chat ? "/agents" : `/agents${temContexto(contexto) ? `?${paramsDoContexto(contexto)}` : ""}`)}>Trocar de agente</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </h1>
        <span className="hidden min-w-0 flex-1 basis-0 truncate text-xs text-muted-foreground xl:block">{agente.resumo}</span>
      </Topo>

      {corpo}

      <Sheet open={sobre} onOpenChange={setSobre}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md">
          <SheetHeader className="border-b p-5 pr-12">
            <SheetTitle className="text-base font-semibold">{agente.nome}</SheetTitle>
            <SheetDescription>{agente.descricao}</SheetDescription>
          </SheetHeader>
          <div className="p-5">
            <AgentAbout agente={agente} custoResposta={custoResposta} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

/** Sem a fonte de que o agente depende (PD-090 · PD-095 · PD-127): o fato e o caminho; o agente não roda até conectar. */
function AvisoDeFalta({ falta }: { falta: FaltaDoAgente }) {
  const t =
    falta === "ga4"
      ? { texto: "Este agente lê o funil do site no GA4, que ainda não está conectado nesta empresa. Conecte o GA4 em Integrações para ele rodar.", to: "/integrations?categoria=site" }
      : { texto: "Este agente lê a loja (pedidos, receita e produtos), e nenhuma loja está conectada. Conecte a Nuvemshop em Integrações para ele rodar.", to: "/integrations?categoria=ecommerce" }
  return (
    <p className="rounded-xl bg-muted/60 px-3 py-2.5 text-sm">
      {t.texto}{" "}
      <Link to={t.to} className={LINK}>
        Abrir Integrações
      </Link>
    </p>
  )
}

/** Sem a Meta Ads com dado (PD-089): o agente que lê campanhas trabalha com o print e com o que a pessoa contar. */
function AvisoSemMidia({ meta }: { meta?: EstadoDaMeta }) {
  return (
    <p className="rounded-xl bg-muted/60 px-3 py-2.5 text-sm">
      {meta === "sincronizando"
        ? "A Meta Ads ainda está importando o histórico. Até lá, o agente trabalha com o print das campanhas que você anexar e com o que contar."
        : "A Meta Ads não está conectada nesta empresa. O agente trabalha com o print das campanhas que você anexar e com o que contar; os números da conta entram quando ela estiver conectada."}{" "}
      {meta !== "sincronizando" && (
        <Link to="/integrations" className={LINK}>
          Abrir Integrações
        </Link>
      )}
    </p>
  )
}

function Aviso({ aviso, onRepetir }: { aviso: AvisoDaConversa; onRepetir?: () => void }) {
  return (
    <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-muted/60 px-3 py-2 text-xs">
      {aviso.texto}
      {aviso.acao && (
        <Link to={aviso.acao.to} className={LINK}>
          {aviso.acao.rotulo}
        </Link>
      )}
      {aviso.repetir && onRepetir && (
        <Button variant="outline" size="xs" onClick={onRepetir}>
          Tentar de novo
        </Button>
      )}
    </p>
  )
}

/** A imagem anexada na mensagem: a referência `anexo:<id>` vira a imagem, buscada com a sessão. */
function ImagemAnexada({ url, nome }: { url: string; nome?: string }) {
  const src = useUrlDoAnexo(url)
  if (!src) return <span role="img" aria-label={nome ? `Imagem ${nome}` : "Imagem anexada"} className="block size-24 rounded-lg bg-muted" />
  return (
    <a href={src} target="_blank" rel="noreferrer" className="block size-24 overflow-hidden rounded-lg border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
      <img src={src} alt={nome || "Imagem anexada"} className="size-full object-cover" />
    </a>
  )
}

// ─── A conversa com mensagens ────────────────────────────────────────────────────────────────────────────────────

type PropsDoCampo = {
  campoRef: RefObject<HTMLTextAreaElement | null>
  rotulo: string
  desligado: boolean
  aceitaImagem: boolean
  chips: ChipDoCampo[]
  onTirarChip?: (c: ChipDoCampo["chave"]) => void
  onEnviar: (m: PromptInputMessage) => Promise<void>
  onErroDeAnexo: (texto: string) => void
}

function ConversaAtiva({
  chat,
  agente,
  mos,
  saldo,
  custoResposta,
  contexto,
  aviso,
  onAviso,
  avisoDeFalta,
  iaDesligada,
  enviandoAnexos,
  mandar,
  campo,
}: {
  chat: Chat<MensagemDoAgente>
  agente: AgenteNaTela
  mos: ValorDoMarketingOs
  saldo: number
  custoResposta: number
  contexto: ContextoFixado
  aviso: AvisoDaConversa | null
  onAviso: (a: AvisoDaConversa | null) => void
  avisoDeFalta: ReactNode
  iaDesligada: boolean
  enviandoAnexos: boolean
  mandar: (texto: string | undefined, arquivos: FileUIPart[], meta?: Partial<MetadadosDoAgente>) => void
  campo: PropsDoCampo
}) {
  const { empresa } = mos
  const navigate = useNavigate()
  const { messages, status, stop, setMessages, regenerate } = useChat<MensagemDoAgente>({ chat })
  const [respondendo, setRespondendo] = useState<string | null>(null)
  const [anexando, setAnexando] = useState<string | null>(null)
  const statusRef = useRef<HTMLParagraphElement>(null)

  const busy = status === "submitted" || status === "streaming" || enviandoAnexos
  const ultimaDoAgente = messages.findLast((m) => m.role === "assistant")
  const ultimaDaPessoa = messages.findLast((m) => m.role === "user")
  const indiceDaUltimaEntrega = messages.findLastIndex((m) => m.parts.some((p) => p.type === "data-deliverable"))
  const temEntrega = indiceDaUltimaEntrega >= 0
  const indiceDaUltimaProposta = messages.findLastIndex((m) => m.parts.some((p) => p.type === "data-proposta"))

  // O que a tela muda sem o modelo vai direto ao banco, só naquela parte da mensagem (o turno já está gravado quando a
  // resposta termina): Útil, a resposta à proposta e a entrega anexada ao achado.
  const [avaliando, setAvaliando] = useState(false)
  const avaliar = async (id: string, f: Feedback | undefined) => {
    if (busy || avaliando) return
    const antes = messages.find((m) => m.id === id)?.metadata?.feedback
    const trocar = (valor: Feedback | undefined) => setMessages((ms) => ms.map((m) => (m.id === id ? { ...m, metadata: { ...m.metadata, feedback: valor } } : m)))
    trocar(f)
    setAvaliando(true)
    const r = await avaliarMensagem(chat.id, id, f ?? null)
    setAvaliando(false)
    if (!r.ok) {
      trocar(antes)
      onAviso({ texto: "Não foi possível guardar a avaliação. Tente de novo." })
    }
  }

  /** Relê as mensagens gravadas (a proposta respondida em outra aba aparece como está). */
  const reler = async () => {
    const r = await abrirConversaDoAgente(chat.id)
    if (r.ok && Array.isArray(r.dados.mensagens)) setMessages(r.dados.mensagens)
  }

  const responderAProposta = async (msgId: string, propostaId: string, aceita: boolean) => {
    if (busy || respondendo) return
    setRespondendo(propostaId)
    const r = await responderProposta(empresa.id, { conversa: chat.id, mensagem: msgId, proposta: propostaId, aceita })
    setRespondendo(null)
    if (!r.ok) {
      if (r.erro === "ja_registrada") {
        onAviso({ texto: "Esta proposta já tinha resposta. A conversa mostra como ficou." })
        return void reler()
      }
      return onAviso({ texto: aceita ? "Não foi possível registrar a decisão. Tente de novo." : "Não foi possível registrar a recusa. Tente de novo." })
    }
    const { destino, anotada } = r.dados
    setMessages((ms) =>
      ms.map((m) =>
        m.id !== msgId
          ? m
          : {
              ...m,
              parts: m.parts.map((p): Parte => (p.type === "data-proposta" && p.data.id === propostaId ? { ...p, data: { ...p.data, estado: aceita ? "registrada" : "recusada", destino, ...(anotada ? { anotada: true } : {}) } } : p)),
            },
      ),
    )
  }

  /** A entrega vai para o histórico do achado de origem como nota (o estado dele não muda), uma vez. */
  const anexar = async (msgId: string, indice: number) => {
    const parte = messages.find((m) => m.id === msgId)?.parts[indice]
    if (!contexto.achado || !parte || parte.type !== "data-deliverable" || busy || anexando) return
    setAnexando(`${msgId}-${indice}`)
    const r = await anexarEntregaAoAchado(empresa.id, chat.id, { mensagem: msgId, parte: indice })
    setAnexando(null)
    if (!r.ok && r.erro !== "ja_registrada")
      return onAviso({ texto: r.erro === "nao_encontrado" ? "O achado de origem não está mais aberto." : "Não foi possível anexar ao achado. Tente de novo." })
    setMessages((ms) => ms.map((m) => (m.id !== msgId ? m : { ...m, parts: m.parts.map((x, j): Parte => (j === indice && x.type === "data-deliverable" ? { ...x, data: { ...x.data, anexada: true } } : x)) })))
  }

  // O botão e a sugestão com preço geram; o resto só conversa (PD-061).
  const gerar = (rotulo: string, ajuste?: string) => {
    if (busy) return
    manterFoco()
    mandar(rotulo, [], { gerar: true, ...(ajuste ? { ajuste } : {}) })
  }
  const escolher = (it: SugestaoDoAgente) => {
    if (busy) return
    if (it.acao === "gerar") return gerar(it.text, it.ajuste ?? it.text)
    manterFoco()
    mandar(it.text, [])
  }
  // A sugestão ou o botão que enviou some enquanto o agente responde: o foco vai para o campo (ou, no toque, para a frase
  // de status, sem abrir o teclado).
  function manterFoco() {
    requestAnimationFrame(() => (window.matchMedia("(pointer: fine)").matches ? campo.campoRef.current : statusRef.current)?.focus({ preventScroll: true }))
  }

  const sugestoes: SugestaoDoAgente[] = busy ? [] : (ultimaDoAgente?.parts.findLast((p) => p.type === "data-suggestions")?.data.items ?? [])
  const precoDe = (it: SugestaoDoAgente) => (it.acao === "gerar" ? creditosEm(agente.custo) : it.acao === "perguntar" ? creditosEm(custoResposta) : null)

  const gerandoAgora = busy && ultimaDaPessoa?.metadata?.gerar === true && !(ultimaDoAgente && messages.indexOf(ultimaDoAgente) > messages.indexOf(ultimaDaPessoa) && ultimaDoAgente.parts.some((p) => p.type === "data-deliverable"))
  const entregaNaUltima = ultimaDoAgente?.parts.findLast((p) => p.type === "data-deliverable")
  const frase = busy ? (gerandoAgora ? "O agente está montando a entrega." : "O agente está respondendo.") : ultimaDoAgente ? (entregaNaUltima?.type === "data-deliverable" ? `Entrega pronta: ${entregaNaUltima.data.entrega.titulo}.` : "Resposta pronta.") : ""
  const dica = temEntrega ? `Cada resposta com dado custa ${creditosEm(custoResposta)} e não refaz a entrega.` : `Pedir não gasta. A entrega custa ${creditosEm(agente.custo)}.`
  const ultimaEhDaPessoa = messages[messages.length - 1]?.role === "user"

  return (
    <>
      <Conversation className="min-h-0" aria-live="off">
        <ConversationContent className="@container mx-auto w-full max-w-3xl gap-6 px-4 py-8">
          {messages.map((m, mi) => {
            const aoVivo = busy && m.id === ultimaDoAgente?.id && mi === messages.length - 1
            const consultas = m.parts.filter(ehFerramenta).filter((p) => aoVivo || voltou(p))
            const pendente = consultas.find((p) => !voltou(p))
            const fontes = m.parts.filter((p) => p.type === "source-url")
            const entrega = m.parts.some((p) => p.type === "data-deliverable")
            const avaliavel = entrega || m.parts.some((p) => p.type === "data-answer")
            return (
              <Message key={m.id} from={m.role} className={cn(m.role === "assistant" && "max-w-full")}>
                <MessageContent className={cn(m.role === "assistant" && "w-full max-w-full")}>
                  {m.role === "user" && m.parts.some((p) => p.type === "file") && (
                    <div className="flex flex-wrap justify-end gap-2">
                      {m.parts.map((p, i) => (p.type === "file" ? <ImagemAnexada key={`${m.id}-f${i}`} url={p.url} nome={p.filename} /> : null))}
                    </div>
                  )}
                  {m.parts.map((p, i) => {
                    const key = `${m.id}-${i}`
                    if (p.type === "text")
                      return m.role === "user" ? (
                        <p key={key} className="whitespace-pre-wrap">
                          {p.text}
                        </p>
                      ) : (
                        <MessageResponse key={key} className="max-w-prose">
                          {p.text}
                        </MessageResponse>
                      )
                    if (p.type === "data-deliverable")
                      return (
                        <Deliverable
                          key={key}
                          entrega={p.data.entrega}
                          custo={p.data.custo}
                          marca={empresa.nome}
                          fontes={fontes.length === 0}
                          acoes={{
                            onExportar: () => baixarEntrega(p.data.entrega, agente.nome),
                            ...(contexto.achado
                              ? { achado: { ...contexto.achado, anexada: !!p.data.anexada, anexando: anexando === `${m.id}-${i}`, onAnexar: () => void anexar(m.id, i) } }
                              : {}),
                          }}
                        />
                      )
                    if (p.type === "data-gerar")
                      // O botão só vale na última resposta: um pedido antigo não gera de novo por engano.
                      return m.id === ultimaDoAgente?.id && !busy ? (
                        <div key={key} className="flex flex-wrap items-center gap-x-3 gap-y-2">
                          <Button onClick={() => gerar(p.data.rotulo, p.data.ajuste)} disabled={saldo < p.data.custo || iaDesligada} className="tabular-nums">
                            {p.data.rotulo} · {creditosEm(p.data.custo)}
                          </Button>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            Saldo: {creditosEm(saldo)}.{" "}
                            {saldo < p.data.custo &&
                              (empresa.espaco.gerencia ? (
                                <Link to={COMPRAR_CREDITOS} className={LINK}>
                                  Comprar créditos
                                </Link>
                              ) : (
                                PECA_CREDITOS
                              ))}
                          </span>
                        </div>
                      ) : null
                    if (p.type === "data-answer") return <AnswerBlocks key={key} a={p.data} showSources={fontes.length === 0} />
                    if (p.type === "data-notice")
                      return (
                        <p key={key} className="rounded-xl bg-muted/60 px-3 py-2 text-sm">
                          {p.data.texto}{" "}
                          {p.data.to && (
                            <Link to={p.data.to} className={LINK}>
                              {p.data.rotulo ?? "Abrir"}
                            </Link>
                          )}
                        </p>
                      )
                    if (p.type === "data-proposta")
                      return <Proposta key={key} p={p.data} substituida={p.data.estado === "pendente" && mi < indiceDaUltimaProposta} ocupado={busy || respondendo === p.data.id} onResponder={(aceita) => void responderAProposta(m.id, p.data.id, aceita)} />
                    if (ehFerramenta(p)) {
                      // As consultas viram uma linha só: "Consultou …", com o que cada uma trouxe ao abrir. Parada no meio, a
                      // consulta que não voltou sai do registro em vez de seguir "Consultando…".
                      if (p !== consultas[0]) return null
                      return pendente ? (
                        <p key={key} className="text-xs">
                          <Shimmer as="span" duration={1.5}>{`Consultando ${emFrase(nomeDe(pendente))}…`}</Shimmer>
                        </p>
                      ) : (
                        <Task key={key} defaultOpen={false}>
                          <TaskTrigger title={`Consultou ${lista.format([...new Set(consultas.map(nomeDe))].map(emFrase))}`} className="w-full text-left" />
                          <TaskContent>
                            {consultas.map((t) => (
                              <TaskItem key={t.toolCallId} className="flex flex-col gap-1">
                                <span className="text-xs font-medium text-foreground">{nomeDe(t)}</span>
                                {t.state === "output-error" ? <span className="text-xs text-muted-foreground">Não deu para ler agora.</span> : <ToolResult output={t.output} />}
                              </TaskItem>
                            ))}
                          </TaskContent>
                        </Task>
                      )
                    }
                    return null
                  })}

                  {m.role === "assistant" && fontes.length > 0 && (
                    <Sources>
                      <SourcesTrigger count={fontes.length} className="text-xs text-muted-foreground" />
                      <SourcesContent>
                        {fontes.map((p) =>
                          p.type === "source-url" ? (
                            <Source key={p.sourceId} href={p.url} title={p.title} target="_self" onClick={(e) => (e.preventDefault(), navigate(p.url))} className="text-xs">
                              {p.title}
                            </Source>
                          ) : null,
                        )}
                      </SourcesContent>
                    </Sources>
                  )}
                </MessageContent>

                {m.role === "assistant" && !aoVivo && (
                  <MessageActions>
                    <MessageAction tooltip="Copiar" label="Copiar resposta" onClick={() => void navigator.clipboard?.writeText(textoDaMensagem(m, agente.nome))}>
                      <Copy className="size-3.5" />
                    </MessageAction>
                    {avaliavel && <AnswerFeedback value={m.metadata?.feedback} onChange={(f) => void avaliar(m.id, f)} label="Avaliar este resultado" />}
                    {!entrega && (m.metadata?.creditos ?? 0) > 0 && <span className="px-1 text-xs text-muted-foreground tabular-nums">{creditosEm(m.metadata?.creditos ?? 0)}</span>}
                    {mi === indiceDaUltimaEntrega && !busy && (
                      <Button variant="outline" size="xs" onClick={() => gerar("Gerar de novo")} disabled={saldo < agente.custo || iaDesligada} className="ml-1 tabular-nums">
                        Gerar de novo · {creditosEm(agente.custo)}
                      </Button>
                    )}
                  </MessageActions>
                )}
              </Message>
            )
          })}

          {status === "submitted" && <Shimmer className="text-sm">{gerandoAgora ? "Montando a entrega…" : "Lendo o contexto da empresa…"}</Shimmer>}
          {status === "streaming" && gerandoAgora && !ultimaDoAgente?.parts.some((p) => ehFerramenta(p) && !voltou(p)) && <Shimmer className="text-sm">Montando a entrega. Pode levar até um minuto.</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton aria-label="Ir para o fim da conversa" />
      </Conversation>

      <div className="mx-auto flex w-full max-w-3xl shrink-0 flex-col gap-2.5 px-4 pb-4">
        {sugestoes.length > 0 && !iaDesligada && (
          <Suggestions role="group" aria-label="Sugestões" className="w-full flex-wrap">
            {sugestoes.map((it) => {
              const preco = precoDe(it)
              return (
                <Suggestion
                  key={it.text}
                  suggestion={it.text}
                  onClick={() => escolher(it)}
                  disabled={it.acao === "gerar" && saldo < agente.custo}
                  aria-label={preco ? `${it.text}, ${preco}` : it.text}
                  className="h-auto min-h-8 max-w-full shrink rounded-md px-3 py-1 text-left font-normal whitespace-normal"
                >
                  {it.text}
                  {preco && <span className="whitespace-nowrap text-muted-foreground tabular-nums">· {preco}</span>}
                </Suggestion>
              )
            })}
          </Suggestions>
        )}
        {avisoDeFalta}
        {iaDesligada && <AvisoDaIa empresa={empresa} />}
        {aviso && <Aviso aviso={aviso} onRepetir={ultimaEhDaPessoa && !busy ? () => (onAviso(null), void regenerate()) : undefined} />}
        {!iaDesligada && <CreditsNote compact falta={{ custo: temEntrega ? custoResposta : agente.custo, oque: temEntrega ? "Cada resposta com dado" : "Cada entrega" }} real={{ saldo, renova: renovaEm() }} />}
        <p ref={statusRef} role="status" tabIndex={-1} className="sr-only">
          {frase}
        </p>
        <Campo
          {...campo}
          placeholder={temEntrega ? "Pergunte sobre a entrega ou peça um ajuste…" : `Responda ou peça ao ${agente.nome.charAt(0).toLowerCase()}${agente.nome.slice(1)}…`}
          dica={campo.desligado ? undefined : dica}
          status={enviandoAnexos ? "submitted" : status}
          ocupado={busy}
          onParar={() => void stop()}
        />
      </div>
    </>
  )
}
