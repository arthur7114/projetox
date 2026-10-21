import { useState } from "react"
import { Link } from "react-router"

import { formatar, rotuloDaCategoria } from "@shared/widgets/calculos"
import type { Widget } from "@shared/widgets/esquema"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { StatusBadge } from "@/components/domain/status-badge"
import { useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Selo } from "@/components/widgets/cartoes"
import { CONTEXTO_PADRAO } from "@/components/widgets/estilo"
import { Miniatura } from "@/components/widgets/miniatura"
import { WidgetCartao } from "@/components/widgets/widget"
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
} from "@/lib/conta/criativos"
import { cn } from "@/lib/utils"

// O detalhe do criativo (contrato 02.3 · PD-154 · PD-155), numa folha ao lado, aberto por `?criativo=<id>` na página da
// campanha: a prévia, a avaliação e a saturação com o porquê, desde quando está no ar, o texto do anúncio, os números do
// tipo da campanha, investimento e resultado por dia, os últimos 7 dias, idade e gênero, e a análise do criativo pela IA
// da pessoa (gatilhos, CTA, dor ou oferta, comunicação frente ao ICP, transcrição), sob demanda e guardada.

const horaEDia = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(".", "")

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
  // Ao fechar, a folha sai com o último detalhe na tela (sem piscar o esqueleto durante a animação).
  const [ultimo, setUltimo] = useState<DetalheDoCriativo | null>(null)
  if (anuncio && lido.dados && lido.dados !== ultimo) setUltimo(lido.dados)
  const dados = anuncio ? lido.dados : ultimo
  return (
    <Sheet open={!!anuncio} onOpenChange={(v) => !v && fechar()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        {dados ? (
          <Corpo d={dados} empresa={empresa} campanha={campanha} nomeDaCampanha={nomeDaCampanha} periodo={periodo} moeda={moeda} fechar={fechar} />
        ) : (
          <>
            <SheetHeader className="pr-12">
              <SheetTitle className="font-display text-xl font-semibold">Criativo</SheetTitle>
              <SheetDescription className="sr-only">O detalhe do criativo.</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-4 p-4 pt-0">
              {lido.erro === "nao_encontrado" ? (
                <p className="text-sm text-muted-foreground">Este anúncio não está na conta da Meta Ads ou não teve dado no período.</p>
              ) : lido.erro ? (
                <FalhaDeLeitura oque="o criativo" erro={lido.erro} tentar={lido.recarregar} />
              ) : (
                <>
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-32 w-full" />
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
  const faixas = publico.dados?.faixas ?? []
  const idades = [...new Set(faixas.map((f) => f.idade))].sort()
  const idade: Widget | null = idades.length
    ? {
        tipo: "barras_agrupadas",
        titulo: "Idade: investimento e resultado",
        fonte: "Meta Ads",
        periodo: { rotulo: periodo.rotulo },
        dados: {
          categorias: idades,
          series: [
            { rotulo: "Investimento", unidade: "brl", valores: idades.map((i) => faixas.filter((f) => f.idade === i).reduce((t, f) => t + f.investimento, 0)) },
            { rotulo: resultado, unidade: "int", valores: idades.map((i) => faixas.filter((f) => f.idade === i).reduce((t, f) => t + f.resultado, 0)) },
          ],
        },
      }
    : null
  const genero = ["female", "male", "unknown"]
    .map((g) => ({ g, inv: faixas.filter((f) => f.genero === g).reduce((t, f) => t + f.investimento, 0), res: faixas.filter((f) => f.genero === g).reduce((t, f) => t + f.resultado, 0) }))
    .filter((x) => x.inv > 0 || x.res > 0)
  const nomeDoGenero: Record<string, string> = { female: "Mulheres", male: "Homens", unknown: "Não informado" }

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
      <SheetHeader className="gap-1 pr-12">
        <SheetTitle className="font-display text-xl font-semibold break-words">{a.nome}</SheetTitle>
        <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusBadge status={statusDaMeta(a.status).rotulo} />
          {a.conjuntoNome && <span>Conjunto: {a.conjuntoNome}</span>}
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-5 p-4 pt-1">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
          <Miniatura src={a.miniatura} alt={a.nome} formato={a.formato ?? undefined} video={a.formato === "video" ? () => videoDoCriativo(empresa, a.id) : null} className="aspect-[4/5] w-full max-w-64 rounded-xl" />
          <div className="flex min-w-0 flex-col gap-3 text-sm">
            {(d.avaliacao || d.saturacao) && (
              <div className="flex flex-col items-start gap-1.5">
                {d.avaliacao && (
                  <>
                    <Selo tom={d.avaliacao.tom} texto={d.avaliacao.texto} />
                    <p className="text-muted-foreground">{d.avaliacao.motivo}</p>
                  </>
                )}
                {d.saturacao && (
                  <>
                    <Selo tom="ruim" texto={d.saturacao.texto} />
                    <p className="text-muted-foreground">{d.saturacao.motivo}</p>
                  </>
                )}
              </div>
            )}
            {d.inicio && (
              <p>
                No ar desde <span className="font-medium">{rotuloDaCategoria(d.inicio)}</span>
                {pausado && d.ultimo ? <span className="text-muted-foreground">, último dia com investimento em {rotuloDaCategoria(d.ultimo)}</span> : null}
              </p>
            )}
            {a.criativo ? (
              <div className="flex flex-col gap-1">
                {a.criativo.titulo && <p className="font-medium">{a.criativo.titulo}</p>}
                {a.criativo.texto && <p className="line-clamp-6 whitespace-pre-line text-foreground/80">{a.criativo.texto}</p>}
                {a.criativo.chamada && <p className="text-xs text-muted-foreground">Chamada: {a.criativo.chamada}</p>}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">A Meta Ads não mandou o texto deste anúncio.</p>
            )}
          </div>
        </div>

        <section aria-labelledby="criativo-numeros" className="flex flex-col gap-2">
          <h3 id="criativo-numeros" className="text-sm font-semibold">
            Números de {periodo.rotulo.toLowerCase()}
          </h3>
          {temDado && d.numeros.length ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border p-3 sm:grid-cols-3">
              {d.numeros.map((x) => (
                <div key={x.id} className="flex min-w-0 flex-col">
                  <dt className="text-xs text-muted-foreground">{x.rotulo}</dt>
                  <dd className="font-semibold tabular-nums">{formatar(x.unidade, x.valor, moeda)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Sem investimento neste período.</p>
          )}
        </section>

        {temDado && <WidgetCartao w={porDia} cx={cx} />}
        {semana.some((x) => x.investimento > 0) && <WidgetCartao w={ultimos7} cx={cx} />}
        {idade && <WidgetCartao w={idade} cx={cx} />}
        {genero.length > 0 && (
          <section aria-labelledby="criativo-genero" className="flex flex-col gap-2">
            <h3 id="criativo-genero" className="text-sm font-semibold">
              Gênero
            </h3>
            <dl className="grid grid-cols-3 gap-3 rounded-lg border p-3 text-sm">
              {genero.map((x) => (
                <div key={x.g} className="flex min-w-0 flex-col">
                  <dt className="text-xs text-muted-foreground">{nomeDoGenero[x.g]}</dt>
                  <dd className="font-semibold tabular-nums">{formatar("brl", x.inv, moeda)}</dd>
                  <dd className="text-xs text-muted-foreground tabular-nums">
                    {formatar("int", x.res)} {resultado.toLowerCase()}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <AnaliseDaIa key={a.id} empresa={empresa} anuncio={a.id} formato={a.formato ?? null} inicial={d.analise} />

        <div className="flex flex-wrap gap-2 border-t pt-4">
          <Button variant="outline" size="sm" onClick={perguntar}>
            Perguntar à IA sobre este criativo
          </Button>
        </div>
      </div>
    </>
  )
}

const GRUPOS: { rotulo: string; de: (a: AnaliseGuardada["analise"]) => string }[] = [
  { rotulo: "Dor ou oferta", de: (a) => a.dorOuOferta ?? "" },
  { rotulo: "Ângulo de copy", de: (a) => a.angulos.join(" · ") },
  { rotulo: "Formato", de: (a) => a.formato },
  { rotulo: "Gancho", de: (a) => a.gancho },
  { rotulo: "Elementos", de: (a) => a.elementos.join(" · ") },
  { rotulo: "Chamada para ação", de: (a) => a.cta },
  { rotulo: "Gatilhos", de: (a) => a.gatilhos.join(" · ") },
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
  return (
    <section aria-labelledby="criativo-analise" className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="criativo-analise" className="text-sm font-semibold">
          Análise do criativo
        </h3>
        {a && !estado.rodando && (
          <Button variant="ghost" size="xs" onClick={pedir}>
            Refazer
          </Button>
        )}
      </div>
      {estado.rodando ? (
        <div role="status" className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">Analisando o criativo…</p>
          <Skeleton className="h-24 w-full" />
        </div>
      ) : a ? (
        <>
          {guardada.desatualizada && <p className="text-xs text-muted-foreground">O criativo deste anúncio mudou depois desta análise. Refaça para ler o atual.</p>}
          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
            {GRUPOS.filter((g) => g.de(a)).map((g) => (
              <div key={g.rotulo} className="contents">
                <dt className="text-muted-foreground">{g.rotulo}</dt>
                <dd className="min-w-0">{g.de(a)}</dd>
              </div>
            ))}
          </dl>
          {a.frenteAoIcp && (
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">Frente ao cliente ideal</p>
              <p className="text-sm leading-relaxed">{a.frenteAoIcp}</p>
            </div>
          )}
          {a.transcricao ? (
            <Tabs defaultValue="resumo" className="gap-2">
              <TabsList>
                <TabsTrigger value="resumo">Resumo</TabsTrigger>
                <TabsTrigger value="transcricao">Transcrição</TabsTrigger>
              </TabsList>
              <TabsContent value="resumo">
                <p className="text-sm leading-relaxed">{a.resumo}</p>
              </TabsContent>
              <TabsContent value="transcricao">
                <p className="max-h-64 overflow-y-auto text-sm leading-relaxed whitespace-pre-line">{a.transcricao}</p>
              </TabsContent>
            </Tabs>
          ) : (
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">Resumo</p>
              <p className="text-sm leading-relaxed">{a.resumo}</p>
              {formato === "video" && a.semTranscricao && (
                <p className="text-xs text-muted-foreground">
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
              )}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Leitura da IA, {a.leuImagem ? "pela imagem e pelo texto do anúncio" : "pelo texto do anúncio (sem a imagem)"}, em {horaEDia(guardada.criadaEm)}.
          </p>
        </>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            A IA lê a imagem e o texto do anúncio e diz a dor ou a oferta, o ângulo de copy, o formato, o gancho, os elementos, a chamada e os gatilhos, como a comunicação conversa com o cliente ideal do dossiê e um resumo para entender o criativo sem assistir.
          </p>
          <Button size="sm" onClick={pedir}>
            Analisar com IA
          </Button>
        </div>
      )}
      {estado.erro && (
        <p role="alert" className={cn("text-sm", NA_INTEGRACAO.has(estado.erro) ? "text-foreground" : "text-destructive")}>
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
