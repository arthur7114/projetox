import { Plug } from "lucide-react"
import { createElement } from "react"
import { Area, AreaChart, ReferenceLine, XAxis, YAxis } from "recharts"
import { Link } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useGoals } from "@/app/use-goals"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { PeriodGap } from "@/components/domain/period-gap"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { Panel } from "@/components/domain/panel"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { GoalRing } from "@/features/home/components/goal-ring"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { useComparison } from "@/components/shell/use-comparison"
import { VIEWS, type HomeData, type HomeViewId } from "@/features/home/home-data"
import { effectiveTarget, formatGoalDistance, formatGoalValue, goalStatus, goalStatusLabel } from "@/lib/goal-status"
import { fmt } from "@/lib/format"
import { goalTargetLabel } from "@/lib/kpi-goal"
import { formatProjected, goalProjection } from "@/lib/projection"
import { KPI_SOURCES, connectHref, connectLabel, gapDetail, gapTitle, missingSources, sourcesFromItem } from "@/lib/sources"
import { cn } from "@/lib/utils"
import { vocab } from "@/mocks/companies"
import { SEVERITY_LABEL } from "@/mocks/intelligence"
import { PERIOD_ELAPSED } from "@/mocks/misc"
import { period, type Kpi } from "@/mocks/seed"

const tone = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const

// A série `leads` é o resultado da mídia no nome da empresa (Q35 A): conversões na Norte, leads na Aurora.
const chartConfig = { revenue: { label: "Receita", color: "var(--brand-aqua)" }, spend: { label: "Investimento", color: "var(--brand-aqua)" }, leads: { label: vocab.resultado, color: "var(--brand-aqua)" } } satisfies ChartConfig
const heroTone = { good: "text-emerald-300", bad: "text-red-300", neutral: "text-white/80" } as const
/** Número acumulado da série do hero, na unidade da métrica. */
const fmtSerie = (series: HomeData["view"]["hero"]["series"], v: number) => (series === "leads" || series === "orders" ? fmt.int(v) : fmt.brl(v))

/** Onde definir a meta que falta: Metas abre o diálogo já com a métrica quando ela existe lá. */
const definirMeta = (label: string) => `/goals?nova=1&metrica=${encodeURIComponent(label)}`
/** Nome da tela que o cartão abre, para o nome acessível do link ("Receita R$ 180.000: abrir E-commerce").
 *  Pelo caminho sem a busca: CTR e CPM abrem a visão Mídia do Desempenho (`?visao=midia`). */
const DESTINO: Record<string, string> = { "/commerce": "E-commerce", "/performance": "Desempenho" }
const abrir = (to: string) => `abrir ${DESTINO[to.split("?")[0]] ?? "a tela de origem"}`
// Link real dentro de um cartão que é link: o principal se estende por `after:` sobre o cartão e o
// secundário fica acima em `relative z-10` — nunca <a> dentro de <a>.
const STRETCH = "after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-muted"

/**
 * Cartão de métrica com meta: rótulo, número grande, Δ, status + distância ao alvo (métrica de taxa) ou projeção
 * do mês (cumulativa), e o anel à direita com a marca do status no centro. O cartão inteiro é link para a visão
 * de origem.
 */
function MetricCard({ k }: { k: Kpi }) {
  const { goals } = useGoals()
  const { connections } = useConnections()
  const { comparando, label: comparisonLabel } = useComparison()
  const faltam = missingSources(connections, KPI_SOURCES[k.id] ?? [])
  const g = goals.find((x) => x.kpi === k.id && x.current !== null)
  // Mesma conta de Metas: o status vem do alvo no ponto do período (o ritmo, nas cumulativas).
  const status = g && g.current !== null ? goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter) : null
  const rotulo = status && g ? goalStatusLabel(status, g.higherIsBetter, g.cumulative) : null
  // Cumulativa (Q34 B · Q42 B): anel e linha leem a projeção do mês. A distância ao alvo cheio dizia "−R$ 3.000"
  // ao lado de "acima do ritmo"; a projeção diz onde o mês fecha. Métrica de taxa segue com a distância.
  const projecao = g ? goalProjection(g) : null
  const razao = g && g.current !== null && g.target ? (projecao ? projecao.value : g.current) / g.target : null
  const alvo = g ? goalTargetLabel(g) : null
  const leitura = !g || g.current === null ? null : projecao ? `projeção ${formatProjected(projecao.value, g.unit)}` : formatGoalDistance(g.current, g.target, g.unit)
  const nomeAnel =
    g && rotulo && leitura
      ? projecao
        ? `${k.label}: ${rotulo}, ${leitura} para ${g.metric === "Orçamento" ? "o orçamento" : "a meta"} de ${formatGoalValue(g.target, g.unit)}`
        : `${k.label}: ${rotulo}, ${leitura} em relação à ${alvo}`
      : ""
  // Fonte fora do ar (PD-030): o cartão vira chamada para conectar em vez de mostrar o último número como se fosse de hoje.
  if (faltam.length > 0) {
    return (
      <Card size="sm" className="h-full border-dashed border-brand-slate/60 bg-card/60 shadow-none ring-0">
        <CardContent className="flex h-full flex-col gap-2">
          <span className="text-sm text-muted-foreground">{k.label}</span>
          <span className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
            <Plug aria-hidden className="size-4 text-muted-foreground" />
            {gapTitle(faltam)}
          </span>
          <span className="text-xs text-muted-foreground">{gapDetail(faltam, period.dataUntil)}</span>
          <Link to={connectHref(faltam)} className="mt-auto text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {connectLabel(faltam)}
          </Link>
        </CardContent>
      </Card>
    )
  }
  return (
    <div className="group relative h-full">
      <Card size="sm" className="h-full transition-shadow group-hover:shadow-md">
        <CardContent className="@container flex h-full flex-col gap-3">
          <Link to={k.to} className={cn("text-sm text-muted-foreground", STRETCH)} aria-label={`${k.label} ${k.value}: ${abrir(k.to)}`}>
            {k.label}
          </Link>
          <div className="flex items-end justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="font-heading text-[28px] leading-none font-semibold tracking-tight whitespace-nowrap tabular-nums @max-xs:text-2xl @max-[15rem]:text-xl">{k.value}</span>
              {comparando && (
                <span className="flex flex-wrap items-baseline gap-x-2 text-xs">
                  <span className={cn("font-medium tabular-nums", tone[k.deltaTone])}>{k.delta}</span>
                  <span className="text-muted-foreground">{comparisonLabel}</span>
                </span>
              )}
              {status && g && rotulo ? (
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <GoalStatusPill status={status} label={rotulo} />
                  {/* "+R$ 5 · meta R$ 45" ou "projeção R$ 66.300 · orçamento R$ 45.000": dois segmentos, com o alvo da meta
                      viva. Em cartão estreito a linha quebra no "·", nunca entre "R$" e o número. */}
                  <span className="text-muted-foreground tabular-nums">
                    <span className="whitespace-nowrap">{leitura}</span> · <span className="whitespace-nowrap">{alvo}</span>
                  </span>
                </span>
              ) : (
                <span className="text-xs">
                  <Link to={definirMeta(k.label)} className="relative z-10 font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                    Definir meta
                  </Link>
                </span>
              )}
            </div>
            {status && razao !== null && <GoalRing ratio={razao} status={status} className="@max-xs:size-12" label={nomeAnel} />}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * Painel do Início (contrato 01, Decision log 2026-09-21 · "H").
 *
 * Canvas Cloud e cartões brancos elevados, número grande, gráfico dentro do cartão da métrica
 * principal, ícone por métrica e status como pílula com fundo. A hierarquia vem do peso, não da
 * moldura: um cartão navy para Receita (a métrica que importa), quatro cartões de meta com anel,
 * e duas colunas de trabalho abaixo. O canvas tingido vem do shell (`app-shell.tsx`).
 */
export function HomeDashboard({ d, onViewChange }: { d: HomeData; onViewChange: (id: HomeViewId) => void }) {
  const { view } = d
  // A comparação do header passa a valer: "sem comparação" e a comparação sem dado escondem o Δ (PD-033).
  const { comparando, label: comparisonLabel } = useComparison()
  const { goals } = useGoals()
  const { connections } = useConnections()
  const hero = d.kpis.find((k) => k.id === view.hero.kpi)!
  const heroFaltam = missingSources(connections, KPI_SOURCES[hero.id] ?? [])
  // Só as fontes que "O que mudou" lê: a Nuvemshop desconectada abria o bloco com um alerta vermelho
  // sobre uma loja que nenhuma das leituras usa (análise de usabilidade · 2026-09-22).
  const foraDoAr = missingSources(connections, [...new Set(d.changes.flatMap((c) => c.sources))])
  const secundario = view.hero.secondary ? d.kpis.find((k) => k.id === view.hero.secondary) : undefined
  const metas = view.cards.map((id) => d.kpis.find((k) => k.id === id)!)
  const last = d.trend.points[d.trend.points.length - 1]
  const acumulado = last[view.hero.series]
  // A meta do hero é a de Metas (mesma conta do Metric Card): definir uma meta muda o hero na hora.
  const gHero = goals.find((x) => x.kpi === hero.id && x.current !== null)
  const goal = gHero?.target ?? null
  const atingido = goal ? Math.round((acumulado / goal) * 100) : null
  const dia = d.trend.points.length
  // Custo (investimento vs orçamento) inverte o sentido: atingir a meta é ficar abaixo dela.
  const custo = gHero ? !gHero.higherIsBetter : false
  const statusHero = gHero && gHero.current !== null ? goalStatus(gHero.current, effectiveTarget(gHero.target, gHero.cumulative, PERIOD_ELAPSED), gHero.higherIsBetter) : null
  const rotuloHero = statusHero && gHero ? goalStatusLabel(statusHero, gHero.higherIsBetter, gHero.cumulative) : null
  // A linha visível já tem dois segmentos (PD-046): a projeção do mês (Q42 B) fica na descrição do gráfico.
  const projecaoHero = gHero ? goalProjection(gHero) : null
  const descChart = goal
    ? `${view.hero.title}: ${fmtSerie(view.hero.series, acumulado)} no acumulado até ${d.dataUntil}, ${atingido}% ${custo ? "do orçamento" : "da meta"} de ${fmtSerie(view.hero.series, goal)} no dia ${dia} de 30, ${rotuloHero}${projecaoHero && gHero ? `, projeção de ${formatProjected(projecaoHero.value, gHero.unit)} no fim do mês` : ""}.`
    : `${view.hero.title}: ${fmtSerie(view.hero.series, acumulado)} no acumulado até ${d.dataUntil}, dia ${dia} de 30, sem meta definida.`

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">Início</h1>
            <p className="max-w-[64ch] text-sm text-muted-foreground">{d.summary}</p>
          </div>
          <div className="flex max-w-full flex-col items-start gap-2 sm:items-end">
            {/* Visão predefinida (PD-029): troca hero e cartões de meta; a triagem abaixo é a mesma.
                Abaixo de `sm` as quatro abas quebram em duas linhas: rolar escondia a quarta ("Geraç…"). */}
            <ExplorerSubNav label="Visão do Início">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onViewChange(v.id)}
                  aria-pressed={v.id === view.id}
                  className={v.id === view.id ? SUBNAV_ACTIVE : SUBNAV_ITEM}
                >
                  {v.label}
                </button>
              ))}
            </ExplorerSubNav>
            <p className="text-xs text-muted-foreground">
              {period.label} · dados até {d.dataUntil}
            </p>
          </div>
        </header>

        <PeriodGap comparison />

        {/* Ordem no celular (Q34 B): abaixo de `lg` um grid só, com destaque → Precisa de ação → os quatro cartões →
            Em acompanhamento → Oportunidades → O que mudou. As duas faixas e a coluna de trabalho viram `contents`
            para os blocos entrarem nesse grid pela `order`, sem duplicar nada no DOM; em `lg`+ voltam a ser as
            faixas de antes (5/12 · 7/12 e 7/12 · 5/12). O DOM, que o leitor de tela e o Tab seguem, fica na ordem de `lg`. */}
        <div className="grid grid-cols-1 gap-4 lg:flex lg:flex-col lg:gap-6">
        {/* Faixa de estado: a métrica da visão em destaque + quatro metas com anel. */}
        <div className="contents lg:grid lg:grid-cols-12 lg:gap-4">
          {heroFaltam.length > 0 ? (
            // Fonte do hero fora do ar (PD-030): o cartão navy vira a chamada para reconectar, sem número nem gráfico.
            <Card className="order-1 h-full bg-brand-navy text-white ring-0 [--card-spacing:--spacing(6)] lg:order-none lg:col-span-5">
              <CardContent className="flex h-full flex-col gap-5">
                <span className="flex items-center gap-2 text-sm font-medium text-white/70">
                  <span className="inline-flex size-8 items-center justify-center rounded-xl bg-white/10 text-white">
                    {createElement(view.hero.icon, { "aria-hidden": true, className: "size-4" })}
                  </span>
                  {view.hero.title}
                </span>
                <div className="flex flex-col gap-2">
                  <span className="font-heading text-2xl leading-tight font-semibold tracking-tight">{gapTitle(heroFaltam)}</span>
                  <span className="max-w-[36ch] text-sm text-white/70">
                    {heroFaltam.every((c) => c.status === "Sincronizando")
                      ? `Importando o histórico da conta. ${view.hero.title} e a meta aparecem ao fim da sincronização.`
                      : `Os dados param em ${d.dataUntil}. Reconecte para voltar a acompanhar ${view.hero.title.toLowerCase()} e a meta.`}
                  </span>
                </div>
                <Button variant="outline" size="sm" className="mt-auto w-fit border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white" nativeButton={false} render={<Link to={connectHref(heroFaltam)} />}>
                  <Plug data-icon="inline-start" />
                  {connectLabel(heroFaltam)}
                </Button>
              </CardContent>
            </Card>
          ) : (
          <div className="group relative order-1 lg:order-none lg:col-span-5">
            <Card className="h-full bg-brand-navy text-white ring-0 transition-shadow group-hover:shadow-md [--card-spacing:--spacing(6)]">
              <CardContent className="flex h-full flex-col gap-5">
                <div className="flex items-start justify-between gap-3">
                  <Link to={hero.to} className={cn("flex items-center gap-2 text-sm font-medium text-white/70", STRETCH, "focus-visible:after:ring-white")} aria-label={`${view.hero.title} ${hero.value}: ${abrir(hero.to)}`}>
                    <span className="inline-flex size-8 items-center justify-center rounded-xl bg-white/10 text-white">
                      {createElement(view.hero.icon, { "aria-hidden": true, className: "size-4" })}
                    </span>
                    {view.hero.title}
                  </Link>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                  <div className="flex flex-col gap-2">
                    <span className="font-heading text-4xl leading-none font-semibold tracking-tight tabular-nums">{hero.value}</span>
                    {comparando && (
                      <span className="flex flex-wrap items-baseline gap-x-2 text-sm">
                        <span className={cn("font-medium tabular-nums", heroTone[hero.deltaTone])}>{hero.delta}</span>
                        <span className="text-white/60">{comparisonLabel}</span>
                      </span>
                    )}
                  </div>
                  {secundario && (
                    <div className="flex flex-col items-start gap-1 text-left text-sm sm:items-end sm:text-right">
                      <span className="font-medium tabular-nums">
                        {secundario.value} {secundario.label === secundario.label.toUpperCase() ? secundario.label : secundario.label.toLowerCase()}
                      </span>
                      {comparando && (
                        <span className="text-xs text-white/60">
                          <span className={cn("tabular-nums", heroTone[secundario.deltaTone])}>{secundario.delta}</span> {comparisonLabel}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-xs text-white/70">
                    {goal ? (
                      <span>
                        {/* Em custo, "93% atingido" lia como conquista ao lado de "acima do ritmo" em vermelho. */}
                        <span className="text-white tabular-nums">{atingido}%</span> {custo ? "do orçamento" : "da meta"} de {fmtSerie(view.hero.series, goal)} · <span className="whitespace-nowrap">dia {dia} de 30</span>
                      </span>
                    ) : (
                      // O acumulado já é o número grande do cartão: a linha fica com o dia e a ação.
                      <span>
                        Dia {dia} de 30 ·{" "}
                        <Link to={definirMeta(hero.label)} className="relative z-10 font-medium text-white underline underline-offset-4 hover:text-white/80 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none">
                          Definir meta
                        </Link>
                      </span>
                    )}
                    {statusHero && (
                      <span className={cn("font-medium whitespace-nowrap", statusHero === "on-track" ? "text-emerald-300" : statusHero === "at-risk" ? "text-amber-300" : "text-red-300")}>
                        {rotuloHero}
                      </span>
                    )}
                  </div>
                  <p className="sr-only">{descChart}</p>
                  <ChartContainer config={chartConfig} className="h-24 w-full [&_.recharts-surface]:overflow-visible">
                    {/* Gráfico estático dentro de um cartão-link: sem `role="application"` nem tabIndex; a descrição vai no sr-only acima. */}
                    <AreaChart data={d.trend.points} margin={{ top: 6, right: 0, left: 0, bottom: 0 }} title={`${view.hero.title} no acumulado do mês`} desc={descChart} accessibilityLayer={false}>
                      <defs>
                        <linearGradient id="hero-fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--brand-aqua)" stopOpacity={0.45} />
                          <stop offset="100%" stopColor="var(--brand-aqua)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="day" hide />
                      <YAxis hide domain={[0, Math.max(goal ?? 0, acumulado) * 1.08]} />
                      {goal && <ReferenceLine y={goal} stroke="rgb(255 255 255 / 0.35)" strokeDasharray="2 4" />}
                      <Area type="monotone" dataKey={view.hero.series} stroke="var(--brand-aqua)" strokeWidth={2} fill="url(#hero-fill)" dot={false} activeDot={false} isAnimationActive={false} />
                    </AreaChart>
                  </ChartContainer>
                </div>
              </CardContent>
            </Card>
          </div>
          )}

          <div className="order-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:order-none lg:col-span-7">
            {metas.map((k) => (
              <MetricCard key={k.id} k={k} />
            ))}
          </div>
        </div>

        {/* Trabalho: ação + oportunidades à esquerda, o que a IA leu à direita. A contagem é a mesma nos
            três blocos: "· N" no título, e bloco sem item não mostra zero. */}
        <div className="contents lg:grid lg:grid-cols-12 lg:gap-4">
          <div className="contents lg:col-span-7 lg:flex lg:flex-col lg:gap-4">
            <Card className="order-2 lg:order-none">
              <CardHeader className="border-b">
                <CardTitle className="text-base font-semibold">
                  Precisa de ação
                  {d.attention.total > 0 && <span className="tabular-nums"> · {d.attention.total}</span>}
                </CardTitle>
                <CardAction>
                  <Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/intelligence" />}>
                    Ver todos
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent className="@container">
                {d.attention.items.length === 0 && <p className="text-sm text-muted-foreground">Tudo dentro do esperado.</p>}
                <ul className="-mx-2 flex flex-col divide-y divide-border/70">
                  {d.attention.items.map((i) => {
                    const fora = missingSources(connections, sourcesFromItem(i.source))
                    return (
                      <li key={i.id}>
                        <Link
                          to={i.to}
                          className="group grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl px-2 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                        >
                          <SeverityMark severity={i.severity} className="h-5" />
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                              <span className="text-sm font-semibold tracking-tight">{i.title}</span>
                              {/* A marca já dá o nome acessível ("severidade alta"): o texto é só para quem vê. */}
                              <span aria-hidden className={cn("text-xs", i.severity === "high" ? "text-destructive" : i.severity === "medium" ? "text-amber-700" : "text-muted-foreground")}>
                                {SEVERITY_LABEL[i.severity]}
                              </span>
                            </span>
                            {/* Fonte e idade ficam no achado: aqui, onde e o dado que abriu a fila. */}
                            <span className="truncate text-xs text-muted-foreground">
                              {i.entity} · {i.evidence}
                            </span>
                            {/* Fonte fora do ar (PD-030): o achado não é de hoje. */}
                            {fora.length > 0 && (
                              <span className="text-xs text-destructive">
                                {gapTitle(fora)}, sem dado novo desde {d.dataUntil}
                              </span>
                            )}
                          </span>
                          <span className="text-xs font-medium text-primary group-hover:underline">Investigar</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>

            {d.decided.length > 0 && (
              // Decisão registrada continua visível (PD-031): sai da contagem de ação, não da Home.
              <Panel flat title={`Em acompanhamento · ${d.decided.length}`} titleId="acompanhamento" className="order-4 lg:order-none">
                <ul className="-mx-2 flex flex-col divide-y divide-border/70">
                  {d.decided.map((i) => (
                    <li key={i.id}>
                      <Link to={i.to} className="group flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-xl px-2 py-2.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-sm font-semibold tracking-tight">{i.title}</span>
                          <span className="text-xs text-muted-foreground">{i.entity}</span>
                          {/* O critério já traz "· hoje R$ 58": numa linha própria, a entidade não vira o terceiro "·". */}
                          <span className="text-xs text-muted-foreground">{i.criterion ?? "Decisão registrada"}</span>
                        </span>
                        <span className="text-xs font-medium text-primary group-hover:underline">{i.followUp ? `Verificar em ${i.followUp}` : "Verificar"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}

            {/* Sem oportunidade aberta o bloco some (PD-040 · PD-046): na empresa sem loja as regras de
                oportunidade (ROAS ≥ meta · produto) não se aplicam, e um título com zero não diz nada. */}
            {d.opportunities.length > 0 && (
              <Panel flat title={`Oportunidades · ${d.opportunities.length}`} titleId="oport" className="order-5 lg:order-none" contentClassName="@container">
                <ul className="-mx-2 grid grid-cols-1 gap-1 @xl:grid-cols-2">
                  {d.opportunities.map((o) => (
                    <li key={o.id}>
                      <Link to={o.to} className="group flex h-full flex-col gap-0.5 rounded-xl px-2 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                        <span className="text-sm font-semibold tracking-tight">{o.title}</span>
                        <span className="text-xs text-muted-foreground">{o.evidence}</span>
                        <span className="mt-1 text-xs font-medium text-primary group-hover:underline">{o.actionLabel}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>

          <Card className="order-6 lg:order-none lg:col-span-5">
            <CardHeader className="border-b">
              <CardTitle className="text-base font-semibold">O que mudou</CardTitle>
              {/* Uma atribuição só (PD-046): interpretação e hipótese já dizem o que é leitura. */}
              <CardAction className="self-center text-xs text-muted-foreground">leitura por IA</CardAction>
            </CardHeader>
            <CardContent>
              {/* Com uma fonte fora do ar, a leitura da IA é sobre dado velho: dizer isso uma vez no
                  topo do bloco vale mais que repetir em cada linha (PD-030). */}
              {foraDoAr.length > 0 && (
                <p className="pb-2 text-xs text-destructive">
                  {gapTitle(foraDoAr)}. Dados até {d.dataUntil}.
                </p>
              )}
              <ol className="flex flex-col divide-y divide-border/70">
                {d.changes.map((c) => (
                  <li key={c.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
                    <EvidenceLine layer="dado" strong compact>
                      {c.dado}
                    </EvidenceLine>
                    {c.interpretacao && (
                      <EvidenceLine layer="interpretacao" compact>
                        {c.interpretacao}
                      </EvidenceLine>
                    )}
                    {c.hipotese && (
                      <EvidenceLine layer="hipotese" compact>
                        {c.hipotese}
                      </EvidenceLine>
                    )}
                    {c.recomendacao && (
                      <EvidenceLine layer="recomendacao" compact>
                        {c.recomendacao}
                      </EvidenceLine>
                    )}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
        </div>
    </div>
  )
}
