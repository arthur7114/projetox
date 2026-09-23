import { Plus } from "lucide-react"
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { effectiveTarget, formatGoalDistance, goalStatus, goalStatusLabel, type GoalStatus } from "@/lib/goal-status"
import { connectHref, gapState, inFirstSync, missingSources, sourcesFromLabel } from "@/lib/sources"
import { cn } from "@/lib/utils"
import { activeCompany } from "@/mocks/companies"
import { PERIOD_ELAPSED, siteScope, type Goal, type GoalUnit } from "@/mocks/misc"
import { kpiNumber, period } from "@/mocks/seed"

const tone: Record<GoalStatus | "nodata", string> = {
  "on-track": "bg-emerald-600",
  "at-risk": "bg-amber-600",
  below: "bg-destructive",
  nodata: "bg-brand-slate",
}

function fmt(v: number | null, unit: GoalUnit) {
  if (v === null) return "—"
  if (unit === "brl") return `R$ ${Math.round(v).toLocaleString("pt-BR")}`
  if (unit === "x") return `${v.toFixed(1).replace(".", ",")}x`
  if (unit === "int") return Math.round(v).toLocaleString("pt-BR")
  return `${v.toFixed(1).replace(".", ",")}%`
}

type Row = { g: Goal; status: GoalStatus | "nodata"; label: string }

function rowOf(g: Goal): Row {
  if (g.current === null) return { g, status: "nodata", label: "sem dado da fonte" }
  const status = goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter)
  return { g, status, label: goalStatusLabel(status, g.higherIsBetter, g.cumulative) }
}

// Régua da meta: o traço é o alvo e a barra é o valor na mesma escala para toda métrica (valor ÷ alvo) — o
// que passa do alvo fica à direita do traço. A barra antiga enchia pelo "progresso" (alvo ÷ valor em custo):
// um orçamento 2,7× acima do previsto aparecia 37% cheio e um abaixo do ritmo, cheio (revisão · 2026-09-23).
// A cor é a do status (que lê o ritmo nas métricas cumulativas).
const TICK = 2 / 3
function Ruler({ r }: { r: Row }) {
  if (r.status === "nodata" || r.g.current === null) return <span className="text-xs text-muted-foreground">—</span>
  const ratio = r.g.target ? r.g.current / r.g.target : 0
  const width = Math.min(1, ratio * TICK)
  return (
    <span className="flex items-center gap-2">
      <span
        role="img"
        aria-label={`${fmt(r.g.current, r.g.unit)} de ${fmt(r.g.target, r.g.unit)}`}
        className="relative h-1.5 w-24 shrink-0 rounded-full bg-muted"
      >
        <span className={cn("absolute inset-y-0 left-0 rounded-full", tone[r.status])} style={{ width: `${width * 100}%` }} />
        <span aria-hidden className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground/70" style={{ left: `calc(${TICK * 100}% - 1px)` }} />
      </span>
      {/* Distância ao alvo, não %: 90% significava coisas opostas em custo e em resultado (critique 2026-09-22). */}
      <span className="text-xs whitespace-nowrap tabular-nums text-muted-foreground">{formatGoalDistance(r.g.current, r.g.target, r.g.unit)}</span>
    </span>
  )
}

// Mesma pílula do Início e das faixas de KPI; sem dado da fonte é texto quieto, não status.
function Status({ r }: { r: Row }) {
  if (r.status === "nodata") return <span className="text-xs whitespace-nowrap text-muted-foreground">{r.label}</span>
  return <GoalStatusPill status={r.status} label={r.label} />
}

/**
 * Métricas que aceitam meta = as do Início (PD-029): "sem meta · definir" no cartão caía aqui com a
 * métrica fora da lista (critique 2026-09-22). `kpi` liga a meta ao cartão; `int` é contagem.
 */
const METRICS: Record<string, { kpi: string; unit: GoalUnit; higherIsBetter: boolean; cumulative: boolean; to: string; source: string }> = {
  Receita: { kpi: "revenue", unit: "brl", higherIsBetter: true, cumulative: true, to: "/commerce", source: "Shopify" },
  ROAS: { kpi: "roas", unit: "x", higherIsBetter: true, cumulative: false, to: "/performance", source: "Meta · Google" },
  CPL: { kpi: "cpl", unit: "brl", higherIsBetter: false, cumulative: false, to: "/performance", source: "Meta · Google" },
  "Taxa de conversão": { kpi: "cvr", unit: "pct", higherIsBetter: true, cumulative: false, to: "/commerce", source: "GA4 · Shopify" },
  Orçamento: { kpi: "spend", unit: "brl", higherIsBetter: false, cumulative: true, to: "/performance", source: "Meta · Google" },
  Pedidos: { kpi: "orders", unit: "int", higherIsBetter: true, cumulative: true, to: "/commerce", source: "Shopify" },
  Leads: { kpi: "leads", unit: "int", higherIsBetter: true, cumulative: true, to: "/performance", source: "Meta · Google" },
  Sessões: { kpi: "sessions", unit: "int", higherIsBetter: true, cumulative: true, to: "/commerce", source: "GA4" },
  "Ticket médio": { kpi: "aov", unit: "brl", higherIsBetter: true, cumulative: false, to: "/commerce", source: "Shopify" },
  "Novos clientes": { kpi: "newCustomers", unit: "pct", higherIsBetter: true, cumulative: false, to: "/commerce", source: "Shopify" },
  CTR: { kpi: "ctr", unit: "pct", higherIsBetter: true, cumulative: false, to: "/performance", source: "Meta · Google" },
  CPM: { kpi: "cpm", unit: "brl", higherIsBetter: false, cumulative: false, to: "/performance", source: "Meta · Google" },
}
// Empresa sem loja (PD-040): meta de receita, ROAS, pedido ou ticket nasceria sem dado para sempre, então
// essas métricas não aparecem; taxa de conversão e sessões são do site (GA4) e levam a Desempenho.
const STORE_ONLY = new Set(["Receita", "ROAS", "Pedidos", "Ticket médio", "Novos clientes"])
const GOAL_METRIC_DEFS: typeof METRICS = activeCompany.hasStore
  ? METRICS
  : Object.fromEntries(Object.entries(METRICS).filter(([k]) => !STORE_ONLY.has(k)).map(([k, v]) => [k, v.to === "/commerce" ? { ...v, to: "/performance", source: v.source.replace(" · Shopify", "") } : v]))
const GOAL_METRICS = Object.keys(GOAL_METRIC_DEFS)
const SCOPES = ["Empresa", "Meta Ads", "Google Ads", siteScope]

// 07 Goals (screen-contracts.md › 07 · PD-014 · PD-020). Baixa profundidade, mock.
// Todo "Atual" é derivado do mesmo seed que Home, Performance e Commerce consomem.
export function GoalsScreen() {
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
  // `?metrica=` (vindo de "sem meta · definir" no Início, PD-029) pré-seleciona a métrica quando ela existe aqui.
  const metricaInicial = GOAL_METRICS.includes(params.get("metrica") ?? "") ? (params.get("metrica") as string) : ""
  const [draft, setDraft] = useState({ metric: metricaInicial, scope: "", target: "" })
  useEffect(() => {
    if (params.get("nova") === "1" || params.get("metrica")) setParams({}, { replace: true })
  }, [params, setParams])

  const rows = goals.map(rowOf)
  const counts = {
    ok: rows.filter((r) => r.status === "on-track").length,
    risk: rows.filter((r) => r.status === "at-risk").length,
    below: rows.filter((r) => r.status === "below").length,
    nodata: rows.filter((r) => r.status === "nodata").length,
  }
  useAskScreenContext("Metas", [`${goals.length} metas · ${counts.below + counts.risk} fora da meta`])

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
  const openDuplicate = (g: Goal, from: HTMLElement | null) => {
    returnFocus.current = from
    setEditing(null)
    setDraft({ metric: g.metric, scope: g.scope.label, target: fmtDraft(g) })
    setOpen(true)
  }
  const openEdit = (g: Goal, from: HTMLElement | null) => {
    returnFocus.current = from
    setEditing(g.id)
    setDraft({ metric: g.metric, scope: g.scope.label, target: fmtDraft(g) })
    setOpen(true)
  }
  // Fechar devolve o foco a quem abriu (botão "Nova meta" ou o "⋯" da linha).
  const close = () => {
    setOpen(false)
    const el = returnFocus.current
    requestAnimationFrame(() => (el && document.contains(el) ? el : novaRef.current)?.focus())
  }

  const metricOf = (m: string) => GOAL_METRIC_DEFS[m] ?? { kpi: undefined, unit: "brl" as GoalUnit, higherIsBetter: true, cumulative: false, to: undefined, source: "—" }
  const targetNumber = Number(draft.target.replace(/\./g, "").replace(",", "."))
  const valid = !!draft.metric && !!draft.scope && Number.isFinite(targetNumber) && targetNumber > 0

  const create = () => {
    if (!valid) return
    const m = metricOf(draft.metric)
    if (editing) {
      const atual = goals.find((g) => g.id === editing)
      // Trocar a métrica invalida o "atual" derivado da fonte; mesma métrica mantém o dado.
      const mesmaMetrica = atual?.metric === draft.metric && atual?.scope.label === draft.scope
      updateGoal(editing, { metric: draft.metric, scope: { label: draft.scope, to: mesmaMetrica ? atual?.scope.to : undefined }, higherIsBetter: m.higherIsBetter, cumulative: m.cumulative, unit: m.unit, target: targetNumber, current: mesmaMetrica ? (atual?.current ?? null) : null, source: mesmaMetrica ? (atual?.source ?? "—") : "—" })
    } else {
      // Meta de empresa nasce com o dado do Início (mesmo agregado): o cartão passa a mostrar status e anel na hora.
      const empresa = draft.scope === "Empresa" || draft.scope === siteScope
      const jaTem = goals.some((g) => g.kpi === m.kpi && g.current !== null)
      addGoal({ metric: draft.metric, kpi: empresa && !jaTem ? m.kpi : undefined, scope: { label: draft.scope, to: m.to }, higherIsBetter: m.higherIsBetter, cumulative: m.cumulative, unit: m.unit, target: targetNumber, current: empresa && m.kpi ? kpiNumber(m.kpi) : null, period: "Set 2026", source: empresa ? m.source : "—" })
    }
    setDraft({ metric: "", scope: "", target: "" })
    close()
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Metas</h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            {goals.length} metas · {counts.ok} no alvo · {counts.risk} em risco · {counts.below} fora
            {counts.nodata > 0 && ` · ${counts.nodata} sem dado`} · {period.label} · dados até {period.dataUntil}
          </p>
        </div>
        <Button ref={novaRef} size="sm" onClick={openCreate}>
          <Plus data-icon="inline-start" />
          Nova meta
        </Button>
        {/* Criar, editar, excluir e ligar/desligar regra mudam a tela sem mexer no foco: o aviso é visível e falado. */}
        <StatusNote message={lastChange} action={undo ? { label: "Desfazer", onClick: undo } : null} focusAfterAction={novaRef} />
      </header>

      <PeriodGap />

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
                  meta {fmt(r.g.target, r.g.unit)} · {r.g.cumulative ? `ritmo até ${fmt(r.g.target * PERIOD_ELAPSED, r.g.unit)}` : r.g.higherIsBetter ? "maior é melhor" : "menor é melhor"}
                </span>
              </span>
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
                  <span className="block text-[11px] text-muted-foreground">
                    {r.g.cumulative ? `ritmo até ${fmt(r.g.target * PERIOD_ELAPSED, r.g.unit)}` : r.g.higherIsBetter ? "maior é melhor" : "menor é melhor"}
                  </span>
                </td>
                <td className="py-2 text-right font-medium tabular-nums whitespace-nowrap">{fmt(r.g.current, r.g.unit)}</td>
                <td className="hidden py-2 lg:table-cell">
                  <Ruler r={r} />
                </td>
                <td className="py-2">
                  <Status r={r} />
                </td>
                <td className="hidden py-2 text-xs text-muted-foreground lg:table-cell">
                  {r.status === "nodata" || foraDoAr(r.g.source).length > 0 ? (
                    // Conectada agora, sem histórico ainda (Q33 A): a meta segue sem dado e não há o que conectar.
                    foraDoAr(r.g.source).length > 0 && foraDoAr(r.g.source).every(inFirstSync) ? (
                      <Link to="/integrations" className="rounded-sm underline decoration-dotted underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        {r.g.source} · primeira sincronização em andamento
                      </Link>
                    ) : (
                      <Link to={connectHref(foraDoAr(r.g.source))} className="rounded-sm underline decoration-dotted underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        {r.g.source} · {r.status === "nodata" ? "conectar" : `${gapState(foraDoAr(r.g.source))} desde ${period.dataUntil} · conectar`}
                      </Link>
                    )
                  ) : (
                    r.g.source
                  )}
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

      <Panel flat title="Regras de detecção" titleId="rules" meta="limite, janela e severidade são do produto (PD-020) · você liga e desliga">
        <ul className="grid grid-cols-1 gap-x-8 divide-y divide-border/70 xl:grid-cols-2">
          {rules.map((r) => {
            const suppressed = r.enabled && !isRuleActive(r.id)
            return (
              <li key={r.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                <Label htmlFor={`rule-${r.id}`} className="flex min-w-0 flex-col gap-0.5 font-normal">
                  <span className="flex items-baseline gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{r.id}</span>
                    <span className="min-w-0">{r.name}</span>
                  </span>
                  {suppressed && (
                    // Suprimida pelo produto ≠ desligada por você: a tela mostrava as duas como o mesmo cinza.
                    <span className="text-xs text-muted-foreground">suprimida por {r.suppressedBy} enquanto o rastreamento estiver insuficiente</span>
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
            <DialogDescription>Metas alimentam Início, Desempenho, Inteligência e Relatórios.</DialogDescription>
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
              <SelectTrigger id="meta-metrica" className="w-full">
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
              placeholder={metricOf(draft.metric).unit === "x" ? "4,5" : metricOf(draft.metric).unit === "pct" ? "2,5" : metricOf(draft.metric).unit === "int" ? "1500" : "45000"}
            />
            <span />
            <span className="text-xs text-muted-foreground">
              Só o número. A unidade vem da métrica{draft.metric && `: ${fmt(Number.isFinite(targetNumber) ? targetNumber : 0, metricOf(draft.metric).unit)}`}.
            </span>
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
