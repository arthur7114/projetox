import { useState } from "react"
import { Link } from "react-router"

import { rotuloDaCategoria } from "@shared/widgets/calculos"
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
import { diasNoAr } from "@/features/performance/criativos/textos"
import { analisarCriativo, useCriativo, type AnaliseGuardada, type DetalheDoCriativo } from "@/lib/conta/dados"
import { formatar, metricas, somar, valorDe, type IdDaMetrica } from "@/lib/conta/metricas"
import type { Vocabulario } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"

// O detalhe do criativo (contrato 02.3 · PD-154 · PD-155), numa folha ao lado, aberto por `?criativo=<id>` na página da
// campanha: a prévia, o selo com o porquê, desde quando está no ar, o texto do anúncio, os números do período, o
// investimento e o resultado por dia, os últimos 7 dias e a análise do criativo pela IA da pessoa (sob demanda, guardada).

const ONDE_LIGAR_A_IA = "/integrations?categoria=ia"

const ERRO_DA_IA: Record<string, string> = {
  ia_sem_configuracao: "A IA não está ligada neste espaço.",
  ia_limite_da_reserva: "A IA da plataforma chegou ao limite do mês neste espaço.",
  ia_chave_recusada: "O fornecedor da IA recusou a chave do espaço.",
  ia_sem_saldo_openrouter: "A conta da IA do espaço está sem crédito.",
  ia_modelo_indisponivel: "O modelo de IA escolhido não está disponível agora.",
  nao_encontrado: "Este anúncio não está mais na conta da Meta Ads.",
  sem_conexao: "Sem conexão. Confira a internet e tente de novo.",
}
const NA_INTEGRACAO = new Set(["ia_sem_configuracao", "ia_limite_da_reserva", "ia_chave_recusada", "ia_sem_saldo_openrouter", "ia_modelo_indisponivel"])

const horaEDia = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(".", "")

export function DetalheDoCriativo({
  empresa,
  anuncio,
  campanha,
  nomeDaCampanha,
  periodo,
  vocabulario,
  moeda,
  fechar,
}: {
  empresa: string
  anuncio: string | null
  campanha: string
  nomeDaCampanha: string
  periodo: { de: string; ate: string; rotulo: string }
  vocabulario: Vocabulario
  moeda: string
  fechar: () => void
}) {
  const lido = useCriativo(empresa, anuncio, periodo.de, periodo.ate, campanha)
  return (
    <Sheet open={!!anuncio} onOpenChange={(v) => !v && fechar()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 data-[side=right]:sm:max-w-2xl">
        {lido.dados ? (
          <Corpo d={lido.dados} empresa={empresa} campanha={campanha} nomeDaCampanha={nomeDaCampanha} periodo={periodo} vocabulario={vocabulario} moeda={moeda} fechar={fechar} />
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
  vocabulario,
  moeda,
  fechar,
}: {
  d: DetalheDoCriativo
  empresa: string
  campanha: string
  nomeDaCampanha: string
  periodo: { de: string; ate: string; rotulo: string }
  vocabulario: Vocabulario
  moeda: string
  fechar: () => void
}) {
  const { pinContext, setOpen } = useAskContext()
  const defs = metricas(vocabulario)
  const a = d.anuncio
  const total = somar(d.dias)
  const dias = diasNoAr({ inicio: d.inicio }, periodo)
  const numeros: IdDaMetrica[] = vocabulario === "venda" ? ["spend", "leads", "cpl", "roas", "ctr"] : ["spend", "leads", "cpl", "ctr"]
  const resultadoPorDia = total.resultado / dias
  const pausado = d.ultimo && d.ultimo < periodo.ate
  const cx = { ...CONTEXTO_PADRAO, moeda }
  const temDado = total.investimento > 0 || total.impressoes > 0

  const porDia: Widget = {
    tipo: "combinado",
    titulo: `Investimento e ${defs.leads.rotulo.toLowerCase()} por dia`,
    fonte: "Meta Ads",
    periodo: { rotulo: periodo.rotulo, de: periodo.de, ate: periodo.ate },
    dados: {
      categorias: d.dias.map((x) => x.dia),
      barras: [{ rotulo: "Investimento", unidade: "brl", valores: d.dias.map((x) => x.investimento) }],
      linhas: [{ rotulo: defs.leads.rotulo, unidade: "int", valores: d.dias.map((x) => x.resultado) }],
    },
  }
  const semana = d.ultimos7
  const naSemana = semana.reduce((t, x) => ({ investimento: t.investimento + x.investimento, resultado: t.resultado + x.resultado }), { investimento: 0, resultado: 0 })
  const ultimos7: Widget = {
    tipo: "numeros",
    titulo: "Últimos 7 dias",
    fonte: "Meta Ads",
    periodo: semana.length ? { rotulo: `${rotuloDaCategoria(semana[0].dia)} a ${rotuloDaCategoria(semana[semana.length - 1].dia)}` } : undefined,
    dados: {
      itens: [
        { rotulo: "Investimento", valor: naSemana.investimento, unidade: "brl", melhor: "neutro", sparkline: semana.map((x) => x.investimento) },
        { rotulo: defs.leads.rotulo, valor: naSemana.resultado, unidade: "int", melhor: "maior", sparkline: semana.map((x) => x.resultado) },
      ],
    },
  }

  const perguntar = () => {
    pinContext({
      scope: "Criativo",
      details: [
        `${a.nome} · campanha ${nomeDaCampanha} · Meta Ads · ${periodo.rotulo}`,
        ...(d.selo ? [`Avaliação: ${d.selo.texto}. ${d.selo.motivo}`] : []),
        ...(d.inicio ? [`No ar desde ${rotuloDaCategoria(d.inicio)}`] : []),
        ...numeros.map((id) => `${defs[id].rotulo} ${formatar(defs[id].unidade, valorDe(id, total), moeda)}`),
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
          <Miniatura src={a.miniatura} alt={a.nome} formato={a.formato ?? undefined} className="aspect-square w-full max-w-64" />
          <div className="flex min-w-0 flex-col gap-3 text-sm">
            {d.selo && (
              <div className="flex flex-col items-start gap-1">
                <Selo tom={d.selo.tom} texto={d.selo.texto} />
                <p className="text-muted-foreground">{d.selo.motivo}</p>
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
            {periodo.rotulo}
          </h3>
          {temDado ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border p-3 sm:grid-cols-3">
              {numeros.map((id) => (
                <div key={id} className="flex min-w-0 flex-col">
                  <dt className="truncate text-xs text-muted-foreground">{defs[id].rotulo}</dt>
                  <dd className="font-semibold tabular-nums">{formatar(defs[id].unidade, valorDe(id, total), moeda)}</dd>
                </div>
              ))}
              <div className="flex min-w-0 flex-col">
                <dt className="truncate text-xs text-muted-foreground">Investimento por dia</dt>
                <dd className="font-semibold tabular-nums">{formatar("brl", total.investimento / dias, moeda)}</dd>
              </div>
              <div className="flex min-w-0 flex-col">
                <dt className="truncate text-xs text-muted-foreground">{defs.leads.rotulo} por dia</dt>
                <dd className="font-semibold tabular-nums">{resultadoPorDia.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Sem investimento neste período.</p>
          )}
        </section>

        {temDado && <WidgetCartao w={porDia} cx={cx} />}
        {semana.some((x) => x.investimento > 0) && <WidgetCartao w={ultimos7} cx={cx} />}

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
          <p className="text-sm text-muted-foreground">A IA lê a imagem e o texto do anúncio e diz o ângulo de copy, o formato, o gancho, os elementos, a chamada e os gatilhos, com um resumo para entender o criativo sem assistir.</p>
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
