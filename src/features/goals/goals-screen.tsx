import { Plus } from "lucide-react"
import { useState } from "react"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { goalRules, goals as seed, type Goal } from "@/mocks/misc"

const dot = { "on-track": "bg-emerald-600", "at-risk": "bg-amber-500", below: "bg-destructive" } as const
const label = { "on-track": "no alvo", "at-risk": "em risco", below: "abaixo" } as const

// 07 Goals (screen-contracts.md › 07 · PD-020). Baixa profundidade, mock.
export function GoalsScreen() {
  const [goals, setGoals] = useState<Goal[]>(seed)
  const [rules, setRules] = useState(goalRules)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState({ metric: "ROAS", scope: "Company", target: "4,5x" })
  const counts = { ok: goals.filter((g) => g.status === "on-track").length, risk: goals.filter((g) => g.status === "at-risk").length, below: goals.filter((g) => g.status === "below").length }
  useAskScreenContext("Goals", [`${goals.length} metas · ${counts.below + counts.risk} fora do alvo`])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex items-baseline justify-between gap-4">
        <div className="flex flex-col gap-1"><h1 className="text-2xl font-semibold tracking-tight">Goals</h1><p className="text-sm text-muted-foreground tabular-nums">{goals.length} metas · {counts.ok} no alvo · {counts.risk} em risco · {counts.below} abaixo · Set 2026</p></div>
        <Button size="sm" onClick={() => setOpen(true)}><Plus data-icon="inline-start" />Nova meta</Button>
      </header>
      <Separator />
      <div className="overflow-x-auto border-t">
        <Table className="text-sm">
          <TableHeader><TableRow className="hover:bg-transparent">{["Métrica", "Escopo", "Alvo", "Atual", "Progresso", "Status", "Fonte"].map((h, i) => <TableHead key={h} className={cn("h-9 text-xs", i >= 2 && i <= 3 && "text-right")}>{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {goals.map((g) => (
              <TableRow key={g.id}>
                <TableCell className="py-2 font-medium">{g.metric}</TableCell>
                <TableCell className="py-2 text-muted-foreground">{g.scope}</TableCell>
                <TableCell className="py-2 text-right tabular-nums">{g.target}</TableCell>
                <TableCell className="py-2 text-right tabular-nums font-medium">{g.current}</TableCell>
                <TableCell className="py-2"><div className="flex items-center gap-2"><span className="h-1 w-28 overflow-hidden rounded-full bg-muted"><span className={cn("block h-full rounded-full", dot[g.status])} style={{ width: `${Math.min(100, g.progress)}%` }} /></span><span className="text-xs tabular-nums text-muted-foreground">{g.progress}%</span></div></TableCell>
                <TableCell className="py-2"><span className="inline-flex items-center gap-1.5 text-xs"><span aria-hidden className={cn("size-1.5 rounded-full", dot[g.status])} />{label[g.status]}</span></TableCell>
                <TableCell className="py-2 text-xs text-muted-foreground">{g.source}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <section aria-labelledby="rules" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between"><h2 id="rules" className="text-sm font-medium text-muted-foreground">Regras de detecção</h2><span className="text-xs text-muted-foreground">thresholds, janelas e severidade são do produto (PD-020) · valores provisórios</span></div>
        <ul className="grid grid-cols-1 gap-x-8 divide-y divide-border/70 border-t xl:grid-cols-2 xl:[&>li:nth-child(2)]:border-t-0">
          {rules.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-4 py-2 text-sm">
              <span><span className="font-mono text-xs text-muted-foreground">{r.id}</span> <span className="ml-2">{r.label}</span></span>
              <button type="button" role="switch" aria-checked={r.enabled} aria-label={`Regra ${r.id}`} onClick={() => setRules((rs) => rs.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))} className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", r.enabled ? "bg-foreground" : "bg-muted")}><span className={cn("absolute top-0.5 size-4 rounded-full bg-background shadow transition-[left]", r.enabled ? "left-[18px]" : "left-0.5")} /></button>
            </li>
          ))}
        </ul>
      </section>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Nova meta</DialogTitle><DialogDescription>Metas alimentam Home, Explorer, Intelligence e Reports.</DialogDescription></DialogHeader>
          <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3 text-sm">
            <span className="text-muted-foreground">Métrica</span><Input value={draft.metric} onChange={(e) => setDraft({ ...draft, metric: e.target.value })} aria-label="Métrica" />
            <span className="text-muted-foreground">Escopo</span><Input value={draft.scope} onChange={(e) => setDraft({ ...draft, scope: e.target.value })} aria-label="Escopo" />
            <span className="text-muted-foreground">Alvo</span><Input value={draft.target} onChange={(e) => setDraft({ ...draft, target: e.target.value })} aria-label="Alvo" />
          </div>
          <DialogFooter><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={() => { setGoals((g) => [...g, { id: `g${g.length + 1}`, metric: draft.metric, scope: draft.scope, target: draft.target, current: "—", progress: 0, period: "Set 2026", status: "at-risk", source: "—" }]); setOpen(false) }}>Criar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
