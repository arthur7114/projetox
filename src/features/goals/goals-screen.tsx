import { Plus } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { useGoals } from "@/app/use-goals"
import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { effectiveTarget, formatGoalDistance, goalProgress, goalStatus, goalStatusLabel, type GoalStatus } from "@/lib/goal-status"
import { cn } from "@/lib/utils"
import { PERIOD_ELAPSED, type Goal, type GoalUnit } from "@/mocks/misc"
import { period } from "@/mocks/seed"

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
  return `${v.toFixed(1).replace(".", ",")}%`
}

type Row = { g: Goal; status: GoalStatus | "nodata"; label: string; progress: number }

function rowOf(g: Goal): Row {
  if (g.current === null) return { g, status: "nodata", label: "sem dado da fonte", progress: 0 }
  const status = goalStatus(g.current, effectiveTarget(g.target, g.cumulative, PERIOD_ELAPSED), g.higherIsBetter)
  // O progresso continua sendo do alvo cheio: o ritmo explica o status, a barra mostra o caminho.
  return { g, status, label: goalStatusLabel(status, g.higherIsBetter, g.cumulative), progress: goalProgress(g.current, g.target, g.higherIsBetter) }
}

function Progress({ r }: { r: Row }) {
  if (r.status === "nodata") return <span className="text-xs text-muted-foreground">—</span>
  return (
    <span className="flex items-center gap-2">
      {/* O trilho leva borda própria: sem ela o 100% não tem referência visível sobre o papel. */}
      <span
        role="progressbar"
        aria-valuenow={r.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${r.g.metric} · ${r.g.scope.label}`}
        className="h-1.5 w-24 overflow-hidden rounded-full border border-brand-slate/50 bg-background"
      >
        <span className={cn("block h-full rounded-full", tone[r.status])} style={{ width: `${Math.min(100, r.progress)}%` }} />
      </span>
      {/* Distância ao alvo, não %: 90% significava coisas opostas em custo e em resultado (critique 2026-09-22). */}
      <span className="text-xs whitespace-nowrap tabular-nums text-muted-foreground">{formatGoalDistance(r.g.current ?? 0, r.g.target, r.g.unit)}</span>
    </span>
  )
}

// Mesma pílula do Início e das faixas de KPI; sem dado da fonte é texto quieto, não status.
function Status({ r }: { r: Row }) {
  if (r.status === "nodata") return <span className="text-xs whitespace-nowrap text-muted-foreground">{r.label}</span>
  return <GoalStatusPill status={r.status} label={r.label} />
}

const GOAL_METRICS = ["Receita", "ROAS", "CPL", "Taxa de conversão", "Orçamento"]

// 07 Goals (screen-contracts.md › 07 · PD-014 · PD-020). Baixa profundidade, mock.
// Todo "Atual" é derivado do mesmo seed que Home, Performance e Commerce consomem.
export function GoalsScreen() {
  const { goals, addGoal, rules, toggleRule, isRuleActive, lastChange, clearLastChange } = useGoals()
  const [params, setParams] = useSearchParams()
  // `?nova=1` (paleta Ctrl/Cmd+K) abre o diálogo já na chegada e limpa a URL.
  const [open, setOpen] = useState(params.get("nova") === "1")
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
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])

  const metricOf = (m: string): { unit: GoalUnit; higherIsBetter: boolean; cumulative: boolean } =>
    m === "ROAS"
      ? { unit: "x", higherIsBetter: true, cumulative: false }
      : m === "Taxa de conversão"
        ? { unit: "pct", higherIsBetter: true, cumulative: false }
        : m === "Receita"
          ? { unit: "brl", higherIsBetter: true, cumulative: true }
          : { unit: "brl", higherIsBetter: false, cumulative: m === "Orçamento" }
  const targetNumber = Number(draft.target.replace(/\./g, "").replace(",", "."))
  const valid = !!draft.metric && !!draft.scope && Number.isFinite(targetNumber) && targetNumber > 0

  const create = () => {
    if (!valid) return
    const m = metricOf(draft.metric)
    addGoal({ metric: draft.metric, scope: { label: draft.scope }, higherIsBetter: m.higherIsBetter, cumulative: m.cumulative, unit: m.unit, target: targetNumber, current: null, period: "Set 2026", source: "—" })
    setDraft({ metric: "", scope: "", target: "" })
    setOpen(false)
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Metas</h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            {goals.length} metas · {counts.ok} no alvo · {counts.risk} em risco · {counts.below} fora
            {counts.nodata > 0 && ` · ${counts.nodata} sem dado`} · {period.label} · dados até {period.dataUntil}
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus data-icon="inline-start" />
          Nova meta
        </Button>
      </header>

      {/* Criar meta e ligar/desligar regra mudam a tela sem mexer no foco: o aviso precisa ser falado. */}
      <p aria-live="polite" className="sr-only">
        {lastChange ?? ""}
      </p>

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
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium">{r.g.metric}</span>
                <Status r={r} />
              </span>
              <span className="text-xs text-muted-foreground">{r.g.scope.label}</span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
                <span className="font-medium">{fmt(r.g.current, r.g.unit)}</span>
                <span className="text-xs text-muted-foreground">
                  meta {fmt(r.g.target, r.g.unit)} · {r.g.cumulative ? `ritmo até ${fmt(r.g.target * PERIOD_ELAPSED, r.g.unit)}` : r.g.higherIsBetter ? "maior é melhor" : "menor é melhor"}
                </span>
              </span>
              <Progress r={r} />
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
                <td className="py-2 text-right font-medium tabular-nums">{fmt(r.g.current, r.g.unit)}</td>
                <td className="hidden py-2 lg:table-cell">
                  <Progress r={r} />
                </td>
                <td className="py-2">
                  <Status r={r} />
                </td>
                <td className="hidden py-2 text-xs text-muted-foreground lg:table-cell">
                  {r.status === "nodata" ? (
                    <Link to="/settings" className="rounded-sm underline decoration-dotted underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {r.g.source} · conectar
                    </Link>
                  ) : (
                    r.g.source
                  )}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova meta</DialogTitle>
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
                {["Empresa", "Meta Ads", "Google Ads", "Loja Norte"].map((s) => (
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
              placeholder={draft.metric === "ROAS" ? "4,5" : draft.metric === "Taxa de conversão" ? "2,5" : "45000"}
            />
            <span />
            <span className="text-xs text-muted-foreground">
              Só o número. A unidade vem da métrica{draft.metric && `: ${fmt(Number.isFinite(targetNumber) ? targetNumber : 0, metricOf(draft.metric).unit)}`}.
            </span>
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="nova-meta" disabled={!valid}>
              Criar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
