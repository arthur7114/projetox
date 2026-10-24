import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type FileUIPart } from "ai"
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Star, Trash2, X } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { useNavigate } from "react-router"

import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
import { BarrasDaMarca, SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { PaginaDoEditor } from "@/features/dashboards/editor"
import { BlocoDoRelatorioView } from "@/features/reports/components/corpo-do-relatorio"
import { enviarAnexos, MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM } from "@/lib/conta/anexos"
import { supabase } from "@/lib/conta/cliente"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  previaDoDocumento,
  salvarBlocosDoRelatorio,
  SECOES,
  TITULO_DA_SECAO,
  type BlocoDoDocumento,
  type CorpoDoRelatorio,
  type MensagemDoEditorDeRelatorio,
  type Relatorio,
  type Secao,
} from "@/lib/conta/relatorios"
import { cn } from "@/lib/utils"

// O editor do relatório em blocos (PD-211 · contrato 08.5): o documento no meio, numa coluna de leitura, com a prévia
// do dado do período do relatório; a conversa na bandeja à direita, como no editor de dashboard (PD-210). A IA muda o
// documento (`POST /relatorios/:id/compor` com o rascunho e os blocos selecionados: só eles mudam, com o id fixo); a mão
// sobe, desce, edita o texto, destaca, remove e acrescenta blocos. Nada grava até Salvar; Desfazer volta o último
// passo, da IA ou da mão. O texto da IA aparece com o pedido: ela escreve no envio, não na prévia.

const MENSAGENS_ENVIADAS = 14
const NAO_SAIU = new Error("nao_saiu")
const MAXIMO = 20
const SEM_LEITURA_DE_IMAGEM = "O modelo da IA neste espaço não lê imagem."

const novoId = (tipo: string, blocos: BlocoDoDocumento[]) => {
  let n = blocos.length + 1
  while (blocos.some((b) => b.id === `${tipo}-${n}`)) n += 1
  return `${tipo}-${n}`
}

/** O nome do bloco na moldura e no chip ("Título: A semana", "Texto da IA", "Seção: Campanhas"). */
function rotuloDoBloco(b: BlocoDoDocumento): string {
  if (b.tipo === "titulo") return `Título: ${b.texto}`
  if (b.tipo === "texto") return b.modo === "ia" ? `Texto da IA: ${b.instrucao ?? ""}` : `Texto: ${(b.texto ?? "").slice(0, 40)}`
  if (b.tipo === "secao") return `Seção: ${TITULO_DA_SECAO[b.secao]}`
  return `Peça: ${b.peca.titulo}`
}

const curto = (t: string, n = 60) => (t.length > n ? `${t.slice(0, n - 1)}…` : t)

export function EditorDeRelatorio({ empresa, relatorio, inicial, leImagem }: { empresa: EmpresaReal; relatorio: Relatorio; inicial: BlocoDoDocumento[]; leImagem: boolean }) {
  const navigate = useNavigate()
  const { setConversaNaTela } = useAskContext()
  useEffect(() => {
    setConversaNaTela(true)
    return () => setConversaNaTela(false)
  }, [setConversaNaTela])

  const [blocos, setBlocos] = useState<BlocoDoDocumento[]>(inicial)
  const [pilha, setPilha] = useState<BlocoDoDocumento[][]>([])
  const [selecao, setSelecao] = useState<string[]>([])
  const [editando, setEditando] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [salvo, setSalvo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [texto, setTexto] = useState("")
  const [enviando, setEnviando] = useState(false)
  // A prévia guarda os blocos para os quais foi montada: enquanto a nova não chega, cada bloco que continua (o mesmo id)
  // segue com o desenho da anterior, sem piscar o esqueleto.
  const [previa, setPrevia] = useState<{ corpo: CorpoDoRelatorio | null; erro: string | null; para: string; blocos: BlocoDoDocumento[] }>({ corpo: null, erro: null, para: "", blocos: [] })

  /** Um passo novo (da IA ou da mão): o de agora vai para a pilha do Desfazer. */
  const mudar = (novo: BlocoDoDocumento[] | ((b: BlocoDoDocumento[]) => BlocoDoDocumento[])) => {
    setPilha((p) => [...p.slice(-29), blocos])
    setBlocos(typeof novo === "function" ? novo(blocos) : novo)
    setSalvo(false)
  }
  const desfazer = () => {
    const anterior = pilha[pilha.length - 1]
    if (!anterior) return
    setPilha((p) => p.slice(0, -1))
    setBlocos(anterior)
    setSelecao((s) => s.filter((id) => anterior.some((b) => b.id === id)))
  }

  // A prévia: o corpo do documento de agora, com o dado do período (um pouco depois da última mudança).
  const chave = JSON.stringify(blocos)
  useEffect(() => {
    if (!blocos.length) return
    let vivo = true
    const t = window.setTimeout(async () => {
      const r = await previaDoDocumento(empresa.id, relatorio.id, blocos)
      if (!vivo) return
      setPrevia((anterior) => (r.ok ? { corpo: r.dados.corpo, erro: null, para: chave, blocos } : { ...anterior, erro: r.erro, para: chave }))
    }, 350)
    return () => {
      vivo = false
      window.clearTimeout(t)
    }
    // A chave resume os blocos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, empresa.id, relatorio.id])
  const atualizando = previa.para !== chave

  const [transport] = useState(
    () =>
      new DefaultChatTransport<MensagemDoEditorDeRelatorio>({
        api: `/api/empresas/${empresa.id}/relatorios/${relatorio.id}/compor`,
        prepareSendMessagesRequest: async ({ id, messages, body }) => {
          const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined
          return { headers: (token ? { Authorization: `Bearer ${token}` } : {}) as Record<string, string>, body: { ...body, id, messages: messages.slice(-MENSAGENS_ENVIADAS) } }
        },
      }),
  )
  const { messages, sendMessage, status, stop } = useChat<MensagemDoEditorDeRelatorio>({
    transport,
    onError: (e) => {
      const codigo = /"erro":"(\w+)"/.exec(e.message)?.[1]
      setAviso(codigo === "ia_sem_configuracao" ? "A IA não está ligada neste espaço: ligue em Integrações › Inteligência artificial." : "Não consegui mudar agora. Tente de novo.")
    },
  })
  const busy = status === "submitted" || status === "streaming"

  // O documento que a IA mandou vira o rascunho (um passo do Desfazer); a seleção sai, porque o pedido foi atendido.
  const aplicadas = useRef(new Set<string>())
  useEffect(() => {
    if (status === "streaming") return
    const nova = messages.find((m) => m.role === "assistant" && !aplicadas.current.has(m.id) && m.parts.some((x) => x.type === "data-documento"))
    const p = nova?.parts.findLast((x) => x.type === "data-documento")
    if (!nova || !p || p.type !== "data-documento") return
    const t = window.setTimeout(() => {
      aplicadas.current.add(nova.id)
      mudar(p.data.blocos)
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
    // Só com a imagem, o pedido vai por escrito (a rota quer texto).
    const pedido = t || "Monte o relatório como o da imagem anexada."
    void sendMessage({ parts: [...imagens, { type: "text", text: pedido }] }, { body: { atual: blocos, selecionados: selecao } })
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

  // ─── Ajustes à mão ────────────────────────────────────────────────────────────────────────────────────────────
  const mover = (id: string, passo: -1 | 1) =>
    mudar((bs) => {
      const i = bs.findIndex((b) => b.id === id)
      const j = i + passo
      if (i < 0 || j < 0 || j >= bs.length) return bs
      const out = [...bs]
      ;[out[i], out[j]] = [out[j], out[i]]
      return out
    })
  const remover = (id: string) => {
    mudar((bs) => bs.filter((b) => b.id !== id))
    setSelecao((s) => s.filter((x) => x !== id))
  }
  const trocar = (id: string, f: (b: BlocoDoDocumento) => BlocoDoDocumento) => mudar((bs) => bs.map((b) => (b.id === id ? f(b) : b)))
  const acrescentar = (b: (id: (tipo: string) => string) => BlocoDoDocumento, editar = true) => {
    if (blocos.length >= MAXIMO) return setAviso(`O relatório tem no máximo ${MAXIMO} blocos.`)
    const novo = b((tipo) => novoId(tipo, blocos))
    mudar((bs) => [...bs, novo])
    if (editar) setEditando(novo.id)
  }
  const selecionar = (id: string, somar: boolean) => setSelecao((s) => (s.includes(id) ? s.filter((x) => x !== id) : somar ? [...s, id] : [id]))
  const secoesUsadas = new Set(blocos.flatMap((b) => (b.tipo === "secao" ? [b.secao] : [])))

  const salvar = async () => {
    if (!blocos.length) return setErro("O relatório precisa de ao menos um bloco.")
    setSalvando(true)
    setErro(null)
    const r = await salvarBlocosDoRelatorio(empresa.id, relatorio.id, blocos)
    setSalvando(false)
    if (!r.ok) return setErro(r.erro === "sem_permissao" ? "Só quem criou o relatório ou um Administrador muda o documento." : "Não foi possível salvar agora. Tente de novo.")
    setPilha([])
    setSalvo(true)
  }

  // ─── A tela ───────────────────────────────────────────────────────────────────────────────────────────────────
  const corpo = previa.corpo
  const chips = selecao.flatMap((id) => {
    const b = blocos.find((x) => x.id === id)
    return b ? [{ id, rotulo: curto(rotuloDoBloco(b), 40) }] : []
  })
  const contexto = chips.length ? (
    <div className="flex flex-wrap items-center gap-1.5" data-slot="selecao-do-editor">
      <span className="text-xs text-muted-foreground">Muda só</span>
      {chips.map((c) => (
        <span key={c.id} className="inline-flex max-w-full items-center gap-1 rounded-md bg-primary-subtle py-0.5 pr-1 pl-1.5 text-xs font-medium text-primary-hover">
          <span className="truncate">{c.rotulo}</span>
          <button type="button" onClick={() => selecionar(c.id, true)} aria-label={`Tirar ${c.rotulo} da seleção`} className="rounded-sm text-primary-hover/70 hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <X className="size-3" />
          </button>
        </span>
      ))}
    </div>
  ) : undefined

  /** O formulário de edição do bloco: o título, o texto fixo ou o pedido à IA. */
  const formulario = (b: BlocoDoDocumento) => {
    const fechar = () => setEditando(null)
    if (b.tipo === "titulo" || b.tipo === "texto")
      return (
        <form
          data-slot="ajustes-do-bloco"
          className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-e1"
          onSubmit={(e) => {
            e.preventDefault()
            const v = String(new FormData(e.currentTarget).get("valor") ?? "").trim()
            if (v) trocar(b.id, (x) => (x.tipo === "titulo" ? { ...x, texto: v.slice(0, 120) } : x.tipo === "texto" ? (x.modo === "ia" ? { ...x, instrucao: v.slice(0, 400) } : { ...x, texto: v.slice(0, 2000) }) : x))
            fechar()
          }}
        >
          <label htmlFor={`valor-${b.id}`} className="text-xs font-medium text-muted-foreground">
            {b.tipo === "titulo" ? "Título" : b.modo === "ia" ? "O que a IA escreve a cada envio" : "Texto"}
          </label>
          {b.tipo === "titulo" ? (
            <Input id={`valor-${b.id}`} name="valor" defaultValue={b.texto} maxLength={120} autoFocus />
          ) : (
            <Textarea id={`valor-${b.id}`} name="valor" defaultValue={b.modo === "ia" ? b.instrucao : b.texto} maxLength={b.modo === "ia" ? 400 : 2000} rows={b.modo === "ia" ? 2 : 5} autoFocus placeholder={b.modo === "ia" ? "Ex.: explique o que puxou o resultado da semana e o que fazer" : undefined} />
          )}
          <div className="flex justify-end gap-1.5">
            <Button type="button" variant="ghost" size="sm" onClick={fechar}>
              Cancelar
            </Button>
            <Button type="submit" size="sm">
              Aplicar
            </Button>
          </div>
        </form>
      )
    return null
  }

  const moldura = (b: BlocoDoDocumento, i: number, conteudo: ReactNode) => {
    const marcada = selecao.includes(b.id)
    const rotulo = rotuloDoBloco(b)
    return (
      <div
        key={b.id}
        role="group"
        aria-label={`Bloco: ${curto(rotulo)}`}
        data-selecionada={marcada || undefined}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("[data-slot=ajustes-do-bloco]")) return
          selecionar(b.id, e.shiftKey)
        }}
        className={cn(
          "group/bloco relative cursor-pointer rounded-xl px-3 py-3 outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-(--dur-2) hover:outline-primary/30",
          marcada && "outline-primary hover:outline-primary",
        )}
      >
        {editando === b.id && formulario(b) ? formulario(b) : conteudo}
        <div data-slot="ajustes-do-bloco" className={cn("absolute -top-3 right-2 z-10 flex items-center gap-0.5 rounded-lg border bg-popover p-0.5 shadow-e2 transition-opacity duration-(--dur-2)", !marcada && "opacity-0 group-hover/bloco:opacity-100 focus-within:opacity-100")}>
          <Button variant="ghost" size="icon-xs" aria-pressed={marcada} aria-label={marcada ? `Tirar ${curto(rotulo, 40)} da seleção` : `Selecionar ${curto(rotulo, 40)} para a conversa`} onClick={() => selecionar(b.id, true)} className={cn(marcada && "text-primary")}>
            <BarrasDaMarca modo="parado" className={cn("size-3.5", marcada ? "fill-primary" : "fill-current")} />
          </Button>
          <Button variant="ghost" size="icon-xs" aria-label={`Subir ${curto(rotulo, 40)}`} disabled={i === 0} onClick={() => mover(b.id, -1)}>
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon-xs" aria-label={`Descer ${curto(rotulo, 40)}`} disabled={i === blocos.length - 1} onClick={() => mover(b.id, 1)}>
            <ArrowDown />
          </Button>
          {(b.tipo === "titulo" || b.tipo === "texto") && (
            <Button variant="ghost" size="icon-xs" aria-label={`Editar ${curto(rotulo, 40)}`} onClick={() => setEditando(b.id)}>
              <Pencil />
            </Button>
          )}
          {b.tipo === "texto" && (
            <Button variant="ghost" size="icon-xs" aria-pressed={!!b.destaque} aria-label={b.destaque ? `Tirar o destaque de ${curto(rotulo, 40)}` : `Destacar ${curto(rotulo, 40)}`} onClick={() => trocar(b.id, (x) => (x.tipo === "texto" ? { ...x, destaque: !x.destaque } : x))} className={cn(b.destaque && "text-primary")}>
              <Star className={cn(b.destaque && "fill-current")} />
            </Button>
          )}
          <Button variant="ghost" size="icon-xs" aria-label={`Remover ${curto(rotulo, 40)}`} disabled={blocos.length === 1} onClick={() => remover(b.id)} className="hover:text-destructive">
            <Trash2 />
          </Button>
        </div>
      </div>
    )
  }

  /** O bloco na prévia: o corpo calculado (mesma posição) ou, enquanto não chega, o esqueleto. */
  const conteudoDe = (b: BlocoDoDocumento) => {
    // O bloco no corpo da prévia: pela posição dele nos blocos para os quais a prévia foi montada (o mesmo id).
    const j = previa.blocos.findIndex((x) => x.id === b.id)
    const doCorpo = corpo && j >= 0 && JSON.stringify(previa.blocos[j]) === JSON.stringify(b) ? corpo.blocos[j] : null
    if (b.tipo === "texto" && b.modo === "ia")
      return (
        <div className={cn("flex flex-col gap-1.5", b.destaque && "rounded-xl bg-primary-subtle px-5 py-4 ring-1 ring-primary/10")}>
          <span className="flex items-center gap-1.5 text-xs/4 font-medium text-ink-2">
            <BarrasDaMarca modo="parado" className="size-3.5" />
            Texto da IA, escrito a cada envio
          </span>
          <p className="text-sm text-ink-2">Pedido: “{b.instrucao}”</p>
        </div>
      )
    if (!doCorpo || !corpo) return b.tipo === "titulo" ? <h2 className="font-display text-xl/7 font-semibold">{b.texto}</h2> : <Skeleton className="h-24 w-full rounded-xl" />
    return <BlocoDoRelatorioView b={doCorpo} n={j} corpo={corpo} />
  }

  const ultima = messages[messages.length - 1]

  return (
    <PaginaDoEditor
      caminho={{ rotulo: "Relatórios", para: "/reports" }}
      slot="editor-de-relatorio"
      titulo={
        <>
          <span className="truncate font-medium">{relatorio.nome}</span>
          <span className="shrink-0 text-xs text-muted-foreground max-sm:hidden">{salvo ? "Salvo" : pilha.length ? "Editando" : "Documento"}</span>
        </>
      }
      acoes={
        <>
          <Button variant="ghost" size="sm" onClick={desfazer} disabled={!pilha.length || busy}>
            Desfazer
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/reports")}>
            {pilha.length ? "Descartar" : "Fechar"}
          </Button>
          <Button size="sm" onClick={() => void salvar()} disabled={salvando || busy || !pilha.length} aria-busy={salvando || undefined}>
            {salvando ? "Salvando…" : "Salvar"}
          </Button>
        </>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section aria-label="Relatório em edição" className="min-h-0 flex-1 overflow-y-auto bg-canvas px-4 py-5 sm:px-6">
          <div className="mx-auto flex max-w-[880px] flex-col gap-4">
            <p className="text-xs text-muted-foreground" role="status">
              {salvo ? "Documento salvo: o próximo envio sai assim. " : ""}
              Prévia com o dado {corpo ? `de ${corpo.periodo.rotulo}` : "do período do relatório"}
              {atualizando && corpo ? ", atualizando…" : ""}. Clique num bloco para pedir a mudança só nele (Shift soma outro).
            </p>
            {(erro || previa.erro) && (
              <p role="alert" className="text-sm text-bad">
                {erro ?? (previa.erro === "sem_dado" ? "A Meta Ads ainda não tem dado para a prévia: o documento salva do mesmo jeito." : "Não foi possível montar a prévia agora.")}
              </p>
            )}
            <div className="flex flex-col gap-6 rounded-2xl bg-card px-3 py-6 shadow-e1 sm:px-6">{blocos.map((b, i) => moldura(b, i, conteudoDe(b)))}</div>
            <div role="group" aria-label="Acrescentar bloco" className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Acrescentar</span>
              <Button variant="outline" size="sm" onClick={() => acrescentar((id) => ({ id: id("titulo"), tipo: "titulo", texto: "Novo título" }))}>
                <Plus data-icon="inline-start" />
                Título
              </Button>
              <Button variant="outline" size="sm" onClick={() => acrescentar((id) => ({ id: id("texto"), tipo: "texto", modo: "fixo", texto: "Escreva aqui o texto do relatório." }))}>
                <Plus data-icon="inline-start" />
                Texto
              </Button>
              <Button variant="outline" size="sm" onClick={() => acrescentar((id) => ({ id: id("texto-ia"), tipo: "texto", modo: "ia", instrucao: "Explique o que puxou o resultado do período e o que fazer" }))}>
                <Plus data-icon="inline-start" />
                Texto da IA
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
                  <Plus data-icon="inline-start" />
                  Seção
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {SECOES.filter((s) => !secoesUsadas.has(s.id)).map((s) => (
                    <DropdownMenuItem key={s.id} onClick={() => acrescentar((id) => ({ id: id("secao"), tipo: "secao", secao: s.id as Secao }), false)}>
                      {TITULO_DA_SECAO[s.id as Secao]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </section>

        <aside aria-label="Editar com a IA" className="flex max-h-[55%] min-h-0 flex-col border-t bg-popover lg:max-h-none lg:w-[25rem] lg:shrink-0 lg:border-t-0 lg:border-l">
          <div className="flex h-11 shrink-0 items-center border-b px-4 text-sm font-semibold">Editar com a IA</div>
          <Conversation className="min-h-0 flex-1">
            <ConversationContent className="gap-4 px-4 py-4">
              {messages.length === 0 && (
                <p className="text-sm text-muted-foreground">Diga o que muda no relatório: um título, um texto da IA que explique a semana, uma seção a mais. Selecione um bloco para mudar só ele.</p>
              )}
              {messages.map((m) => (
                <Message key={m.id} from={m.role}>
                  <MessageContent className={m.role === "assistant" ? "w-full max-w-none" : undefined}>
                    {m.parts.map((p, i) => {
                      if (p.type === "text") return m.role === "assistant" ? <MessageResponse key={i}>{p.text}</MessageResponse> : <span key={i}>{p.text}</span>
                      if (p.type === "file") return <span key={i} className="text-xs text-muted-foreground">Imagem anexada</span>
                      if (p.type === "data-documento")
                        return (
                          <p key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Check aria-hidden className="size-3.5 text-good-mark" />
                            No relatório: {p.data.blocos.length} {p.data.blocos.length === 1 ? "bloco" : "blocos"}. Desfazer volta o anterior.
                          </p>
                        )
                      if (p.type === "data-suggestions" && m.id === ultima?.id)
                        return (
                          <Suggestions key={i} aria-label="Sugestões">
                            {p.data.items.map((s) => (
                              <Suggestion key={s} suggestion={s} onClick={sugerir} disabled={busy} className="h-auto min-h-8 max-w-full shrink rounded-md px-3 py-1 text-left font-normal whitespace-normal">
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
              {status === "submitted" && <SinalDeTrabalho fase={selecao.length ? "Mudando o bloco…" : "Montando o relatório…"} />}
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
              id="pedido-do-relatorio"
              valor={texto}
              onValor={setTexto}
              onEnviar={aoEnviar}
              status={status}
              onParar={stop}
              enviando={enviando}
              contexto={contexto}
              placeholder={chips.length ? "O que muda no que está selecionado?" : "O que muda no relatório?"}
              rotulo="O que muda no relatório"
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
