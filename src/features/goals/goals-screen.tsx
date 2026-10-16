import { useEffect, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useGoals } from "@/app/use-goals"
import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { Panel } from "@/components/domain/panel"
import { PeriodGap } from "@/components/domain/period-gap"
import { RowActions } from "@/components/domain/row-actions"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { effectiveTarget, formatGoalDistance, formatGoalValue, goalStatus, goalStatusLabel, type GoalStatus } from "@/lib/goal-status"
import { goalTargetLabel, kpiOfMetric } from "@/lib/kpi-goal"
import { formatProjection, goalProjection, roundProjected, type Projection } from "@/lib/projection"
import { connectHref, gapTitle, inFirstSync, missingSources, sourcesFromLabel } from "@/lib/sources"
import { cn } from "@/lib/utils"
import { activeCompany, vocab, empresaReal } from "@/mocks/companies"
import { PERIOD_ELAPSED, siteScope, type Goal, type GoalUnit } from "@/mocks/misc"
import { kpiNumber, kpis, period } from "@/mocks/seed"
import { sugestaoPara, BENCHMARK_KPIS, type Sugestao } from "@/mocks/benchmarks"
import { crmFunnel, MQL_SEED } from "@/mocks/crm"
import { activeCompanyId } from "@/mocks/companies"
import { MetasDaEmpresaReal } from "@/features/goals/metas-empresa-real"

const tone: Record<GoalStatus | "nodata", string> = {
  "on-track": "bg-emerald-600",
  "at-risk": "bg-amber-600",
  below: "bg-destructive",
  nodata: "bg-brand-slate",
}

const fmt = (v: number | null, unit: GoalUnit) => (v === null ? "—" : formatGoalValue(v, unit))

type Row = { g: Goal; status: GoalStatus | "nodata"; label: string; /** Projeção do mês nas cumulativas com dado (Q42 B). */ projection: Projection | null }

function rowOf(g: Goal): Row {
  if (g.current === null) return { g, status: "nodata", label: "sem dado da fonte", projection: null }
  const status = goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter)
  return { g, status, label: goalStatusLabel(status, g.higherIsBetter, g.cumulative), projection: goalProjection(g) }
}

/** "projeção R$ 66.300–68.800": a faixa entre o ritmo do mês e o dos últimos 7 dias, ou o ritmo do mês sem série. */
function Projecao({ r, className }: { r: Row; className?: string }) {
  if (!r.projection) return null
  return (
    <span className={cn("text-muted-foreground", className)}>
      projeção <span className="whitespace-nowrap">{formatProjection(r.projection, r.g.unit)}</span>
    </span>
  )
}

// Régua da meta: o traço é o alvo e a barra é o valor na mesma escala para toda métrica (valor ÷ alvo) — o
// que passa do alvo fica à direita do traço. A barra antiga enchia pelo "progresso" (alvo ÷ valor em custo):
// um orçamento 2,7× acima do previsto aparecia 37% cheio e um abaixo do ritmo, cheio (revisão · 2026-09-23).
// A cor é a do status (que lê o ritmo nas métricas cumulativas).
const TICK = 2 / 3
function Ruler({ r }: { r: Row }) {
  if (r.status === "nodata" || r.g.current === null) return <span className="text-xs text-muted-foreground">—</span>
  // Cumulativa lê a projeção do mês, como o anel do Início (PD-047): "−R$ 3.000" ao lado de "acima do ritmo"
  // dizia que o orçamento sobrava quando o mês vai fechar 47% acima dele.
  const projetado = r.projection ? roundProjected(r.projection.value, r.g.unit) : null
  const valor = projetado ?? r.g.current
  const ratio = r.g.target ? valor / r.g.target : 0
  const width = Math.min(1, ratio * TICK)
  return (
    <span className="flex items-center gap-2">
      <span
        role="img"
        aria-label={`${projetado !== null ? "projeção " : ""}${fmt(valor, r.g.unit)} de ${fmt(r.g.target, r.g.unit)}`}
        className="relative h-1.5 w-24 shrink-0 rounded-full bg-muted"
      >
        <span className={cn("absolute inset-y-0 left-0 rounded-full", tone[r.status])} style={{ width: `${width * 100}%` }} />
        <span aria-hidden className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground/70" style={{ left: `calc(${TICK * 100}% - 1px)` }} />
      </span>
      {/* Distância ao alvo, não %: 90% significava coisas opostas em custo e em resultado (critique 2026-09-22). */}
      <span className="text-xs whitespace-nowrap tabular-nums text-muted-foreground">
        {formatGoalDistance(valor, r.g.target, r.g.unit)}
        {projetado !== null && " na projeção"}
      </span>
    </span>
  )
}

// Mesma pílula do Início e das faixas de KPI; sem dado da fonte é texto quieto, não status.
function Status({ r }: { r: Row }) {
  if (r.status === "nodata") return <span className="text-xs whitespace-nowrap text-muted-foreground">{r.label}</span>
  return <GoalStatusPill status={r.status} label={r.label} />
}

/** Métrica cumulativa: quanto do alvo já devia estar feito no dia do dado (o status lê o ritmo). */
function Esperado({ g }: { g: Goal }) {
  return g.cumulative ? <>esperado hoje: {fmt(g.target * PERIOD_ELAPSED, g.unit)}</> : null
}

/** Rótulo de fonte das metas ("Meta Ads · Google Ads", ou "Meta · Google" de estado antigo) em prosa ("Meta Ads e Google Ads"). */
const fonteLabel = (source: string) =>
  source
    .split(" · ")
    .map((s) => (s === "Meta" ? "Meta Ads" : s === "Google" ? "Google Ads" : s))
    .join(" e ")

const LINK = "rounded-sm underline decoration-dotted underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"

/**
 * Coluna Fonte (PD-030 · PD-043): a fonte ativa é texto; fora do ar leva ao conectar dela; conectada agora e
 * importando o histórico (Q33 A) leva a Integrações, sem nada a conectar. Meta nova sem fonte: "Sem fonte".
 */
function Fonte({ r, faltam }: { r: Row; faltam: ReturnType<typeof missingSources> }) {
  if (faltam.length > 0 && faltam.every(inFirstSync))
    return (
      <Link to="/integrations" className={LINK}>
        {gapTitle(faltam)}
      </Link>
    )
  if (faltam.length > 0)
    return (
      <Link to={connectHref(faltam)} className={LINK}>
        {gapTitle(faltam)} · {faltam.every((c) => inFirstSync(c) || c.status === "Desconectada") ? "Conectar" : "Reconectar"}
      </Link>
    )
  if (r.status === "nodata" && r.g.source === "—")
    return (
      <Link to="/integrations" className={LINK}>
        Sem fonte · Conectar
      </Link>
    )
  return <>{fonteLabel(r.g.source)}</>
}

/**
 * Métricas que aceitam meta = as do Início (PD-029), do mês corrente (Q41 B): "sem meta · definir" no cartão caía
 * aqui com a métrica fora da lista (critique 2026-09-22). `kpi` liga a meta ao cartão; `int` é contagem. O custo e o
 * resultado da mídia levam o nome da empresa (Q35 A): CPA e Conversões na Norte, CPL e Leads na Aurora.
 */
const METRICS: Record<string, { kpi: string; unit: GoalUnit; higherIsBetter: boolean; cumulative: boolean; to: string; source: string }> = {
  Receita: { kpi: "revenue", unit: "brl", higherIsBetter: true, cumulative: true, to: "/commerce", source: "Shopify" },
  ROAS: { kpi: "roas", unit: "x", higherIsBetter: true, cumulative: false, to: "/performance", source: "Meta Ads · Google Ads" },
  [vocab.custo]: { kpi: "cpl", unit: "brl", higherIsBetter: false, cumulative: false, to: "/performance", source: "Meta Ads · Google Ads" },
  "Taxa de conversão": { kpi: "cvr", unit: "pct", higherIsBetter: true, cumulative: false, to: "/commerce", source: "GA4 · Shopify" },
  Orçamento: { kpi: "spend", unit: "brl", higherIsBetter: false, cumulative: true, to: "/performance", source: "Meta Ads · Google Ads" },
  Pedidos: { kpi: "orders", unit: "int", higherIsBetter: true, cumulative: true, to: "/commerce", source: "Shopify" },
  [vocab.resultado]: { kpi: "leads", unit: "int", higherIsBetter: true, cumulative: true, to: "/performance", source: "Meta Ads · Google Ads" },
  Sessões: { kpi: "sessions", unit: "int", higherIsBetter: true, cumulative: true, to: "/commerce", source: "GA4" },
  "Ticket médio": { kpi: "aov", unit: "brl", higherIsBetter: true, cumulative: false, to: "/commerce", source: "Shopify" },
  "% de clientes novos": { kpi: "newCustomers", unit: "pct", higherIsBetter: true, cumulative: false, to: "/commerce", source: "Shopify" },
  CTR: { kpi: "ctr", unit: "pct", higherIsBetter: true, cumulative: false, to: "/performance", source: "Meta Ads · Google Ads" },
  CPM: { kpi: "cpm", unit: "brl", higherIsBetter: false, cumulative: false, to: "/performance", source: "Meta Ads · Google Ads" },
  // MQL e funil do CRM (PD-069 · PD-071): só na empresa que tem critério e CRM; o nome é o do cartão do Início.
  ...(MQL_SEED[activeCompanyId] ? { MQL: { kpi: "mql", unit: "int" as GoalUnit, higherIsBetter: true, cumulative: true, to: "/dashboards/vendas", source: "Formulário do site" } } : {}),
  ...(crmFunnel
    ? Object.fromEntries(
        (
          [
            ["reunioes", "int", true, true],
            ["vendas", "int", true, true],
            ["custoReuniao", "brl", false, false],
            ["custoVenda", "brl", false, false],
            ["taxaLeadVenda", "pct", true, false],
          ] as const
        ).map(([kpi, unit, higherIsBetter, cumulative]) => [kpis.find((k) => k.id === kpi)?.label ?? kpi, { kpi, unit: unit as GoalUnit, higherIsBetter, cumulative, to: "/dashboards/vendas", source: "RD Station CRM" }])
      )
    : {}),
}
// Empresa sem loja (PD-040): meta de receita, ROAS, pedido ou ticket nasceria sem dado para sempre, então
// essas métricas não aparecem; taxa de conversão e sessões são do site (GA4) e levam a Desempenho.
const STORE_ONLY = new Set(["Receita", "ROAS", "Pedidos", "Ticket médio", "% de clientes novos"])
const GOAL_METRIC_DEFS: typeof METRICS = activeCompany.hasStore
  ? METRICS
  : Object.fromEntries(Object.entries(METRICS).filter(([k]) => !STORE_ONLY.has(k)).map(([k, v]) => [k, v.to === "/commerce" ? { ...v, to: "/performance", source: v.source.replace(" · Shopify", "") } : v]))
const GOAL_METRICS = Object.keys(GOAL_METRIC_DEFS)
const SCOPES = ["Empresa", "Meta Ads", "Google Ads", siteScope]

/**
 * Nome da métrica nesta empresa a partir de qualquer nome que chegue: o da lista, o da outra empresa ("CPL" na
 * Norte vira "CPA") ou o rótulo do cartão do Início (`?metrica=Investimento` → "Orçamento", "Sessões do site" →
 * "Sessões"). Sem isso, editar uma meta "CPA" caía nos padrões de uma métrica desconhecida. "" quando não há.
 */
function metricName(m: string): string {
  if (GOAL_METRIC_DEFS[m]) return m
  const kpi = kpiOfMetric(m) ?? kpis.find((k) => k.label === m)?.id
  return GOAL_METRICS.find((x) => GOAL_METRIC_DEFS[x].kpi === kpi) ?? ""
}

// 07 Goals (screen-contracts.md › 07 · PD-014 · PD-020). Baixa profundidade, mock.
// Todo "Atual" é derivado do mesmo seed que Home, Performance e Commerce consomem.
function MetasDeExemplo() {
  const { goals, addGoal, updateGoal, removeGoal, rules, toggleRule, isRuleActive, lastChange, undo, clearLastChange } = useGoals()
  const { connections } = useConnections()
  // Fonte fora do ar (PD-030): o "atual" é o último recebido; a coluna Fonte diz isso e leva a Integrações.
  const foraDoAr = (source: string) => missingSources(connections, sourcesFromLabel(source))
  const [params, setParams] = useSearchParams()
  // `?nova=1` (paleta Ctrl/Cmd+K) abre o diálogo já na chegada e limpa a URL.
  const [open, setOpen] = useState(params.get("nova") === "1")
  // Editar reabre o mesmo diálogo preenchido (DESIGN.md › Row actions); `null` = criar.
  const [editing, setEditing] = useState<string | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const novaRef = useRef<HTMLButtonElement>(null)
  // `?metrica=` (vindo de "Definir meta" no Início, PD-029) pré-seleciona a métrica quando ela existe aqui, com o
  // rótulo do cartão ("Conversões" · "CPA" · "Sessões do site").
  const metricaInicial = metricName(params.get("metrica") ?? "")
  const [draft, setDraft] = useState({ metric: metricaInicial, scope: "", target: "" })
  useEffect(() => {
    if (params.get("nova") === "1" || params.get("metrica")) setParams({}, { replace: true })
  }, [params, setParams])

  const rows = goals.map(rowOf)
  // Resumo = quantas estão no alvo, com o rótulo do produto (goal-status): a tabela diz o status de cada uma,
  // e "em risco/fora" não existia nela (revisão de slop · 2026-09-23).
  const noAlvo = rows.filter((r) => r.status === "on-track").length
  const resumo = goals.length === 0 ? "Nenhuma meta" : noAlvo === 0 ? `Nenhuma de ${goals.length} no alvo` : `${noAlvo} de ${goals.length} no alvo`
  const comProjecao = rows.filter((r) => r.projection)
  // O Perguntar à IA recebe a projeção de cada cumulativa, com a faixa e o método (Q42 B): é estimativa, não dado.
  useAskScreenContext("Metas", [
    resumo,
    ...comProjecao.map((r) => `Projeção de ${r.g.metric} (${r.g.scope.label}): ${formatProjection(r.projection!, r.g.unit)} para ${goalTargetLabel(r.g)}, ${r.label}`),
    ...(comProjecao.length ? ["Projeção pelo ritmo do mês e dos últimos 7 dias, estimativa"] : []),
  ])

  useEffect(() => {
    if (!lastChange) return
    // Com "Desfazer" a nota fica mais tempo: é a única volta da exclusão.
    const t = setTimeout(clearLastChange, undo ? 8000 : 4000)
    return () => clearTimeout(t)
  }, [lastChange, undo, clearLastChange])

  const fmtDraft = (g: Goal) => (g.unit === "x" || g.unit === "pct" ? g.target.toFixed(1).replace(".", ",") : String(g.target))
  const openCreate = () => {
    returnFocus.current = novaRef.current
    setEditing(null)
    setDraft({ metric: "", scope: "", target: "" })
    setOpen(true)
  }
  // Meta com nome de outra empresa ou de estado antigo ("CPL" na Norte) abre com o nome daqui ("CPA").
  const openDuplicate = (g: Goal, from: HTMLElement | null) => {
    returnFocus.current = from
    setEditing(null)
    setDraft({ metric: metricName(g.metric) || g.metric, scope: g.scope.label, target: fmtDraft(g) })
    setOpen(true)
  }
  const openEdit = (g: Goal, from: HTMLElement | null) => {
    returnFocus.current = from
    setEditing(g.id)
    setDraft({ metric: metricName(g.metric) || g.metric, scope: g.scope.label, target: fmtDraft(g) })
    setOpen(true)
  }
  // Fechar devolve o foco a quem abriu (botão "Nova meta" ou o "⋯" da linha).
  const close = () => {
    setOpen(false)
    const el = returnFocus.current
    requestAnimationFrame(() => (el && document.contains(el) ? el : novaRef.current)?.focus())
  }

  const metricOf = (m: string) => GOAL_METRIC_DEFS[metricName(m)] ?? { kpi: undefined, unit: "brl" as GoalUnit, higherIsBetter: true, cumulative: false, to: undefined, source: "—" }
  const targetNumber = Number(draft.target.replace(/\./g, "").replace(",", "."))
  const valid = !!draft.metric && !!draft.scope && Number.isFinite(targetNumber) && targetNumber > 0

  // Métricas de conversão e custo da empresa sem meta de empresa (PD-071): o benchmark é o convite a definir.
  const semMeta = BENCHMARK_KPIS.flatMap((id) => {
    const k = kpis.find((x) => x.id === id)
    const nome = GOAL_METRICS.find((x) => GOAL_METRIC_DEFS[x].kpi === id)
    const s = sugestaoPara(id)
    if (!k || !nome || !s || goals.some((g) => (g.kpi ?? GOAL_METRIC_DEFS[metricName(g.metric)]?.kpi) === id)) return []
    return [{ nome, k, s }]
  })
  const usarSugestao = (nome: string, s: Sugestao) => {
    const m = metricOf(nome)
    addGoal({ metric: nome, kpi: m.kpi, scope: { label: "Empresa", to: m.to }, higherIsBetter: m.higherIsBetter, cumulative: m.cumulative, unit: m.unit, target: s.valor, current: m.kpi ? kpiNumber(m.kpi) : null, period: "set 2026", source: m.source })
  }
  const openFor = (nome: string, from: HTMLElement | null) => {
    returnFocus.current = from
    setEditing(null)
    setDraft({ metric: nome, scope: "Empresa", target: "" })
    setOpen(true)
  }
  const sugestaoDoDraft = draft.metric ? sugestaoPara(metricOf(draft.metric).kpi ?? "") : null

  const create = () => {
    if (!valid) return
    const m = metricOf(draft.metric)
    if (editing) {
      const atual = goals.find((g) => g.id === editing)
      // Trocar a métrica invalida o "atual" derivado da fonte; mesma métrica mantém o dado ("CPL" salvo como "CPA" é a mesma).
      const mesmaMetrica = !!atual && metricName(atual.metric) === draft.metric && atual.scope.label === draft.scope
      updateGoal(editing, { metric: draft.metric, scope: { label: draft.scope, to: mesmaMetrica ? atual?.scope.to : undefined }, higherIsBetter: m.higherIsBetter, cumulative: m.cumulative, unit: m.unit, target: targetNumber, current: mesmaMetrica ? (atual?.current ?? null) : null, source: mesmaMetrica ? (atual?.source ?? "—") : "—" })
    } else {
      // Meta de empresa nasce com o dado do Início (mesmo agregado): o cartão passa a mostrar status e anel na hora.
      const empresa = draft.scope === "Empresa" || draft.scope === siteScope
      const jaTem = goals.some((g) => g.kpi === m.kpi && g.current !== null)
      addGoal({ metric: draft.metric, kpi: empresa && !jaTem ? m.kpi : undefined, scope: { label: draft.scope, to: m.to }, higherIsBetter: m.higherIsBetter, cumulative: m.cumulative, unit: m.unit, target: targetNumber, current: empresa && m.kpi ? kpiNumber(m.kpi) : null, period: "set 2026", source: empresa ? m.source : "—" })
    }
    setDraft({ metric: "", scope: "", target: "" })
    close()
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Metas</h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            {resumo} · dados até {period.dataUntil}
          </p>
        </div>
        <Button ref={novaRef} size="sm" onClick={openCreate}>
          Nova meta
        </Button>
        {/* Criar, editar, excluir e ligar/desligar regra mudam a tela sem mexer no foco: o aviso é visível e falado. */}
        <StatusNote message={lastChange} action={undo ? { label: "Desfazer", onClick: undo } : null} focusAfterAction={novaRef} />
      </header>

      <PeriodGap />

      <div className="flex flex-col gap-3">
      <Card role="region" aria-labelledby="metas" className="gap-0 py-0">
        <CardContent className="px-0">
        <h2 id="metas" className="sr-only">
          Metas
        </h2>
        {/* Abaixo de sm a mesma lista vira blocos: a tabela de 7 colunas escondia todos os números
            atrás de um scroller sem afordância (critique 07 · 2026-09-21). */}
        <ul className="flex flex-col divide-y divide-border/70 sm:hidden">
          {rows.map((r) => (
            <li key={r.g.id} className="flex flex-col gap-1 px-5 py-3">
              <span className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">{r.g.metric}</span>
                <span className="flex items-center gap-1">
                  <Status r={r} />
                  <RowActions subject={`${r.g.metric} · ${r.g.scope.label}`} onEdit={(from) => openEdit(r.g, from)} onDuplicate={(from) => openDuplicate(r.g, from)} onDelete={() => removeGoal(r.g.id)} focusAfterDelete={novaRef} />
                </span>
              </span>
              <span className="text-xs text-muted-foreground">{r.g.scope.label}</span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
                <span className="font-medium">{fmt(r.g.current, r.g.unit)}</span>
                <span className="text-xs text-muted-foreground">
                  meta {fmt(r.g.target, r.g.unit)}
                  {r.g.cumulative && " · "}
                  <Esperado g={r.g} />
                </span>
              </span>
              {/* Linha própria: ao lado de "meta · esperado hoje" seria o terceiro "·" (PD-046). */}
              <Projecao r={r} className="text-xs tabular-nums" />
              <Ruler r={r} />
            </li>
          ))}
        </ul>

        <table className="hidden w-full text-sm sm:table [&_td]:px-3 [&_th]:px-3 [&_td:first-child]:pl-5 [&_th:first-child]:pl-5 [&_td:last-child]:pr-5 [&_th:last-child]:pr-5">
          <caption className="sr-only">Metas por métrica e escopo, com valor atual e status</caption>
          <thead>
            <tr className="border-b bg-muted/40 text-xs text-muted-foreground">
              <th scope="col" className="py-2 text-left font-medium">
                Métrica
              </th>
              <th scope="col" className="hidden py-2 text-left font-medium md:table-cell">
                Escopo
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Alvo
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Atual
              </th>
              <th scope="col" className="hidden py-2 text-left font-medium lg:table-cell">
                Distância ao alvo
              </th>
              <th scope="col" className="py-2 text-left font-medium">
                Status
              </th>
              <th scope="col" className="hidden py-2 text-left font-medium lg:table-cell">
                Fonte
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {rows.map((r) => (
              <tr key={r.g.id}>
                <th scope="row" className="py-2 text-left font-medium">
                  {r.g.scope.to ? (
                    <Link to={r.g.scope.to} className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                      {r.g.metric}
                    </Link>
                  ) : (
                    r.g.metric
                  )}
                </th>
                <td className="hidden py-2 text-muted-foreground md:table-cell">{r.g.scope.label}</td>
                <td className="py-2 text-right tabular-nums whitespace-nowrap">
                  {fmt(r.g.target, r.g.unit)}
                  {/* "maior/menor é melhor" ficou só no diálogo, ao escolher a métrica: repetido em toda linha era ruído. */}
                  {r.g.cumulative && (
                    <span className="block text-[11px] text-muted-foreground">
                      <Esperado g={r.g} />
                    </span>
                  )}
                </td>
                <td className="py-2 text-right font-medium tabular-nums whitespace-nowrap">
                  {fmt(r.g.current, r.g.unit)}
                  {/* Sob o atual, como "esperado hoje" sob o alvo: onde o mês fecha (Q42 B). Quebra antes do número
                      para a coluna não alargar a tabela no `sm`. */}
                  <Projecao r={r} className="block text-[11px] font-normal whitespace-normal" />
                </td>
                <td className="hidden py-2 lg:table-cell">
                  <Ruler r={r} />
                </td>
                <td className="py-2">
                  <Status r={r} />
                </td>
                <td className="hidden py-2 text-xs text-muted-foreground lg:table-cell">
                  <Fonte r={r} faltam={foraDoAr(r.g.source)} />
                </td>
                <td className="py-1 text-right">
                  <RowActions subject={`${r.g.metric} · ${r.g.scope.label}`} onEdit={(from) => openEdit(r.g, from)} onDuplicate={(from) => openDuplicate(r.g, from)} onDelete={() => removeGoal(r.g.id)} focusAfterDelete={novaRef} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </CardContent>
      </Card>
      {/* Uma nota só para o método (Q42 B · PRD § 23): projeção é estimativa, nunca garantia. */}
      {comProjecao.length > 0 && <p className="text-xs text-muted-foreground">Projeção pelo ritmo do mês e dos últimos 7 dias. É uma estimativa.</p>}
      </div>

      {/* Benchmark (Q60 C · PD-071): métrica de conversão ou custo do Início sem meta, com a sugestão e de onde ela vem. */}
      {semMeta.length > 0 && (
        <Panel title={`Sem meta · ${semMeta.length}`} titleId="sem-meta" meta="Defina sua meta ou use o benchmark">
          <ul className="flex flex-col divide-y divide-border/70">
            {semMeta.map(({ nome, k, s }) => (
              <li key={k.id} className="grid grid-cols-1 gap-x-6 gap-y-1 py-3 text-sm first:pt-0 last:pb-0 sm:grid-cols-[10rem_7rem_minmax(0,1fr)_auto] sm:items-center">
                <span className="font-medium">{nome}</span>
                <span className="text-muted-foreground tabular-nums">hoje {k.value}</span>
                <span className="flex min-w-0 flex-col">
                  <span>
                    Sugestão <span className="font-medium tabular-nums">{fmt(s.valor, metricOf(nome).unit)}</span>, {s.nota}
                  </span>
                  {s.segmento && (
                    <span className="text-xs text-muted-foreground">
                      Segmento {s.segmento.nome}: {fmt(s.segmento.faixa[0], metricOf(nome).unit)} a {fmt(s.segmento.faixa[1], metricOf(nome).unit)}, mediana {fmt(s.segmento.mediana, metricOf(nome).unit)}. Estimativa de mercado, base de ago 2026.
                    </span>
                  )}
                </span>
                <span className="flex gap-1.5">
                  <Button size="xs" onClick={() => usarSugestao(nome, s)} aria-label={`Usar ${fmt(s.valor, metricOf(nome).unit)} como meta de ${nome}`}>
                    Usar
                  </Button>
                  <Button size="xs" variant="outline" onClick={(e) => openFor(nome, e.currentTarget)} aria-label={`Definir a meta de ${nome}`}>
                    Definir
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel flat title="Regras de detecção" titleId="rules">
        <ul className="grid grid-cols-1 gap-x-8 divide-y divide-border/70 xl:grid-cols-2">
          {rules.map((r, i) => {
            // Empresa sem loja (PD-040): as regras de e-commerce não têm o que ler. No lugar delas, uma linha
            // só, em vez de seis interruptores ligados que nunca disparam.
            if (!activeCompany.hasStore && r.family === "E-commerce")
              return rules.findIndex((x) => x.family === "E-commerce") === i ? (
                <li key="e-commerce" className="py-2 text-sm text-muted-foreground">
                  Regras de e-commerce valem quando houver loja conectada.
                </li>
              ) : null
            const suppressed = r.enabled && !isRuleActive(r.id)
            return (
              <li key={r.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                {/* O código da regra (G2 · C6) fica no `title`: é o que o histórico do achado cita. */}
                <Label htmlFor={`rule-${r.id}`} title={`Regra ${r.id}`} className="flex min-w-0 flex-col items-start gap-0.5 font-normal">
                  <span className="min-w-0">{r.name}</span>
                  {suppressed && (
                    // Suprimida pelo produto ≠ desligada por você: a tela mostrava as duas como o mesmo cinza.
                    <span className="text-xs text-muted-foreground">Em espera até o rastreamento melhorar</span>
                  )}
                </Label>
                <Switch id={`rule-${r.id}`} checked={r.enabled} onCheckedChange={() => toggleRule(r.id)} />
              </li>
            )
          })}
        </ul>
      </Panel>

      <Dialog open={open} onOpenChange={(v) => { if (!v) close() }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar meta" : "Nova meta"}</DialogTitle>
          </DialogHeader>
          <form
            id="nova-meta"
            className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3 text-sm"
            onSubmit={(e) => {
              e.preventDefault()
              create()
            }}
          >
            <Label htmlFor="meta-metrica" className="text-muted-foreground">
              Métrica
            </Label>
            <Select value={draft.metric} onValueChange={(v) => setDraft({ ...draft, metric: String(v ?? "") })}>
              <SelectTrigger id="meta-metrica" className="w-full" aria-describedby={draft.metric ? "meta-sentido" : undefined}>
                <SelectValue placeholder="Selecionar métrica" />
              </SelectTrigger>
              <SelectContent>
                {GOAL_METRICS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {/* O sentido da métrica aparece aqui, ao escolher, e não em cada linha da tabela. */}
            {draft.metric && (
              <>
                <span />
                <span id="meta-sentido" className="-mt-1.5 text-xs text-muted-foreground">
                  {metricOf(draft.metric).higherIsBetter ? "Maior é melhor." : "Menor é melhor."}
                </span>
              </>
            )}
            <Label htmlFor="meta-escopo" className="text-muted-foreground">
              Escopo
            </Label>
            <Select value={draft.scope} onValueChange={(v) => setDraft({ ...draft, scope: String(v ?? "") })}>
              <SelectTrigger id="meta-escopo" className="w-full">
                <SelectValue placeholder="Selecionar escopo" />
              </SelectTrigger>
              <SelectContent>
                {SCOPES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Label htmlFor="meta-alvo" className="text-muted-foreground">
              Alvo
            </Label>
            <Input
              id="meta-alvo"
              value={draft.target}
              onChange={(e) => setDraft({ ...draft, target: e.target.value })}
              inputMode="decimal"
              aria-describedby="meta-alvo-dica"
              placeholder={metricOf(draft.metric).unit === "x" ? "4,5" : metricOf(draft.metric).unit === "pct" ? "2,5" : metricOf(draft.metric).unit === "int" ? "1500" : "45000"}
            />
            <span />
            <span id="meta-alvo-dica" className="text-xs text-muted-foreground">
              Só o número.{draft.metric && Number.isFinite(targetNumber) && targetNumber > 0 && ` Aparece como ${fmt(targetNumber, metricOf(draft.metric).unit)}.`}
            </span>
            {sugestaoDoDraft && (
              <>
                <span />
                <span className="flex flex-wrap items-baseline gap-x-2 rounded-md bg-muted/60 px-2.5 py-1.5 text-xs">
                  <span>
                    Sugestão <span className="font-medium tabular-nums">{fmt(sugestaoDoDraft.valor, metricOf(draft.metric).unit)}</span>, {sugestaoDoDraft.nota}.
                  </span>
                  <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => setDraft({ ...draft, target: String(sugestaoDoDraft.valor).replace(".", ","), scope: draft.scope || "Empresa" })}>
                    Usar
                  </button>
                </span>
              </>
            )}
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" form="nova-meta" disabled={!valid}>
              {editing ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Na empresa real (fase 3 · PD-083), a versão que lê a Meta Ads de verdade; nos exemplos, a de sempre. */
export function GoalsScreen() {
  return empresaReal ? <MetasDaEmpresaReal empresa={empresaReal} /> : <MetasDeExemplo />
}
