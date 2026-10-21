import { lazy, Suspense, useEffect, useRef } from "react"
import { Link } from "react-router"

import { resumoDoWidget } from "@shared/widgets/resumo"
import { unidadeDoWidget, type Melhor, type Tom, type WidgetDo } from "@shared/widgets/esquema"
import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { TOM_FUNDO } from "@/components/widgets/estilo"
import { CorpoDoWidget, WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { ComecePorAqui } from "@/features/home/comece-por-aqui"
import { dadoDoAchado, emOrdem } from "@/features/intelligence/achado-texto"
import { desempenhoDaMetrica } from "@/features/performance/visoes"
import { useAchadosReais, useMetasReais, useMidia, type Achado, type IdDaMeta } from "@/lib/conta/dados"
import { useInsights, type InsightsDaIa, type ItemDeInsight } from "@/lib/conta/ia"
import { decorridoDoMes, formatar, metricas, metricasComMeta, somar, valorDe, type DefinicaoDaMetrica, type IdDaMetrica } from "@/lib/conta/metricas"
import { diaCurto, noPeriodo, periodosReais } from "@/lib/conta/periodo"
import type { Vocabulario } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// 01 Início (PD-083 · PD-087 · PD-135 a PD-138): um painel só da mídia, sem as abas de visão até haver GA4, loja ou CRM.
// De cima para baixo: a conversa (a caixa única, com a resposta ali mesmo), os números grandes com a meta e a minilinha,
// a cascata da meta do resultado e os Insights em cartões por cor, cada um levando a algum lugar. Sem dado da Meta Ads,
// "Comece por aqui" com o estado real de cada passo. Leitura que falha diz que falhou, com "Tentar de novo". A tela relê
// os números ao voltar à aba e a cada 5 minutos (PD-138): aberta antes de uma sincronização, mostrava R$ 1.006 enquanto
// os Dashboards, abertos depois, mostravam R$ 1.007.

const ConversaDoInicio = lazy(() => import("@/features/home/conversa-do-inicio").then((m) => ({ default: m.ConversaDoInicio })))

export function InicioDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Início" oque="as fontes da empresa" tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
  if (!temDado(conexao)) return <ComecePorAqui empresa={empresa} conexao={conexao} />
  return <Inicio empresa={empresa} conexao={conexao} relerFontes={recarregar} />
}

const definirMeta = (rotulo: string) => `/goals?nova=1&metrica=${encodeURIComponent(rotulo)}`
const melhorDe = (def: DefinicaoDaMetrica): Melhor => (def.id === "spend" ? "neutro" : def.maiorMelhor ? "maior" : "menor")

/** Relê ao voltar à aba (foco ou visibilidade) e a cada `ms` com a aba à vista; no máximo uma vez a cada 15 s. */
function useRelerAoVoltar(reler: () => void, ms = 5 * 60_000) {
  const ref = useRef(reler)
  useEffect(() => {
    ref.current = reler
  }, [reler])
  useEffect(() => {
    let ultima = Date.now()
    const talvez = () => {
      if (document.visibilityState !== "visible" || Date.now() - ultima < 15_000) return
      ultima = Date.now()
      ref.current()
    }
    window.addEventListener("focus", talvez)
    document.addEventListener("visibilitychange", talvez)
    const t = window.setInterval(talvez, ms)
    return () => {
      window.removeEventListener("focus", talvez)
      document.removeEventListener("visibilitychange", talvez)
      window.clearInterval(t)
    }
  }, [ms])
}

function Inicio({ empresa, conexao, relerFontes }: { empresa: EmpresaReal; conexao: Conexao; relerFontes: () => Promise<void> }) {
  const { setConversaNaTela } = useAskContext()
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  const midia = useMidia(empresa.id, periodo.de, periodo.ate, comparar)
  const { dados, erro, recarregar } = midia
  const lidasMetas = useMetasReais(empresa.id)
  const metas = lidasMetas.dados
  const lidos = useAchadosReais(empresa.id)
  const achados = lidos.dados
  const lidosInsights = useInsights(empresa.id)
  const insights = lidosInsights.dados
  const defs = metricas(empresa.vocabulario)
  const moeda = conexao.moeda ?? "BRL"
  const comparando = comparar !== "nenhum"
  const doMes = periodo.id === "mes"
  const mes = decorridoDoMes()
  const alvos = Object.fromEntries((metas?.metas ?? []).map((m) => [m.metrica, m.alvo])) as Partial<Record<IdDaMeta, number>>

  // A caixa de conversa está na página: o botão Perguntar à IA do topo sai enquanto o Início está aberto (PD-135).
  useEffect(() => {
    setConversaNaTela(true)
    return () => setConversaNaTela(false)
  }, [setConversaNaTela])

  useRelerAoVoltar(() => {
    void relerFontes()
    void recarregar()
    void lidasMetas.recarregar()
    void lidos.recarregar()
    void lidosInsights.recarregar()
  })

  const atual = somar(dados?.dias ?? [])
  const anterior = comparando ? somar(dados?.diasComparacao ?? []) : null
  const vivos = (achados?.achados ?? []).filter((a) => a.estado !== "resolvido" && a.estado !== "adiado")
  const acao = emOrdem(vivos.filter((a) => a.grupo === "action" && a.estado !== "decidido"))
  const acompanhando = vivos.filter((a) => a.estado === "decidido")
  const oportunidades = emOrdem(vivos.filter((a) => a.grupo === "opportunity" && a.estado !== "decidido"))
  // Cinco números grandes: o resultado e o custo dele, e as três de mídia do vocabulário (PD-048 · PD-097).
  const comMeta = metricasComMeta(empresa.vocabulario)
  const numeros: IdDaMetrica[] = empresa.vocabulario === "venda" ? ["leads", "cpl", "roas", "spend", "ctr"] : ["leads", "cpl", "ctr", "spend", "cpm"]

  const res = defs.leads
  const resultado = valorDe("leads", atual) ?? 0
  const projecao = doMes && mes.fracao > 0 ? resultado / mes.fracao : null
  const alvo = alvos.leads
  // Até os achados chegarem, a frase não diz que nada precisa de ação.
  const contagem = !achados ? "" : acao.length === 0 ? "Nada precisa de ação." : `${acao.length} ${acao.length === 1 ? "achado precisa" : "achados precisam"} de ação.`
  const ritmo = doMes
    ? `${res.rotulo}: ${formatar("int", resultado)}${alvo ? ` de ${formatar("int", alvo)}` : ""} até o dia ${mes.dia}. No ritmo atual, ${formatar("int", projecao)} no fim do mês.`
    : `${res.rotulo}: ${formatar("int", resultado)} ${noPeriodo(periodo)}.`

  useAskScreenContext("Visão geral", [ritmo, ...numeros.slice(1).map((id) => `${defs[id].rotulo} ${formatar(defs[id].unidade, valorDe(id, atual), moeda)}`), ...acao.slice(0, 3).map((a) => `Precisa de ação: ${a.titulo}`)])

  /** O número grande de uma métrica, no formato da biblioteca (PD-104): valor, variação, meta do mês e minilinha. */
  const numeroDe = (id: IdDaMetrica): WidgetDo<"numero"> => {
    const def = defs[id]
    const meta = doMes ? alvos[id as IdDaMeta] : undefined
    return {
      tipo: "numero",
      titulo: def.rotulo,
      unidade: unidadeDoWidget(def.unidade),
      moeda,
      ...(comparando ? { comparacao: { rotulo: rotuloComparacao } } : {}),
      dados: {
        valor: valorDe(id, atual),
        ...(anterior ? { anterior: valorDe(id, anterior) } : {}),
        ...(meta !== undefined ? { meta } : {}),
        melhor: melhorDe(def),
        sparkline: (dados?.dias ?? []).map((d) => valorDe(id, d)),
      },
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <section aria-labelledby="inicio-titulo" className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h1 id="inicio-titulo" className="font-display text-2xl font-semibold">
            Início
          </h1>
          {dados ? <p className="text-sm">{contagem ? `${ritmo} ${contagem}` : ritmo}</p> : !erro && <Skeleton className="h-4 w-80 max-w-full" />}
          <p className="text-xs text-muted-foreground">
            Meta Ads · {conexao.contaNome} · {frescorDaFonte(conexao)}
          </p>
        </header>
        <FaixaDaFonte empresa={empresa} conexao={conexao} />
        <Suspense fallback={<Skeleton className={cn(COLUNA_DA_CONVERSA, "h-28 rounded-xl")} />}>
          <ConversaDoInicio empresa={empresa} />
        </Suspense>
      </section>

      {!dados ? (
        erro ? <FalhaDeLeitura oque="os números da Meta Ads" erro={erro} tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <section aria-label="Números do período" className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {numeros.map((id) => {
              const def = defs[id]
              // "Definir meta" só no mês corrente, depois de as metas chegarem, e em métrica que Metas aceita (PD-054).
              const semMeta = doMes && !!metas && comMeta.includes(id as IdDaMeta) && alvos[id as IdDaMeta] === undefined
              return <NumeroGrande key={id} w={numeroDe(id)} para={desempenhoDaMetrica(id)} definirMeta={semMeta ? definirMeta(def.rotulo) : null} />
            })}
          </section>

          <div className="grid gap-4 lg:grid-cols-12">
            <CascataDaMeta
              className={acompanhando.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}
              rotulo={res.rotulo}
              atual={resultado}
              alvo={alvo}
              projecao={projecao}
              mes={mes}
              doMes={doMes}
              metasLidas={!!metas}
            />
            {acompanhando.length > 0 && (
              <Panel title="Em acompanhamento" titleId="em-acompanhamento" meta={String(acompanhando.length)} className="self-start lg:col-span-5">
                <ul className="flex flex-col divide-y divide-border/70">
                  {acompanhando.map((a) => (
                    <li key={a.id} className="flex flex-col gap-0.5 py-3 text-sm first:pt-0 last:pb-0">
                      <Link to={`/intelligence/${a.id}`} className="w-fit font-medium underline-offset-4 hover:underline">
                        {a.titulo}
                      </Link>
                      {a.decisao && <span className="text-xs text-muted-foreground">Verificar em {diaCurto(a.decisao.verificarEm)}</span>}
                      {a.decisao?.criterio && <span className="text-xs text-muted-foreground">{a.decisao.criterio}</span>}
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>

          <Insights
            acao={acao}
            oportunidades={oportunidades}
            ia={insights?.insights ?? null}
            vocabulario={empresa.vocabulario}
            moeda={moeda}
            achados={achados ? "lidos" : lidos.erro ? { erro: lidos.erro, tentar: lidos.recarregar } : "carregando"}
          />
        </>
      )}
    </div>
  )
}

/**
 * Um número grande (PD-136): o cartão inteiro leva ao Desempenho na métrica; o corpo é o widget `numero` da biblioteca
 * (valor, variação contra a comparação do topo, a meta do mês numa linha própria e a minilinha dos dias). Sem meta,
 * "Definir meta" fica por cima do link do cartão.
 */
function NumeroGrande({ w, para, definirMeta }: { w: WidgetDo<"numero">; para: string; definirMeta: string | null }) {
  return (
    <Card size="sm" className="relative h-full transition-colors hover:bg-muted/40" data-slot="numero-grande">
      <CardContent className="@container flex h-full flex-col gap-2">
        <Link
          to={para}
          aria-label={`${resumoDoWidget(w)} Abrir no Desempenho`}
          className="w-fit text-sm text-muted-foreground outline-none after:absolute after:inset-0 after:rounded-[inherit] hover:text-foreground focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
        >
          {w.titulo}
        </Link>
        <CorpoDoWidget w={w} cx={{ moeda: w.moeda ?? "BRL", somenteLeitura: false, compacto: true }} />
        {definirMeta && (
          <span className="relative z-10 mt-auto w-fit text-xs">
            <Link to={definirMeta} className="font-medium text-link underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              Definir meta
            </Link>
          </span>
        )}
      </CardContent>
    </Card>
  )
}

const nomeDoMes = (inicio: string) => new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(new Date(`${inicio}T00:00:00Z`))

/**
 * A cascata da meta do resultado (PD-137, o "widgetzinho" da reunião): Atual → Meta → o que falta hoje → Tendência →
 * Previsão. A tendência é a mesma projeção da frase do topo, para os dois números baterem. Só no mês corrente e com a
 * meta do resultado; sem ela, diz o que mostra e leva a Metas.
 */
function CascataDaMeta({
  rotulo,
  atual,
  alvo,
  projecao,
  mes,
  doMes,
  metasLidas,
  className,
}: {
  rotulo: string
  atual: number
  alvo?: number
  projecao: number | null
  mes: ReturnType<typeof decorridoDoMes>
  doMes: boolean
  metasLidas: boolean
  className?: string
}) {
  const { setHeader } = useAskContext()
  const titulo = `Meta de ${rotulo.toLowerCase()} de ${nomeDoMes(mes.mes)}`
  if (doMes && !metasLidas)
    return (
      <div className={cn("grid min-w-0", className)}>
        <WidgetPendente titulo={titulo} estado="carregando" altura="h-56" />
      </div>
    )
  if (!doMes || !alvo) {
    const esteMes = periodosReais().find((p) => p.id === "mes")
    return (
      <Card className={cn("min-w-0 gap-3", className)} data-slot="widget" data-tipo="cascata_meta">
        <CardHeader>
          <CardTitle className="font-semibold">{doMes ? titulo : "Meta do mês"}</CardTitle>
          <CardDescription>A cascata mostra o que falta hoje para estar no ritmo, onde o mês fecha no ritmo atual e quanto sobra ou falta no fim.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-3 text-sm">
          {doMes ? (
            <>
              <p className="text-muted-foreground">Sem meta de {rotulo.toLowerCase()} neste mês.</p>
              <Link to={definirMeta(rotulo)} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                Definir meta
              </Link>
            </>
          ) : (
            <>
              <p className="text-muted-foreground">A cascata acompanha o mês corrente.</p>
              {esteMes && (
                <Button variant="outline" size="sm" onClick={() => setHeader({ period: esteMes.rotulo })}>
                  Ver este mês
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>
    )
  }
  const w: WidgetDo<"cascata_meta"> = {
    tipo: "cascata_meta",
    titulo,
    unidade: "int",
    fonte: "Meta Ads",
    periodo: { rotulo: `dia ${mes.dia} de ${mes.diasNoMes}` },
    dados: { atual, meta: alvo, diaDoMes: mes.dia, diasNoMes: mes.diasNoMes, melhor: "maior", ...(projecao !== null ? { tendencia: projecao } : {}) },
  }
  return <WidgetCartao w={w} className={className} />
}

type ItemDoInsight = WidgetDo<"insights">["dados"]["itens"][number]
const cortar = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

/** A métrica de um item antigo da IA (sem `metrica`), pelo texto: o item da conta inteira leva ao Desempenho nela. */
function metricaDoTexto(texto: string): IdDaMetrica | null {
  if (/\bROAS\b/.test(texto)) return "roas"
  if (/\bCTR\b/.test(texto)) return "ctr"
  if (/\bCPM\b/.test(texto)) return "cpm"
  if (/\bCPC\b/.test(texto)) return "cpc"
  if (/\b(CPA|CPL)\b|custo por (conversa|lead|resultado|conversão)/i.test(texto)) return "cpl"
  if (/investimento|gasto|orçamento/i.test(texto)) return "spend"
  if (/convers(ões|as)|\bleads?\b|compras|resultados?/i.test(texto)) return "leads"
  return null
}

/** Para onde um item da IA leva (PD-136): a campanha, se for de uma; senão o Desempenho na métrica de que fala. */
function destinoDaLeitura(i: ItemDeInsight): { link: string; acao: string } {
  if (i.nivel === "campanha" && i.entidadeId) return { link: `/performance/campaigns/${encodeURIComponent(i.entidadeId)}`, acao: "Abrir a campanha" }
  const m = i.metrica ?? metricaDoTexto(i.titulo) ?? metricaDoTexto(i.dado)
  return { link: m ? desempenhoDaMetrica(m) : "/performance", acao: "Ver no Desempenho" }
}

const doAchado = (a: Achado, tom: Tom, vocabulario: Vocabulario, moeda: string): ItemDoInsight => ({
  titulo: cortar(a.titulo, 160),
  texto: cortar(`${a.entidade} · ${dadoDoAchado(a, vocabulario, moeda)}`, 400),
  tom,
  link: `/intelligence/${a.id}`,
  acao: "Abrir o achado",
})

const daLeitura = (i: ItemDeInsight, tom: Tom): ItemDoInsight => ({
  titulo: cortar(i.titulo, 160),
  texto: cortar(i.recomendacao ? `${/[.!?…]$/.test(i.dado) ? i.dado : `${i.dado}.`} ${i.recomendacao}` : i.dado, 400),
  tom,
  ...destinoDaLeitura(i),
})

/**
 * Insights (PD-068 · PD-084 · PD-136): três grupos em colunas, cada um com a cor dele (Precisa de ação em vermelho, Pode
 * melhorar em amarelo, Indo bem em verde) e os itens em cartões que levam a algum lugar (widget `insights`). Precisa de
 * ação são os achados abertos; Pode melhorar, as oportunidades das regras e o que a IA leu no dia; Indo bem, só a IA.
 * Precisa de ação sempre aparece; os outros grupos, só com item.
 */
function Insights({
  acao,
  oportunidades,
  ia,
  vocabulario,
  moeda,
  achados,
}: {
  acao: Achado[]
  oportunidades: Achado[]
  ia: InsightsDaIa | null
  vocabulario: Vocabulario
  moeda: string
  /** A leitura dos achados: enquanto não chega, ou se falha, "Precisa de ação" não diz que nada está fora do esperado. */
  achados: "lidos" | "carregando" | { erro: string; tentar: () => unknown }
}) {
  const melhorar = ia?.itens.filter((i) => i.grupo === "melhorar") ?? []
  const bem = ia?.itens.filter((i) => i.grupo === "bem") ?? []
  const grupos = [
    { id: "acao", nome: "Precisa de ação", tom: "ruim" as const, itens: acao.slice(0, 3).map((a) => doAchado(a, "ruim", vocabulario, moeda)), total: acao.length },
    { id: "melhorar", nome: "Pode melhorar", tom: "atencao" as const, itens: [...oportunidades.slice(0, 2).map((a) => doAchado(a, "atencao", vocabulario, moeda)), ...melhorar.map((i) => daLeitura(i, "atencao"))], total: oportunidades.length + melhorar.length },
    { id: "bem", nome: "Indo bem", tom: "bom" as const, itens: bem.map((i) => daLeitura(i, "bom")), total: bem.length },
  ].filter((g) => g.id === "acao" || g.itens.length > 0)
  const total = grupos.reduce((n, g) => n + g.total, 0)
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="text-base font-semibold">
          <h2>Insights{total > 0 && <span className="tabular-nums"> · {total}</span>}</h2>
        </CardTitle>
        {/* Uma atribuição só (PD-046), e só quando a IA escreveu algo do cartão. */}
        {ia && melhorar.length + bem.length > 0 && <CardAction className="self-center text-xs text-muted-foreground">leitura por IA</CardAction>}
      </CardHeader>
      <CardContent className={cn("grid gap-6", grupos.length === 2 && "lg:grid-cols-2", grupos.length === 3 && "lg:grid-cols-3")}>
        {grupos.map((g) => (
          <section key={g.id} aria-labelledby={`ins-${g.id}`} className="flex min-w-0 flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h3 id={`ins-${g.id}`} className="flex items-center gap-2 text-sm font-semibold">
                <span aria-hidden className={cn("size-2 rounded-full", TOM_FUNDO[g.tom])} />
                {g.nome}
                {g.total > 0 && <span className="font-normal text-muted-foreground tabular-nums">· {g.total}</span>}
              </h3>
              {g.id === "acao" && (
                <Link to="/intelligence" className="text-xs font-medium text-link underline-offset-4 hover:underline">
                  Ver todos os achados
                </Link>
              )}
            </div>
            {g.id === "acao" && achados === "carregando" ? (
              <Skeleton className="h-24 w-full" />
            ) : g.id === "acao" && typeof achados === "object" ? (
              <FalhaDeLeitura oque="os achados" erro={achados.erro} tentar={achados.tentar} />
            ) : g.itens.length === 0 ? (
              <p className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">Nada fora do esperado na Meta Ads.</p>
            ) : (
              <div className="@container">
                <CorpoDoWidget w={{ tipo: "insights", titulo: g.nome, dados: { itens: g.itens, rotulos: false } }} cx={{ moeda, somenteLeitura: false, compacto: true }} />
              </div>
            )}
          </section>
        ))}
      </CardContent>
    </Card>
  )
}
