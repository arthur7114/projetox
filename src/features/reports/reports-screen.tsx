import { FilePlus2, FileText } from "lucide-react"
import { Fragment, useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"

import { useGoals } from "@/app/use-goals"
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
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ReportChart } from "@/features/reports/components/report-chart"
import { SavedList, SavedRow } from "@/features/reports/components/saved-row"
import { buildReport } from "@/features/reports/report-body"
import { parseReportEntity } from "@/lib/report-link"
import { cn } from "@/lib/utils"
import { findProduct } from "@/mocks/commerce"
import { REPORT_MANUAL, REPORT_MODELS, REPORT_SCOPES, REPORT_SECTIONS, isManualReport, type Report, type ReportEntity, type ReportRun } from "@/mocks/misc"
import { findCampaign } from "@/mocks/performance"
import { period } from "@/mocks/seed"

/** Agendas do passo 3. A opção sem agenda (`REPORT_MANUAL`) vem depois, separada: não é um horário. */
const AGENDAS = ["Toda segunda 08:00", "Toda sexta 18:00", "Dia 1 · 09:00", "Diária 07:00"]
const SCOPES = REPORT_SCOPES
// Próxima execução pela agenda, com hoje em 21 set (segunda), 07:45: a mesma conta de `proximaDe` em Rotinas.
// Uma tabela por id deixava o relatório novo com "próxima —" e não mudava a data ao editar a agenda.
const PROXIMA: Record<string, string> = { "Toda segunda 08:00": "21 set · 08:00", "Toda sexta 18:00": "25 set · 18:00", "Dia 1 · 09:00": "1 out · 09:00", "Diária 07:00": "22 set · 07:00" }
/** Seções de quem chega com contexto sem seções válidas na URL. */
const SECOES_PADRAO = ["Resumo executivo", "Indicadores vs meta", "O que mudou"]
/** "Em branco" no passo 1 (Q39 A): nome vazio, escopo da empresa e nenhuma seção escolhida. */
const BRANCO = { id: "branco", name: "Em branco", detail: "Você escolhe o escopo e as seções", scope: SCOPES[0], sections: [] as string[] }
const MODELOS = [...REPORT_MODELS, BRANCO]

type Draft = { name: string; scope: string; sections: string[]; schedule: string; recipients: string; entity?: ReportEntity }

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
const EMAIL = /\S+@\S+\.\S+/

/**
 * Entrega que acompanha os destinatários (Q39 A): sem agenda eles são opcionais, e sem ninguém para receber o
 * relatório fica só no aplicativo. Ganhou destinatário, passa a ir também por e-mail.
 */
function entregaDe(atual: string | undefined, recipients: string): string {
  const email = EMAIL.test(recipients)
  if (!atual) return email ? "No aplicativo · e-mail" : "No aplicativo"
  if (email === /e-mail/i.test(atual)) return atual
  return email ? `${atual} · e-mail` : atual.split(" · ").filter((p) => !/e-mail/i.test(p)).join(" · ") || "No aplicativo"
}

/** Nome da entidade de origem ("Prospecção | Coleção Primavera (campanha)"). */
const entityLabel = (e?: ReportEntity) => (e?.kind === "campaign" ? `${findCampaign(e.id)?.name ?? e.id} (campanha)` : e?.kind === "product" ? `${findProduct(e.id)?.name ?? e.id} (produto)` : null)
/** O que o relatório cobre: "Empresa, 1–30 set · 5 seções". */
const cobre = (r: Pick<Report, "entity" | "scope" | "sections">) => `${entityLabel(r.entity) ?? escopo(r.scope)} · ${r.sections.length} ${r.sections.length === 1 ? "seção" : "seções"}`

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

/** Botão com o nome do relatório: abre a visualização. */
function NomeQueAbre({ name, onOpen }: { name: string; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="-mx-1 min-h-6 rounded-sm px-1 text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
      {name}
    </button>
  )
}

// 08 Relatórios (screen-contracts.md › 08 · PD-007 · PD-016 · PD-023 · Q39 A).
// Agendados e salvos (sem agenda) + criação em 3 passos a partir de um modelo; a visualização é derivada do
// escopo e das seções do relatório.
export function ReportsScreen() {
  const { reports, runs, addReport, updateReport, removeReport, runNow, togglePaused, isPaused, lastChange, undo, clearLastChange } = useReports()
  const [params, setParams] = useSearchParams()
  // `?novo=1` (paleta Ctrl/Cmd+K) abre o passo 1 já na chegada; a URL é limpa em seguida.
  const [setup, setSetup] = useState(params.get("novo") === "1")
  // Editar e Duplicar reabrem os 3 passos preenchidos (DESIGN.md › Row actions); `editing` = id em edição.
  const [editing, setEditing] = useState<string | null>(null)
  const [duplicando, setDuplicando] = useState(false)
  // Os modelos só aparecem para o relatório novo sem contexto: vindo de uma campanha, produto, achado ou
  // execução de agente, o nome, o escopo e as seções já chegaram na URL (`reportLink`).
  const [comModelos, setComModelos] = useState(() => !params.get("nome"))
  const [modelo, setModelo] = useState(BRANCO.id)
  const returnFocus = useRef<HTMLElement | null>(null)
  const novoRef = useRef<HTMLButtonElement>(null)
  const [view, setView] = useState<{ report: Report; run?: ReportRun } | null>(null)
  const [step, setStep] = useState(0)
  const empty: Draft = { name: "", scope: SCOPES[0], sections: BRANCO.sections, schedule: AGENDAS[0], recipients: "" }
  // Vindo de uma campanha, produto, achado ou execução de agente: nome, escopo e seções chegam na URL
  // (`reportLink`), então o passo 1 abre com o contexto em vez da lista vazia.
  const daOrigem = (): Draft => {
    const nome = params.get("nome")
    if (!nome) return empty
    const escopoUrl = params.get("escopo")
    const secoes = params.get("secoes")?.split(",").filter((x) => REPORT_SECTIONS.includes(x)) ?? []
    return { ...empty, name: nome, scope: SCOPES.includes(escopoUrl ?? "") ? (escopoUrl as string) : empty.scope, sections: secoes.length ? secoes : SECOES_PADRAO, entity: parseReportEntity(params.get("entidade")) }
  }
  const [draft, setDraft] = useState(daOrigem)
  const agendados = reports.filter((r) => !isManualReport(r))
  const salvos = reports.filter(isManualReport)
  const contagem = (n: number, um: string, varios: string) => (n ? [`${n} ${n === 1 ? um : varios}`] : [])
  useAskScreenContext("Relatórios", [...contagem(agendados.length, "relatório agendado", "relatórios agendados"), ...contagem(salvos.length, "relatório salvo", "relatórios salvos"), ...contagem(runs.length, "execução nos últimos 30 dias", "execuções nos últimos 30 dias")])
  // O relatório cita a fila viva, as decisões registradas e as metas de agora (Precisa de ação · Próximas ações).
  const { allItems, statusOf, decisionOf } = useTriage()
  const { goals } = useGoals()

  useEffect(() => {
    if (!lastChange) return
    // Com "Desfazer" a nota fica mais tempo: é a única volta da exclusão.
    const t = setTimeout(clearLastChange, undo ? 8000 : 4000)
    return () => clearTimeout(t)
  }, [lastChange, undo, clearLastChange])

  const manual = draft.schedule === REPORT_MANUAL
  const toggle = (s: string) => setDraft((d) => ({ ...d, sections: d.sections.includes(s) ? d.sections.filter((x) => x !== s) : [...d.sections, s] }))
  // Sem agenda, os destinatários são opcionais: o e-mail só é conferido quando há algo escrito (Q39 A).
  const destinatariosOk = manual && !draft.recipients.trim() ? true : EMAIL.test(draft.recipients)
  const stepValid = step === 0 ? draft.name.trim().length > 0 : step === 1 ? draft.sections.length > 0 : destinatariosOk
  const passos = [comModelos ? "Modelo e escopo" : "Escopo", "Seções", manual ? "Agenda e, se quiser, destinatários" : "Agenda e destinatários"]
  const openSetup = () => {
    returnFocus.current = novoRef.current
    setEditing(null)
    setDuplicando(false)
    setComModelos(true)
    setModelo(BRANCO.id)
    setDraft(empty)
    setStep(0)
    setSetup(true)
  }
  const openWith = (r: Report, id: string | null, from: HTMLElement | null) => {
    returnFocus.current = from
    setEditing(id)
    setDuplicando(!id)
    setComModelos(false)
    setDraft({ name: id ? r.name : `${r.name} (cópia)`, scope: r.scope, sections: r.sections, schedule: r.schedule, recipients: r.recipients, entity: r.entity })
    setStep(0)
    setSetup(true)
  }
  // O modelo preenche nome, escopo e seções (Q39 A). O nome só troca enquanto a pessoa não escreveu outro.
  const escolherModelo = (id: string) => {
    const m = MODELOS.find((x) => x.id === id)
    if (!m) return
    setModelo(m.id)
    setDraft((d) => {
      const intocado = !d.name.trim() || REPORT_MODELS.some((x) => x.name === d.name)
      return { ...d, name: intocado ? (m.id === BRANCO.id ? "" : m.name) : d.name, scope: m.scope, sections: m.sections }
    })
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
    const dados = { name: draft.name.trim(), scope: draft.scope, sections: draft.sections, schedule: draft.schedule, recipients: draft.recipients.trim(), entity: draft.entity }
    if (editing) {
      const antes = reports.find((x) => x.id === editing)
      // A entrega só muda quando os destinatários mudam: editar o nome não mexe no formato do seed.
      updateReport(editing, { ...dados, format: antes && antes.recipients.trim() === dados.recipients ? antes.format : entregaDe(antes?.format, dados.recipients) })
    }
    // Entrega no aplicativo e para os destinatários do passo 3, quando há; PDF não existe no produto.
    else addReport({ ...dados, format: entregaDe(undefined, dados.recipients) })
    closeSetup()
  }
  // "Gerar agora" num salvo gera e já abre o que foi gerado: sem agenda, é o único jeito de ver a execução nova.
  const gerarSalvo = (r: Report) => {
    const run = runNow(r.id)
    if (run) setView({ report: { ...r, lastRun: dia(run.when) }, run })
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
  const blocks = shown ? buildReport(shown.report, { items: allItems, statusOf, decisionOf, goals }) : []
  const titulo = editing ? "Editar relatório" : duplicando ? "Duplicar relatório" : "Novo relatório"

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

      {/* Seção vazia não aparece (zero não aparece); sem relatório nenhum, o convite a criar o primeiro. */}
      {reports.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-start gap-2 text-sm">
            <span className="font-medium">Nenhum relatório ainda.</span>
            <span className="text-muted-foreground">Ex.: executivo semanal, reunião de resultados.</span>
            <Button variant="outline" size="sm" onClick={openSetup}>
              <FilePlus2 data-icon="inline-start" />
              Criar o primeiro
            </Button>
          </CardContent>
        </Card>
      )}

      {agendados.length > 0 && (
        <Panel title={`Agendados · ${agendados.length}`} titleId="agendados">
          {/* Mesmo item agendado de Programação (`ScheduledRow`): nome e agenda, última e próxima, interruptor, ação. */}
          <ScheduledList label="Relatórios agendados">
            {agendados.map((r) => {
              const paused = isPaused(r.id)
              return (
                <ScheduledRow
                  key={r.id}
                  id={`agenda-${r.id}`}
                  subject={r.name}
                  title={<NomeQueAbre name={r.name} onOpen={() => setView({ report: r })} />}
                  description={cobre(r)}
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
        </Panel>
      )}

      {/* Salvos = sem agenda (Q39 A · PRD § 18 "gerar relatórios básicos manualmente"): geram quando a pessoa pede. */}
      {salvos.length > 0 && (
        <Panel title={`Salvos · ${salvos.length}`} titleId="salvos">
          <SavedList label="Relatórios salvos">
            {salvos.map((r) => (
              <SavedRow
                key={r.id}
                subject={r.name}
                title={<NomeQueAbre name={r.name} onOpen={() => setView({ report: r })} />}
                description={cobre(r)}
                generated={r.lastRun && r.lastRun !== "—" ? `gerado em ${r.lastRun}` : "ainda não gerado"}
                action={{ label: "Gerar agora", onClick: () => gerarSalvo(r) }}
                menu={<RowActions subject={r.name} onEdit={(from) => openWith(r, r.id, from)} onDuplicate={(from) => openWith(r, null, from)} onDelete={() => removeReport(r.id)} focusAfterDelete={novoRef} />}
              />
            ))}
          </SavedList>
        </Panel>
      )}

      {runs.length > 0 && (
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
      )}

      <Dialog open={setup} onOpenChange={(v) => { if (!v) closeSetup() }}>
        {/* Com os modelos o passo 1 fica alto: em tela baixa o diálogo rola em vez de cortar o rodapé. */}
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {titulo} · passo {step + 1} de 3
            </DialogTitle>
            <DialogDescription aria-live="polite">{passos[step]}</DialogDescription>
          </DialogHeader>
          {/* `noValidate`: a checagem é a do passo (o e-mail, só quando obrigatório ou preenchido). A do navegador
              barrava os destinatários do seed separados por "·" e não dizia nada. */}
          <form
            id="novo-relatorio"
            noValidate
            className="flex flex-col gap-3 text-sm"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            {step === 0 && (
              <div className="flex flex-col gap-4">
                {/* Começar de um modelo (Q39 A · PRD § 2.2): preenche nome, escopo e seções, e tudo segue editável. */}
                {comModelos && (
                  <div className="flex flex-col gap-1.5">
                    <span id="rel-modelo" className="text-xs text-muted-foreground">
                      Começar de
                    </span>
                    <RadioGroup value={modelo} onValueChange={(v) => escolherModelo(String(v))} aria-labelledby="rel-modelo" className="gap-0 divide-y divide-border/70 rounded-xl border">
                      {MODELOS.map((m) => {
                        const id = `rel-modelo-${m.id}`
                        return (
                          <div key={m.id} className="flex items-start gap-3 px-3 py-2">
                            <RadioGroupItem value={m.id} id={id} aria-describedby={`${id}-nota`} className="mt-0.5" />
                            <span className="flex min-w-0 flex-col">
                              <Label htmlFor={id} className="leading-snug">
                                {m.name}
                              </Label>
                              <span id={`${id}-nota`} className="text-xs text-muted-foreground">
                                {m.detail}
                              </span>
                            </span>
                          </div>
                        )
                      })}
                    </RadioGroup>
                  </div>
                )}
                <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3">
                  <Label htmlFor="rel-nome" className="text-muted-foreground">
                    Nome
                  </Label>
                  <Input id="rel-nome" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ex.: Executivo semanal" autoFocus={!comModelos} />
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
              </div>
            )}
            {step === 1 && (
              <fieldset className="flex flex-col gap-1.5">
                {/* Contagem só com seção escolhida (zero não aparece). */}
                <legend className="pb-1.5 text-xs text-muted-foreground">
                  Seções incluídas{draft.sections.length > 0 && ` · ${draft.sections.length} ${draft.sections.length === 1 ? "escolhida" : "escolhidas"}`}
                </legend>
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
                      <SelectValue>{(v: string) => (v === REPORT_MANUAL ? "Sem agenda" : quando(v))}</SelectValue>
                    </SelectTrigger>
                    {/* A opção sem agenda é mais longa que o campo no celular: a lista cresce até caber, abaixo do
                        campo e centrada nele (sobreposta ao campo, passaria da borda da tela). */}
                    <SelectContent className="min-w-max" alignItemWithTrigger={false}>
                      {AGENDAS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {quando(s)}
                        </SelectItem>
                      ))}
                      <SelectSeparator />
                      <SelectItem value={REPORT_MANUAL}>Sem agenda (gerar quando quiser)</SelectItem>
                    </SelectContent>
                  </Select>
                  <Label htmlFor="rel-dest" className={cn("text-muted-foreground", manual && "self-start pt-2")}>
                    Destinatários
                  </Label>
                  <div className="flex min-w-0 flex-col gap-1">
                    <Input id="rel-dest" type="email" multiple value={draft.recipients} onChange={(e) => setDraft({ ...draft, recipients: e.target.value })} placeholder="email@empresa.com" aria-describedby={manual ? "rel-dest-nota" : undefined} />
                    {manual && (
                      <span id="rel-dest-nota" className="text-xs text-muted-foreground">
                        Recebem por e-mail quando você gerar.
                      </span>
                    )}
                  </div>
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
              {step < 2 ? "Avançar" : editing || duplicando ? "Salvar" : "Criar relatório"}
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
                  <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {b.kpis.map((k) => (
                        <div key={k.label} className="flex flex-col">
                          <span className="text-xs text-muted-foreground">{k.label}</span>
                          <span className="font-heading text-lg font-semibold tracking-tight tabular-nums">{k.value}</span>
                          <span className="text-xs text-muted-foreground">{k.note}</span>
                        </div>
                      ))}
                    </div>
                    {/* Um gráfico (Q39 A): o acumulado do mês da métrica principal do escopo, com a linha da meta. */}
                    {b.chart && <ReportChart spec={b.chart} />}
                  </>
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
