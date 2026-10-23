import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type FileUIPart } from "ai"
import { ArrowDown, ArrowUp, Check, ChevronRight, Pencil, Trash2, X } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link, useLocation, useNavigate } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
import { BarrasDaMarca, SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { useAskContext } from "@/components/shell/ask-context"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GradeDePecas } from "@/features/dashboards/components/pecas"
import { textoDoDadoAte, textoDoErro } from "@/features/dashboards/textos"
import { enviarAnexos, MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"
import { salvarDashboard, useDadosDoDashboard, type DadosDaPeca, type DashboardAberto, type MensagemDoCompositor, type Peca } from "@/lib/conta/dashboards"
import { vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

// O editor de dashboard (PD-210 · contrato 16.2): o dashboard no meio e a conversa na bandeja à direita (PD-208). Serve
// ao Criar (rascunho vazio) e ao Editar (parte do dashboard aberto; o predefinido vira uma cópia ao salvar). A IA muda o
// conteúdo (`POST /dashboards/compor` com o rascunho de agora e as peças selecionadas: só elas mudam, com o id fixo); a
// mão ajusta o resto, sem esperar a IA: subir, descer, largura, remover e renomear. Nada grava até Salvar; Desfazer volta
// o último passo, da IA ou da mão.

export type Rascunho = { titulo: string; descricao: string; pecas: Peca[] }
type Selecao = { id: string; metrica?: string }

/** As últimas trocas vão ao servidor (lá, até 60 mensagens e 100 KB): o rascunho vai à parte, inteiro. */
const MENSAGENS_ENVIADAS = 14
const NAO_SAIU = new Error("nao_saiu")
const SEM_LEITURA_DE_IMAGEM = "O modelo da IA neste espaço não lê imagem."
const LARGURAS: Peca["largura"][] = [4, 6, 12]
const ROTULO_DA_LARGURA: Record<Peca["largura"], string> = { 4: "Um terço", 6: "Metade", 12: "Inteira" }

/** A página do editor: a barra de 48 px com o caminho, o nome e as ações; embaixo, o dashboard e a bandeja. */
export function PaginaDoEditor({
  titulo,
  acoes,
  children,
  caminho = { rotulo: "Dashboards", para: "/dashboards" },
  slot = "editor-de-dashboard",
}: {
  titulo: ReactNode
  acoes?: ReactNode
  children: ReactNode
  /** O nível de cima (o editor do relatório volta a Relatórios · 08.5). */
  caminho?: { rotulo: string; para: string }
  slot?: string
}) {
  return (
    <div className="-mx-(--margem-pagina) -mt-(--margem-pagina) -mb-8 flex h-[calc(100svh-3.5rem)] min-h-[32rem] flex-col bg-background" data-slot={slot}>
      <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b px-4 py-1.5 text-sm sm:px-6">
        <nav aria-label="Caminho" className="shrink-0">
          <Link to={caminho.para} className="rounded-sm text-muted-foreground hover:text-foreground">
            {caminho.rotulo}
          </Link>
        </nav>
        <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <div className="flex min-w-0 flex-1 items-center gap-2">{titulo}</div>
        {acoes && <div className="flex shrink-0 items-center gap-1.5">{acoes}</div>}
      </header>
      {children}
    </div>
  )
}

/** Pedidos prontos, no vocabulário da empresa (PD-048). */
function sugestoesDoDashboard(empresa: EmpresaReal): string[] {
  const v = vocabDe(empresa.vocabulario)
  return [
    `${v.resultado} e ${v.custo} por campanha, com a evolução por dia`,
    "Anúncios com o CTR mais baixo e quanto investem",
    empresa.vocabulario === "venda" ? "Receita atribuída e ROAS por campanha" : `Só as campanhas ativas: ${v.resultados}, ${v.custo} e CTR`,
    "Investimento e CPM por conjunto, do menor ao maior CPM",
  ]
}

const textoDe = (m: MensagemDoCompositor) =>
  m.parts
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim()

/** O rótulo de um número dentro da peça (o que a coluna do dado diz). */
function rotuloDaMetrica(d: DadosDaPeca | undefined, metrica: string): string {
  return (d && "colunas" in d ? d.colunas.find((c) => c.metrica === metrica)?.rotulo : undefined) ?? metrica
}

export function EditorDeDashboard({
  empresa,
  leImagem,
  origem,
  onIaCaiu,
  lerIa,
}: {
  empresa: EmpresaReal
  leImagem: boolean
  /** O dashboard que se edita; sem ele, um dashboard novo. */
  origem: DashboardAberto | null
  onIaCaiu: () => void
  lerIa: () => Promise<void>
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  // A conversa está na bandeja (PD-208): a bolinha da IA sai enquanto o editor está aberto, como no Início.
  const { setConversaNaTela } = useAskContext()
  useEffect(() => {
    setConversaNaTela(true)
    return () => setConversaNaTela(false)
  }, [setConversaNaTela])
  const d = origem?.dashboard ?? null
  const predefinido = d?.tipo === "predefinido"
  const [rascunho, setRascunho] = useState<Rascunho>(() =>
    d ? { titulo: predefinido ? `${d.titulo} (cópia)`.slice(0, 80) : d.titulo, descricao: d.descricao ?? "", pecas: d.pecas } : { titulo: "", descricao: "", pecas: [] },
  )
  const [pilha, setPilha] = useState<Rascunho[]>([])
  const [selecao, setSelecao] = useState<Selecao[]>([])
  const [renomeando, setRenomeando] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [texto, setTexto] = useState("")
  const [enviando, setEnviando] = useState(false)
  const dados = useDadosDoDashboard(empresa.id, rascunho.pecas.length ? rascunho.pecas : null, periodo.de, periodo.ate, comparar)
  const porId = new Map((dados.dados?.pecas ?? []).map((x) => [x.id, x]))
  const alterado = pilha.length > 0 || (!d && rascunho.pecas.length > 0)

  /** Um passo novo (da IA ou da mão): o de agora vai para a pilha do Desfazer. */
  const mudar = (novo: Rascunho | ((r: Rascunho) => Rascunho)) => {
    setPilha((p) => [...p.slice(-29), rascunho])
    setRascunho(typeof novo === "function" ? novo(rascunho) : novo)
  }
  const desfazer = () => {
    const anterior = pilha[pilha.length - 1]
    if (!anterior) return
    setPilha((p) => p.slice(0, -1))
    setRascunho(anterior)
    setSelecao((s) => s.filter((x) => anterior.pecas.some((p) => p.id === x.id)))
  }

  // O transporte é um só; o rascunho e a seleção de agora vão no corpo de cada envio (`sendMessage(…, { body })`).
  const [transport] = useState(
    () =>
      new DefaultChatTransport<MensagemDoCompositor>({
        api: `/api/empresas/${empresa.id}/dashboards/compor`,
        prepareSendMessagesRequest: async ({ id, messages, body }) => {
          const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined
          return {
            headers: (token ? { Authorization: `Bearer ${token}` } : {}) as Record<string, string>,
            body: { ...body, id, messages: messages.slice(-MENSAGENS_ENVIADAS) },
          }
        },
      }),
  )
  const { messages, sendMessage, status, stop } = useChat<MensagemDoCompositor>({
    transport,
    onFinish: () => void lerIa(),
    onError: (e) => {
      const codigo = /"erro":"(\w+)"/.exec(e.message)?.[1]
      if (codigo === "ia_sem_configuracao") onIaCaiu()
      else setAviso(textoDoErro(codigo, "Não consegui mudar agora. Tente de novo."))
    },
  })
  const busy = status === "submitted" || status === "streaming"

  // A prévia que a IA mandou vira o rascunho (um passo do Desfazer); a seleção sai, porque o pedido foi atendido.
  const aplicadas = useRef(new Set<string>())
  useEffect(() => {
    if (status === "streaming") return
    const nova = messages.find((m) => m.role === "assistant" && !aplicadas.current.has(m.id) && m.parts.some((x) => x.type === "data-preview"))
    const p = nova?.parts.findLast((x) => x.type === "data-preview")
    if (!nova || !p || p.type !== "data-preview") return
    const spec = p.data.spec
    // Fora do corpo do efeito: o rascunho muda como um passo do Desfazer. Marca só quando aplica (no modo estrito o
    // efeito roda duas vezes e o primeiro agendamento é cancelado).
    const t = window.setTimeout(() => {
      aplicadas.current.add(nova.id)
      mudar((r) => ({ titulo: r.titulo || spec.titulo, descricao: spec.descricao || r.descricao, pecas: spec.pecas }))
      setSelecao([])
    }, 0)
    return () => window.clearTimeout(t)
    // `mudar` muda a cada render; só as mensagens contam.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, status])

  const enviar = async (q: string, arquivos: FileUIPart[] = []) => {
    const t = q.trim()
    if (busy || enviando) throw NAO_SAIU
    if (!t && !arquivos.length) return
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
    const corpo = {
      ...(rascunho.pecas.length ? { atual: { titulo: rascunho.titulo || "Dashboard", descricao: rascunho.descricao || undefined, pecas: rascunho.pecas } } : {}),
      selecionadas: selecao,
    }
    void sendMessage({ parts: [...imagens, ...(t ? [{ type: "text" as const, text: t }] : [])] }, { body: corpo })
  }
  const aoEnviar = async ({ text, files }: MensagemDaCaixa) => {
    try {
      await enviar(text, files)
      setTexto("")
    } catch (e) {
      if (e !== NAO_SAIU) setAviso(e instanceof Error && e.message ? e.message : "Não foi possível enviar a imagem. Tente de novo.")
      throw e
    }
  }
  const sugerir = (s: string) => void enviar(s).catch(() => undefined)

  // Vindo da lista de Dashboards (16 · PD-145): o pedido escrito lá sai sozinho, uma vez, com as imagens.
  const vindo = location.state as { pedido?: unknown; arquivos?: FileUIPart[] } | null
  const pedidoEnviado = useRef(false)
  useEffect(() => {
    if (pedidoEnviado.current || typeof vindo?.pedido !== "string" || !vindo.pedido.trim()) return
    pedidoEnviado.current = true
    void enviar(vindo.pedido, Array.isArray(vindo.arquivos) ? vindo.arquivos : []).catch(() => undefined)
    navigate(".", { replace: true, state: null })
  })

  // ─── Ajustes à mão ────────────────────────────────────────────────────────────────────────────────────────────
  const mover = (id: string, passo: -1 | 1) =>
    mudar((r) => {
      const i = r.pecas.findIndex((p) => p.id === id)
      const j = i + passo
      if (i < 0 || j < 0 || j >= r.pecas.length) return r
      const pecas = [...r.pecas]
      ;[pecas[i], pecas[j]] = [pecas[j], pecas[i]]
      return { ...r, pecas }
    })
  const largura = (id: string, l: Peca["largura"]) => mudar((r) => ({ ...r, pecas: r.pecas.map((p) => (p.id === id ? { ...p, largura: l } : p)) }))
  const remover = (id: string) => {
    mudar((r) => ({ ...r, pecas: r.pecas.filter((p) => p.id !== id) }))
    setSelecao((s) => s.filter((x) => x.id !== id))
  }
  const renomear = (id: string, titulo: string) => {
    const t = titulo.trim().slice(0, 80)
    setRenomeando(null)
    if (t && t !== rascunho.pecas.find((p) => p.id === id)?.titulo) mudar((r) => ({ ...r, pecas: r.pecas.map((p) => (p.id === id ? { ...p, titulo: t } : p)) }))
  }
  /** Clicar na peça a seleciona (Shift soma); clicar de novo tira. `metrica`: o número dentro dela. */
  const selecionar = (id: string, somar: boolean, metrica?: string) =>
    setSelecao((s) => {
      const ja = s.find((x) => x.id === id && x.metrica === metrica)
      if (ja) return s.filter((x) => x !== ja)
      const sem = s.filter((x) => x.id !== id)
      return somar ? [...sem, { id, metrica }] : [{ id, metrica }]
    })

  const salvar = async () => {
    const titulo = rascunho.titulo.trim()
    if (!titulo) return setErro("Dê um nome ao dashboard.")
    if (!rascunho.pecas.length) return setErro("O dashboard precisa de ao menos uma peça.")
    setSalvando(true)
    setErro(null)
    const criador = messages.find((m) => m.role === "user")
    const r = await salvarDashboard(empresa.id, {
      titulo,
      descricao: rascunho.descricao || undefined,
      pedido: d?.tipo === "personalizado" ? undefined : criador ? textoDe(criador) || undefined : undefined,
      pecas: rascunho.pecas,
      // O personalizado ganha uma versão nova (a anterior fica em Versões); o predefinido e o novo viram um dashboard seu.
      substitui: d?.tipo === "personalizado" ? d.id : undefined,
    })
    setSalvando(false)
    if (!r.ok) return setErro(textoDoErro(r.erro, "Não foi possível salvar agora. Tente de novo."))
    navigate(`/dashboards/${r.dados.id}`, { state: { salvo: d?.tipo === "personalizado" ? "alterado" : "criado" } })
  }
  const sair = () => navigate(d ? `/dashboards/${encodeURIComponent(d.id)}` : "/dashboards")

  // ─── A tela ───────────────────────────────────────────────────────────────────────────────────────────────────
  const comparacao = comparar === "nenhum" ? null : rotuloComparacao
  const dadoAte = textoDoDadoAte(dados.dados?.dadoAte ?? null)
  const chips = selecao.map((s) => {
    const p = rascunho.pecas.find((x) => x.id === s.id)
    const rotulo = p ? (s.metrica ? `${p.titulo} › ${rotuloDaMetrica(porId.get(p.id), s.metrica)}` : p.titulo) : s.id
    return { ...s, rotulo }
  })
  const contexto = chips.length ? (
    <div className="flex flex-wrap items-center gap-1.5" data-slot="selecao-do-editor">
      <span className="text-xs text-muted-foreground">Muda só</span>
      {chips.map((c) => (
        <span key={`${c.id}-${c.metrica ?? ""}`} className="inline-flex max-w-full items-center gap-1 rounded-md bg-primary-subtle py-0.5 pr-1 pl-1.5 text-xs font-medium text-primary-hover">
          <span className="truncate">{c.rotulo}</span>
          <button type="button" onClick={() => selecionar(c.id, true, c.metrica)} aria-label={`Tirar ${c.rotulo} da seleção`} className="rounded-sm text-primary-hover/70 hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <X className="size-3" />
          </button>
        </span>
      ))}
    </div>
  ) : undefined

  const moldura = (p: Peca, i: number, conteudo: ReactNode) => {
    const marcada = selecao.some((s) => s.id === p.id)
    const dado = porId.get(p.id)
    const numeros = p.tipo === "numeros" && dado && "colunas" in dado ? dado.colunas : []
    return (
      <div
        role="group"
        aria-label={`Peça: ${p.titulo}`}
        data-selecionada={marcada || undefined}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("[data-slot=ajustes-da-peca]")) return
          selecionar(p.id, e.shiftKey)
        }}
        className={cn(
          "group/peca relative h-full cursor-pointer rounded-xl outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-(--dur-2) hover:outline-primary/30",
          marcada && "outline-primary hover:outline-primary",
        )}
      >
        {conteudo}
        <div data-slot="ajustes-da-peca" className={cn("absolute top-2 right-2 z-10 flex items-center gap-0.5 rounded-lg border bg-popover p-0.5 shadow-e2 transition-opacity duration-(--dur-2)", !marcada && "opacity-0 group-hover/peca:opacity-100 focus-within:opacity-100")}>
          {renomeando === p.id ? (
            <form
              className="flex items-center gap-0.5"
              onSubmit={(e) => {
                e.preventDefault()
                renomear(p.id, String(new FormData(e.currentTarget).get("titulo") ?? ""))
              }}
            >
              <Input name="titulo" defaultValue={p.titulo} maxLength={80} autoFocus aria-label="Título da peça" className="h-7 w-48 text-xs" onKeyDown={(e) => e.key === "Escape" && setRenomeando(null)} />
              <Button type="submit" variant="ghost" size="icon-xs" aria-label="Salvar o título">
                <Check />
              </Button>
            </form>
          ) : (
            <>
              <Button variant="ghost" size="icon-xs" aria-pressed={marcada} aria-label={marcada ? `Tirar ${p.titulo} da seleção` : `Selecionar ${p.titulo} para a conversa`} onClick={() => selecionar(p.id, true)} className={cn(marcada && "text-primary")}>
                <BarrasDaMarca modo="parado" className={cn("size-3.5", marcada ? "fill-primary" : "fill-current")} />
              </Button>
              <Button variant="ghost" size="icon-xs" aria-label={`Subir ${p.titulo}`} disabled={i === 0} onClick={() => mover(p.id, -1)}>
                <ArrowUp />
              </Button>
              <Button variant="ghost" size="icon-xs" aria-label={`Descer ${p.titulo}`} disabled={i === rascunho.pecas.length - 1} onClick={() => mover(p.id, 1)}>
                <ArrowDown />
              </Button>
              <div role="group" aria-label={`Largura de ${p.titulo}`} className="flex items-center">
                {LARGURAS.map((l) => (
                  <Button key={l} variant="ghost" size="xs" aria-pressed={p.largura === l} aria-label={`${ROTULO_DA_LARGURA[l]} da largura`} onClick={() => largura(p.id, l)} className={cn("h-6 px-1.5 text-[11px]", p.largura === l && "bg-muted text-foreground")}>
                    {l === 4 ? "⅓" : l === 6 ? "½" : "1"}
                  </Button>
                ))}
              </div>
              <Button variant="ghost" size="icon-xs" aria-label={`Renomear ${p.titulo}`} onClick={() => setRenomeando(p.id)}>
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon-xs" aria-label={`Remover ${p.titulo}`} disabled={rascunho.pecas.length === 1} onClick={() => remover(p.id)} className="hover:text-destructive">
                <Trash2 />
              </Button>
            </>
          )}
        </div>
        {/* Nos números, apontar um deles para a conversa ("só o CPA"). */}
        {marcada && numeros.length > 1 && (
          <div data-slot="ajustes-da-peca" role="group" aria-label={`Número de ${p.titulo}`} className="absolute bottom-2 left-2 z-10 flex flex-wrap gap-1">
            {numeros.map((c) => {
              const ativo = selecao.some((s) => s.id === p.id && s.metrica === c.metrica)
              return (
                <button key={c.metrica} type="button" aria-pressed={ativo} onClick={() => selecionar(p.id, false, ativo ? undefined : c.metrica)} className={cn("h-6 rounded-md border bg-popover px-2 text-[11px] shadow-e1 hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", ativo && "border-primary bg-primary-subtle text-primary-hover")}>
                  {c.rotulo}
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const ultima = messages[messages.length - 1]
  const lendoImagem = ultima?.role === "user" && ultima.parts.some((p) => p.type === "file")
  const vazio = rascunho.pecas.length === 0

  return (
    <PaginaDoEditor
      titulo={
        <>
          <label htmlFor="nome-do-dashboard" className="sr-only">
            Nome do dashboard
          </label>
          <Input
            id="nome-do-dashboard"
            value={rascunho.titulo}
            onChange={(e) => setRascunho((r) => ({ ...r, titulo: e.target.value }))}
            maxLength={80}
            placeholder={d ? d.titulo : "Nome do dashboard"}
            className="h-8 max-w-sm border-transparent bg-transparent px-1.5 font-medium shadow-none hover:border-border focus-visible:border-primary"
          />
          <span className="shrink-0 text-xs text-muted-foreground max-sm:hidden">{d ? (predefinido ? "Cópia de um pronto" : "Editando") : "Novo"}</span>
        </>
      }
      acoes={
        <>
          <Button variant="ghost" size="sm" onClick={desfazer} disabled={!pilha.length || busy}>
            Desfazer
          </Button>
          <Button variant="outline" size="sm" onClick={sair}>
            {alterado ? "Descartar" : "Cancelar"}
          </Button>
          <Button size="sm" onClick={() => void salvar()} disabled={salvando || busy || vazio} aria-busy={salvando || undefined}>
            {salvando ? "Salvando…" : d?.tipo === "personalizado" ? "Salvar" : "Salvar dashboard"}
          </Button>
        </>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* O dashboard: o que vai ser salvo, com o dado real do período do topo. */}
        <section aria-label="Dashboard em edição" className="min-h-0 flex-1 overflow-y-auto bg-canvas px-4 py-5 sm:px-6">
          {erro && (
            <p role="alert" className="mb-3 text-sm text-bad">
              {erro}
            </p>
          )}
          {vazio ? (
            <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center gap-3 text-center">
              <BarrasDaMarca modo={busy ? "trabalhando" : "parado"} className="size-10" />
              <p className="font-display text-2xl font-semibold text-balance">{busy ? "Montando o dashboard…" : "Descreva o dashboard ao lado"}</p>
              <p className="text-sm text-pretty text-muted-foreground">A IA monta com o dado da Meta Ads aqui no meio. Depois, clique numa peça para pedir a mudança só nela, ou ajuste à mão.</p>
            </div>
          ) : (
            <div className="mx-auto flex max-w-6xl flex-col gap-3">
              <p className="text-xs text-muted-foreground">
                Com o dado de {periodo.rotulo}
                {dadoAte ? `, ${dadoAte}` : ""}. Clique numa peça para pedir a mudança só nela (Shift soma outra).
              </p>
              {dados.erro ? (
                <p role="alert" className="rounded-xl bg-card px-4 py-6 text-sm text-ink-2 shadow-e1">
                  {textoDoErro(dados.erro, "Não foi possível ler os números agora.")}{" "}
                  <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={dados.recarregar}>
                    Tentar de novo
                  </button>
                </p>
              ) : (
                <GradeDePecas pecas={rascunho.pecas} dados={dados.dados?.pecas ?? null} moeda={dados.dados?.moeda ?? "BRL"} comparacao={comparacao} carregando={dados.carregando} ate={dados.dados?.dadoAte?.dia ?? null} somenteLeitura moldura={moldura} />
              )}
            </div>
          )}
        </section>

        {/* A bandeja da conversa (PD-208 · PD-210): o pedido vai com o rascunho e a seleção. */}
        <aside aria-label="Editar com a IA" className="flex max-h-[55%] min-h-0 flex-col border-t bg-popover lg:max-h-none lg:w-[25rem] lg:shrink-0 lg:border-t-0 lg:border-l">
          <div className="flex h-11 shrink-0 items-center border-b px-4 text-sm font-semibold">Editar com a IA</div>
          <Conversation className="min-h-0 flex-1">
            <ConversationContent className="gap-4 px-4 py-4">
              {messages.length === 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm text-muted-foreground">
                    {d ? "Diga o que muda. Selecione uma peça para mudar só ela." : "Diga as métricas e como separar (por campanha, conjunto, anúncio ou dia). Também dá para anexar o print de um dashboard."}
                  </p>
                  {!d && (
                    <div role="group" aria-label="Sugestões" className="-mx-2 flex flex-col">
                      {sugestoesDoDashboard(empresa).map((s) => (
                        <Suggestion key={s} suggestion={s} onClick={sugerir} disabled={busy || enviando} variant="ghost" className="h-auto min-h-9 w-full justify-start rounded-md px-2 py-1.5 text-left font-normal whitespace-normal">
                          {s}
                        </Suggestion>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {messages.map((m) => (
                <Message key={m.id} from={m.role}>
                  <MessageContent className={m.role === "assistant" ? "w-full max-w-none" : undefined}>
                    {m.parts.map((p, i) => {
                      if (p.type === "text") return m.role === "assistant" ? <MessageResponse key={i}>{p.text}</MessageResponse> : <span key={i}>{p.text}</span>
                      if (p.type === "file") return <span key={i} className="text-xs text-muted-foreground">Imagem anexada</span>
                      if (p.type === "data-preview")
                        return (
                          <p key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Check aria-hidden className="size-3.5 text-good-mark" />
                            No dashboard: {p.data.spec.pecas.length} {p.data.spec.pecas.length === 1 ? "peça" : "peças"}. Desfazer volta o anterior.
                          </p>
                        )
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
                      if (p.type === "data-suggestions" && m.id === ultima?.id)
                        return (
                          <Suggestions key={i} aria-label="Sugestões">
                            {p.data.items.map((s) => (
                              <Suggestion key={s} suggestion={s} onClick={sugerir} disabled={busy || enviando} className="h-auto min-h-8 max-w-full shrink rounded-md px-3 py-1 text-left font-normal whitespace-normal">
                                {s}
                              </Suggestion>
                            ))}
                          </Suggestions>
                        )
                      return null
                    })}
                  </MessageContent>
                </Message>
              ))}
              {status === "submitted" && <SinalDeTrabalho fase={lendoImagem ? "Lendo a imagem…" : selecao.length ? "Mudando a peça…" : "Escolhendo as peças…"} />}
            </ConversationContent>
            <ConversationScrollButton aria-label="Ir para o fim da conversa" />
          </Conversation>
          <div className="flex shrink-0 flex-col gap-2 border-t px-3 py-3">
            {aviso && (
              <p role="status" className="rounded-lg bg-muted/60 px-3 py-2 text-xs">
                {aviso}
              </p>
            )}
            <CaixaDeConversa
              id="pedido-do-dashboard"
              valor={texto}
              onValor={setTexto}
              onEnviar={aoEnviar}
              status={status}
              onParar={stop}
              enviando={enviando}
              contexto={contexto}
              placeholder={chips.length ? "O que muda no que está selecionado?" : d ? "O que muda?" : "Ex.: resultado e custo por campanha, com a evolução por dia"}
              rotulo={d ? "O que muda no dashboard" : "Descreva o dashboard"}
              anexos={{
                aceita: TIPOS_DE_IMAGEM,
                maximo: MAXIMO_DE_ANEXOS,
                tamanho: TAMANHO_MAXIMO,
                leImagem,
                semLeitura: SEM_LEITURA_DE_IMAGEM,
                onErro: (codigo, mensagem) => setAviso(leImagem ? (TEXTO_DO_ERRO_DE_ANEXO[codigo] ?? mensagem) : SEM_LEITURA_DE_IMAGEM),
                naPagina: true,
              }}
              autoFoco
            />
          </div>
        </aside>
      </div>
    </PaginaDoEditor>
  )
}
