import { Target } from "lucide-react"
import { Area, ComposedChart, Line, ReferenceArea, XAxis, YAxis } from "recharts"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { MetricaCard } from "@/components/domain/metrica-card"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { ComecePorAqui } from "@/features/home/comece-por-aqui"
import { emOrdem } from "@/features/intelligence/achado-texto"
import { AchadoLinha } from "@/features/intelligence/components/achado-linha"
import { desempenhoDaMetrica } from "@/features/performance/visoes"
import { useAchadosReais, useMetasReais, useMidia, type Achado, type IdDaMeta } from "@/lib/conta/dados"
import { useInsights, type InsightsDaIa, type ItemDeInsight } from "@/lib/conta/ia"
import { deltaDe, fechadosDoMes, formatar, lerMeta, metricas, semBaseDaComparacao, somar, valorDe, type IdDaMetrica } from "@/lib/conta/metricas"
import { diaCurto, faixa, noPeriodo } from "@/lib/conta/periodo"
import type { Vocabulario } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// 01 Início (Q79 A · PD-083 · PD-087): um painel só da mídia, sem as abas de visão até haver GA4, loja ou CRM. A frase
// do ritmo, o destaque do resultado (com a meta e a projeção do mês quando o período é o mês; para quem vende, a receita
// atribuída ao lado), quatro cartões que levam ao Desempenho na métrica e os Insights (achados e a leitura da IA). Sem
// dado da Meta Ads, "Comece por aqui" com o estado real de cada passo. Leitura que falha diz que falhou, com "Tentar de
// novo".

const TOM = { good: "text-emerald-300", bad: "text-red-300", neutral: "text-white/80" } as const
const grafico = { real: { label: "Acumulado", color: "var(--brand-aqua)" }, proj: { label: "No ritmo dos dias fechados", color: "var(--brand-aqua)" }, meta: { label: "Meta por dia", color: "var(--brand-aqua)" } } satisfies ChartConfig

export function InicioDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Início" oque="as fontes da empresa" tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
  if (!temDado(conexao)) return <ComecePorAqui empresa={empresa} conexao={conexao} />
  return <Inicio empresa={empresa} conexao={conexao} />
}

const definirMeta = (rotulo: string) => `/goals?nova=1&metrica=${encodeURIComponent(rotulo)}`

function Inicio({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao }) {
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  const { dados, erro, recarregar } = useMidia(empresa.id, periodo.de, periodo.ate, comparar)
  const { dados: metas } = useMetasReais(empresa.id)
  const lidos = useAchadosReais(empresa.id)
  const achados = lidos.dados
  const { dados: insights } = useInsights(empresa.id)
  const defs = metricas(empresa.vocabulario)
  const moeda = conexao.moeda ?? "BRL"
  const comparando = comparar !== "nenhum"
  const doMes = periodo.id === "mes"
  const mes = fechadosDoMes()
  const alvos = Object.fromEntries((metas?.metas ?? []).map((m) => [m.metrica, m.alvo])) as Partial<Record<IdDaMeta, number>>

  const atual = somar(dados?.dias ?? [])
  // Ritmo e projeção do mês: só os dias fechados (até ontem · L-008).
  const atualFechado = somar((dados?.dias ?? []).filter((d) => d.dia < mes.hoje))
  const anterior = comparando ? somar(dados?.diasComparacao ?? []) : null
  const vivos = (achados?.achados ?? []).filter((a) => a.estado !== "resolvido" && a.estado !== "adiado")
  const acao = emOrdem(vivos.filter((a) => a.grupo === "action" && a.estado !== "decidido"))
  const acompanhando = vivos.filter((a) => a.estado === "decidido")
  const oportunidades = emOrdem(vivos.filter((a) => a.grupo === "opportunity" && a.estado !== "decidido"))
  const cartoes: IdDaMetrica[] = empresa.vocabulario === "venda" ? ["cpl", "roas", "spend", "ctr"] : ["cpl", "ctr", "spend", "cpm"]

  const res = defs.leads
  const resultado = valorDe("leads", atual) ?? 0
  const resultadoFechado = valorDe("leads", atualFechado) ?? 0
  const projecao = doMes && mes.fracao > 0 ? resultadoFechado / mes.fracao : null
  const alvo = alvos.leads
  // Até os achados chegarem, a frase não diz que nada precisa de ação.
  const contagem = !achados ? "" : acao.length === 0 ? "Nada precisa de ação." : `${acao.length} ${acao.length === 1 ? "achado precisa" : "achados precisam"} de ação.`
  const ritmo = doMes
    ? `${res.rotulo}: ${formatar("int", resultado)}${alvo ? ` de ${formatar("int", alvo)}` : ""} até o dia ${mes.dia}.${projecao !== null ? ` No ritmo dos dias fechados, ${formatar("int", projecao)} no fim do mês.` : ""}`
    : `${res.rotulo}: ${formatar("int", resultado)} ${noPeriodo(periodo)}.`

  useAskScreenContext("Visão geral", [ritmo, ...cartoes.map((id) => `${defs[id].rotulo} ${formatar(defs[id].unidade, valorDe(id, atual), moeda)}`), ...acao.slice(0, 3).map((a) => `Precisa de ação: ${a.titulo}`)])

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Início</h1>
        {dados ? <p className="text-sm">{contagem ? `${ritmo} ${contagem}` : ritmo}</p> : !erro && <Skeleton className="h-4 w-80" />}
        <p className="text-xs text-muted-foreground">
          Meta Ads · {conexao.contaNome} · {frescorDaFonte(conexao)}
        </p>
      </header>
      <FaixaDaFonte empresa={empresa} conexao={conexao} />

      {!dados ? (
        erro ? <FalhaDeLeitura oque="os números da Meta Ads" erro={erro} tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          <Destaque
            className="lg:col-span-6"
            rotulo={res.rotulo}
            valor={formatar("int", resultado)}
            delta={anterior ? deltaDe(res, resultado, valorDe("leads", anterior)) : null}
            semBase={anterior ? semBaseDaComparacao(res, resultado, valorDe("leads", anterior), rotuloComparacao) : null}
            comparacao={comparando ? rotuloComparacao : null}
            secundarios={(empresa.vocabulario === "venda" ? (["cpl", "receita"] as const) : (["cpl"] as const)).map((id) => ({
              rotulo: id === "receita" ? "receita atribuída" : defs[id].rotulo,
              valor: formatar(defs[id].unidade, valorDe(id, atual), moeda),
              delta: anterior ? deltaDe(defs[id], valorDe(id, atual), valorDe(id, anterior)) : null,
              semBase: anterior ? semBaseDaComparacao(defs[id], valorDe(id, atual), valorDe(id, anterior), rotuloComparacao) : null,
            }))}
            dias={dados.dias.map((d) => ({ dia: d.dia, valor: d.resultado }))}
            mes={doMes ? { ...mes, alvo, projecao, metasLidas: Boolean(metas) } : null}
            faixaDoPeriodo={faixa(periodo.de, periodo.ate)}
          />
          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            {cartoes.map((id) => {
              const def = defs[id]
              const v = valorDe(id, atual)
              const a = alvos[id as IdDaMeta]
              return (
                <MetricaCard
                  key={id}
                  rotulo={def.meta && a ? def.meta : def.rotulo}
                  valor={formatar(def.unidade, v, moeda)}
                  comparacao={comparando ? rotuloComparacao : null}
                  delta={anterior ? deltaDe(def, v, valorDe(id, anterior)) : null}
                  semBase={anterior ? semBaseDaComparacao(def, v, valorDe(id, anterior), rotuloComparacao) : null}
                  meta={doMes && a !== undefined ? lerMeta(def, a, def.cumulativa ? valorDe(id, atualFechado) : v, mes.fracao, moeda) : null}
                  definirMeta={doMes && metas && a === undefined ? definirMeta(def.rotulo) : null}
                  para={desempenhoDaMetrica(id)}
                />
              )
            })}
          </div>

          <Insights
            className={acompanhando.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}
            acao={acao}
            oportunidades={oportunidades}
            ia={insights?.insights ?? null}
            vocabulario={empresa.vocabulario}
            moeda={moeda}
            achados={achados ? "lidos" : lidos.erro ? { erro: lidos.erro, tentar: lidos.recarregar } : "carregando"}
          />
          {acompanhando.length > 0 && (
            <Panel title="Em acompanhamento" titleId="em-acompanhamento" meta={String(acompanhando.length)} className="self-start lg:col-span-5">
              <ul className="flex flex-col divide-y divide-border/70">
                {acompanhando.map((a) => (
                  <li key={a.id} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0 text-sm">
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
      )}
    </div>
  )
}

/** Destaque navy do resultado: número, custo ao lado, a meta pelo ritmo e a série acumulada com a projeção (PD-067). */
function Destaque({
  rotulo,
  valor,
  delta,
  semBase,
  comparacao,
  secundarios,
  dias,
  mes,
  faixaDoPeriodo,
  className,
}: {
  rotulo: string
  valor: string
  delta: ReturnType<typeof deltaDe>
  /** Por que não há Δ ("sem resultado no período anterior"). */
  semBase: string | null
  comparacao: string | null
  /** Ao lado do número: o custo por resultado e, para quem vende, a receita atribuída pela Meta Ads (o ROAS tem cartão). */
  secundarios: { rotulo: string; valor: string; delta: ReturnType<typeof deltaDe>; semBase?: string | null }[]
  dias: { dia: string; valor: number }[]
  /** `metasLidas`: até as metas chegarem, nada de "Definir meta" para quem já tem a meta. */
  mes: { dia: number; fechados: number; diasNoMes: number; fracao: number; alvo?: number; projecao: number | null; metasLidas: boolean } | null
  /** Sem o mês corrente, o rodapé diz que dias o número cobre ("24–30 set"). */
  faixaDoPeriodo: string
  className?: string
}) {
  let soma = 0
  const acumulado = dias.map((d) => ({ dia: d.dia, valor: (soma += d.valor) }))
  const total = soma
  const fim = mes?.projecao ?? null
  const pontos = mes
    ? Array.from({ length: mes.diasNoMes }, (_, i) => ({
        dia: String(i + 1),
        real: i < acumulado.length ? acumulado[i].valor : undefined,
        proj: fim !== null && i >= acumulado.length - 1 ? total + ((fim - total) * (i - (acumulado.length - 1))) / Math.max(1, mes.diasNoMes - acumulado.length) : undefined,
      }))
    : acumulado.map((p) => ({ dia: p.dia, real: p.valor, proj: undefined }))
  // A meta repartida por dia é a linha de referência: o acumulado esperado em cada dia do mês.
  const comMeta = mes?.alvo ? pontos.map((p, i) => ({ ...p, meta: (mes.alvo! * (i + 1)) / mes.diasNoMes })) : pontos
  const teto = Math.max(mes?.alvo ?? 0, fim ?? 0, total) * 1.08 || 1
  const atingido = mes?.alvo ? Math.round((total / mes.alvo) * 100) : null
  const descricao = `${rotulo}: ${valor} no acumulado${atingido !== null && mes?.alvo ? `, ${atingido}% da meta de ${mes.alvo.toLocaleString("pt-BR")}` : ""}${fim !== null ? `; no ritmo dos dias fechados, ${Math.round(fim).toLocaleString("pt-BR")} no fim do mês` : ""}.`

  return (
    <Card className={cn("bg-brand-ocean text-white ring-0 [--card-spacing:--spacing(6)]", className)}>
      <CardContent className="flex h-full flex-col gap-5">
        <span className="flex items-center gap-2 text-sm font-medium text-white/70">
          <Target aria-hidden className="size-4 text-white/70" />
          {rotulo}
        </span>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex flex-col gap-2">
            <span className="font-display text-4xl leading-none font-semibold tabular-nums">{valor}</span>
            {comparacao && delta && (
              <span className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className={cn("font-medium tabular-nums", TOM[delta.tom])}>{delta.texto}</span>
                <span className="text-white/60">{comparacao}</span>
              </span>
            )}
            {comparacao && !delta && semBase && <span className="text-sm text-white/60">{semBase}</span>}
          </div>
          <div className="flex flex-col items-start gap-1.5 text-sm sm:items-end sm:text-right">
            {secundarios.map((s) => (
              <p key={s.rotulo} className="flex flex-col sm:items-end">
                <span className="font-medium tabular-nums">
                  {s.valor} <span className="font-normal text-white/70">{s.rotulo}</span>
                </span>
                {comparacao && s.delta && (
                  <span className="text-xs text-white/60">
                    <span className={cn("tabular-nums", TOM[s.delta.tom])}>{s.delta.texto}</span> {comparacao}
                  </span>
                )}
                {comparacao && !s.delta && s.semBase && <span className="text-xs text-white/60">{s.semBase}</span>}
              </p>
            ))}
          </div>
        </div>
        <div className="mt-auto flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-xs text-white/70">
            {mes ? (
              mes.alvo ? (
                <span>
                  <span className="text-white tabular-nums">{atingido}%</span> da meta de {mes.alvo.toLocaleString("pt-BR")} · <span className="whitespace-nowrap">dia {mes.dia} de {mes.diasNoMes}</span>
                </span>
              ) : !mes.metasLidas ? (
                <span>
                  Dia {mes.dia} de {mes.diasNoMes}
                </span>
              ) : (
                <span>
                  Dia {mes.dia} de {mes.diasNoMes} ·{" "}
                  <Link to={definirMeta(rotulo)} className="font-medium text-white underline underline-offset-4 hover:text-white/80 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none">
                    Definir meta
                  </Link>
                </span>
              )
            ) : (
              <span>{faixaDoPeriodo}</span>
            )}
          </div>
          <p className="sr-only">{descricao}</p>
          <ChartContainer config={grafico} className="h-24 w-full [&_.recharts-surface]:overflow-visible">
            <ComposedChart data={comMeta} margin={{ top: 6, right: 0, left: 0, bottom: 0 }} title={`${rotulo} acumulado${fim !== null ? ", com a projeção do mês" : ""}`} desc={descricao} accessibilityLayer={false}>
              <XAxis dataKey="dia" hide />
              <YAxis hide domain={[0, teto]} />
              {mes && mes.dia > 1 && <ReferenceArea x1={String(mes.dia - 1)} x2={String(mes.dia)} fill="white" fillOpacity={0.1} stroke="none" ifOverflow="visible" />}
              {mes?.alvo && <Line type="linear" dataKey="meta" stroke="rgb(255 255 255 / 0.4)" strokeWidth={1} strokeDasharray="2 4" dot={false} activeDot={false} isAnimationActive={false} />}
              <Area type="monotone" dataKey="real" stroke="var(--brand-aqua)" strokeWidth={2} fill="var(--brand-aqua)" fillOpacity={0.18} dot={false} activeDot={false} isAnimationActive={false} connectNulls={false} />
              <Line type="linear" dataKey="proj" stroke="var(--brand-aqua)" strokeWidth={2} strokeDasharray="3 4" dot={false} activeDot={false} isAnimationActive={false} connectNulls={false} />
            </ComposedChart>
          </ChartContainer>
          {fim !== null && (
            <span className="text-xs text-white/70">
              No ritmo dos dias fechados, <span className="font-medium text-white tabular-nums">{Math.round(fim).toLocaleString("pt-BR")}</span> no fim do mês
            </span>
          )}
          {mes && mes.dia > 1 && <span className="text-xs text-white/60">Hoje e ontem ainda chegando: a Meta Ads atribui com atraso.</span>}
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Insights (PD-068 · PD-084): um cartão, três grupos. Precisa de ação são os achados abertos; Pode melhorar, as
 * oportunidades das regras e o que a IA leu no dia; Indo bem, só a IA. Grupo vazio não aparece.
 */
function Insights({
  acao,
  oportunidades,
  ia,
  vocabulario,
  moeda,
  achados,
  className,
}: {
  acao: Achado[]
  oportunidades: Achado[]
  ia: InsightsDaIa | null
  vocabulario: Vocabulario
  moeda: string
  /** A leitura dos achados: enquanto não chega, ou se falha, "Precisa de ação" não diz que nada está fora do esperado. */
  achados: "lidos" | "carregando" | { erro: string; tentar: () => unknown }
  className?: string
}) {
  const melhorar = ia?.itens.filter((i) => i.grupo === "melhorar") ?? []
  const bem = ia?.itens.filter((i) => i.grupo === "bem") ?? []
  const total = acao.length + oportunidades.length + melhorar.length + bem.length
  const h3 = "pb-1 text-xs font-medium text-muted-foreground"
  return (
    <Card className={className}>
      <CardHeader className="border-b">
        <CardTitle className="text-base font-semibold">
          Insights{total > 0 && <span className="tabular-nums"> · {total}</span>}
        </CardTitle>
        {/* Uma atribuição só (PD-046), e só quando a IA escreveu algo do cartão. */}
        {ia && melhorar.length + bem.length > 0 && <CardAction className="self-center text-xs text-muted-foreground">leitura por IA</CardAction>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <section aria-labelledby="ins-acao">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id="ins-acao" className={h3}>
              Precisa de ação{acao.length > 0 && ` · ${acao.length}`}
            </h3>
            <Link to="/intelligence" className="text-xs font-medium text-link underline-offset-4 hover:underline">
              Ver todos os achados
            </Link>
          </div>
          {achados === "carregando" ? (
            <Skeleton className="h-10 w-full" />
          ) : achados !== "lidos" ? (
            <FalhaDeLeitura oque="os achados" erro={achados.erro} tentar={achados.tentar} />
          ) : acao.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nada fora do esperado na Meta Ads.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border/70">
              {acao.slice(0, 3).map((a) => (
                <AchadoLinha key={a.id} a={a} vocabulario={vocabulario} moeda={moeda} />
              ))}
            </ul>
          )}
        </section>
        {oportunidades.length + melhorar.length > 0 && (
          <section aria-labelledby="ins-melhorar">
            <h3 id="ins-melhorar" className={h3}>
              Pode melhorar · {oportunidades.length + melhorar.length}
            </h3>
            <ul className="flex flex-col divide-y divide-border/70">
              {oportunidades.slice(0, 2).map((a) => (
                <AchadoLinha key={a.id} a={a} vocabulario={vocabulario} moeda={moeda} />
              ))}
              {melhorar.map((i) => (
                <LeituraDoDia key={i.titulo} i={i} />
              ))}
            </ul>
          </section>
        )}
        {bem.length > 0 && (
          <section aria-labelledby="ins-bem">
            <h3 id="ins-bem" className={h3}>
              Indo bem · {bem.length}
            </h3>
            <ul className="flex flex-col divide-y divide-border/70">
              {bem.map((i) => (
                <LeituraDoDia key={i.titulo} i={i} />
              ))}
            </ul>
          </section>
        )}
      </CardContent>
    </Card>
  )
}

/** Um item que a IA escreveu: o título (que leva à campanha, se for de uma), o dado e a recomendação. */
function LeituraDoDia({ i }: { i: ItemDeInsight }) {
  return (
    <li className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
      {i.nivel === "campanha" && i.entidadeId ? (
        <Link to={`/performance/campaigns/${encodeURIComponent(i.entidadeId)}`} className="w-fit text-sm font-medium underline-offset-4 hover:underline">
          {i.titulo}
        </Link>
      ) : (
        <span className="text-sm font-medium">{i.titulo}</span>
      )}
      <EvidenceLine layer="dado" compact>
        {i.dado}
      </EvidenceLine>
      {i.recomendacao && (
        <EvidenceLine layer="recomendacao" compact>
          {i.recomendacao}
        </EvidenceLine>
      )}
    </li>
  )
}
