import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type FileUIPart } from "ai"
import { ArrowUp, ChevronRight, ImageIcon, Paperclip, X } from "lucide-react"
import { useState, type ReactNode } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageAttachment, MessageAttachments, MessageContent, MessageResponse } from "@/components/ai-elements/message"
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
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { CreditsNote } from "@/components/domain/credits-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Previa } from "@/features/dashboards/components/previa"
import { creditos, textoDoErro } from "@/features/dashboards/textos"
import { temDado, useConexoes } from "@/features/integrations/conexoes-dados"
import { enviarAnexos, MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM, useUrlDoAnexo } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"
import { CUSTO_DO_DASHBOARD, useDashboard, type DashboardAberto, type MensagemDoCompositor } from "@/lib/conta/dashboards"
import { empresaAberta, vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { renovaEm, useIa, type EstadoDaIa } from "@/lib/conta/ia"
import { cn } from "@/lib/utils"

// 16.2 Criar dashboard (PD-070 · PD-091 · PD-089 · contrato 16.2): a pessoa descreve o dashboard (ou anexa o print de
// um) e a IA do servidor escolhe as peças da biblioteca sobre a Meta Ads (`POST /dashboards/compor`, um stream de
// UIMessage com a prévia, o aviso de fonte que falta e as sugestões). A prévia custa 5 créditos, cobrados no servidor
// quando chega; pergunta e falta de fonte não gastam; salvar não gasta. Sem saldo para uma geração a IA não roda, nem
// para perguntar. `?de=<id>` é o "Pedir mudança" de um dashboard: a conversa parte dele.

/** Onde quem gerencia o espaço conecta o OpenRouter (PD-088). */
const CONECTAR_A_IA = "/integrations?categoria=ia"
/** O envio não sai (resposta em andamento, sem saldo): o campo guarda o texto e as imagens, sem aviso. */
const NAO_SAIU = new Error("nao_saiu")
/** A IA lê as últimas 12 mensagens e a prévia atual: a conversa vai ao servidor só com elas (lá, até 100 KB). */
const MENSAGENS_ENVIADAS = 14

type EstadoComModelo = EstadoDaIa & { modelo?: { id: string; nome: string; imagem: boolean } | null }

export function CreateDashboardScreen() {
  return empresaAberta ? <Criar empresa={empresaAberta} /> : null
}

/** A barra de 48px com o caminho, como a conversa com o agente (PD-076): a conversa é a página. */
function Pagina({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="-m-6 -mb-8 flex h-[calc(100svh-3.5rem)] min-h-[32rem] flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-1.5 border-b px-4 text-sm sm:px-6">
        <nav aria-label="Caminho" className="shrink-0">
          <Link to="/dashboards" className="rounded-sm text-muted-foreground hover:text-foreground">
            Dashboards
          </Link>
        </nav>
        <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <h1 aria-current="page" className="truncate font-medium">
          {titulo}
        </h1>
      </header>
      {children}
    </div>
  )
}

/** Um estado no lugar da conversa: sem fonte, sem IA, carregando. */
function Aviso({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-10">{children}</div>
    </div>
  )
}

function IaDesligada({ empresa }: { empresa: EmpresaReal }) {
  if (empresa.espaco.gerencia)
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm">Conecte o OpenRouter para a IA montar dashboards.</p>
        <Link to={CONECTAR_A_IA} className={cn(buttonVariants({ size: "sm" }))}>
          Conectar o OpenRouter
        </Link>
      </div>
    )
  return <p className="text-sm">A IA ainda não foi ligada neste espaço. Peça a quem gerencia o espaço {empresa.espaco.nome} para conectar o OpenRouter.</p>
}

function Criar({ empresa }: { empresa: EmpresaReal }) {
  const [params] = useSearchParams()
  const de = params.get("de")
  const { dados: ia, erro: erroDaIa, recarregar: lerIa } = useIa(empresa.id)
  const { dados: fontes, erro: erroDasFontes, recarregar: lerFontes } = useConexoes(empresa.id)
  const origem = useDashboard(empresa.id, de)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  const titulo = de ? (origem.dados ? `Mudar ${origem.dados.dashboard.titulo}` : "Pedir mudança") : "Criar dashboard"
  useAskScreenContext("Criar dashboard", [
    "Pedido em texto ou print; a IA monta com as peças da biblioteca sobre a Meta Ads",
    `Cada dashboard gerado custa ${creditos(CUSTO_DO_DASHBOARD)}`,
    ...(origem.dados ? [`Mudança em: ${origem.dados.dashboard.titulo}`] : []),
  ])

  // Sem o estado da IA ou das fontes não dá para saber se a conversa abre: a falha diz isso e oferece ler de novo.
  if ((!ia && erroDaIa) || (!fontes && erroDasFontes))
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <p role="alert" className="text-sm">
            {textoDoErro(erroDaIa === "sem_conexao" ? "sem_conexao" : null, "Não foi possível abrir a criação de dashboards agora.")}{" "}
            <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => void Promise.all([lerIa(), lerFontes()])}>
              Tentar de novo
            </button>
          </p>
        </Aviso>
      </Pagina>
    )
  if (!ia || !fontes || (de && !origem.dados && !origem.erro))
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <div className="flex flex-col gap-3" aria-busy>
            <Skeleton className="h-8 w-56 self-center" />
            <Skeleton className="h-24 w-full" />
          </div>
        </Aviso>
      </Pagina>
    )
  if (de && origem.erro)
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <p className="text-sm">{textoDoErro(origem.erro, "Não foi possível abrir o dashboard de origem.")}</p>
          <Link to="/dashboards" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "self-start")}>
            Ver Dashboards
          </Link>
        </Aviso>
      </Pagina>
    )
  if (!temDado(conexao))
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <p className="text-sm">A IA monta o dashboard com o dado da Meta Ads; ela precisa ter dado antes.</p>
          <LacunaDaFonte empresa={empresa} conexao={conexao} />
        </Aviso>
      </Pagina>
    )
  if (!ia.ligada)
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <IaDesligada empresa={empresa} />
        </Aviso>
      </Pagina>
    )
  return (
    <Pagina titulo={titulo}>
      <Conversa key={de ?? "novo"} empresa={empresa} ia={ia as EstadoComModelo} de={de} origem={origem.dados} titulo={titulo} lerIa={lerIa} />
    </Pagina>
  )
}

/** Imagem anexada a um pedido (PD-089): a referência `anexo:<id>` vira a imagem buscada com a sessão. */
function ImagemAnexada({ parte }: { parte: FileUIPart }) {
  const url = useUrlDoAnexo(parte.url)
  const nome = parte.filename || "Imagem anexada"
  if (!url)
    return (
      <div role="img" aria-label={nome} className="flex size-20 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <ImageIcon aria-hidden className="size-4" />
      </div>
    )
  return (
    <a href={url} target="_blank" rel="noreferrer" aria-label={`Abrir ${nome}`} className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <MessageAttachment data={{ ...parte, url }} className="size-20 border" />
    </a>
  )
}

/** As imagens escolhidas, antes de enviar: miniaturas com o botão de tirar. */
function Miniaturas({ desligadas }: { desligadas: boolean }) {
  const { files, remove } = usePromptInputAttachments()
  if (!files.length) return null
  return (
    <PromptInputHeader className="px-3 pt-3">
      <PromptInputAttachments className="gap-2 p-0" aria-label="Imagens anexadas">
        {(f) => (
          <div className="relative size-14 overflow-hidden rounded-md border bg-muted">
            <img src={f.url} alt={f.filename || "Imagem anexada"} className="size-full object-cover" />
            <Button type="button" variant="secondary" size="icon-xs" disabled={desligadas} onClick={() => remove(f.id)} aria-label={`Tirar ${f.filename || "a imagem"}`} className="absolute top-0.5 right-0.5 size-5 rounded-full bg-background/90 shadow-xs">
              <X className="size-3" />
            </Button>
          </div>
        )}
      </PromptInputAttachments>
    </PromptInputHeader>
  )
}

const SEM_LEITURA_DE_IMAGEM = "O modelo da IA neste espaço não lê imagem."

/** O clipe: escolhe imagens (até 4). Com um modelo que não lê imagem, fica desligado e diz por quê. */
function BotaoDeAnexar({ leImagem, desligado }: { leImagem: boolean; desligado: boolean }) {
  const { openFileDialog } = usePromptInputAttachments()
  const inativo = !leImagem || desligado
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            <PromptInputButton aria-label="Anexar imagem" aria-disabled={inativo || undefined} onClick={() => !inativo && openFileDialog()} className={cn(inativo && "cursor-not-allowed opacity-50")}>
              <Paperclip className="size-4" />
            </PromptInputButton>
          }
        />
        <TooltipContent>{leImagem ? "Anexe o print de um dashboard ou relatório. Também dá para colar ou arrastar." : SEM_LEITURA_DE_IMAGEM}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

/** Pedidos prontos, no vocabulário da empresa (PD-048). */
function sugestoes(empresa: EmpresaReal): string[] {
  const v = vocabDe(empresa.vocabulario)
  return [
    `${v.resultado} e ${v.custo} por campanha, com a evolução por dia`,
    "Anúncios com o CTR mais baixo e quanto investem",
    empresa.vocabulario === "venda" ? "Receita atribuída e ROAS por campanha" : `Só as campanhas ativas: ${v.resultados}, ${v.custo} e CTR`,
    "Investimento e CPM por conjunto, do menor ao maior CPM",
  ]
}

function textoDe(m: MensagemDoCompositor): string {
  return m.parts
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim()
}

function Conversa({ empresa, ia, de, origem, titulo, lerIa }: { empresa: EmpresaReal; ia: EstadoComModelo; de: string | null; origem: DashboardAberto | null; titulo: string; lerIa: () => Promise<void> }) {
  const navigate = useNavigate()
  const [aviso, setAviso] = useState<string | null>(null)
  const [iaCaiu, setIaCaiu] = useState(false)
  const [rascunho, setRascunho] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [erroDoAnexo, setErroDoAnexo] = useState<string | null>(null)
  // O transporte é um só por conversa: o pedido leva a sessão e, em "Pedir mudança", o dashboard de origem.
  const [transport] = useState(
    () =>
      new DefaultChatTransport<MensagemDoCompositor>({
        api: `/api/empresas/${empresa.id}/dashboards/compor`,
        prepareSendMessagesRequest: async ({ id, messages }) => {
          const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined
          const headers: Record<string, string> = {}
          if (token) headers.Authorization = `Bearer ${token}`
          // As últimas trocas e, se ficou para trás, a mensagem com a prévia atual (a IA parte dela para mudar).
          const ultimas = messages.slice(-MENSAGENS_ENVIADAS)
          const comPrevia = messages.findLast((m) => m.parts.some((p) => p.type === "data-preview"))
          const enviadas = comPrevia && !ultimas.includes(comPrevia) ? [comPrevia, ...ultimas] : ultimas
          return { headers, body: { id, messages: enviadas, ...(de ? { de } : {}) } }
        },
      }),
  )
  const { messages, sendMessage, status, stop } = useChat<MensagemDoCompositor>({
    transport,
    // O débito é no servidor: aqui só o saldo volta a ser lido.
    onFinish: () => void lerIa(),
    onError: (e) => {
      const codigo = /"erro":"(\w+)"/.exec(e.message)?.[1]
      if (codigo === "ia_sem_configuracao") setIaCaiu(true)
      else setAviso(textoDoErro(codigo, "Não consegui montar agora. Tente de novo; nada foi cobrado."))
      void lerIa()
    },
  })

  const busy = status === "submitted" || status === "streaming"
  // Os créditos saíram do produto (PD-131): só a IA desligada bloqueia.
  const semSaldo = false
  const bloqueado = semSaldo || iaCaiu
  const leImagem = ia.modelo?.imagem !== false
  const vazia = messages.length === 0
  // O pedido que criou o dashboard: o da pessoa logo antes da primeira prévia (um pedido que falhou antes, como fonte
  // que falta, não conta); sem prévia ainda, o primeiro da conversa. Só imagem: a frase que diz isso.
  const primeiraPrevia = messages.findIndex((m) => m.role === "assistant" && m.parts.some((p) => p.type === "data-preview"))
  const criador = primeiraPrevia < 0 ? messages.find((m) => m.role === "user") : messages.slice(0, primeiraPrevia).findLast((m) => m.role === "user")
  const pedido = criador ? textoDe(criador) || "Montado a partir de uma imagem" : ""
  // Só a última prévia fica inteira (com o dado e Salvar); as anteriores viram uma linha.
  const ultimaPrevia = messages.flatMap((m) => m.parts.map((p, i) => ({ m: m.id, i, p }))).findLast((x) => x.p.type === "data-preview")
  const ultima = messages[messages.length - 1]
  const lendoImagem = ultima?.role === "user" && ultima.parts.some((p) => p.type === "file")

  /** O pedido, com as imagens enviadas antes. Falhou o envio: rejeita com o texto, e o campo guarda tudo. */
  const enviar = async (texto: string, arquivos: FileUIPart[] = []) => {
    const q = texto.trim()
    if (busy || enviando || bloqueado) throw NAO_SAIU
    if (!q && !arquivos.length) return
    setAviso(null)
    let imagens: FileUIPart[] = []
    if (arquivos.length) {
      setEnviando(true)
      try {
        const r = await enviarAnexos(empresa.id, arquivos)
        if (r.erro || !r.partes.length) throw new Error(TEXTO_DO_ERRO_DE_ANEXO[r.erro ?? ""] ?? "Não foi possível enviar a imagem. Tente de novo.")
        imagens = r.partes
      } finally {
        setEnviando(false)
      }
    }
    const at = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    void sendMessage({ parts: [...imagens, ...(q ? [{ type: "text" as const, text: q }] : [])], metadata: { at } })
  }
  const aoEnviar = async ({ text, files }: PromptInputMessage) => {
    setErroDoAnexo(null)
    try {
      await enviar(text, files)
      setRascunho("")
    } catch (e) {
      if (e !== NAO_SAIU) setErroDoAnexo(e instanceof Error && e.message ? e.message : "Não foi possível enviar a imagem. Tente de novo.")
      throw e
    }
  }
  const sugerir = (s: string) => void enviar(s).catch(() => undefined)

  const nota = (
    <>
      {aviso && (
        <p role="status" className="rounded-xl bg-muted/60 px-3 py-2 text-xs">
          {aviso}
        </p>
      )}
      {iaCaiu ? (
        <div className="rounded-xl bg-muted/60 px-3 py-2">
          <IaDesligada empresa={empresa} />
        </div>
      ) : (
        <CreditsNote compact falta={{ custo: CUSTO_DO_DASHBOARD, oque: "Cada dashboard gerado" }} real={{ saldo: ia.saldo, renova: renovaEm() }} />
      )}
      {erroDoAnexo && (
        <p role="alert" className="text-xs text-destructive">
          {erroDoAnexo}
        </p>
      )}
    </>
  )

  const campo = (
    <PromptInput
      onSubmit={aoEnviar}
      accept={TIPOS_DE_IMAGEM}
      multiple
      maxFiles={leImagem ? MAXIMO_DE_ANEXOS : 0}
      maxFileSize={TAMANHO_MAXIMO}
      onError={(e) => setErroDoAnexo(leImagem ? (TEXTO_DO_ERRO_DE_ANEXO[e.code] ?? e.message) : SEM_LEITURA_DE_IMAGEM)}
      className="rounded-xl bg-background shadow-xs"
    >
      <Miniaturas desligadas={enviando} />
      <PromptInputBody>
        <PromptInputTextarea
          value={rascunho}
          onChange={(e) => setRascunho(e.currentTarget.value)}
          placeholder={`Ex.: ${sugestoes(empresa)[0].charAt(0).toLowerCase()}${sugestoes(empresa)[0].slice(1)}`}
          aria-label="Descreva o dashboard"
          className={cn(vazia && "min-h-24")}
        />
      </PromptInputBody>
      <PromptInputFooter className="px-3 pb-2.5">
        <PromptInputTools>
          <BotaoDeAnexar leImagem={leImagem} desligado={enviando || bloqueado} />
          <span className="px-1 text-xs text-muted-foreground tabular-nums">
            Cada dashboard gerado custa {creditos(CUSTO_DO_DASHBOARD)}. Saldo: {ia.saldo}.
          </span>
        </PromptInputTools>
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
  )

  if (vazia)
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center gap-6 px-4 py-10">
          <div className="flex flex-col items-center gap-2 text-center">
            <p className="font-display text-2xl font-semibold text-balance">{titulo}</p>
            <p className="max-w-lg text-sm text-pretty text-muted-foreground">
              {origem
                ? origem.dashboard.tipo === "personalizado" && origem.dashboard.pedido
                  ? `O pedido atual: “${origem.dashboard.pedido}”. O que muda?`
                  : `Diga o que muda em ${origem.dashboard.titulo}. ${origem.dashboard.tipo === "predefinido" ? "O resultado vira um dashboard seu; o predefinido continua." : ""}`.trim()
                : "Descreva o que quer ver. A IA monta com o dado da Meta Ads e você salva em Seus dashboards."}
            </p>
            <p className="text-xs text-muted-foreground">Diga as métricas e como separar (por campanha, conjunto, anúncio ou dia). Também dá para anexar o print de um dashboard.</p>
          </div>
          {nota}
          {campo}
          <div role="group" aria-label="Sugestões" className="flex flex-col">
            {sugestoes(empresa).map((s) => (
              // Gesto com preço (PD-061): a sugestão gera e custa o mesmo que o envio; sem saldo, fica desligada.
              <Suggestion
                key={s}
                suggestion={s}
                onClick={sugerir}
                disabled={bloqueado || busy || enviando}
                aria-label={`${s}, ${creditos(CUSTO_DO_DASHBOARD)}`}
                variant="ghost"
                className="h-auto min-h-10 w-full justify-between gap-4 rounded-md px-3 py-2 text-left font-normal whitespace-normal"
              >
                <span>{s}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">{creditos(CUSTO_DO_DASHBOARD)}</span>
              </Suggestion>
            ))}
          </div>
        </div>
      </div>
    )

  return (
    <>
      <Conversation className="min-h-0">
        <ConversationContent className="mx-auto w-full max-w-4xl gap-6 px-4 py-8">
          {messages.map((m) => {
            const imagens = m.parts.filter((p): p is FileUIPart => p.type === "file")
            const ehUltima = m.id === ultima?.id
            return (
              <Message key={m.id} from={m.role}>
                {imagens.length > 0 && (
                  <MessageAttachments>
                    {imagens.map((p, i) => (
                      <ImagemAnexada key={i} parte={p} />
                    ))}
                  </MessageAttachments>
                )}
                <MessageContent className={m.role === "assistant" ? "w-full max-w-none" : undefined}>
                  {m.parts.map((p, i) => {
                    if (p.type === "text") return <MessageResponse key={i}>{p.text}</MessageResponse>
                    if (p.type === "data-preview") {
                      if (ultimaPrevia?.m !== m.id || ultimaPrevia.i !== i)
                        return (
                          <p key={i} className="text-xs text-muted-foreground">
                            Versão anterior: {p.data.spec.titulo}, {p.data.spec.pecas.length} {p.data.spec.pecas.length === 1 ? "peça" : "peças"}.
                          </p>
                        )
                      return <Previa key={i} empresa={empresa} spec={p.data.spec} substitui={p.data.de} pedido={pedido} onSalvo={(id) => navigate(`/dashboards/${id}`)} />
                    }
                    if (p.type === "data-notice")
                      return (
                        <p key={i} className="text-sm">
                          {p.data.texto}{" "}
                          {p.data.to && (
                            <Link to={p.data.to} className="font-medium text-link underline-offset-4 hover:underline">
                              {p.data.rotulo ?? "Ver em Integrações"}
                            </Link>
                          )}
                        </p>
                      )
                    if (p.type === "data-suggestions" && ehUltima)
                      return (
                        <Suggestions key={i} aria-label="Sugestões">
                          {p.data.items.map((s) => (
                            <Suggestion
                              key={s}
                              suggestion={s}
                              onClick={sugerir}
                              disabled={bloqueado || busy || enviando}
                              aria-label={`${s}, ${creditos(CUSTO_DO_DASHBOARD)}`}
                              className="h-auto min-h-8 max-w-full shrink rounded-md px-3 py-1 text-left font-normal whitespace-normal"
                            >
                              {s}
                              <span className="whitespace-nowrap text-muted-foreground tabular-nums">· {creditos(CUSTO_DO_DASHBOARD)}</span>
                            </Suggestion>
                          ))}
                        </Suggestions>
                      )
                    return null
                  })}
                  {m.role === "assistant" && !!m.metadata?.creditos && <span className="text-xs text-muted-foreground">{creditos(m.metadata.creditos)} usados</span>}
                </MessageContent>
              </Message>
            )
          })}
          {status === "submitted" && <Shimmer className="text-sm">{lendoImagem ? "Lendo a imagem…" : "Escolhendo as peças…"}</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton aria-label="Ir para o fim da conversa" />
      </Conversation>
      <div className="mx-auto flex w-full max-w-4xl shrink-0 flex-col gap-2.5 px-4 pb-4">
        {nota}
        {campo}
      </div>
    </>
  )
}
