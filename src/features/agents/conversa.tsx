import { Chat, useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type ChatStatus, type FileUIPart } from "ai"
import { Check, ChevronDown, Copy, X } from "lucide-react"
import { m as mo } from "motion/react"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageAction, MessageActions, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task"
import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { ToolResult } from "@/components/domain/tool-result"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { WidgetCartao } from "@/components/widgets/widget"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import { RespostaDaIa, type RespostaDaIaProps } from "@/features/ask-ai/resposta-da-ia"
import { AgentAbout } from "@/features/agents/components/agent-about"
import { ArteDoAgente } from "@/features/agents/components/arte"
import { AvisoDaIa } from "@/features/agents/components/aviso-da-ia"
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
  FONTE_QUE_FALTA,
  paramsDoContexto,
  responderProposta,
  temContexto,
  urlDaConversa,
  useNomesDoContexto,
  type AgenteNaTela,
  type ContextoFixado,
  type EstadoDaAbertura,
  type EstadoDaMeta,
  type FaltaDoAgente,
  type MensagemDoAgente,
  type MetadadosDoAgente,
  type SugestaoDoAgente,
} from "@/lib/conta/agentes"
import { enviarAnexos, MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM, useUrlDoAnexo } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"
import { diaEMes } from "@/lib/conta/mercado"
import type { MensagemDaIa } from "@/lib/ia/mensagem"
import type { Feedback } from "@/lib/ia/resposta"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 06.1 Conversa com o agente (PD-085 · PD-090 · contrato 06.1): o agente roda no servidor (server/rotas/agentes.ts) e fala
// com a tela pelo transporte padrão do AI SDK, com o token da sessão. A tela manda só a mensagem nova: o histórico é o que o
// servidor gravou, e o turno está gravado quando a resposta termina. O botão "Gerar …" gera a entrega; nada mostra custo
// nem saldo (PD-131). A resposta pode trazer widgets da biblioteca (gráfico, criativos com miniatura · PD-141).
// `?conversa=` abre uma conversa da barra; `?campanha=` · `?achado=` · `?material=` fixam o contexto da nova; o pedido que
// a primeira tela encaminhou chega no estado da navegação e sai sozinho ao abrir.

type Parte = MensagemDoAgente["parts"][number]
type ParteDeFerramenta = Extract<Parte, { toolCallId: string }>

/** O campo da conversa com o agente: a caixa única (PD-105 · PD-161), com o microfone, as imagens e o contexto fixado. */
const ID_DO_CAMPO = "agente-composer"
const SEM_LEITURA_DE_IMAGEM = "O modelo de IA escolhido pelo espaço não lê imagens."
type ChipDoCampo = { chave: keyof ContextoFixado; texto: string }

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
  mostrar_widget: "Gráfico",
}

/** As consultas da linha "Consultou …": o widget (mostrar_widget) não entra, porque aparece desenhado na mensagem. */
const ehFerramenta = (p: Parte): p is ParteDeFerramenta => "toolCallId" in p && (p.type === "dynamic-tool" ? p.toolName : p.type.slice(5)) !== "mostrar_widget"
const voltou = (p: ParteDeFerramenta) => p.state === "output-available" || p.state === "output-error"
const nomeDe = (p: ParteDeFerramenta) => p.title ?? NOMES[p.type === "dynamic-tool" ? p.toolName : p.type.slice(5)] ?? "Consulta"
const emFrase = (s: string) => (/^[A-Z]{2,}|^Meta/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))

/** A ordem da resposta do agente na tela (direção visual › 3.2): consultas, texto, widgets, entrega e aviso, proposta, gerar. */
const ORDEM_DAS_PARTES: Partial<Record<Parte["type"], number>> = { text: 1, "data-answer": 1, "data-widget": 2, "data-notice": 3, "data-deliverable": 3, "data-proposta": 4, "data-gerar": 5 }
const ordemDaParte = (p: Parte) => (ehFerramenta(p) ? 0 : (ORDEM_DAS_PARTES[p.type] ?? 6))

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
      if (p.type === "data-widget") return p.data.titulo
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
          <span className="truncate text-sm font-medium">Agentes</span>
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
          <span className="truncate text-sm font-medium">Agentes</span>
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
  const { empresa, ia, catalogo, dossie, anotarConversa, lerConversas, lerIa, favoritos, alternarFavorito } = mos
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
  // O texto do campo (a caixa é controlada): o envio que não sai guarda o texto; o que sai limpa.
  const [rascunho, setRascunho] = useState("")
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
  const abertura = (location.state ?? null) as EstadoDaAbertura | null
  // A conversa que a primeira tela encaminhou: a linha "A The Growth chamou…" fica no topo enquanto a sessão dura.
  const [encaminhado, setEncaminhado] = useState(false)
  const enviouAbertura = useRef<string | null>(null)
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
            texto: ERROS[codigo] ?? "Não foi possível responder agora. Tente de novo.",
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

  useAskScreenContext("Agentes", [`Agente: ${agente.nome}`, ...chipsDoContexto(contexto).map((c) => c.texto)])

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

  // O pedido que a primeira tela encaminhou (PD-141) sai sozinho, uma vez, quando a IA está pronta. Sem a fonte, ou com a
  // IA desligada, fica no campo e a tela diz o que falta.
  useEffect(() => {
    const pedido = abertura?.pedido?.trim()
    if (!pedido || enviouAbertura.current === location.key || s.chat || s.carregando || !ia) return
    if (falta || iaDesligada) {
      // Fora do corpo do efeito, como o envio abaixo: o pedido fica no campo.
      const t = window.setTimeout(() => {
        enviouAbertura.current = location.key
        setRascunho((r) => r || pedido)
      }, 0)
      return () => window.clearTimeout(t)
    }
    // Fora do corpo do efeito (e cancelável): no modo estrito o efeito roda duas vezes, e o pedido sai uma só.
    const t = window.setTimeout(() => {
      enviouAbertura.current = location.key
      setEncaminhado(!!abertura?.encaminhado)
      mandar(pedido.slice(0, 4000), abertura?.arquivos ?? [])
    }, 0)
    return () => window.clearTimeout(t)
    // `mandar` muda a cada render; só a abertura conta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abertura, location.key, s.chat, s.carregando, ia, falta, iaDesligada])

  /** O envio do campo: sobe as imagens primeiro (a mensagem leva só a referência · PD-089). Falhou: texto e imagens ficam. */
  const enviar = async ({ text, files }: MensagemDaCaixa) => {
    // Na caixa controlada, o texto fica no campo quando o envio não sai (o erro mantém as imagens também).
    const texto = text.trim()
    if (ocupado(s.chat) || falta || iaDesligada) {
      throw new Error("ocupado")
    }
    if (!texto && files.length === 0) return
    if (texto.length > 4000) {
      setAviso({ texto: "A mensagem passa de 4.000 caracteres. Divida em duas." })
      throw new Error("longa")
    }
    let partes: FileUIPart[] = []
    if (files.length) {
      if (!aceitaImagem) {
        setAviso({ texto: "O modelo de IA escolhido pelo espaço não lê imagens. Envie o texto, ou troque o modelo em Integrações." })
        throw new Error("sem_imagem")
      }
      setEnviandoAnexos(true)
      const r = await enviarAnexos(empresa.id, files)
      setEnviandoAnexos(false)
      if (r.erro || r.partes.length === 0) {
        setAviso({ texto: TEXTO_DO_ERRO_DE_ANEXO[r.erro ?? ""] ?? "Não foi possível enviar a imagem. Tente de novo." })
        throw new Error(r.erro ?? "anexo")
      }
      partes = r.partes
    }
    mandar(texto || undefined, partes)
    setRascunho("")
  }

  const chips: ChipDoCampo[] = chipsDoContexto(contexto)
  // Antes do primeiro envio, o contexto que veio da URL ainda pode sair.
  const tirarChip = s.chat ? undefined : (k: ChipDoCampo["chave"]) => setS((x) => ({ ...x, contexto: { ...x.contexto, [k]: undefined } }))

  const alternativa = agente.alternativa ? mos.agenteDe(agente.alternativa) : undefined
  const sufixoDoContexto = temContexto(contexto) ? `?${paramsDoContexto(contexto)}` : ""
  const avisoDeFalta = falta && <AvisoDeFalta falta={falta} alternativa={alternativa} para={alternativa ? `/agents/${alternativa.id}${sufixoDoContexto}` : undefined} />
  const avisoSemMidia = !falta && agente.semMidia && <AvisoSemMidia meta={catalogo?.meta} />
  const fav = favoritos.includes(agente.id)
  const campoComum: PropsDoCampo = {
    valor: rascunho,
    onValor: setRascunho,
    rotulo: `Mensagem para ${agente.nome}`,
    desligado: !!falta || iaDesligada,
    aceitaImagem,
    contexto: chips.length ? <ChipsDoCampo chips={chips} onTirar={tirarChip} /> : null,
    onEnviar: enviar,
    onErroDeAnexo: (texto: string) => setAviso({ texto }),
  }

  let corpo: ReactNode
  if (s.carregando)
    corpo = (
      <div className={cn(COLUNA_DA_CONVERSA, "flex flex-col gap-4 p-6")} aria-busy="true" aria-label="Carregando a conversa">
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
        contexto={contexto}
        encaminhado={encaminhado}
        aviso={aviso}
        onAviso={setAviso}
        avisoDeFalta={avisoDeFalta}
        iaDesligada={iaDesligada}
        enviandoAnexos={enviandoAnexos}
        mandar={mandar}
        campo={campoComum}
      />
    )
  else if (abertura?.pedido?.trim() && !falta && !iaDesligada)
    // O pedido encaminhado sai no próximo instante: a tela já mostra a conversa (a fala da pessoa e o agente lendo), em
    // vez de piscar a abertura vazia antes.
    corpo = <ConversaChegando agente={agente} empresa={empresa.nome} pedido={abertura.pedido.trim()} encaminhado={!!abertura.encaminhado} />
  else
    corpo = (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <mo.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURACAO.enfase, ease: CURVA.chegada }}
          className={cn(COLUNA_DA_CONVERSA, "flex min-h-full flex-col justify-center gap-5 px-4 py-8")}
        >
          {/* A abertura do agente (PD-140 · PD-167): a arte dele acende, o nome, a entrega e o que ele lê, com o dossiê a um clique. */}
          <div className="group overflow-hidden rounded-xl bg-card shadow-e1">
            <ArteDoAgente agente={agente.id} apagada={!!falta} acende className="aspect-[320/104] w-full" />
            <div className="flex flex-col gap-2 p-5">
              <p className={cn(TIPO.titulo, "text-balance")}>{agente.nome}</p>
              <p className="text-[15px]/6 text-pretty text-ink-2">
                <span className="font-medium text-foreground">Entrega:</span> {agente.entrega}.
              </p>
              <p className="text-[13px]/[18px] text-pretty text-muted-foreground">
                {contexto.achado?.titulo ? `Aberto a partir do achado "${contexto.achado.titulo}". ` : ""}
                Lê sozinho: {agente.leSozinho.charAt(0).toLowerCase() + agente.leSozinho.slice(1)}.
              </p>
              <ContextoDaEmpresa nome={empresa.nome} atualizadoEm={dossie?.atualizadoEm ?? null} />
              {agente.semNumero && <p className="text-xs text-muted-foreground">Sem CRM conectado, este agente entrega o modelo sem número.</p>}
            </div>
          </div>
          {avisoDeFalta}
          {avisoSemMidia}
          {iaDesligada && <AvisoDaIa empresa={empresa} />}
          {aviso && <Aviso aviso={aviso} />}
          <CampoDoAgente campo={campoComum} placeholder={`Peça ao ${agente.nome.charAt(0).toLowerCase()}${agente.nome.slice(1)}…`} status="ready" enviando={enviandoAnexos} autoFoco={window.matchMedia("(pointer: fine)").matches} grande />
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
        </mo.div>
      </div>
    )

  return (
    <>
      <Topo>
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
            <AgentAbout agente={agente} empresa={empresa.nome} atualizadoEm={dossie?.atualizadoEm ?? null} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

const noMeio = (nome: string) => nome.charAt(0).toLowerCase() + nome.slice(1)
const emSegundos = (ms: number) => `${Math.max(1, Math.round(ms / 1000))}s`

/**
 * Quem responde, uma vez por resposta (direção visual › 3.2), no mesmo desenho da `RespostaDaIa` (PD-165): o símbolo da
 * marca e o nome do agente. Trabalhando, as barras sobem e a fase passa com brilho ("Consultando a Meta Ads…"); pronta,
 * as barras param (as da resposta que chegou agora sobem uma vez) e, quando a tela viu a resposta chegar, "pronto em 6s".
 */
function Autor({ nome, trabalhando, fase, tempo, chegouAgora = false }: { nome: string; trabalhando: boolean; fase?: string | null; tempo?: number; chegouAgora?: boolean }) {
  const modo = trabalhando ? "trabalhando" : chegouAgora ? "pronto" : "parado"
  return (
    <div className="flex min-h-5 min-w-0 items-center gap-2 text-[13px]/[18px]" data-slot="autor-da-resposta">
      {/* Um símbolo novo a cada modo: a chegada única começa do zero, em vez de herdar o ciclo do "trabalhando" (que
          deixava as duas barras maiores presas no começo, e o símbolo virava um ponto). */}
      <BarrasDaMarca key={modo} modo={modo} className={cn(modo === "parado" && "fill-foreground")} />
      <span className="shrink-0 font-medium text-foreground">{nome}</span>
      {trabalhando && fase ? (
        <span className="fase-com-brilho min-w-0 truncate">{fase}</span>
      ) : !trabalhando && tempo ? (
        <span className="text-muted-foreground tabular-nums">pronto em {emSegundos(tempo)}</span>
      ) : null}
    </div>
  )
}

/**
 * A resposta com dado do agente (a pergunta depois da entrega · PD-063) no mesmo acabamento do Perguntar à IA e do Início
 * (`RespostaDaIa` · PD-165): o trabalho, o que consultou, a resposta curta que chega por palavra, os widgets, a evidência
 * compacta, o próximo passo e as ações, com o nome do agente como autor. O "pronto em" conta do envio da pergunta.
 */
function RespostaDoAgente({ mensagem, enviadaEm, ...props }: Omit<RespostaDaIaProps, "mensagem" | "desde"> & { mensagem: MensagemDoAgente; enviadaEm?: string }) {
  const [desde] = useState(() => (enviadaEm && Number.isFinite(Date.parse(enviadaEm)) ? performance.now() - Math.max(0, Date.now() - Date.parse(enviadaEm)) : null))
  return <RespostaDaIa mensagem={mensagem as unknown as MensagemDaIa} desde={desde} {...props} />
}

/**
 * A conversa que a primeira tela encaminhou (PD-141 · PD-167): no topo, o oceano com a arte do agente, que acende, e "A
 * The Growth chamou o … para este pedido.", com o nome entrando do desfoque. Continua o momento da primeira tela.
 */
function Encaminhado({ agente }: { agente: AgenteNaTela }) {
  return (
    <mo.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURACAO.enfase, ease: CURVA.chegada }}
      className="relative isolate flex min-h-16 items-center overflow-hidden rounded-xl bg-brand-ocean px-4 py-3 pr-[34%]"
    >
      <ArteDoAgente agente={agente.id} acende className="absolute inset-y-0 right-0 -z-10 h-full w-[40%] [mask-image:linear-gradient(to_right,transparent,black_60%)]" />
      <p className="flex min-w-0 items-center gap-2.5 text-[13px]/[18px] text-brand-cloud">
        <BarrasDaMarca modo="pronto" className="fill-brand-aqua" />
        <span className="min-w-0">
          A The Growth chamou o{" "}
          <mo.span
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: DURACAO.dado, ease: CURVA.chegada, delay: 0.15 }}
            className="font-medium text-white"
          >
            {noMeio(agente.nome)}
          </mo.span>{" "}
          para este pedido.
        </span>
      </p>
    </mo.div>
  )
}

/** O instante entre a primeira tela e o primeiro envio: a mesma geometria da conversa, sem piscar a abertura vazia. */
function ConversaChegando({ agente, empresa, pedido, encaminhado }: { agente: AgenteNaTela; empresa: string; pedido: string; encaminhado: boolean }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto" aria-busy="true">
      <div className={cn(COLUNA_DA_CONVERSA, "flex flex-col gap-6 px-4 py-8")}>
        {encaminhado && <Encaminhado agente={agente} />}
        <p className="ml-auto max-w-[95%] rounded-lg bg-secondary px-4 py-3 text-sm whitespace-pre-wrap">{pedido}</p>
        <Autor nome={agente.nome} trabalhando fase={`Lendo o contexto da ${empresa}…`} />
      </div>
    </div>
  )
}

/** O dossiê que todo agente lê (PD-129 · PD-144): quando foi atualizado e o link para ele. */
function ContextoDaEmpresa({ nome, atualizadoEm }: { nome: string; atualizadoEm: string | null }) {
  return (
    <p className="text-xs text-muted-foreground">
      {atualizadoEm ? `Lê o dossiê da ${nome}, atualizado em ${diaEMes(atualizadoEm.slice(0, 10))}. ` : `A ${nome} ainda não tem dossiê; com ele, o agente conhece o negócio. `}
      <Link to="/settings?secao=context" className={LINK}>
        {atualizadoEm ? "Ver o dossiê" : "Montar o dossiê"}
      </Link>
    </p>
  )
}

/**
 * Sem a fonte de que o agente depende (PD-090 · PD-095 · PD-127 · PD-142): o fato, o caminho para conectar e, quando há,
 * o agente que faz o trabalho parecido sem ela, levando o mesmo contexto.
 */
function AvisoDeFalta({ falta, alternativa, para }: { falta: FaltaDoAgente; alternativa?: AgenteNaTela; para?: string }) {
  const texto =
    falta === "ga4"
      ? "Este agente lê o funil do site no GA4, que ainda não está conectado nesta empresa. Conecte o GA4 em Integrações para ele rodar."
      : "Este agente lê a loja (pedidos, receita e produtos), e nenhuma loja está conectada. Conecte a Nuvemshop em Integrações para ele rodar."
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl bg-muted/60 px-3 py-2.5 text-sm">
      <p>
        {texto}{" "}
        <Link to={FONTE_QUE_FALTA[falta].to} className={LINK}>
          Abrir Integrações
        </Link>
      </p>
      {alternativa && para && (
        <p className="text-muted-foreground">
          Até lá, o {alternativa.nome.charAt(0).toLowerCase() + alternativa.nome.slice(1)} faz o trabalho parecido com a Meta Ads.{" "}
          <Link to={para} className={LINK}>
            Fazer com o {alternativa.nome.charAt(0).toLowerCase() + alternativa.nome.slice(1)}
          </Link>
        </p>
      )}
    </div>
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

/** O contexto fixado (campanha, achado, material) como chips, dentro da caixa, acima do texto. */
function ChipsDoCampo({ chips, onTirar }: { chips: ChipDoCampo[]; onTirar?: (c: ChipDoCampo["chave"]) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-slot="contexto-do-campo">
      <span className="text-xs text-muted-foreground">Contexto</span>
      {chips.map((c) => (
        <span key={c.chave} className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted py-0.5 pr-1 pl-1.5 text-xs">
          <span className="truncate">{c.texto}</span>
          {onTirar && (
            <button type="button" onClick={() => onTirar(c.chave)} aria-label={`Tirar do contexto: ${c.texto}`} className="rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <X className="size-3" />
            </button>
          )}
        </span>
      ))}
    </div>
  )
}

/**
 * A caixa da conversa com o agente (a única do produto · PD-105): texto, microfone, até 4 imagens (colar, arrastar na
 * página ou o clipe · PD-089) e o contexto fixado. Sem a fonte do agente ou com a IA desligada, fica desligada.
 */
function CampoDoAgente({
  campo,
  placeholder,
  status,
  enviando,
  onParar,
  autoFoco = false,
  grande = false,
}: {
  campo: PropsDoCampo
  placeholder: string
  status: ChatStatus
  enviando: boolean
  onParar?: () => void
  autoFoco?: boolean
  grande?: boolean
}) {
  return (
    <CaixaDeConversa
      id={ID_DO_CAMPO}
      valor={campo.valor}
      onValor={campo.onValor}
      onEnviar={campo.onEnviar}
      status={status}
      onParar={onParar}
      enviando={enviando}
      desligado={campo.desligado}
      contexto={campo.contexto}
      placeholder={placeholder}
      rotulo={campo.rotulo}
      anexos={{
        aceita: TIPOS_DE_IMAGEM,
        maximo: MAXIMO_DE_ANEXOS,
        tamanho: TAMANHO_MAXIMO,
        leImagem: campo.aceitaImagem,
        semLeitura: SEM_LEITURA_DE_IMAGEM,
        onErro: (codigo, mensagem) => campo.onErroDeAnexo(campo.aceitaImagem ? (TEXTO_DO_ERRO_DE_ANEXO[codigo] ?? mensagem ?? "Não deu para anexar a imagem.") : SEM_LEITURA_DE_IMAGEM),
        naPagina: true,
      }}
      autoFoco={autoFoco}
      grande={grande}
    />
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
  valor: string
  onValor: (v: string) => void
  rotulo: string
  desligado: boolean
  aceitaImagem: boolean
  /** Os chips do contexto fixado, dentro da caixa. */
  contexto: ReactNode
  onEnviar: (m: MensagemDaCaixa) => Promise<void>
  onErroDeAnexo: (texto: string) => void
}

function ConversaAtiva({
  chat,
  agente,
  mos,
  contexto,
  encaminhado,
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
  contexto: ContextoFixado
  encaminhado: boolean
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
  const [copiada, setCopiada] = useState<string | null>(null)
  // As mensagens que já estavam na conversa ao abrir entram paradas; a fala nova da pessoa sobe 8 px e o widget novo do
  // agente cresce de 0,98 (direção visual › 4, receita 8).
  const [iniciais] = useState(() => new Set(messages.map((m) => m.id)))

  // Quanto a resposta levou, do envio ao fim ("Pronto em 6 s"): só as respostas desta sessão, que a tela viu chegar.
  const inicio = useRef<number | null>(null)
  const [tempos, setTempos] = useState<Record<string, number>>({})
  useEffect(() => {
    if (status === "submitted" && inicio.current === null) inicio.current = Date.now()
    if (status === "error") inicio.current = null
    if (status !== "ready" || inicio.current === null) return
    const ms = Date.now() - inicio.current
    inicio.current = null
    const id = messages.findLast((m) => m.role === "assistant")?.id
    if (!id) return
    // Fora do corpo do efeito: a gravação do tempo não refaz o render que a disparou.
    const t = window.setTimeout(() => setTempos((x) => ({ ...x, [id]: ms })), 0)
    return () => window.clearTimeout(t)
  }, [status, messages])

  const copiar = (m: MensagemDoAgente) => {
    void navigator.clipboard?.writeText(textoDaMensagem(m, agente.nome))
    setCopiada(m.id)
    window.setTimeout(() => setCopiada((c) => (c === m.id ? null : c)), 1400)
  }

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
    requestAnimationFrame(() => (window.matchMedia("(pointer: fine)").matches ? document.getElementById(ID_DO_CAMPO) : statusRef.current)?.focus({ preventScroll: true }))
  }

  const sugestoes: SugestaoDoAgente[] = busy ? [] : (ultimaDoAgente?.parts.findLast((p) => p.type === "data-suggestions")?.data.items ?? [])

  const gerandoAgora = busy && ultimaDaPessoa?.metadata?.gerar === true && !(ultimaDoAgente && messages.indexOf(ultimaDoAgente) > messages.indexOf(ultimaDaPessoa) && ultimaDoAgente.parts.some((p) => p.type === "data-deliverable"))
  const entregaNaUltima = ultimaDoAgente?.parts.findLast((p) => p.type === "data-deliverable")
  const frase = busy ? (gerandoAgora ? "O agente está montando a entrega." : "O agente está respondendo.") : ultimaDoAgente ? (entregaNaUltima?.type === "data-deliverable" ? `Entrega pronta: ${entregaNaUltima.data.entrega.titulo}.` : "Resposta pronta.") : ""
  const ultimaEhDaPessoa = messages[messages.length - 1]?.role === "user"

  return (
    <>
      <Conversation className="min-h-0" aria-live="off">
        <ConversationContent className={cn("@container gap-6 px-4 py-8", COLUNA_DA_CONVERSA)}>
          {encaminhado && <Encaminhado agente={agente} />}
          {messages.map((m, mi) => {
            const aoVivo = busy && m.id === ultimaDoAgente?.id && mi === messages.length - 1
            const consultas = m.parts.filter(ehFerramenta).filter((p) => aoVivo || voltou(p))
            const pendente = consultas.find((p) => !voltou(p))
            const fontes = m.parts.filter((p) => p.type === "source-url")
            const entrega = m.parts.some((p) => p.type === "data-deliverable")
            const avaliavel = entrega || m.parts.some((p) => p.type === "data-answer")
            const nova = !iniciais.has(m.id)
            const ultima = m.id === ultimaDoAgente?.id
            // A fase da resposta ao vivo, na linha de quem responde: a consulta em andamento, a entrega sendo montada ou,
            // antes do primeiro texto, a escrita.
            const fase = !aoVivo
              ? null
              : pendente
                ? `Consultando ${emFrase(nomeDe(pendente))}…`
                : gerandoAgora
                  ? "Montando a entrega. Pode levar até um minuto."
                  : !m.parts.some((p) => p.type === "text" && p.text.trim())
                    ? "Escrevendo a resposta…"
                    : null
            // A ordem fixa da resposta (direção visual › 3.2): o que consultou, a resposta curta, os widgets, a entrega, a
            // proposta e o botão de gerar. O índice original segue junto (a entrega anexada ao achado aponta para ele).
            const partes = m.parts.map((p, i) => [p, i] as const)
            if (m.role === "assistant") partes.sort(([a], [b]) => ordemDaParte(a) - ordemDaParte(b))
            // A resposta com dado (data-answer) vai inteira pela RespostaDaIa; o que ela não desenha (texto do agente,
            // aviso, proposta, botão de gerar) vem logo abaixo.
            const comResposta = m.role === "assistant" && m.parts.some((p) => p.type === "data-answer")
            return (
              <mo.div
                key={m.id}
                className="flex w-full flex-col"
                initial={nova ? (m.role === "user" ? { opacity: 0, y: 8 } : { opacity: 0 }) : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: CURVA.chegada }}
              >
                <Message from={m.role} className={cn(m.role === "assistant" && "max-w-full gap-3")}>
                  {comResposta ? (
                    <RespostaDoAgente
                      mensagem={m}
                      enviadaEm={messages[mi - 1]?.role === "user" ? messages[mi - 1].metadata?.at : undefined}
                      autor={agente.nome}
                      respondendo={aoVivo}
                      aoVivo={nova}
                      ultima={ultima}
                      avaliacao={m.metadata?.feedback}
                      onAvaliar={(f) => void avaliar(m.id, f)}
                    />
                  ) : (
                    m.role === "assistant" && <Autor nome={agente.nome} trabalhando={aoVivo} fase={fase} tempo={tempos[m.id]} chegouAgora={nova} />
                  )}
                  <MessageContent className={cn(m.role === "assistant" && "w-full max-w-full gap-3")}>
                    {m.role === "user" && m.parts.some((p) => p.type === "file") && (
                      <div className="flex flex-wrap justify-end gap-2">
                        {m.parts.map((p, i) => (p.type === "file" ? <ImagemAnexada key={`${m.id}-f${i}`} url={p.url} nome={p.filename} /> : null))}
                      </div>
                    )}
                    {partes.map(([p, i]) => {
                      const key = `${m.id}-${i}`
                      if (comResposta && (p.type === "data-answer" || p.type === "data-widget" || p.type === "source-url" || ehFerramenta(p))) return null
                      if (p.type === "text")
                        return m.role === "user" ? (
                          <p key={key} className="whitespace-pre-wrap">
                            {p.text}
                          </p>
                        ) : (
                          <MessageResponse key={key} className={cn(TIPO.conversa, "max-w-prose")}>
                            {p.text}
                          </MessageResponse>
                        )
                      if (p.type === "data-deliverable")
                        return (
                          <Deliverable
                            key={key}
                            entrega={p.data.entrega}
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
                            {/* Os créditos saíram do produto (PD-131): o botão não mostra custo nem saldo. */}
                            <Button onClick={() => gerar(p.data.rotulo, p.data.ajuste)} disabled={iaDesligada}>
                              {p.data.rotulo}
                            </Button>
                          </div>
                        ) : null
                      // O gráfico ou os criativos com miniatura (PD-104 · PD-141): o mesmo renderizador do Perguntar à IA.
                      // No modo do chat (compacto), a biblioteca faz a entrada: opacidade e escala de 0,98 em 360 ms, e só
                      // então o gráfico se desenha (PD-163).
                      if (p.type === "data-widget")
                        return <WidgetCartao key={key} w={p.data} cx={{ moeda: p.data.moeda ?? "BRL", somenteLeitura: false, compacto: true }} />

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
                        // Em andamento, a fase fica na linha de quem responde.
                        if (p !== consultas[0] || pendente) return null
                        const consultou = `Consultou ${lista.format([...new Set(consultas.map(nomeDe))].map(emFrase))}`
                        return (
                          <Task key={key} defaultOpen={false}>
                            <TaskTrigger title={consultou} className="w-full text-left">
                              <span className="flex w-full cursor-pointer items-center gap-2 text-[13px]/[18px] text-muted-foreground transition-colors duration-160 hover:text-foreground">
                                <Check aria-hidden className="size-4 shrink-0 text-good-mark" />
                                <span className="min-w-0 truncate">{consultou}</span>
                                <ChevronDown aria-hidden className="size-3.5 shrink-0 transition-transform duration-240 in-data-panel-open:rotate-180" />
                              </span>
                            </TaskTrigger>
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

                    {m.role === "assistant" && !comResposta && fontes.length > 0 && (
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

                  {/* As ações da mensagem: sempre na última resposta; nas outras, ao passar o mouse ou com o foco. */}
                  {m.role === "assistant" && !aoVivo && !comResposta && (
                    <MessageActions
                      className={cn(!ultima && "opacity-0 transition-opacity duration-160 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100")}
                    >
                      <MessageAction tooltip={copiada === m.id ? "Copiado" : "Copiar"} label={copiada === m.id ? "Resposta copiada" : "Copiar resposta"} onClick={() => copiar(m)}>
                        {copiada === m.id ? <Check className="size-3.5 text-good" /> : <Copy className="size-3.5" />}
                      </MessageAction>
                      {avaliavel && <AnswerFeedback value={m.metadata?.feedback} onChange={(f) => void avaliar(m.id, f)} label="Avaliar este resultado" />}
                      {mi === indiceDaUltimaEntrega && !busy && (
                        <Button variant="outline" size="xs" onClick={() => gerar("Gerar de novo")} disabled={iaDesligada} className="ml-1 tabular-nums">
                          Gerar de novo
                        </Button>
                      )}
                    </MessageActions>
                  )}
                </Message>
              </mo.div>
            )
          })}

          {/* Enviado e sem a resposta ainda: quem vai responder já aparece, com as barras e a fase. */}
          {busy && ultimaEhDaPessoa && !enviandoAnexos && (
            <Autor nome={agente.nome} trabalhando fase={gerandoAgora ? "Montando a entrega. Pode levar até um minuto." : `Lendo o contexto da ${empresa.nome}…`} />
          )}
        </ConversationContent>
        <ConversationScrollButton aria-label="Ir para o fim da conversa" />
      </Conversation>

      {/* A conversa se dissolve no papel logo acima da caixa, em vez de ser cortada na borda dela. */}
      <div
        className={cn(
          COLUNA_DA_CONVERSA,
          "relative flex shrink-0 flex-col gap-2.5 px-4 pb-4 before:pointer-events-none before:absolute before:inset-x-0 before:-top-8 before:h-8 before:bg-linear-to-t before:from-background before:to-transparent",
        )}
      >
        {sugestoes.length > 0 && !iaDesligada && (
          <Suggestions role="group" aria-label="Sugestões" className="w-full flex-wrap">
            {sugestoes.map((it) => (
              <Suggestion
                key={it.text}
                suggestion={it.text}
                onClick={() => escolher(it)}
                disabled={it.acao === "gerar" && iaDesligada}
                className="h-auto min-h-8 max-w-full shrink rounded-md px-3 py-1 text-left font-normal whitespace-normal"
              >
                {it.text.charAt(0).toUpperCase() + it.text.slice(1)}
              </Suggestion>
            ))}
          </Suggestions>
        )}
        {avisoDeFalta}
        {iaDesligada && <AvisoDaIa empresa={empresa} />}
        {aviso && <Aviso aviso={aviso} onRepetir={ultimaEhDaPessoa && !busy ? () => (onAviso(null), void regenerate()) : undefined} />}
        <p ref={statusRef} role="status" tabIndex={-1} className="sr-only">
          {frase}
        </p>
        <CampoDoAgente
          campo={campo}
          placeholder={temEntrega ? "Pergunte sobre a entrega ou peça um ajuste…" : `Responda ou peça ao ${agente.nome.charAt(0).toLowerCase()}${agente.nome.slice(1)}…`}
          status={status}
          enviando={enviandoAnexos}
          onParar={() => void stop()}
        />
      </div>
    </>
  )
}
