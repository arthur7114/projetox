import type { FileUIPart } from "ai"
import { AnimatePresence, m, useReducedMotion } from "motion/react"
import { ArrowUp, Search, Star, X } from "lucide-react"
import { useEffect, useId, useMemo, useRef, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { EstadoVazio } from "@/components/domain/estado-vazio"
import { Cascata, LinhaEmCascata } from "@/components/movimento/cascata"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { CURVA, DURACAO, saidaDe } from "@/components/movimento/tokens"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArteDoAgente } from "@/features/agents/components/arte"
import { AvisoDaIa } from "@/features/agents/components/aviso-da-ia"
import { Topo } from "@/features/agents/components/topo"
import { useMarketingOs } from "@/features/agents/use-marketing-os"
import {
  CATEGORIAS,
  chipsDoContexto,
  contextoDaUrl,
  encaminharPedido,
  FONTE_QUE_FALTA,
  paramsDoContexto,
  temContexto,
  useNomesDoContexto,
  type AgenteNaTela,
  type CategoriaDeAgente,
  type EstadoDaAbertura,
} from "@/lib/conta/agentes"
import { enviarAnexos, MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM } from "@/lib/conta/anexos"
import { diaEMes } from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 06 Agentes, a primeira tela (PD-141 · PD-167 · contrato 06): a conversa vem primeiro. No centro, sobre o oceano, "O que
// vamos resolver hoje?" com a caixa única (PD-105): o pedido vai à API, que escolhe o agente que roda nesta empresa (ou o
// copiloto, para pergunta de número), e a conversa abre com o pedido já enviado. Embaixo, os cartões dos agentes, cada um
// com a arte dele (PD-140), a entrega concreta, um exemplo de pedido e o que falta na empresa (GA4, loja), sem preço
// (PD-131). O contexto que veio na URL (campanha, achado, material) segue junto, e o dossiê da empresa fica a um clique.
//
// O momento da tela (PD-167): ao abrir, o oceano acende (o título sai do desfoque, a constelação se desenha e uma luz
// percorre a borda da caixa uma vez); ao pedir, as barras da marca sobem com "Escolhendo o agente certo…" e o nome do
// agente escolhido entra com desfoque antes de a conversa abrir. O exemplo do cartão leva o pedido para a caixa, com o
// agente fixado como destino, em vez de enviar sozinho: a pessoa ajusta antes de mandar.

type Filtro = "todos" | CategoriaDeAgente

/** O agente sendo escolhido (a IA lendo o pedido) ou chamado (o nome que entra antes de a conversa abrir). */
type Chamada = { fase: "procurando" } | { fase: "chamando"; agente: AgenteNaTela }

/** Busca sem acento: "orcamento" acha "orçamento". */
const sem = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
/** "Analista de mídia paga" → "analista de mídia paga", no meio da frase. */
const noMeio = (nome: string) => nome.charAt(0).toLowerCase() + nome.slice(1)

/** Os agentes cujos exemplos viram as sugestões da caixa: os quatro trabalhos mais pedidos. */
const SUGERIDOS = ["campaign-plan", "media-plan", "creative", "content"]
const SEM_LEITURA_DE_IMAGEM = "O modelo de IA escolhido pelo espaço não lê imagens."

/** O tempo em que o nome do agente escolhido fica à vista antes de a conversa abrir. */
const TEMPO_DO_NOME = 760

const ERRO_DO_PEDIDO: Record<string, string> = {
  ia_sem_configuracao: "A IA do espaço não está conectada. Quem gerencia o espaço conecta em Integrações.",
  ia_limite_da_reserva: "A IA da plataforma chegou ao limite do mês neste espaço. Conecte a IA do espaço em Integrações para continuar.",
  sem_conexao: "Sem conexão com a The Growth. Confira a internet e tente de novo.",
}

const LINK_CLARO = "font-medium text-brand-aqua underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:outline-none"
const ID_DO_PEDIDO = "pedido-dos-agentes"

/** O brilho do oceano atrás do pedido: azul no canto de cima, ciano e violeta embaixo, baixo para o texto mandar. */
const BRILHO_DO_OCEANO =
  "radial-gradient(55% 90% at 88% -10%, color-mix(in oklab, var(--brand-cobalt) 34%, transparent), transparent 70%), radial-gradient(45% 80% at 0% 110%, color-mix(in oklab, var(--brand-aqua) 16%, transparent), transparent 70%), radial-gradient(30% 50% at 60% 120%, color-mix(in oklab, var(--chart-4) 14%, transparent), transparent 70%)"

/** Entrada do oceano: o texto sai do desfoque e sobe 8 px, um bloco depois do outro. */
const entrada = (atraso: number) =>
  ({
    initial: { opacity: 0, y: 8, filter: "blur(6px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: { duration: DURACAO.dado, ease: CURVA.chegada, delay: atraso },
  }) as const

/** A troca na linha de status, com desfoque (`affectui-troca-com-desfoque`). */
const troca = {
  initial: { opacity: 0, y: 4, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: DURACAO.base, ease: CURVA.chegada } },
  exit: { opacity: 0, filter: "blur(6px)", transition: { duration: saidaDe(DURACAO.base), ease: CURVA.saida } },
} as const

export function NovaConversa() {
  const { empresa, catalogo, erroDoCatalogo, lerCatalogo, ia, dossie, favoritos, alternarFavorito, agenteDe } = useMarketingOs()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { perguntar } = useAskContext()
  const reduzido = useReducedMotion()
  const [busca, setBusca] = useState("")
  const [filtro, setFiltro] = useState<Filtro>("todos")
  const [soFavoritos, setSoFavoritos] = useState(false)
  const [pedido, setPedido] = useState("")
  /** O agente fixado pelo exemplo de um cartão: o pedido vai direto a ele, sem a escolha da IA. */
  const [destino, setDestino] = useState<AgenteNaTela | null>(null)
  const [chamada, setChamada] = useState<Chamada | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  /** Cada vez que o exemplo de um cartão enche a caixa, a luz percorre a borda de novo. */
  const [luz, setLuz] = useState(0)
  const rolagem = useRef<HTMLDivElement>(null)
  // Saindo da tela antes de a conversa abrir (a pessoa clicou em outro lugar), a abertura pendente não acontece.
  const abertura = useRef<number | undefined>(undefined)
  useEffect(() => {
    const pendente = abertura
    return () => window.clearTimeout(pendente.current)
  }, [])

  const contexto = useNomesDoContexto(empresa.id, contextoDaUrl(params))
  const sufixo = paramsDoContexto(contexto)
  const iaDesligada = !!ia && !ia.ligada
  const aceitaImagem = ia?.modelo?.imagem !== false
  const paraOAgente = (id: string) => `/agents/${id}${sufixo ? `?${sufixo}` : ""}`

  const agentes = useMemo(() => {
    const termo = sem(busca.trim())
    return (catalogo?.agentes ?? []).filter(
      (a) =>
        (filtro === "todos" || a.categoria === filtro) &&
        (!soFavoritos || favoritos.includes(a.id)) &&
        (!termo || [a.nome, a.resumo, a.resolve, a.entrega, a.descricao, a.area, a.rotulo].some((s) => sem(s ?? "").includes(termo))),
    )
  }, [catalogo, busca, filtro, soFavoritos, favoritos])

  // Quantos agentes cada aba tem (o catálogo inteiro, sem a busca).
  const contagem = useMemo(() => {
    const todos = catalogo?.agentes ?? []
    return { todos: todos.length, ...Object.fromEntries(CATEGORIAS.map((c) => [c, todos.filter((a) => a.categoria === c).length])) } as Record<Filtro, number>
  }, [catalogo])

  // As sugestões da caixa: o primeiro exemplo de cada agente sugerido que roda nesta empresa.
  const sugestoes = useMemo(
    () =>
      SUGERIDOS.flatMap((id) => {
        const a = catalogo?.agentes.find((x) => x.id === id && !x.precisa)
        return a?.starters[0] ? [{ texto: a.starters[0], agente: a }] : []
      }),
    [catalogo],
  )

  useAskScreenContext("Agentes", catalogo ? [`${catalogo.agentes.length} agentes`] : undefined)

  /**
   * Abre a conversa com o agente e o pedido já enviado (o pedido vai no estado da navegação, não na URL), com as imagens
   * já enviadas (PD-209).
   */
  const abrir = (agente: string, texto: string, encaminhado: boolean, arquivos: FileUIPart[] = []) =>
    navigate(paraOAgente(agente), { state: { pedido: texto, encaminhado, ...(arquivos.length ? { arquivos } : {}) } satisfies EstadoDaAbertura })

  /** O nome do agente entra na linha de status e, um instante depois, a conversa abre com ele. */
  const chamar = (agente: AgenteNaTela, texto: string, encaminhado: boolean, arquivos: FileUIPart[] = []) => {
    setAviso(null)
    setChamada({ fase: "chamando", agente })
    abertura.current = window.setTimeout(() => abrir(agente.id, texto, encaminhado, arquivos), reduzido ? 0 : TEMPO_DO_NOME)
  }

  const enviar = async ({ text, files }: MensagemDaCaixa) => {
    const texto = text.trim().slice(0, 4000)
    if (!texto || chamada || iaDesligada) throw new Error("ocupado")
    setAviso(null)
    // As imagens sobem antes da escolha do agente: a conversa (ou o Perguntar à IA) recebe só a referência (PD-089).
    let arquivos: FileUIPart[] = []
    if (files.length) {
      if (!aceitaImagem) {
        setAviso(SEM_LEITURA_DE_IMAGEM)
        throw new Error("sem_imagem")
      }
      setChamada({ fase: "procurando" })
      const r = await enviarAnexos(empresa.id, files)
      if (r.erro || r.partes.length === 0) {
        setChamada(null)
        setAviso(TEXTO_DO_ERRO_DE_ANEXO[r.erro ?? ""] ?? "Não foi possível enviar a imagem. Tente de novo.")
        throw new Error(r.erro ?? "anexo")
      }
      arquivos = r.partes
    }
    if (destino) return chamar(destino, texto, false, arquivos)
    setChamada({ fase: "procurando" })
    const r = await encaminharPedido(empresa.id, texto)
    if (!r.ok) {
      setChamada(null)
      setAviso(ERRO_DO_PEDIDO[r.erro] ?? "Não foi possível encaminhar o pedido agora. Tente de novo.")
      throw new Error(r.erro)
    }
    if (r.dados.destino === "copiloto") {
      setChamada(null)
      setPedido("")
      perguntar(texto, arquivos)
      setAviso("Pergunta de número vai ao Perguntar à IA, que responde ao lado com o dado da conta.")
      return
    }
    const escolhido = agenteDe(r.dados.agente)
    if (escolhido) chamar(escolhido, texto, true, arquivos)
    else abrir(r.dados.agente, texto, true, arquivos)
  }

  /** O exemplo do cartão vai para a caixa, com o agente como destino: a pessoa ajusta e envia. */
  const usarExemplo = (a: AgenteNaTela, texto: string) => {
    setPedido(texto)
    setDestino(a)
    setAviso(null)
    setLuz((n) => n + 1)
    rolagem.current?.scrollTo({ top: 0, behavior: reduzido ? "auto" : "smooth" })
    const campo = document.getElementById(ID_DO_PEDIDO) as HTMLTextAreaElement | null
    campo?.focus({ preventScroll: true })
    campo?.setSelectionRange(texto.length, texto.length)
  }

  const dossieTexto = dossie?.atualizadoEm ? `Os agentes leem o dossiê da ${empresa.nome}, atualizado em ${diaEMes(dossie.atualizadoEm.slice(0, 10))}.` : `A ${empresa.nome} ainda não tem dossiê, e os agentes respondem melhor com ele.`

  const destinoNaCaixa = destino && (
    <div className="flex flex-wrap items-center gap-1.5" data-slot="destino-do-pedido">
      <span className="text-xs text-muted-foreground">Para</span>
      <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-primary-subtle py-0.5 pr-1 pl-1.5 text-xs font-medium text-primary-hover">
        <span className="truncate">{destino.nome}</span>
        <button
          type="button"
          onClick={() => setDestino(null)}
          disabled={!!chamada}
          aria-label={`Tirar o destino ${destino.nome}: a The Growth escolhe o agente`}
          className="rounded-sm text-primary-hover/70 hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <X className="size-3" />
        </button>
      </span>
    </div>
  )

  return (
    <>
      <Topo>
        <h1 className="truncate text-sm font-medium">Agentes</h1>
      </Topo>
      <div ref={rolagem} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-4 pb-12 sm:px-6 sm:pt-6">
          {/* O pedido, sobre o oceano: a porta de entrada dos agentes. */}
          <section aria-labelledby="pedido-titulo" className="relative isolate overflow-hidden rounded-2xl bg-brand-ocean px-4 py-10 text-brand-cloud sm:px-10 sm:py-12" style={{ backgroundImage: BRILHO_DO_OCEANO }}>
            <Constelacao />
            <div className={cn(COLUNA_DA_CONVERSA, "relative flex flex-col gap-5")}>
              <div className="flex flex-col items-center gap-2 text-center">
                <m.h2 id="pedido-titulo" {...entrada(0)} className={cn(TIPO.pedido, "text-balance text-white")}>
                  O que vamos resolver hoje?
                </m.h2>
                <m.p {...entrada(0.08)} className="max-w-2xl text-sm text-pretty text-brand-cloud/80 sm:text-base">
                  Conte o problema do jeito que falaria com o time. A The Growth chama o agente certo.
                </m.p>
              </div>

              {temContexto(contexto) && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
                  <span className="text-brand-cloud/70">A conversa leva</span>
                  {chipsDoContexto(contexto).map((c) => (
                    <span key={c.chave} className="rounded-md bg-white/10 px-1.5 py-0.5 text-white">
                      {c.texto}
                    </span>
                  ))}
                </div>
              )}

              <m.div {...entrada(0.16)} className="relative">
                <CaixaDeConversa
                  id={ID_DO_PEDIDO}
                  valor={pedido}
                  onValor={setPedido}
                  onEnviar={enviar}
                  // Enquanto a IA escolhe o agente, a caixa fica bloqueada e quem diz o andamento é a linha de baixo (as
                  // barras da marca), sem o giro no botão.
                  bloqueado={iaDesligada || !!chamada}
                  contexto={destinoNaCaixa || undefined}
                  placeholder={`Peça algo ou descreva o problema da ${empresa.nome}…`}
                  rotulo="Pedido para os agentes"
                  grande
                  anexos={{
                    aceita: TIPOS_DE_IMAGEM,
                    maximo: MAXIMO_DE_ANEXOS,
                    tamanho: TAMANHO_MAXIMO,
                    leImagem: aceitaImagem,
                    semLeitura: SEM_LEITURA_DE_IMAGEM,
                    onErro: (codigo, mensagem) => setAviso(aceitaImagem ? (TEXTO_DO_ERRO_DE_ANEXO[codigo] ?? mensagem) : SEM_LEITURA_DE_IMAGEM),
                    naPagina: true,
                  }}
                  autoFoco={typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches}
                  // Sobre o oceano a caixa é o objeto mais elevado (sombra de nível 3) e o foco é ciano, a cor que
                  // sinaliza no escuro (direção visual de 20/10 › Agentes).
                  className={cn(
                    "text-foreground",
                    "[&_[data-slot=input-group]]:border-transparent! [&_[data-slot=input-group]]:shadow-(--shadow-3)!",
                    "[&_[data-slot=input-group]:has(textarea:focus-visible)]:border-brand-aqua! [&_[data-slot=input-group]:has(textarea:focus-visible)]:shadow-[var(--shadow-3),0_0_0_3px_color-mix(in_oklab,var(--brand-aqua)_40%,transparent)]!",
                  )}
                />
                <LuzNaBorda key={luz} atraso={luz ? 0.05 : 0.6} />
              </m.div>

              <StatusDoPedido chamada={chamada} aviso={aviso} />

              {sugestoes.length > 0 && !iaDesligada && (
                // Enquanto a IA escolhe e chama o agente, as sugestões saem de cena e a linha de status fica sozinha (o
                // lugar delas continua reservado: nada pula). No celular, as duas primeiras: o oceano não empurra os
                // cartões para longe.
                <ul
                  aria-label="Pedidos para começar"
                  aria-hidden={chamada ? true : undefined}
                  className={cn(
                    "-mt-2 flex flex-wrap justify-center gap-2 transition-[opacity,filter] duration-(--dur-3) ease-(--ease-out) max-sm:[&>li:nth-child(n+3)]:hidden",
                    chamada && "pointer-events-none opacity-0 blur-[2px]",
                  )}
                >
                  {sugestoes.map((s, i) => (
                    <m.li key={s.agente.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DURACAO.base, ease: CURVA.chegada, delay: 0.32 + i * 0.03 }}>
                      <button
                        type="button"
                        onClick={() => chamar(s.agente, s.texto, true)}
                        disabled={!!chamada}
                        className="h-8 rounded-md border border-white/15 bg-white/5 px-3 text-[13px] text-brand-cloud transition-colors duration-160 hover:border-brand-aqua/60 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:outline-none disabled:opacity-60"
                      >
                        {s.texto}
                      </button>
                    </m.li>
                  ))}
                </ul>
              )}

              <m.p {...entrada(0.4)} className="text-center text-xs text-pretty text-brand-cloud/70">
                {dossieTexto}{" "}
                <Link to="/settings?secao=context" className={LINK_CLARO}>
                  {dossie?.atualizadoEm ? "Ver o dossiê" : "Montar o dossiê"}
                </Link>
              </m.p>
            </div>
          </section>

          {iaDesligada && <AvisoDaIa empresa={empresa} />}

          {/* Os agentes. */}
          <section aria-labelledby="agentes-titulo" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 id="agentes-titulo" className={TIPO.secao}>
                  Ou escolha o agente
                </h2>
                <p className="text-sm text-muted-foreground">Cada um entrega um trabalho pronto, com os números da {empresa.nome}.</p>
              </div>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <div className="relative min-w-0 flex-1 sm:w-64">
                  <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar agente ou problema" aria-label="Buscar agente" className="bg-background pl-8" />
                </div>
                <Button variant={soFavoritos ? "secondary" : "outline"} size="sm" aria-pressed={soFavoritos} onClick={() => setSoFavoritos(!soFavoritos)}>
                  <Star data-icon="inline-start" className={cn(soFavoritos && "fill-current")} />
                  Favoritos
                </Button>
              </div>
            </div>
            {/* Os quatro filtros somam ~480px: abaixo disso a fileira rola na horizontal, em vez de estourar a página. */}
            <div className="max-w-full overflow-x-auto">
              <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
                <TabsList aria-label="Categoria">
                  {(["todos", ...CATEGORIAS] as Filtro[]).map((c) => (
                    <TabsTrigger key={c} value={c} className="gap-1.5">
                      {c === "todos" ? "Todos" : c}
                      {catalogo && <span className="text-[11px] font-normal text-muted-foreground tabular-nums">{contagem[c]}</span>}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            {!catalogo ? (
              erroDoCatalogo ? (
                <EstadoVazio
                  titulo="Não foi possível carregar os agentes"
                  nivel={3}
                  forma="grade"
                  acao={
                    <Button variant="outline" size="sm" onClick={() => void lerCatalogo()}>
                      Tentar de novo
                    </Button>
                  }
                >
                  A lista dos agentes não chegou. Confira a conexão e tente de novo.
                </EstadoVazio>
              ) : (
                <div className={GRADE} aria-busy="true" aria-label="Carregando os agentes">
                  {Array.from({ length: 6 }, (_, i) => (
                    <CartaoEsqueleto key={i} />
                  ))}
                </div>
              )
            ) : agentes.length === 0 ? (
              soFavoritos && favoritos.length === 0 ? (
                <EstadoVazio
                  titulo="Nenhum agente favorito ainda"
                  nivel={3}
                  forma="grade"
                  acao={
                    <Button variant="outline" size="sm" onClick={() => setSoFavoritos(false)}>
                      Ver todos
                    </Button>
                  }
                >
                  Toque na estrela de um agente para guardar aqui.
                </EstadoVazio>
              ) : (
                <EstadoVazio
                  titulo="Nenhum agente para esta busca"
                  nivel={3}
                  forma="grade"
                  acao={
                    <Button variant="outline" size="sm" onClick={() => (setBusca(""), setFiltro("todos"), setSoFavoritos(false))}>
                      Limpar filtros
                    </Button>
                  }
                >
                  Tente o problema com outras palavras, ou veja todos os agentes.
                </EstadoVazio>
              )
            ) : (
              // A cascata só na primeira vez: o cartão que volta depois de um filtro entra parado.
              <Cascata>
                <ul className={GRADE} aria-label={`${agentes.length} agentes`}>
                  {agentes.map((a, i) => (
                    <Cartao
                      key={a.id}
                      a={a}
                      indice={i}
                      para={paraOAgente(a.id)}
                      alternativa={a.alternativa ? catalogo.agentes.find((x) => x.id === a.alternativa) : undefined}
                      favorito={favoritos.includes(a.id)}
                      onFavorito={() => alternarFavorito(a.id)}
                      onExemplo={iaDesligada || a.precisa || !a.starters[0] ? undefined : () => usarExemplo(a, a.starters[0])}
                    />
                  ))}
                </ul>
              </Cascata>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

/** A grade dos cartões: tantas colunas de 15rem quantas couberem (3 a 1440 px com as duas barras, 1 no celular). */
const GRADE = "grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4"

/**
 * A linha abaixo da caixa: a IA escolhendo (as barras que sobem e a fase com brilho), o agente escolhido (a arte e o nome
 * entrando com desfoque) ou o aviso do pedido que não saiu.
 */
function StatusDoPedido({ chamada, aviso }: { chamada: Chamada | null; aviso: string | null }) {
  return (
    <div role="status" aria-live="polite" className="-my-2 flex min-h-6 items-center justify-center text-center text-sm">
      <AnimatePresence mode="wait" initial={false}>
        {chamada?.fase === "procurando" ? (
          <m.span key="procurando" {...troca} className="flex items-center gap-2">
            <BarrasDaMarca className="size-5 fill-brand-aqua" />
            <span className="fase-com-brilho-no-oceano text-[15px]">Escolhendo o agente certo…</span>
          </m.span>
        ) : chamada?.fase === "chamando" ? (
          <m.span key={`chamando-${chamada.agente.id}`} {...troca} className="flex items-center gap-2 text-white">
            <ArteDoAgente agente={chamada.agente.id} acende className="h-6 w-11 shrink-0 rounded-[4px] ring-1 ring-white/25" />
            <span className="text-[15px]">
              Chamando o <span className="font-medium text-brand-aqua">{noMeio(chamada.agente.nome)}</span>
            </span>
          </m.span>
        ) : aviso ? (
          <m.span key={aviso} {...troca} className="text-brand-cloud/90">
            {aviso}
          </m.span>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

/**
 * Uma luz azul para ciano que percorre a borda da caixa uma vez, quando a tela abre e quando o exemplo de um cartão
 * enche a caixa (`60fps-borda-de-luz-na-busca`). Nunca em loop; com movimento reduzido, não aparece.
 */
function LuzNaBorda({ atraso }: { atraso: number }) {
  const reduzido = useReducedMotion()
  const id = useId().replace(/:/g, "")
  if (reduzido) return null
  return (
    <svg aria-hidden focusable="false" className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible [filter:drop-shadow(0_0_6px_var(--brand-aqua))]">
      <defs>
        <linearGradient id={`${id}-luz`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--brand-cobalt)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--brand-aqua)" }} />
          <stop offset="1" style={{ stopColor: "white" }} />
        </linearGradient>
      </defs>
      <m.rect
        x="0"
        y="0"
        width="100%"
        height="100%"
        rx="11.2"
        fill="none"
        stroke={`url(#${id}-luz)`}
        strokeWidth={2.5}
        strokeLinecap="round"
        initial={{ pathLength: 0.24, pathOffset: 0, opacity: 0 }}
        animate={{ pathOffset: 1, opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.4, delay: atraso, ease: CURVA.troca, opacity: { duration: 1.4, delay: atraso, times: [0, 0.12, 0.78, 1] } }}
      />
    </svg>
  )
}

/** A trama de pontos e linhas do oceano, atrás do pedido: decorativa; a linha se desenha e os pontos acendem ao abrir. */
function Constelacao() {
  const reduzido = useReducedMotion()
  const desenha = (atraso: number) => (reduzido ? {} : { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 1.6, delay: atraso, ease: CURVA.chegada } })
  return (
    <svg aria-hidden focusable="false" className="pointer-events-none absolute inset-0 -z-10 size-full opacity-60" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 420">
      <defs>
        <pattern id="pedido-trama" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.9" className="fill-brand-cloud/15" />
        </pattern>
      </defs>
      <rect width="1200" height="420" fill="url(#pedido-trama)" />
      <m.path d="M-20 360 C 220 300, 360 380, 560 300 S 900 180, 1220 220" className="stroke-brand-aqua/30" fill="none" strokeWidth="1.2" {...desenha(0.25)} />
      <m.path
        d="M-20 80 C 200 140, 420 40, 640 110 S 1000 60, 1220 30"
        className="stroke-brand-cloud/15"
        fill="none"
        strokeWidth="1"
        strokeDasharray="2 8"
        initial={reduzido ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, delay: 0.4 }}
      />
      {/* Os pontos ficam nas margens da coluna do pedido (de 292 a 908 na largura da tela grande) e nas faixas de cima e
          de baixo: nenhum cai atrás do título, da caixa ou das sugestões. */}
      {[
        [252, 330, 3],
        [948, 196, 3],
        [1080, 214, 2.5],
        [120, 300, 2.5],
        [700, 22, 2],
        [264, 48, 2],
      ].map(([x, y, r], i) => (
        <m.circle key={x} cx={x} cy={y} r={r} className="fill-brand-aqua/70" initial={reduzido ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: DURACAO.base, delay: 0.5 + i * 0.12 }} />
      ))}
    </svg>
  )
}

/** O esqueleto do cartão, com a geometria dele: a arte, o nome, o rótulo, a entrega e o exemplo. */
function CartaoEsqueleto() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-card shadow-e1">
      <Skeleton className="aspect-[320/148] w-full rounded-none" />
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-4/5" />
        </div>
        <Skeleton className="mt-1 h-9 w-full" />
      </div>
    </div>
  )
}

/** O que falta, ou o modo diferente em que o agente trabalha nesta empresa. */
function FaltaDoCartao({ a, alternativa }: { a: AgenteNaTela; alternativa?: AgenteNaTela }) {
  if (a.precisa) {
    const f = FONTE_QUE_FALTA[a.precisa]
    return (
      <p className="relative z-10 text-xs text-foreground">
        Falta conectar {a.precisa === "ga4" ? "o GA4" : "uma loja"}.{" "}
        <Link to={f.to} className="font-medium text-link underline-offset-2 hover:underline">
          Conectar
        </Link>
        {alternativa && <span className="text-muted-foreground"> Até lá, o {noMeio(alternativa.nome)} faz o trabalho parecido.</span>}
      </p>
    )
  }
  const modo = a.semMidia ? "Sem a Meta Ads conectada, trabalha com o print das campanhas." : a.semNumero ? "Sem CRM conectado, entrega o modelo sem número." : null
  return modo ? <p className="text-xs text-muted-foreground">{modo}</p> : null
}

/**
 * O cartão do agente (PD-140 · PD-167): a arte, o nome, a entrega e um exemplo. O link cobre o cartão; a estrela e o
 * exemplo ficam por cima. No passar do mouse o cartão sobe 2 px com a sombra de nível 2 e a arte acende.
 */
function Cartao({
  a,
  indice,
  para,
  alternativa,
  favorito,
  onFavorito,
  onExemplo,
}: {
  a: AgenteNaTela
  indice: number
  para: string
  alternativa?: AgenteNaTela
  favorito: boolean
  onFavorito: () => void
  onExemplo?: () => void
}) {
  const exemplo = a.starters[0]
  return (
    <LinhaEmCascata
      i={indice}
      className="group relative flex flex-col overflow-hidden rounded-xl bg-card shadow-e1 transition-[box-shadow,translate] duration-160 ease-out hover:shadow-e2 has-focus-visible:ring-2 has-focus-visible:ring-ring motion-safe:hover:-translate-y-0.5"
    >
      <ArteDoAgente agente={a.id} indice={indice} apagada={!!a.precisa} className="aspect-[320/148] w-full" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <Link to={para} className="text-[15px]/5 font-semibold tracking-[-0.01em] text-pretty outline-none after:absolute after:inset-0 after:rounded-xl">
            {a.nome}
          </Link>
          <span className="text-xs text-muted-foreground">{a.categoria === "Copilotos" ? a.rotulo : a.categoria}</span>
        </div>
        <p className="text-sm/5 text-pretty text-ink-2">
          <span className="font-medium text-foreground">Entrega:</span> {a.entrega}.
        </p>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          {exemplo &&
            (onExemplo ? (
              <button
                type="button"
                onClick={onExemplo}
                aria-label={`Levar ao pedido, para o ${noMeio(a.nome)}: ${exemplo}`}
                className="relative z-10 flex w-full items-start gap-2 rounded-md bg-muted px-2.5 py-2 text-left text-[13px]/[18px] text-ink-2 transition-colors duration-160 hover:bg-primary-subtle hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="line-clamp-2 min-w-0 flex-1">“{exemplo}”</span>
                <ArrowUp aria-hidden className="mt-px size-3.5 shrink-0 opacity-60 transition-[opacity,translate] duration-160 group-hover:opacity-100 motion-safe:group-hover:-translate-y-0.5" />
              </button>
            ) : (
              <span className="line-clamp-2 rounded-md bg-muted px-2.5 py-2 text-[13px]/[18px] text-muted-foreground">“{exemplo}”</span>
            ))}
          <FaltaDoCartao a={a} alternativa={alternativa} />
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onFavorito}
        aria-pressed={favorito}
        aria-label={favorito ? `Tirar ${a.nome} dos favoritos` : `Favoritar ${a.nome}`}
        className={cn(
          "absolute top-2 right-2 z-10 bg-brand-ocean/50 text-brand-cloud hover:bg-brand-ocean/80 hover:text-white",
          !favorito && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100",
        )}
      >
        <Star className={cn(favorito && "fill-current text-brand-aqua")} />
      </Button>
    </LinhaEmCascata>
  )
}
