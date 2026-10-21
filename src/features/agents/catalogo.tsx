import { ArrowRight, Search, Star } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { Shimmer } from "@/components/ai-elements/shimmer"
import { CaixaDeConversa, type MensagemDaCaixa } from "@/components/conversa/caixa-de-conversa"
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
import { diaEMes } from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// 06 Agentes, a primeira tela (PD-141 · contrato 06): a conversa vem primeiro. No centro, sobre o oceano, "O que vamos
// resolver hoje?" com a caixa única (PD-105): o pedido vai à API, que escolhe o agente que roda nesta empresa (ou o
// copiloto, para pergunta de número), e a conversa abre com o pedido já enviado. Embaixo, os cartões dos agentes, cada um
// com a arte dele (PD-140), a entrega concreta, um exemplo de pedido e o que falta na empresa (GA4, loja), sem preço
// (PD-131). O contexto que veio na URL (campanha, achado, material) segue junto, e o dossiê da empresa fica a um clique.

type Filtro = "todos" | CategoriaDeAgente

/** Busca sem acento: "orcamento" acha "orçamento". */
const sem = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

/** Os agentes cujos exemplos viram as sugestões da caixa: os quatro trabalhos mais pedidos. */
const SUGERIDOS = ["campaign-plan", "media-plan", "creative", "content"]

const ERRO_DO_PEDIDO: Record<string, string> = {
  ia_sem_configuracao: "A IA do espaço não está conectada. Quem gerencia o espaço conecta em Integrações.",
  ia_limite_da_reserva: "A IA da plataforma chegou ao limite do mês neste espaço. Conecte a IA do espaço em Integrações para continuar.",
  sem_conexao: "Sem conexão com a The Growth. Confira a internet e tente de novo.",
}

const LINK_CLARO = "font-medium text-brand-aqua underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:outline-none"

export function NovaConversa() {
  const { empresa, catalogo, erroDoCatalogo, ia, dossie, favoritos, alternarFavorito } = useMarketingOs()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { perguntar } = useAskContext()
  const [busca, setBusca] = useState("")
  const [filtro, setFiltro] = useState<Filtro>("todos")
  const [soFavoritos, setSoFavoritos] = useState(false)
  const [pedido, setPedido] = useState("")
  const [procurando, setProcurando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)

  const contexto = useNomesDoContexto(empresa.id, contextoDaUrl(params))
  const sufixo = paramsDoContexto(contexto)
  const iaDesligada = !!ia && !ia.ligada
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

  // As sugestões da caixa: o primeiro exemplo de cada agente sugerido que roda nesta empresa.
  const sugestoes = useMemo(
    () =>
      SUGERIDOS.flatMap((id) => {
        const a = catalogo?.agentes.find((x) => x.id === id && !x.precisa)
        return a?.starters[0] ? [{ texto: a.starters[0], agente: a.id }] : []
      }),
    [catalogo],
  )

  useAskScreenContext("Agentes", catalogo ? [`${catalogo.agentes.length} agentes`] : undefined)

  /** Abre a conversa com o agente e o pedido já enviado (o pedido vai no estado da navegação, não na URL). */
  const abrir = (agente: string, texto?: string) => navigate(paraOAgente(agente), { state: { pedido: texto, encaminhado: !!texto } satisfies EstadoDaAbertura })

  const enviar = async ({ text }: MensagemDaCaixa) => {
    const texto = text.trim()
    if (!texto || procurando || iaDesligada) throw new Error("ocupado")
    setAviso(null)
    setProcurando(true)
    const r = await encaminharPedido(empresa.id, texto.slice(0, 4000))
    setProcurando(false)
    if (!r.ok) {
      setAviso(ERRO_DO_PEDIDO[r.erro] ?? "Não foi possível encaminhar o pedido agora. Tente de novo.")
      throw new Error(r.erro)
    }
    if (r.dados.destino === "copiloto") {
      setPedido("")
      perguntar(texto)
      setAviso("Pergunta de número vai ao Perguntar à IA, que responde ao lado com o dado da conta.")
      return
    }
    abrir(r.dados.agente, texto)
  }

  const dossieTexto = dossie?.atualizadoEm ? `Os agentes leem o dossiê da ${empresa.nome}, atualizado em ${diaEMes(dossie.atualizadoEm.slice(0, 10))}.` : `A ${empresa.nome} ainda não tem dossiê, e os agentes respondem melhor com ele.`

  return (
    <>
      <Topo>
        <h1 className="truncate text-sm font-medium">Agentes</h1>
      </Topo>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-4 pb-10 sm:px-6 sm:pt-6">
          {/* O pedido, sobre o oceano: a porta de entrada dos agentes. */}
          <section
            aria-labelledby="pedido-titulo"
            className="relative isolate overflow-hidden rounded-2xl bg-brand-ocean px-4 py-10 text-brand-cloud sm:px-10 sm:py-14"
            style={{
              backgroundImage:
                "radial-gradient(55% 90% at 88% -10%, color-mix(in oklab, var(--brand-cobalt) 60%, transparent), transparent 70%), radial-gradient(45% 80% at 0% 110%, color-mix(in oklab, var(--brand-aqua) 26%, transparent), transparent 70%), radial-gradient(30% 50% at 60% 120%, color-mix(in oklab, var(--chart-4) 22%, transparent), transparent 70%)",
            }}
          >
            <Constelacao />
            <div className="relative mx-auto flex max-w-[45rem] flex-col gap-5">
              <div className="flex flex-col items-center gap-2 text-center">
                <h2 id="pedido-titulo" className="font-display text-[1.75rem] leading-tight font-medium text-balance text-white sm:text-4xl">
                  O que vamos resolver hoje?
                </h2>
                <p className="max-w-md text-sm text-pretty text-brand-cloud/80 sm:text-base">Conte o problema do jeito que falaria com o time. A The Growth chama o agente certo.</p>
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

              <CaixaDeConversa
                id="pedido-dos-agentes"
                valor={pedido}
                onValor={setPedido}
                onEnviar={enviar}
                status={procurando ? "submitted" : "ready"}
                bloqueado={iaDesligada}
                placeholder="Peça algo ou descreva o problema…"
                rotulo="Pedido para os agentes"
                grande
                autoFoco={typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches}
                className="text-foreground [&_[data-slot=input-group]]:shadow-lg [&_[data-slot=input-group]]:shadow-black/20"
              />

              <div role="status" className="-my-2 min-h-5 text-center text-sm">
                {procurando ? (
                  <Shimmer as="span" duration={1.6} className="[--color-muted-foreground:var(--brand-cloud)]">
                    Procurando o agente certo…
                  </Shimmer>
                ) : aviso ? (
                  <span className="text-brand-cloud/90">{aviso}</span>
                ) : null}
              </div>

              {sugestoes.length > 0 && !iaDesligada && (
                <ul aria-label="Pedidos para começar" className="-mt-3 flex flex-wrap justify-center gap-2">
                  {sugestoes.map((s) => (
                    <li key={s.agente}>
                      <button
                        type="button"
                        onClick={() => abrir(s.agente, s.texto)}
                        disabled={procurando}
                        className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-brand-cloud transition-colors hover:border-brand-aqua/60 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:outline-none disabled:opacity-50"
                      >
                        {s.texto}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <p className="text-center text-xs text-pretty text-brand-cloud/70">
                {dossieTexto}{" "}
                <Link to="/settings?secao=context" className={LINK_CLARO}>
                  {dossie?.atualizadoEm ? "Ver o dossiê" : "Montar o dossiê"}
                </Link>
              </p>
            </div>
          </section>

          {iaDesligada && <AvisoDaIa empresa={empresa} />}

          {/* Os agentes. */}
          <section aria-labelledby="agentes-titulo" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 id="agentes-titulo" className="text-base font-semibold">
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
            {/* Os quatro filtros somam ~420px: abaixo disso a fileira rola na horizontal, em vez de estourar a página. */}
            <div className="max-w-full overflow-x-auto">
              <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
                <TabsList aria-label="Categoria">
                  <TabsTrigger value="todos">Todos</TabsTrigger>
                  {CATEGORIAS.map((c) => (
                    <TabsTrigger key={c} value={c}>
                      {c}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            {!catalogo ? (
              erroDoCatalogo ? (
                <p className="text-sm text-muted-foreground">Não foi possível carregar os agentes. Recarregue a página.</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Carregando os agentes">
                  {Array.from({ length: 6 }, (_, i) => (
                    <Skeleton key={i} className="h-72 rounded-xl" />
                  ))}
                </div>
              )
            ) : agentes.length === 0 ? (
              <div className="flex flex-col items-start gap-2 py-6 text-sm text-muted-foreground">
                {soFavoritos && favoritos.length === 0 ? "Nenhum agente favorito ainda. Toque na estrela de um agente para guardar aqui." : "Nenhum agente para esta busca."}
                <Button variant="outline" size="sm" onClick={() => (setBusca(""), setFiltro("todos"), setSoFavoritos(false))}>
                  Limpar filtros
                </Button>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label={`${agentes.length} agentes`}>
                {agentes.map((a, i) => (
                  <Cartao
                    key={a.id}
                    a={a}
                    indice={i}
                    para={paraOAgente(a.id)}
                    alternativa={a.alternativa ? catalogo.agentes.find((x) => x.id === a.alternativa) : undefined}
                    favorito={favoritos.includes(a.id)}
                    onFavorito={() => alternarFavorito(a.id)}
                    onExemplo={iaDesligada || a.precisa ? undefined : () => abrir(a.id, a.starters[0])}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

/** A trama de pontos e linhas do oceano, atrás do pedido: decorativa, quieta. */
function Constelacao() {
  return (
    <svg aria-hidden focusable="false" className="pointer-events-none absolute inset-0 -z-10 size-full opacity-60" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 420">
      <defs>
        <pattern id="pedido-trama" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.9" className="fill-brand-cloud/15" />
        </pattern>
      </defs>
      <rect width="1200" height="420" fill="url(#pedido-trama)" />
      <path d="M-20 360 C 220 300, 360 380, 560 300 S 900 180, 1220 220" className="stroke-brand-aqua/30" fill="none" strokeWidth="1.2" />
      <path d="M-20 80 C 200 140, 420 40, 640 110 S 1000 60, 1220 30" className="stroke-brand-cloud/15" fill="none" strokeWidth="1" strokeDasharray="2 8" />
      {[
        [140, 318, 3],
        [560, 300, 4],
        [904, 196, 3],
        [1080, 214, 2.5],
        [320, 92, 2],
        [780, 92, 2.5],
      ].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} className="fill-brand-aqua/70" />
      ))}
    </svg>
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
        {alternativa && <span className="text-muted-foreground"> Até lá, o {alternativa.nome.charAt(0).toLowerCase() + alternativa.nome.slice(1)} faz o trabalho parecido.</span>}
      </p>
    )
  }
  const modo = a.semMidia ? "Sem a Meta Ads conectada, trabalha com o print das campanhas." : a.semNumero ? "Sem CRM conectado, entrega o modelo sem número." : null
  return modo ? <p className="text-xs text-muted-foreground">{modo}</p> : null
}

/** O cartão do agente: a arte, o nome, a entrega e um exemplo. O link cobre o cartão; a estrela e o exemplo ficam por cima. */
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
    <li
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow,translate] duration-300 ease-out fill-mode-both hover:border-brand-cobalt/40 hover:shadow-lg hover:shadow-brand-ocean/10 has-focus-visible:ring-2 has-focus-visible:ring-ring motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:hover:-translate-y-0.5"
      style={{ animationDelay: `${Math.min(indice, 11) * 40}ms` }}
    >
      <ArteDoAgente agente={a.id} indice={indice} apagada={!!a.precisa} className="aspect-[320/148] w-full" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2 pr-6">
          <div className="flex min-w-0 flex-col">
            <Link to={para} className="text-base font-semibold tracking-tight outline-none after:absolute after:inset-0 after:rounded-xl">
              {a.nome}
            </Link>
            <span className="text-xs text-muted-foreground">{a.categoria === "Copilotos" ? a.rotulo : a.categoria}</span>
          </div>
        </div>
        <p className="text-sm text-pretty">
          <span className="text-muted-foreground">Entrega: </span>
          {a.entrega}.
        </p>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          {exemplo &&
            (onExemplo ? (
              <button
                type="button"
                onClick={onExemplo}
                className="relative z-10 inline-flex w-fit max-w-full items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-left text-xs text-foreground/80 transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                aria-label={`Pedir ao ${a.nome}: ${exemplo}`}
              >
                <span className="truncate">“{exemplo}”</span>
                <ArrowRight aria-hidden className="size-3 shrink-0" />
              </button>
            ) : (
              <span className="w-fit max-w-full truncate rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">“{exemplo}”</span>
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
        className="absolute top-2 right-2 z-10 bg-brand-ocean/40 text-brand-cloud backdrop-blur-none hover:bg-brand-ocean/70 hover:text-white"
      >
        <Star className={cn(favorito && "fill-current text-brand-aqua")} />
      </Button>
    </li>
  )
}
