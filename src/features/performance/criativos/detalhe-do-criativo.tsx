import { ChevronDown, Pause, Play, VolumeX } from "lucide-react"
import { useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { Link } from "react-router"

import { formatar, rotuloDaCategoria } from "@shared/widgets/calculos"
import type { Widget } from "@shared/widgets/esquema"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { StatusBadge } from "@/components/domain/status-badge"
import { Cascata, ItemEmCascata } from "@/components/movimento/cascata"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { BarrasDaMarca, SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { CONTEXTO_PADRAO } from "@/components/widgets/estilo"
import { Miniatura } from "@/components/widgets/miniatura"
import { Selo } from "@/components/widgets/tom"
import { WidgetCartao } from "@/components/widgets/widget"
import { idadeEGenero } from "@/features/performance/criativos/publico"
import { statusDaMeta } from "@/features/performance/midia-real-textos"
import {
  analisarCriativo,
  ERRO_DA_IA,
  NA_INTEGRACAO,
  ONDE_LIGAR_A_IA,
  useCriativo,
  usePublicoDosCriativos,
  videoDoCriativo,
  type AnaliseGuardada,
  type DetalheDoCriativo,
  type NumeroDoCriativo,
} from "@/lib/conta/criativos"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// O detalhe do criativo (contrato 02.3 · PD-154 · PD-155 · PD-173), na gaveta de 560 px à direita, aberto por
// `?criativo=<id>` na página da campanha. De cima para baixo, na ordem de quem decide: o player (o vídeo toca mudo
// sozinho, com Pausar; imagem e carrossel na prévia grande), a avaliação e a saturação com o porquê, os três números
// que decidem (investimento, resultado e custo, que rolam ao abrir), a análise da IA da pessoa (resumo em destaque,
// oferta, gancho, chamada e formato, ângulos, gatilhos e elementos em tags, frente ao cliente ideal e a transcrição),
// o texto do anúncio, os outros números, por dia, os últimos 7 dias e idade e gênero. "Perguntar à IA" fica no pé.

const horaEDia = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(".", "")

/** Os números que decidem, em destaque na faixa; o resto vai para a grade embaixo. Vídeo: o alcance e quem viu até o fim. */
const DESTAQUES = ["investimento", "resultado", "custo"]
const DESTAQUES_DE_VIDEO = ["investimento", "alcance", "vv100_pct"]

export function DetalheDoCriativo({
  empresa,
  anuncio,
  campanha,
  nomeDaCampanha,
  periodo,
  moeda,
  fechar,
}: {
  empresa: string
  anuncio: string | null
  campanha: string
  nomeDaCampanha: string
  periodo: { de: string; ate: string; rotulo: string }
  moeda: string
  fechar: () => void
}) {
  const lido = useCriativo(empresa, anuncio, periodo.de, periodo.ate, campanha)
  // Ao fechar, a gaveta sai com o último detalhe na tela (sem piscar o esqueleto durante a animação).
  const [ultimo, setUltimo] = useState<DetalheDoCriativo | null>(null)
  if (anuncio && lido.dados && lido.dados !== ultimo) setUltimo(lido.dados)
  const dados = anuncio ? lido.dados : ultimo
  const painel = useRef<HTMLDivElement>(null)
  return (
    <Sheet open={!!anuncio} onOpenChange={(v) => !v && fechar()}>
      <SheetContent
        ref={painel}
        side="right"
        // Pelo teclado, o foco vai ao Fechar, como na base; pelo mouse ou pelo endereço, ao título (sem o anel de foco
        // no X na abertura). A gaveta chega em 360 ms na curva de chegada e sai em 240 ms (direção visual › 4, ênfase).
        initialFocus={(tipo) => (tipo === "keyboard" ? true : (painel.current?.querySelector<HTMLElement>('[data-slot="sheet-title"]') ?? true))}
        className="w-full gap-0 p-0 duration-(--dur-4) ease-out data-ending-style:duration-(--dur-3) data-ending-style:ease-in data-[side=right]:w-full data-[side=right]:sm:max-w-[35rem]"
      >
        {dados ? (
          <Corpo d={dados} empresa={empresa} campanha={campanha} nomeDaCampanha={nomeDaCampanha} periodo={periodo} moeda={moeda} fechar={fechar} />
        ) : (
          <>
            <SheetHeader className="gap-1 border-b px-5 pt-5 pb-4 pr-14">
              <SheetTitle tabIndex={-1} className={cn(TIPO.secao, "outline-none")}>
                Criativo
              </SheetTitle>
              <SheetDescription className="sr-only">O detalhe do criativo.</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-6 px-5 py-5">
              {lido.erro === "nao_encontrado" ? (
                <p className={cn(TIPO.corpo, "text-muted-foreground")}>Este anúncio não está na conta da Meta Ads ou não teve dado no período.</p>
              ) : lido.erro ? (
                <FalhaDeLeitura oque="o criativo" erro={lido.erro} tentar={lido.recarregar} />
              ) : (
                <>
                  <Skeleton className="h-[min(26rem,54vh)] w-full rounded-xl" />
                  <Skeleton className="h-[4.5rem] w-full rounded-xl" />
                  <Skeleton className="h-32 w-full rounded-xl" />
                </>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Corpo({
  d,
  empresa,
  campanha,
  nomeDaCampanha,
  periodo,
  moeda,
  fechar,
}: {
  d: DetalheDoCriativo
  empresa: string
  campanha: string
  nomeDaCampanha: string
  periodo: { de: string; ate: string; rotulo: string }
  moeda: string
  fechar: () => void
}) {
  const { pinContext, setOpen } = useAskContext()
  const publico = usePublicoDosCriativos(empresa, periodo.de, periodo.ate, campanha, d.anuncio.id)
  const a = d.anuncio
  const cx = { ...CONTEXTO_PADRAO, moeda, compacto: true }
  const temDado = d.dias.some((x) => x.investimento > 0 || x.impressoes > 0)
  // Parou: o último dia com investimento ficou 2 dias ou mais antes do fim do período (o de hoje ainda não fechou).
  const pausado = !!d.ultimo && Date.parse(`${periodo.ate}T00:00:00Z`) - Date.parse(`${d.ultimo}T00:00:00Z`) >= 2 * 86_400_000
  const resultado = d.resultado.rotulo

  const ids = d.tipo === "videoview" ? DESTAQUES_DE_VIDEO : DESTAQUES
  const destaques = ids.map((id) => d.numeros.find((x) => x.id === id)).filter((x): x is NumeroDoCriativo => !!x)
  const outros = d.numeros.filter((x) => !destaques.includes(x))

  const porDia: Widget = {
    tipo: "combinado",
    titulo: `Investimento e ${resultado.toLowerCase()} por dia`,
    fonte: "Meta Ads",
    periodo: { rotulo: periodo.rotulo, de: periodo.de, ate: periodo.ate },
    dados: {
      categorias: d.dias.map((x) => x.dia),
      barras: [{ rotulo: "Investimento", unidade: "brl", valores: d.dias.map((x) => x.investimento) }],
      linhas: [{ rotulo: resultado, unidade: "int", valores: d.dias.map((x) => x.resultado) }],
    },
  }
  const semana = d.ultimos7
  const naSemana = semana.reduce((t, x) => ({ investimento: t.investimento + x.investimento, resultado: t.resultado + x.resultado }), { investimento: 0, resultado: 0 })
  const ultimos7: Widget = {
    tipo: "numeros",
    titulo: "Os últimos 7 dias",
    fonte: "Meta Ads",
    periodo: semana.length ? { rotulo: `${rotuloDaCategoria(semana[0].dia)} a ${rotuloDaCategoria(semana[semana.length - 1].dia)}` } : undefined,
    dados: {
      itens: [
        { rotulo: "Investimento", valor: naSemana.investimento, unidade: "brl", melhor: "neutro", sparkline: semana.map((x) => x.investimento) },
        { rotulo: resultado, valor: naSemana.resultado, unidade: "int", melhor: "maior", sparkline: semana.map((x) => x.resultado) },
      ],
    },
  }
  const idadeInv = publico.dados ? idadeEGenero(publico.dados, "investimento", "Idade e gênero: investimento", periodo.rotulo) : null
  const idadeRes = publico.dados ? idadeEGenero(publico.dados, "resultado", `Idade e gênero: ${resultado.toLowerCase()}`, periodo.rotulo) : null

  const perguntar = () => {
    pinContext({
      scope: "Criativo",
      details: [
        `${a.nome} · campanha ${nomeDaCampanha} · Meta Ads · ${periodo.rotulo}`,
        ...(d.avaliacao ? [`Avaliação: ${d.avaliacao.texto}. ${d.avaliacao.motivo}`] : []),
        ...(d.saturacao ? [`Saturando: ${d.saturacao.motivo}`] : []),
        ...(d.inicio ? [`No ar desde ${rotuloDaCategoria(d.inicio)}`] : []),
        ...d.numeros.slice(0, 6).map((x) => `${x.rotulo} ${formatar(x.unidade, x.valor, moeda)}`),
        ...(a.criativo?.titulo ? [`Título: ${a.criativo.titulo}`] : []),
        ...(a.criativo?.texto ? [`Texto: ${a.criativo.texto}`] : []),
        ...(d.analise ? [`Análise da IA: ${d.analise.analise.resumo}`] : []),
      ],
      entity: { kind: "campaign", id: campanha },
    })
    fechar()
    setOpen(true)
  }

  return (
    <>
      <SheetHeader className="gap-1.5 border-b px-5 pt-5 pb-4 pr-14">
        <SheetTitle tabIndex={-1} className={cn(TIPO.secao, "break-words outline-none")}>
          {a.nome}
        </SheetTitle>
        <SheetDescription className={cn(TIPO.meta, "flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground")}>
          <StatusBadge status={statusDaMeta(a.status).rotulo} className="text-xs" />
          {a.conjuntoNome && <span>Conjunto: {a.conjuntoNome}</span>}
          {d.inicio && (
            <span>
              No ar desde {rotuloDaCategoria(d.inicio)}
              {pausado && d.ultimo ? `, último dia com investimento em ${rotuloDaCategoria(d.ultimo)}` : ""}
            </span>
          )}
        </SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="flex flex-col gap-6 px-5 py-5">
          <Player empresa={empresa} anuncio={a} />

          {(d.avaliacao || d.saturacao) && (
            <section aria-label="Avaliação do criativo" className="flex flex-col gap-2.5">
              {d.avaliacao && <Veredito tom={d.avaliacao.tom} texto={d.avaliacao.texto} motivo={d.avaliacao.motivo} />}
              {d.saturacao && <Veredito tom="ruim" texto={d.saturacao.texto} motivo={d.saturacao.motivo} />}
            </section>
          )}

          {temDado && destaques.length > 0 ? (
            <dl aria-label={`Números de ${periodo.rotulo.toLowerCase()}`} className="grid grid-cols-3 divide-x divide-border rounded-xl bg-card shadow-e1">
              {destaques.map((x) => (
                <div key={x.id} className="flex min-w-0 flex-col justify-between gap-1 px-3 py-3 sm:px-4">
                  <dt className={cn(TIPO.meta, "font-medium text-muted-foreground")}>{x.rotulo}</dt>
                  <dd>
                    <NumeroQueRola valor={formatar(x.unidade, x.valor, moeda)} className={cn(TIPO.kpiCompacto, "max-[25rem]:text-lg/6")} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : !temDado ? (
            <p className={cn(TIPO.corpo, "text-muted-foreground")}>Sem investimento neste período.</p>
          ) : null}

          <AnaliseDaIa key={a.id} empresa={empresa} anuncio={a.id} formato={a.formato ?? null} inicial={d.analise} />

          <section aria-labelledby="criativo-texto" className="flex flex-col gap-2 border-t pt-6">
            <h3 id="criativo-texto" className={TIPO.tituloDoCartao}>
              Texto do anúncio
            </h3>
            {a.criativo && (a.criativo.titulo || a.criativo.texto || a.criativo.chamada) ? (
              <div className="flex flex-col gap-1.5">
                {a.criativo.titulo && <p className={cn(TIPO.corpo, "font-medium")}>{a.criativo.titulo}</p>}
                {a.criativo.texto && <p className={cn(TIPO.corpo, "line-clamp-6 whitespace-pre-line text-ink-2")}>{a.criativo.texto}</p>}
                {a.criativo.chamada && <p className={cn(TIPO.meta, "text-muted-foreground")}>Chamada: {a.criativo.chamada}</p>}
              </div>
            ) : (
              <p className={cn(TIPO.secundario, "text-muted-foreground")}>A Meta Ads não mandou o texto deste anúncio.</p>
            )}
          </section>

          {temDado && outros.length > 0 && (
            <section aria-labelledby="criativo-numeros" className="flex flex-col gap-3 border-t pt-6">
              <h3 id="criativo-numeros" className={TIPO.tituloDoCartao}>
                Os outros números de {periodo.rotulo.toLowerCase()}
              </h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                {outros.map((x) => (
                  <div key={x.id} className="flex min-w-0 flex-col gap-0.5">
                    <dt className={cn(TIPO.meta, "text-muted-foreground")}>{x.rotulo}</dt>
                    <dd className="text-sm/5 font-semibold whitespace-nowrap tabular-nums">{formatar(x.unidade, x.valor, moeda)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {temDado && <WidgetCartao w={porDia} cx={cx} />}
          {semana.some((x) => x.investimento > 0) && <WidgetCartao w={ultimos7} cx={cx} />}
          {idadeInv && <WidgetCartao w={idadeInv} cx={cx} />}
          {idadeRes && <WidgetCartao w={idadeRes} cx={cx} />}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-card px-5 py-3">
        <Button variant="outline" size="sm" onClick={perguntar}>
          Perguntar à IA sobre este criativo
        </Button>
      </div>
    </>
  )
}

/** A avaliação ou a saturação: a tag (cor, forma e palavra) e o porquê ao lado. */
function Veredito({ tom, texto, motivo }: { tom: "bom" | "atencao" | "ruim" | "neutro"; texto: string; motivo: string }) {
  return (
    <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
      <span className="shrink-0">
        <Selo tom={tom} texto={texto} />
      </span>
      <p className={cn(TIPO.secundario, "text-ink-2")}>{motivo}</p>
    </div>
  )
}

/**
 * A prévia grande no palco: o criativo no formato dele (4:5 ou o do vídeo), recortado no raio do cartão, com a sombra de
 * nível 1 e o contorno de 1 px a 6% (`typeui-contorno-de-imagem`), sobre o papel em névoa, sem as faixas pretas do lado.
 * No vídeo, o vídeo da Meta toca mudo e em laço por cima da miniatura assim que chega (com Pausar e a barra do andamento);
 * com movimento reduzido, parado até a pessoa tocar. Nunca com som.
 */
function Player({ empresa, anuncio }: { empresa: string; anuncio: DetalheDoCriativo["anuncio"] }) {
  const reduzido = useReducedMotion()
  const ehVideo = anuncio.formato === "video"
  const [url, setUrl] = useState<string | null>(null)
  const [pausado, setPausado] = useState(!!reduzido)
  const [comecou, setComecou] = useState(false)
  const [andamento, setAndamento] = useState(0)
  const video = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!ehVideo) return
    let vivo = true
    void videoDoCriativo(empresa, anuncio.id).then((u) => vivo && setUrl(u))
    return () => {
      vivo = false
    }
  }, [ehVideo, empresa, anuncio.id])

  useEffect(() => {
    const v = video.current
    if (!v) return
    if (pausado) v.pause()
    else void v.play().catch(() => setPausado(true))
  }, [pausado, url])

  return (
    <figure className="flex h-[min(26rem,54vh)] items-center justify-center rounded-xl bg-muted/70 p-4" data-slot="player-do-criativo">
      <div className="relative h-full overflow-hidden rounded-lg bg-brand-ocean shadow-e1">
        <Miniatura src={anuncio.miniatura} alt={anuncio.nome} formato={anuncio.formato ?? undefined} className="aspect-[4/5] h-full w-auto rounded-none" />
        {url && (
          <>
            <video
              ref={video}
              src={url}
              muted
              playsInline
              loop
              preload="auto"
              aria-label={`Vídeo do anúncio ${anuncio.nome}, sem som`}
              onPlaying={() => setComecou(true)}
              onTimeUpdate={(e) => setAndamento(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0)}
              onError={() => setUrl(null)}
              className={cn("absolute inset-0 size-full bg-brand-ocean object-contain transition-opacity duration-(--dur-3) ease-out", comecou ? "opacity-100" : "opacity-0")}
              data-slot="video-do-criativo"
            />
            <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setPausado((p) => !p)}
                className="bg-brand-ocean/80 text-white hover:bg-brand-ocean hover:text-white focus-visible:ring-brand-aqua"
              >
                {pausado ? <Play data-icon="inline-start" className="fill-current" /> : <Pause data-icon="inline-start" className="fill-current" />}
                {pausado ? "Tocar" : "Pausar"}
              </Button>
              <span className="flex items-center gap-1 rounded-md bg-brand-ocean/80 px-1.5 py-0.5 text-[11px]/[14px] font-medium text-white/80">
                <VolumeX aria-hidden className="size-3" />
                Sem som
              </span>
            </div>
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-white/15">
              <span className="block h-full bg-brand-aqua" style={{ width: `${Math.round(andamento * 1000) / 10}%` }} />
            </span>
          </>
        )}
        {/* O contorno de 1 px a 6% também sobre o vídeo (a miniatura já traz o dela). */}
        {url && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-foreground/[0.06] ring-inset" />}
      </div>
    </figure>
  )
}

/** As facetas em linha (rótulo e texto) e as em tags (ângulos, gatilhos e elementos). */
const EM_LINHA: { rotulo: string; de: (a: AnaliseGuardada["analise"]) => string }[] = [
  { rotulo: "Dor ou oferta", de: (a) => a.dorOuOferta ?? "" },
  { rotulo: "Gancho", de: (a) => a.gancho },
  { rotulo: "Chamada para ação", de: (a) => a.cta },
  { rotulo: "Formato", de: (a) => a.formato },
]
const EM_TAGS: { rotulo: string; de: (a: AnaliseGuardada["analise"]) => string[] }[] = [
  { rotulo: "Ângulos de copy", de: (a) => a.angulos },
  { rotulo: "Gatilhos", de: (a) => a.gatilhos },
  { rotulo: "Elementos", de: (a) => a.elementos },
]

/** A análise do criativo pela IA da pessoa: pedida no botão, guardada no banco, refeita quando a pessoa quer. */
function AnaliseDaIa({ empresa, anuncio, formato, inicial }: { empresa: string; anuncio: string; formato: "imagem" | "video" | "carrossel" | null; inicial: AnaliseGuardada | null }) {
  const [guardada, setGuardada] = useState<AnaliseGuardada | null>(inicial)
  const [estado, setEstado] = useState<{ rodando: boolean; erro: string | null }>({ rodando: false, erro: null })
  const pedir = async () => {
    setEstado({ rodando: true, erro: null })
    const r = await analisarCriativo(empresa, anuncio)
    if (r.ok) {
      setGuardada(r.dados.analise)
      setEstado({ rodando: false, erro: null })
    } else setEstado({ rodando: false, erro: r.erro })
  }
  const a = guardada?.analise
  const linhas = a ? EM_LINHA.map((g) => ({ rotulo: g.rotulo, texto: g.de(a).trim() })).filter((g) => g.texto) : []
  const tags = a ? EM_TAGS.map((g) => ({ rotulo: g.rotulo, itens: g.de(a).filter((t) => t.trim()) })).filter((g) => g.itens.length) : []
  return (
    <section aria-labelledby="criativo-analise" className="flex flex-col gap-4 border-t pt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="criativo-analise" className={TIPO.secao}>
          Análise do criativo
        </h3>
        {a && !estado.rodando && (
          <Button variant="ghost" size="xs" onClick={pedir}>
            Refazer
          </Button>
        )}
      </div>
      {estado.rodando ? (
        <div className="flex flex-col gap-3">
          <SinalDeTrabalho fase="Lendo o criativo, o texto do anúncio e o dossiê da empresa…" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : a ? (
        <Cascata>
          <div className="flex flex-col gap-5">
            {guardada.desatualizada && <p className={cn(TIPO.secundario, "text-warn")}>O criativo deste anúncio mudou depois desta análise. Refaça para ler o atual.</p>}
            <ItemEmCascata i={0}>
              <p className={cn(TIPO.conversa, "max-w-[65ch] text-foreground")}>{a.resumo}</p>
            </ItemEmCascata>
            {linhas.length > 0 && (
              <ItemEmCascata i={1}>
                <dl className="grid gap-x-4 gap-y-2.5 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
                  {linhas.map((g) => (
                    <div key={g.rotulo} className="contents">
                      <dt className={cn(TIPO.secundario, "text-muted-foreground sm:pt-px")}>{g.rotulo}</dt>
                      <dd className={cn(TIPO.corpo, "-mt-1.5 min-w-0 text-foreground sm:mt-0")}>{g.texto}</dd>
                    </div>
                  ))}
                </dl>
              </ItemEmCascata>
            )}
            {tags.length > 0 && (
              <ItemEmCascata i={2}>
                <dl className="grid gap-x-4 gap-y-2.5 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
                  {tags.map((g) => (
                    <div key={g.rotulo} className="contents">
                      <dt className={cn(TIPO.secundario, "text-muted-foreground sm:pt-1")}>{g.rotulo}</dt>
                      <dd className="-mt-1 min-w-0 sm:mt-0">
                        <ul className="flex flex-wrap gap-1.5">
                          {g.itens.map((t) => (
                            <li key={t} className={cn(TIPO.secundario, "rounded-md bg-muted px-2 py-1 text-ink-2")}>
                              {t}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  ))}
                </dl>
              </ItemEmCascata>
            )}
            {a.frenteAoIcp && (
              <ItemEmCascata i={3}>
                <div className="flex flex-col gap-1 rounded-lg bg-muted/60 p-3.5">
                  <p className={cn(TIPO.secundario, "font-medium text-ink-2")}>Frente ao cliente ideal</p>
                  <p className={cn(TIPO.corpo, "text-foreground")}>{a.frenteAoIcp}</p>
                </div>
              </ItemEmCascata>
            )}
            {a.transcricao ? (
              <ItemEmCascata i={4}>
                <Collapsible className="flex flex-col gap-2">
                  <CollapsibleTrigger render={<Button variant="ghost" size="xs" className="group/transcricao -ml-2 w-fit" />}>
                    Ver a transcrição do vídeo
                    <ChevronDown data-icon="inline-end" className="transition-transform duration-(--dur-2) group-data-[panel-open]/transcricao:rotate-180" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <p className={cn(TIPO.corpo, "max-h-64 overflow-y-auto rounded-lg bg-muted/50 p-3 whitespace-pre-line text-ink-2")}>{a.transcricao}</p>
                  </CollapsibleContent>
                </Collapsible>
              </ItemEmCascata>
            ) : (
              formato === "video" &&
              a.semTranscricao && (
                <p className={cn(TIPO.secundario, "text-muted-foreground")}>
                  {a.semTranscricao === "modelo" ? (
                    <>
                      Sem transcrição: o modelo de IA do espaço não assiste vídeo. Com o Gemini pelo OpenRouter, a análise traz a fala do vídeo.{" "}
                      <Link to={ONDE_LIGAR_A_IA} className="text-link underline-offset-2 hover:underline">
                        Trocar o modelo
                      </Link>
                    </>
                  ) : (
                    "Sem transcrição: a Meta Ads não entregou o vídeo deste anúncio."
                  )}
                </p>
              )
            )}
            <p className={cn(TIPO.meta, "text-muted-foreground")}>
              Leitura da IA, {a.leuImagem ? "pela imagem e pelo texto do anúncio" : "pelo texto do anúncio (sem a imagem)"}, em {horaEDia(guardada.criadaEm)}.
            </p>
          </div>
        </Cascata>
      ) : (
        <div className="flex flex-col items-start gap-2 rounded-xl bg-muted/50 p-4">
          <BarrasDaMarca modo="parado" className="mb-1 size-8" />
          <p className={TIPO.tituloDoCartao}>A IA ainda não leu este criativo</p>
          <p className={cn(TIPO.corpo, "max-w-[48ch] text-muted-foreground")}>
            Ela lê a imagem e o texto do anúncio e diz a oferta, o gancho, a chamada e os gatilhos, e como o criativo fala com o cliente ideal da empresa.
          </p>
          <Button size="sm" className="mt-1" onClick={pedir}>
            Analisar com IA
          </Button>
        </div>
      )}
      {estado.erro && (
        <p role="alert" className={cn(TIPO.corpo, NA_INTEGRACAO.has(estado.erro) ? "text-foreground" : "text-bad")}>
          {ERRO_DA_IA[estado.erro] ?? "A IA não respondeu agora. Tente de novo."}
          {NA_INTEGRACAO.has(estado.erro) && (
            <>
              {" "}
              <Link to={ONDE_LIGAR_A_IA} className="text-link underline-offset-2 hover:underline">
                Resolver em Integrações › Inteligência artificial
              </Link>
            </>
          )}
        </p>
      )}
    </section>
  )
}
