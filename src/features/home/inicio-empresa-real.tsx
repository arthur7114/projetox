import { lazy, Suspense, useEffect, useRef } from "react"
import { Link } from "react-router"

import { unidadeDoWidget, type Melhor, type WidgetDo } from "@shared/widgets/esquema"
import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { EstadoVazio } from "@/components/domain/estado-vazio"
import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { Cascata, ItemEmCascata } from "@/components/movimento/cascata"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { ComecePorAqui } from "@/features/home/comece-por-aqui"
import { Destaque } from "@/features/home/destaque"
import { Insights } from "@/features/home/insights"
import { NumeroGrande } from "@/features/home/numero-grande"
import { emOrdem } from "@/features/intelligence/achado-texto"
import { desempenhoDaMetrica } from "@/features/performance/visoes"
import { useAchadosReais, useMetasReais, useMidia, type IdDaMeta } from "@/lib/conta/dados"
import { useInsights } from "@/lib/conta/ia"
import { decorridoDoMes, formatar, metricas, metricasComMeta, somar, valorDe, type DefinicaoDaMetrica, type IdDaMetrica } from "@/lib/conta/metricas"
import { diaCurto, noPeriodo, periodosReais } from "@/lib/conta/periodo"
import { TIPO } from "@/styles/tipo"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// 01 Início (PD-083 · PD-087 · PD-135 a PD-138 · PD-164): um painel só da mídia, sem as abas de visão até haver GA4, loja
// ou CRM. De cima para baixo, numa borda só (a do título):
//
//   Início
//   Conversões: 132 até o dia 21. No ritmo atual, 195 no fim do mês. 2 achados precisam de ação.   (o dado, em ink-2)
//   Meta Ads · Conta · atualizada até 14:05 de hoje
//   ┌ a caixa de conversa, 720 px (a luz passa na borda uma vez) ┐
//   [sugestão] [sugestão] [sugestão]
//   ┌ destaque no oceano (5/12) ──┐ ┌ número ┐ ┌ número ┐
//   │ 132 que rola · área ciano   │ ├ número ┤ ├ número ┤   os quatro entram em cascata
//   └─────────────────────────────┘ └────────┘ └────────┘
//   ┌ cascata da meta (7/12) ─────┐ ┌ Em acompanhamento ┐
//   Insights                                    leitura por IA
//   ┌▓ Precisa de ação ┐ ┌▓ Pode melhorar ┐ ┌▓ Indo bem ┐      cabeçalho tingido do tom, linhas-link
//
// Sem dado da Meta Ads, "Comece por aqui" com o estado real de cada passo. Leitura que falha diz que falhou, com
// "Tentar de novo"; enquanto carrega, o esqueleto tem a geometria da tela. A tela relê os números ao voltar à aba e a
// cada 5 minutos (PD-138), e o número troca rolando do valor que estava.

const ConversaDoInicio = lazy(() => import("@/features/home/conversa-do-inicio").then((m) => ({ default: m.ConversaDoInicio })))

export function InicioDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Início" oque="as fontes da empresa" tentar={recarregar} /> : <EsqueletoDoInicio />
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

/** O esqueleto da caixa de conversa enquanto ela carrega sob demanda: a mesma altura e a mesma borda. */
function EsqueletoDaCaixa() {
  return (
    <div className={cn(COLUNA_DA_CONVERSA, "mx-0 flex flex-col gap-2")}>
      <Skeleton className="h-[106px] rounded-[11.2px]" />
      <div className="flex gap-2">
        {[148, 172, 196].map((w) => (
          <Skeleton key={w} className="h-8 rounded-md" style={{ width: w }} />
        ))}
      </div>
    </div>
  )
}

/** Os números, a cascata e os Insights no esqueleto: a geometria final, para nada pular quando o dado chega. */
function EsqueletoDosNumeros() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Carregando os números da Meta Ads">
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-xl lg:col-span-5 lg:h-auto" />
        <div className="grid grid-cols-2 gap-4 lg:col-span-7">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[168px] rounded-xl" />
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-80 rounded-xl lg:col-span-7" />
        <Skeleton className="h-40 rounded-xl lg:col-span-5" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-28" />
        <div className="grid gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  )
}

/** A linha do resumo enquanto o dado chega: um bloco do esqueleto na altura do texto (dentro do parágrafo). */
function ResumoCarregando() {
  return <span data-slot="skeleton" className="inline-block h-4 w-[28rem] max-w-full rounded-md align-middle" />
}

/** A tela inteira enquanto as fontes da empresa chegam. */
function EsqueletoDoInicio() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <div className="flex flex-col gap-5">
        <CabecalhoDaPagina titulo="Início" resumo={<ResumoCarregando />} />
        <EsqueletoDaCaixa />
      </div>
      <EsqueletoDosNumeros />
    </div>
  )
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
  // Cinco números grandes: o resultado (no destaque) e o custo dele, e as três de mídia do vocabulário (PD-048 · PD-097).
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
        // A meta do mês; na métrica que acumula, lida pelo ritmo (o mesmo de Metas): "✓ no ritmo" e "55% da meta de 242".
        ...(meta !== undefined ? { meta, ...(def.cumulativa ? { ritmo: mes.fracao } : {}) } : {}),
        melhor: melhorDe(def),
        sparkline: (dados?.dias ?? []).map((d) => valorDe(id, d)),
      },
    }
  }
  // "Definir meta" só no mês corrente, depois de as metas chegarem, e em métrica que Metas aceita (PD-054).
  const semMeta = (id: IdDaMetrica) => doMes && !!metas && comMeta.includes(id as IdDaMeta) && alvos[id as IdDaMeta] === undefined

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <section aria-label="Início" className="flex flex-col gap-5">
        {/* O cabeçalho de página da base (direção visual › 3.8): o h1, o resumo que é dado e, embaixo, a fonte. */}
        <div className="flex flex-col gap-1.5">
          <CabecalhoDaPagina titulo="Início" resumo={dados ? (contagem ? `${ritmo} ${contagem}` : ritmo) : !erro && <ResumoCarregando />} />
          <p className="text-xs/4 text-muted-foreground">
            Meta Ads · {conexao.contaNome} · {frescorDaFonte(conexao)}
          </p>
        </div>
        <FaixaDaFonte empresa={empresa} conexao={conexao} />
        <Suspense fallback={<EsqueletoDaCaixa />}>
          <ConversaDoInicio empresa={empresa} />
        </Suspense>
      </section>

      {!dados ? (
        erro ? <FalhaDeLeitura oque="os números da Meta Ads" erro={erro} tentar={recarregar} /> : <EsqueletoDosNumeros />
      ) : (
        <>
          {/* O momento autoral do Início (PD-163): o número do destaque rola enquanto a área ciano desenha, e os quatro
              números entram em cascata, cada um rolando do zero. */}
          <section aria-label="Números do período" className="grid gap-4 lg:grid-cols-12">
            <Cascata>
              <ItemEmCascata i={0} className="flex min-w-0 lg:col-span-5">
                <Destaque
                  className="w-full"
                  w={numeroDe("leads")}
                  dias={(dados.dias ?? []).map((d) => valorDe("leads", d) ?? 0)}
                  mes={doMes ? { dia: mes.dia, diasNoMes: mes.diasNoMes, alvo, projecao, metasLidas: !!metas } : null}
                  para={desempenhoDaMetrica("leads")}
                  definirMeta={definirMeta(res.rotulo)}
                  faixaDoPeriodo={periodo.rotulo}
                />
              </ItemEmCascata>
              <div className="grid min-w-0 grid-cols-2 gap-4 lg:col-span-7">
                {numeros.slice(1).map((id, i) => (
                  <ItemEmCascata key={id} i={i + 1} className="min-w-0">
                    <NumeroGrande w={numeroDe(id)} para={desempenhoDaMetrica(id)} definirMeta={semMeta(id) ? definirMeta(defs[id].rotulo) : null} />
                  </ItemEmCascata>
                ))}
              </div>
            </Cascata>
          </section>

          <div className="grid items-start gap-4 lg:grid-cols-12">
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
              <Panel title="Em acompanhamento" titleId="em-acompanhamento" meta={String(acompanhando.length)} className="lg:col-span-5">
                <ul className="flex flex-col divide-y divide-border/70">
                  {acompanhando.map((a) => (
                    <li key={a.id} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0">
                      <Link to={`/intelligence/${a.id}`} className="w-fit rounded-sm text-sm/5 font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                        {a.titulo}
                      </Link>
                      {a.decisao && <span className="text-[13px]/[18px] text-ink-2">Verificar em {diaCurto(a.decisao.verificarEm)}</span>}
                      {a.decisao?.criterio && <span className="text-xs/4 text-muted-foreground">{a.decisao.criterio}</span>}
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

const nomeDoMes = (inicio: string) => new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(new Date(`${inicio}T00:00:00Z`))

/**
 * A cascata da meta do resultado (PD-137, o "widgetzinho" da reunião): Atual → Meta → o que falta hoje → Tendência →
 * Previsão. A tendência é a mesma projeção da frase do topo, para os dois números baterem. Só no mês corrente e com a
 * meta do resultado; sem ela, o vazio diz o que vai aparecer e leva a Metas.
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
        <WidgetPendente titulo={titulo} estado="carregando" forma="barras" altura="h-56" />
      </div>
    )
  if (!doMes || !alvo) {
    const esteMes = periodosReais().find((p) => p.id === "mes")
    // O vazio da cascata é o estado vazio da base (direção visual › 3.9): as barras em névoa, o que vai aparecer e uma
    // ação, sobre o contorno apagado do gráfico que vai chegar.
    return (
      <Card className={cn("min-w-0 gap-0", className)} data-slot="widget" data-tipo="cascata_meta">
        <CardHeader>
          <CardTitle className={TIPO.tituloDoCartao}>{doMes ? titulo : "Meta do mês"}</CardTitle>
        </CardHeader>
        <CardContent>
          <EstadoVazio
            nivel={3}
            forma="grafico"
            className="min-h-60"
            titulo={doMes ? `Sem meta de ${rotulo.toLowerCase()} neste mês.` : "A cascata acompanha o mês corrente."}
            acao={
              doMes ? (
                <Link to={definirMeta(rotulo)} className={cn(buttonVariants({ variant: "default", size: "sm" }))}>
                  Definir meta
                </Link>
              ) : (
                esteMes && (
                  <Button variant="outline" size="sm" onClick={() => setHeader({ period: esteMes.rotulo })}>
                    Ver este mês
                  </Button>
                )
              )
            }
          >
            Com a meta, a cascata mostra o que falta hoje para estar no ritmo, onde o mês fecha e quanto sobra ou falta no fim.
          </EstadoVazio>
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
