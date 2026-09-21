import { FilePlus2, FileText, Play } from "lucide-react"
import { useState } from "react"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { REPORT_SECTIONS, reportRuns, reports as seed, type Report } from "@/mocks/misc"

// 08 Reports (screen-contracts.md › 08 · PD-007). Baixa profundidade: Setup e View como Dialog.
export function ReportsScreen() {
  const [reports, setReports] = useState<Report[]>(seed)
  const [setup, setSetup] = useState(false)
  const [view, setView] = useState<Report | null>(null)
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState({ name: "Novo relatório", scope: "Empresa · Set 01–30 vs anterior", sections: ["Resumo executivo", "KPIs vs meta", "O que mudou"], schedule: "Toda segunda 08:00", recipients: "" })
  useAskScreenContext("Reports", [`${reports.length} reports ativos`])
  const toggle = (s: string) => setDraft((d) => ({ ...d, sections: d.sections.includes(s) ? d.sections.filter((x) => x !== s) : [...d.sections, s] }))
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex items-baseline justify-between gap-4">
        <div className="flex flex-col gap-1"><h1 className="text-2xl font-semibold tracking-tight">Relatórios</h1><p className="text-sm text-muted-foreground">{reports.length} relatórios · web · PDF · link · e-mail · marca do cliente</p></div>
        <Button size="sm" onClick={() => { setStep(0); setSetup(true) }}><FilePlus2 data-icon="inline-start" />Novo relatório</Button>
      </header>
      <Separator />
      <section className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between border-b pb-2 text-sm"><h2 className="font-medium text-muted-foreground">Agendados · {reports.length}</h2><span className="text-xs text-muted-foreground">nome · agenda · destinatários · última execução · formato</span></div>
      <ul className="divide-y divide-border/70">
        {reports.map((r) => (
          <li key={r.id} className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-6 py-3 text-sm">
            <span className="flex flex-col"><button type="button" onClick={() => setView(r)} className="text-left font-semibold tracking-tight hover:underline">{r.name}</button><span className="text-xs text-muted-foreground">{r.scope} · {r.sections.length} seções</span></span>
            <span className="flex flex-col text-xs text-muted-foreground"><span className="text-foreground">{r.schedule}</span><span>{r.recipients}</span></span>
            <span className="flex flex-col text-xs text-muted-foreground"><span>última execução {r.lastRun}</span><span>{r.format}</span></span>
            <span className="flex items-center gap-1"><Button variant="ghost" size="xs" onClick={() => setView(r)}><Play data-icon="inline-start" />Gerar agora</Button></span>
          </li>
        ))}
      </ul>
      </section>
      <section className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between border-b pb-2 text-sm"><h2 className="font-medium text-muted-foreground">Execuções recentes · {reportRuns.length}</h2><span className="text-xs text-muted-foreground">últimos 30 dias</span></div>
        <ul className="divide-y divide-border/70">
          {reportRuns.map((run) => {
            const r = reports.find((x) => x.id === run.reportId)
            return (
              <li key={run.id} className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-6 py-2.5 text-sm">
                <span className="flex min-w-0 flex-col"><span className="truncate font-medium">{r?.name ?? "Report"}</span><span className="truncate text-xs text-muted-foreground">{run.note}</span></span>
                <span className="text-xs text-muted-foreground tabular-nums">{run.when}</span>
                <span className="text-xs text-muted-foreground">{run.format} · {run.by}</span>
                <Button variant="ghost" size="xs" onClick={() => r && setView(r)}><FileText data-icon="inline-start" />Abrir</Button>
              </li>
            )
          })}
        </ul>
      </section>
      <Dialog open={setup} onOpenChange={setSetup}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Novo relatório · passo {step + 1} de 3</DialogTitle><DialogDescription>{["Escopo", "Seções", "Agenda e destinatários"][step]}</DialogDescription></DialogHeader>
          {step === 0 && <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3 text-sm"><span className="text-muted-foreground">Nome</span><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Nome" /><span className="text-muted-foreground">Escopo</span><Input value={draft.scope} onChange={(e) => setDraft({ ...draft, scope: e.target.value })} aria-label="Escopo" /></div>}
          {step === 1 && <ul className="grid grid-cols-2 gap-1 text-sm">{REPORT_SECTIONS.map((s) => <li key={s}><button type="button" onClick={() => toggle(s)} aria-pressed={draft.sections.includes(s)} className={cn("w-full rounded-md border px-2 py-1.5 text-left", draft.sections.includes(s) ? "border-foreground bg-muted" : "text-muted-foreground")}>{s}</button></li>)}</ul>}
          {step === 2 && <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3 text-sm"><span className="text-muted-foreground">Agenda</span><Input value={draft.schedule} onChange={(e) => setDraft({ ...draft, schedule: e.target.value })} aria-label="Agenda" /><span className="text-muted-foreground">Destinatários</span><Input value={draft.recipients} onChange={(e) => setDraft({ ...draft, recipients: e.target.value })} placeholder="email@empresa.com" aria-label="Destinatários" /></div>}
          <DialogFooter>
            {step > 0 && <Button variant="ghost" onClick={() => setStep(step - 1)}>Voltar</Button>}
            {step < 2 ? <Button onClick={() => setStep(step + 1)}>Avançar</Button> : <Button onClick={() => { setReports((r) => [{ id: `r${r.length + 1}`, name: draft.name, scope: draft.scope, sections: draft.sections, schedule: draft.schedule, recipients: draft.recipients || "—", lastRun: "—", format: "Web · PDF" }, ...r]); setSetup(false) }}>Criar relatório</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!view} onOpenChange={(v) => { if (!v) setView(null) }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{view?.name}</DialogTitle><DialogDescription>{view?.scope} · gerado agora (mock) · {view?.format}</DialogDescription></DialogHeader>
          {view && (
            <div className="flex flex-col gap-4 text-sm" data-slot="report-view">
              <section className="flex flex-col gap-1.5"><h3 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Resumo executivo</h3><EvidenceLine layer="dado" strong>Receita R$ 180.000 (+12%) · ROAS 4,3x · CPL R$ 50 (meta R$ 45)</EvidenceLine><EvidenceLine layer="interpretacao">Receita e ROAS acima da meta; CPL ainda 11% acima, puxado pela Campanha X.</EvidenceLine><EvidenceLine layer="recomendacao">Manter o orçamento de Y; agir no Lookalike 1% da Campanha X; verificar checkout do Produto Z.</EvidenceLine></section>
              <section className="grid grid-cols-3 gap-3">{[["Receita", "R$ 180.000", "+12%"], ["ROAS", "4,3x", "+6%"], ["CPL", "R$ 50", "-4%"]].map(([l, v, d]) => <div key={l} className="flex flex-col"><span className="text-xs text-muted-foreground">{l}</span><span className="text-lg font-semibold tabular-nums tracking-tight">{v}</span><span className="text-xs text-muted-foreground">{d}</span></div>)}</section>
              <section className="flex flex-col gap-1"><h3 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Seções incluídas</h3><p className="text-muted-foreground">{view.sections.join(" · ")}</p></section>
            </div>
          )}
          <DialogFooter><Button variant="ghost" onClick={() => setView(null)}>Fechar</Button><Button variant="outline">Baixar PDF</Button><Button>Enviar por e-mail</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
