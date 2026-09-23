import { FilePlus2, FileText } from "lucide-react"
import { Fragment, useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"

import { useReports } from "@/app/use-reports"
import { useTriage } from "@/app/use-triage"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { Panel } from "@/components/domain/panel"
import { PeriodGap } from "@/components/domain/period-gap"
import { RowActions } from "@/components/domain/row-actions"
import { ScheduledList, ScheduledRow } from "@/components/domain/scheduled-row"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { buildReport } from "@/features/reports/report-body"
import { parseReportEntity } from "@/lib/report-link"
import { cn } from "@/lib/utils"
import { findProduct } from "@/mocks/commerce"
import { REPORT_SCOPES, REPORT_SECTIONS, type Report, type ReportEntity, type ReportRun } from "@/mocks/misc"
import { findCampaign } from "@/mocks/performance"
import { period } from "@/mocks/seed"

const SCHEDULES = ["Toda segunda 08:00", "Toda sexta 18:00", "Dia 1 · 09:00", "Diária 07:00"]
const SCOPES = REPORT_SCOPES
// Próxima execução pela agenda, com hoje em 21 set (segunda), 07:45: a mesma conta de `proximaDe` em Rotinas.
// Uma tabela por id deixava o relatório novo com "próxima —" e não mudava a data ao editar a agenda.
const PROXIMA: Record<string, string> = { "Toda segunda 08:00": "21 set · 08:00", "Toda sexta 18:00": "25 set · 18:00", "Dia 1 · 09:00": "1 out · 09:00", "Diária 07:00": "22 set · 07:00" }

/** Data e hora sem cadeia de "·": "21 set · 08:00" → "21 set, 08:00"; "Toda segunda 08:00" → "Toda segunda, 08:00". */
const quando = (s: string) => s.replace(/ · | (?=\d{1,2}:\d{2}$)/, ", ")
/** Dia da execução ("21 set · agora" → "21 set"). */
const dia = (s: string) => s.split(" · ")[0]
/** Escopo sem a cadeia de "·" ("Empresa · 1–30 set vs anterior" → "Empresa, 1–30 set"). */
const escopo = (s: string) => s.replace(/ vs anterior$/, "").replace(" · ", ", ")
/** ["a", "b", "c"] → "a, b e c". */
const lista = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`)
/** Formato da entrega em prosa, sem PDF nem link: o produto não gera nenhum dos dois. */
const formato = (f: string) => {
  const s = lista(f.split(" · ").filter((x) => x !== "PDF" && x !== "link"))
  return s && s[0].toUpperCase() + s.slice(1)
}
const por = (by: string) => (by === "agenda" ? "pela agenda" : `por ${by.replace(/^manual · /, "")}`)

/** Nome da entidade de origem ("Prospecção | Coleção Primavera (campanha)"). */
const entityLabel = (e?: ReportEntity) => (e?.kind === "campaign" ? `${findCampaign(e.id)?.name ?? e.id} (campanha)` : e?.kind === "product" ? `${findProduct(e.id)?.name ?? e.id} (produto)` : null)

/** Destinatários separados por vírgula; a linha quebra entre endereços, nunca no meio de um. */
function Destinatarios({ value }: { value: string }) {
  const emails = value.split(/[\s,;·]+/).filter(Boolean)
  return (
    <>
      {emails.map((e, i) => (
        <Fragment key={`${e}-${i}`}>
          {i > 0 && ", "}
          <span className="inline-block max-w-full truncate align-bottom">{e}</span>
        </Fragment>
      ))}
    </>
  )
}

/** Rótulo visível também no modo bloco: em 390px as colunas viravam texto sobre texto. */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col text-xs text-muted-foreground">
      <span className="sm:hidden">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </span>
  )
}

// 08 Relatórios (screen-contracts.md › 08 · PD-007 · PD-016 · PD-023).
// Lista + criação em 3 passos; a visualização é derivada do escopo e das seções do relatório.
export function ReportsScreen() {
  const { reports, runs, addReport, updateReport, removeReport, runNow, togglePaused, isPaused, lastChange, undo, clearLastChange } = useReports()
  const [params, setParams] = useSearchParams()
  // `?novo=1` (paleta Ctrl/Cmd+K) abre o passo 1 já na chegada; a URL é limpa em seguida.
  const [setup, setSetup] = useState(params.get("novo") === "1")
  // Editar e Duplicar reabrem os 3 passos preenchidos (DESIGN.md › Row actions); `editing` = id em edição.
  const [editing, setEditing] = useState<string | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const novoRef = useRef<HTMLButtonElement>(null)
  const [view, setView] = useState<{ report: Report; run?: ReportRun } | null>(null)
  const [step, setStep] = useState(0)
  const empty: { name: string; scope: string; sections: string[]; schedule: string; recipients: string; entity?: ReportEntity } = { name: "", scope: SCOPES[0], sections: ["Resumo executivo", "Indicadores vs meta", "O que mudou"], schedule: SCHEDULES[0], recipients: "" }
  // Vindo de uma campanha, produto, achado ou execução de agente: nome, escopo e seções chegam na URL
  // (`reportLink`), então o passo 1 abre com o contexto em vez da lista vazia.
  const daOrigem = () => {
    const nome = params.get("nome")
    if (!nome) return empty
    const escopoUrl = params.get("escopo")
    const secoes = params.get("secoes")?.split(",").filter((x) => REPORT_SECTIONS.includes(x)) ?? []
    return { ...empty, name: nome, scope: SCOPES.includes(escopoUrl ?? "") ? (escopoUrl as string) : empty.scope, sections: secoes.length ? secoes : empty.sections, entity: parseReportEntity(params.get("entidade")) }
  }
  const [draft, setDraft] = useState(daOrigem)
  useAskScreenContext("Relatórios", [`${reports.length} relatórios agendados`, `${runs.length} execuções nos últimos 30 dias`])
  // O relatório cita a fila viva e as decisões registradas (Precisa de ação · Próximas ações).
  const { allItems, statusOf, decisionOf } = useTriage()

  useEffect(() => {
    if (!lastChange) return
    // Com "Desfazer" a nota fica mais tempo: é a única volta da exclusão.
    const t = setTimeout(clearLastChange, undo ? 8000 : 4000)
    return () => clearTimeout(t)
  }, [lastChange, undo, clearLastChange])

  const toggle = (s: string) => setDraft((d) => ({ ...d, sections: d.sections.includes(s) ? d.sections.filter((x) => x !== s) : [...d.sections, s] }))
  const stepValid = step === 0 ? draft.name.trim().length > 0 : step === 1 ? draft.sections.length > 0 : /\S+@\S+\.\S+/.test(draft.recipients)
  const openSetup = () => {
    returnFocus.current = novoRef.current
    setEditing(null)
    setDraft(empty)
    setStep(0)
    setSetup(true)
  }
  const openWith = (r: Report, id: string | null, from: HTMLElement | null) => {
    returnFocus.current = from
    setEditing(id)
    setDraft({ name: id ? r.name : `${r.name} (cópia)`, scope: r.scope, sections: r.sections, schedule: r.schedule, recipients: r.recipients, entity: r.entity })
    setStep(0)
    setSetup(true)
  }
  // Fechar devolve o foco a quem abriu (botão "Novo relatório" ou o "⋯" da linha).
  const closeSetup = () => {
    setSetup(false)
    const el = returnFocus.current
    requestAnimationFrame(() => (el && document.contains(el) ? el : novoRef.current)?.focus())
  }
  useEffect(() => {
    if (params.get("novo") === "1" || params.get("nome")) setParams({}, { replace: true })
  }, [params, setParams])
  const submit = () => {
    if (!stepValid) return
    if (step < 2) return setStep(step + 1)
    if (editing) updateReport(editing, { name: draft.name.trim(), scope: draft.scope, sections: draft.sections, schedule: draft.schedule, recipients: draft.recipients, entity: draft.entity })
    // Entrega no aplicativo e para os destinatários do passo 3; PDF não existe no produto.
    else addReport({ name: draft.name.trim(), scope: draft.scope, sections: draft.sections, schedule: draft.schedule, recipients: draft.recipients, format: "No aplicativo · e-mail", entity: draft.entity })
    closeSetup()
  }

  // Execução pedida pela URL (`?execucao=`, vinda do sino · PD-037) tem precedência sobre a aberta à mão.
  const execucao = params.get("execucao")
  const runDaUrl = execucao ? runs.find((x) => x.id === execucao) : undefined
  const reportDaUrl = runDaUrl ? reports.find((x) => x.id === runDaUrl.reportId) : undefined
  const shown = runDaUrl && reportDaUrl ? { report: reportDaUrl, run: runDaUrl } : view
  const closeView = () => {
    setView(null)
    if (execucao)
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          p.delete("execucao")
          return p
        },
        { replace: true }
      )
  }
  const blocks = shown ? buildReport(shown.report, { items: allItems, statusOf, decisionOf }) : []

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Relatórios</h1>
          {/* As contagens ficam nos painéis, uma vez cada. */}
          <p className="text-sm text-muted-foreground">Dados até {period.dataUntil}</p>
        </div>
        <Button ref={novoRef} size="sm" onClick={openSetup}>
          <FilePlus2 data-icon="inline-start" />
          Novo relatório
        </Button>
        <StatusNote message={lastChange} action={undo ? { label: "Desfazer", onClick: undo } : null} focusAfterAction={novoRef} />
      </header>

      <PeriodGap />

      <Panel title={reports.length ? `Agendados · ${reports.length}` : "Agendados"} titleId="agendados">
        {reports.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum relatório agendado.</p>
        ) : (
          // Mesmo item agendado de Programação (`ScheduledRow`): nome e agenda, última e próxima, interruptor, ação.
          <ScheduledList label="Relatórios agendados">
            {reports.map((r) => {
              const paused = isPaused(r.id)
              return (
                <ScheduledRow
                  key={r.id}
                  id={`agenda-${r.id}`}
                  subject={r.name}
                  title={
                    <button
                      type="button"
                      onClick={() => setView({ report: r })}
                      className="-mx-1 min-h-6 rounded-sm px-1 text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {r.name}
                    </button>
                  }
                  description={`${entityLabel(r.entity) ?? escopo(r.scope)} · ${r.sections.length} ${r.sections.length === 1 ? "seção" : "seções"}`}
                  schedule={
                    <>
                      {quando(r.schedule)} · <Destinatarios value={r.recipients} />
                    </>
                  }
                  last={r.lastRun}
                  next={paused ? <span className="text-muted-foreground">—</span> : quando(PROXIMA[r.schedule] ?? "—")}
                  active={!paused}
                  onActiveChange={() => togglePaused(r.id)}
                  activeLabel="Agenda ativa"
                  action={{ label: "Gerar agora", onClick: () => runNow(r.id) }}
                  menu={<RowActions subject={r.name} onEdit={(from) => openWith(r, r.id, from)} onDuplicate={(from) => openWith(r, null, from)} onDelete={() => removeReport(r.id)} focusAfterDelete={novoRef} />}
                />
              )
            })}
          </ScheduledList>
        )}
      </Panel>

      <Panel flat title={`Execuções recentes · ${runs.length}`} titleId="execucoes" meta="últimos 30 dias">
        <ul className="divide-y divide-border/70">
          {runs.map((run) => {
            const r = reports.find((x) => x.id === run.reportId)
            const entrega = formato(run.format)
            return (
              <li key={run.id} className="grid grid-cols-1 gap-1 py-2.5 text-sm first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_4.5rem] sm:items-center sm:gap-6">
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{r?.name ?? "Relatório excluído"}</span>
                  <span className="text-xs text-muted-foreground">{run.note}</span>
                </span>
                <Field label="Quando">
                  <span className="tabular-nums">{quando(run.when)}</span>
                </Field>
                <Field label="Formato">
                  {entrega && <span className="block">{entrega}</span>}
                  <span className="block">{por(run.by)}</span>
                </Field>
                {r && (
                  <Button variant="ghost" size="xs" className="justify-self-start sm:justify-self-end" onClick={() => setView({ report: r, run })} aria-label={`Abrir ${r.name}, execução de ${quando(run.when)}`}>
                    <FileText data-icon="inline-start" />
                    Abrir
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </Panel>

      <Dialog open={setup} onOpenChange={(v) => { if (!v) closeSetup() }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Editar relatório" : "Novo relatório"} · passo {step + 1} de 3
            </DialogTitle>
            <DialogDescription aria-live="polite">{["Escopo", "Seções", "Agenda e destinatários"][step]}</DialogDescription>
          </DialogHeader>
          <form
            id="novo-relatorio"
            className="flex flex-col gap-3 text-sm"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            {step === 0 && (
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3">
                <Label htmlFor="rel-nome" className="text-muted-foreground">
                  Nome
                </Label>
                <Input id="rel-nome" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ex.: Executivo semanal" autoFocus />
                {draft.entity && (
                  <>
                    <span className="text-muted-foreground">Sobre</span>
                    <span className="flex flex-wrap items-center gap-x-2 text-sm">
                      {entityLabel(draft.entity)}
                      <button type="button" className="text-xs text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground" onClick={() => setDraft({ ...draft, entity: undefined })}>
                        Usar a empresa toda
                      </button>
                    </span>
                  </>
                )}
                <Label htmlFor="rel-escopo" className="text-muted-foreground">
                  Escopo
                </Label>
                <Select value={draft.scope} onValueChange={(v) => setDraft({ ...draft, scope: String(v ?? "") })}>
                  <SelectTrigger id="rel-escopo" className="w-full">
                    <SelectValue>{(v: string) => escopo(v)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {SCOPES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {escopo(s)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {step === 1 && (
              <fieldset className="flex flex-col gap-1.5">
                <legend className="pb-1.5 text-xs text-muted-foreground">Seções incluídas · {draft.sections.length} escolhidas</legend>
                <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {REPORT_SECTIONS.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        onClick={() => toggle(s)}
                        aria-pressed={draft.sections.includes(s)}
                        className={cn(
                          "w-full rounded-md border px-2 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          // Borda do estado desligado precisa ser perceptível: a hairline padrão dá 1,23:1.
                          draft.sections.includes(s) ? "border-foreground bg-muted font-medium" : "border-brand-slate/60 text-muted-foreground"
                        )}
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )}
            {step === 2 && (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3">
                  <Label htmlFor="rel-agenda" className="text-muted-foreground">
                    Agenda
                  </Label>
                  <Select value={draft.schedule} onValueChange={(v) => setDraft({ ...draft, schedule: String(v ?? "") })}>
                    <SelectTrigger id="rel-agenda" className="w-full">
                      <SelectValue>{(v: string) => quando(v)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {SCHEDULES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {quando(s)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Label htmlFor="rel-dest" className="text-muted-foreground">
                    Destinatários
                  </Label>
                  <Input id="rel-dest" type="email" multiple value={draft.recipients} onChange={(e) => setDraft({ ...draft, recipients: e.target.value })} placeholder="email@empresa.com" />
                </div>
                {/* O passo 3 pedia agenda sem mostrar o que foi escolhido nos passos 1 e 2. */}
                <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{draft.name || "Sem nome"}</span>, {entityLabel(draft.entity) ?? escopo(draft.scope)}. Seções: {lista(draft.sections) || "nenhuma"}.
                </p>
              </div>
            )}
          </form>
          <DialogFooter>
            {step > 0 && (
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                Voltar
              </Button>
            )}
            <Button type="submit" form="novo-relatorio" disabled={!stepValid}>
              {step < 2 ? "Avançar" : editing ? "Salvar" : "Criar relatório"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!shown} onOpenChange={(v) => { if (!v) closeView() }}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{shown?.report.name}</DialogTitle>
            <DialogDescription>
              {shown?.run ? `Execução de ${dia(shown.run.when)}` : `Prévia com dados até ${period.dataUntil}`} · {entityLabel(shown?.report.entity) ?? escopo(shown?.report.scope ?? "")}
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto text-sm" data-slot="report-view">
            {shown?.run && <p className="text-xs text-muted-foreground">{shown.run.note}</p>}
            {blocks.map((b) => (
              <section key={b.title} className="flex flex-col gap-1.5">
                <h3 className="font-heading text-sm font-semibold tracking-tight">{b.title}</h3>
                {b.kind === "evidencia" && (
                  <>
                    <EvidenceLine layer="dado" strong>
                      {b.dado}
                    </EvidenceLine>
                    <EvidenceLine layer="interpretacao">{b.interpretacao}</EvidenceLine>
                    {b.recomendacao && <EvidenceLine layer="recomendacao">{b.recomendacao}</EvidenceLine>}
                  </>
                )}
                {b.kind === "kpis" && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {b.kpis.map((k) => (
                      <div key={k.label} className="flex flex-col">
                        <span className="text-xs text-muted-foreground">{k.label}</span>
                        <span className="font-heading text-lg font-semibold tracking-tight tabular-nums">{k.value}</span>
                        <span className="text-xs text-muted-foreground">{k.note}</span>
                      </div>
                    ))}
                  </div>
                )}
                {b.kind === "lista" && (
                  <ul className="flex flex-col gap-1 text-foreground/85">
                    {b.items.map((i) => (
                      <li key={i} className="flex gap-2">
                        <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />
                        {i}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={closeView}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
