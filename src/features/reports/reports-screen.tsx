import { FilePlus2, FileText, Sparkles } from "lucide-react"
import { Fragment, useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import type { DateRange } from "react-day-picker"
import { ptBR } from "react-day-picker/locale"

import { useGoals } from "@/app/use-goals"
import { useReports } from "@/app/use-reports"
import { useTriage } from "@/app/use-triage"
import { CreditsNote } from "@/components/domain/credits-note"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { Panel } from "@/components/domain/panel"
import { PeriodGap } from "@/components/domain/period-gap"
import { RowActions } from "@/components/domain/row-actions"
import { ScheduledList, ScheduledRow } from "@/components/domain/scheduled-row"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ReportChart } from "@/features/reports/components/report-chart"
import { SavedList, SavedRow } from "@/features/reports/components/saved-row"
import { useResumosDaIa, whatsappValido } from "@/features/routines/use-resumos"
import { buildReport, dashboardOf } from "@/features/reports/report-body"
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

/** Período do passo 1 (PD-062). "Personalizado" abre o calendário e vira "Personalizado: 1–15 set". */
const PERIODOS = ["Hoje", "Ontem", "Últimos 7 dias", "Mês atual", "Mês anterior", "Personalizado"]
const PERIODO_PADRAO = "Mês atual"
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
const diaMes = (d: Date) => `${d.getDate()} ${MESES[d.getMonth()]}`
/** "1–15 set" · "28 ago–3 set" · "5 set". */
function intervalo(r?: DateRange): string | null {
  if (!r?.from) return null
  const to = r.to ?? r.from
  if (to.getTime() === r.from.getTime()) return diaMes(r.from)
  return r.from.getMonth() === to.getMonth() ? `${r.from.getDate()}–${diaMes(to)}` : `${diaMes(r.from)}–${diaMes(to)}`
}
/** Hoje no protótipo é 21 set de 2026; o dado vai até 19 set. */
const HOJE = new Date(2026, 8, 21)
const ULTIMO_DADO = new Date(2026, 8, 19)

type Draft = { name: string; scope: string; sections: string[]; schedule: string; recipients: string; entity?: ReportEntity; period: string; range?: DateRange; whatsapp: string; dashboardId?: string }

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
 * Entrega que acompanha os destinatários (Q39 A · PD-062): no aplicativo sempre, e por e-mail e por WhatsApp
 * quando há para quem mandar. Sem ninguém, o relatório fica só no aplicativo.
 */
function entregaDe(recipients: string, whatsapp: string): string {
  return ["No aplicativo", EMAIL.test(recipients) && "e-mail", whatsappValido(whatsapp) && "WhatsApp"].filter(Boolean).join(" · ")
}

/** Ordem cronológica de "21 set · 07:30" (ago · set · out de 2026): o Histórico mistura relatórios e resumos da IA. */
function ordemDaData(when: string): number {
  const m = when.match(/(\d{1,2}) (ago|set|out)(?: · (\d{1,2}):(\d{2}))?/)
  if (!m) return 0
  const mes = { ago: 8, set: 9, out: 10 }[m[2] as "ago" | "set" | "out"]
  return mes * 100_000 + Number(m[1]) * 2_000 + Number(m[3] ?? 23) * 60 + Number(m[4] ?? 59)
}

/** Nome da entidade de origem ("Prospecção | Coleção Primavera (campanha)"). */
const entityLabel = (e?: ReportEntity) => (e?.kind === "campaign" ? `${findCampaign(e.id)?.name ?? e.id} (campanha)` : e?.kind === "product" ? `${findProduct(e.id)?.name ?? e.id} (produto)` : null)
/** O que o relatório cobre: "Empresa, 1–30 set · 5 seções" ou "Dashboard Criativos · 1 seção". */
const cobre = (r: Pick<Report, "entity" | "scope" | "sections" | "dashboardId">) => `${r.dashboardId ? `Dashboard ${dashboardOf(r.dashboardId)?.title ?? ""}` : (entityLabel(r.entity) ?? escopo(r.scope))} · ${r.sections.length} ${r.sections.length === 1 ? "seção" : "seções"}`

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
  const [comModelos, setComModelos] = useState(() => !params.get("nome") && !params.get("dashboard"))
  const [modelo, setModelo] = useState(BRANCO.id)
  const returnFocus = useRef<HTMLElement | null>(null)
  const novoRef = useRef<HTMLButtonElement>(null)
  const [view, setView] = useState<{ report: Report; run?: ReportRun } | null>(null)
  const [step, setStep] = useState(0)
  const empty: Draft = { name: "", scope: SCOPES[0], sections: BRANCO.sections, schedule: AGENDAS[0], recipients: "", period: PERIODO_PADRAO, whatsapp: "" }
  // Vindo de uma campanha, produto, achado ou execução de agente: nome, escopo e seções chegam na URL
  // (`reportLink`), então o passo 1 abre com o contexto em vez da lista vazia.
  const daOrigem = (): Draft => {
    // Vindo de um dashboard ("Enviar como relatório" · PD-066): o nome e as peças dele; o resumo executivo vem junto.
    const dash = dashboardOf(params.get("dashboard") ?? undefined)
    if (dash) return { ...empty, name: dash.title, sections: ["Resumo executivo"], dashboardId: dash.id, period: "Últimos 7 dias", schedule: "Toda segunda 08:00" }
    const nome = params.get("nome")
    if (!nome) return empty
    const escopoUrl = params.get("escopo")
    const secoes = params.get("secoes")?.split(",").filter((x) => REPORT_SECTIONS.includes(x)) ?? []
    return { ...empty, name: nome, scope: SCOPES.includes(escopoUrl ?? "") ? (escopoUrl as string) : empty.scope, sections: secoes.length ? secoes : SECOES_PADRAO, entity: parseReportEntity(params.get("entidade")) }
  }
  const [draft, setDraft] = useState(daOrigem)
  // Resumos da IA (PD-062, antes Programação): linhas na lista de Agendados, execuções no Histórico.
  const novoResumoRef = useRef<HTMLButtonElement>(null)
  const resumos = useResumosDaIa(novoResumoRef)
  const agendados = reports.filter((r) => !isManualReport(r))
  const salvos = reports.filter(isManualReport)
  const contagem = (n: number, um: string, varios: string) => (n ? [`${n} ${n === 1 ? um : varios}`] : [])
  useAskScreenContext("Relatórios", [...contagem(agendados.length, "relatório agendado", "relatórios agendados"), ...contagem(resumos.count, "resumo da IA", "resumos da IA"), ...contagem(salvos.length, "relatório salvo", "relatórios salvos"), ...contagem(runs.length, "execução nos últimos 30 dias", "execuções nos últimos 30 dias"), ...resumos.askContext])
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
  // Sem agenda, os destinatários são opcionais; com agenda, é preciso alguém para receber, por e-mail ou WhatsApp.
  // O que está escrito é conferido sempre (Q39 A · PD-062).
  const emailOk = !draft.recipients.trim() || EMAIL.test(draft.recipients)
  const whatsappOk = !draft.whatsapp.trim() || whatsappValido(draft.whatsapp)
  const alguem = EMAIL.test(draft.recipients) || whatsappValido(draft.whatsapp)
  const destinatariosOk = emailOk && whatsappOk && (manual || alguem)
  const periodoOk = draft.period !== "Personalizado" || !!draft.range?.from
  const stepValid = step === 0 ? draft.name.trim().length > 0 && periodoOk : step === 1 ? draft.sections.length > 0 : destinatariosOk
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
    setDraft({ name: id ? r.name : `${r.name} (cópia)`, scope: r.scope, sections: r.sections, schedule: r.schedule, recipients: r.recipients, entity: r.entity, dashboardId: r.dashboardId, period: r.period?.startsWith("Personalizado") ? PERIODO_PADRAO : (r.period ?? PERIODO_PADRAO), whatsapp: r.whatsapp ?? "" })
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
      return { ...d, name: intocado ? (m.id === BRANCO.id ? "" : m.name) : d.name, scope: m.scope, sections: m.sections, period: ("period" in m && typeof m.period === "string" ? m.period : null) ?? PERIODO_PADRAO }
    })
  }
  // Fechar devolve o foco a quem abriu (botão "Novo relatório" ou o "⋯" da linha).
  const closeSetup = () => {
    setSetup(false)
    const el = returnFocus.current
    requestAnimationFrame(() => (el && document.contains(el) ? el : novoRef.current)?.focus())
  }
  useEffect(() => {
    if (params.get("novo") === "1" || params.get("nome") || params.get("dashboard")) setParams({}, { replace: true })
  }, [params, setParams])
  const submit = () => {
    if (!stepValid) return
    if (step < 2) return setStep(step + 1)
    const periodo = draft.period === "Personalizado" ? `Personalizado: ${intervalo(draft.range)}` : draft.period
    const dados = { name: draft.name.trim(), scope: draft.scope, sections: draft.sections, schedule: draft.schedule, recipients: draft.recipients.trim(), entity: draft.entity, period: periodo, whatsapp: draft.whatsapp.trim() || undefined, dashboardId: draft.dashboardId }
    if (editing) {
      const antes = reports.find((x) => x.id === editing)
      // A entrega só muda quando os destinatários mudam: editar o nome não mexe no formato do seed.
      const mesmos = antes && antes.recipients.trim() === dados.recipients && (antes.whatsapp ?? "") === (dados.whatsapp ?? "")
      updateReport(editing, { ...dados, format: mesmos && antes ? antes.format : entregaDe(dados.recipients, dados.whatsapp ?? "") })
    }
    // Entrega no aplicativo e para quem está no passo 3, por e-mail e WhatsApp; PDF não existe no produto.
    else addReport({ ...dados, format: entregaDe(dados.recipients, dados.whatsapp ?? "") })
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
        <div className="flex flex-wrap gap-2">
          <Button ref={novoResumoRef} size="sm" variant="outline" onClick={(e) => resumos.openNew(e.currentTarget)}>
            <Sparkles data-icon="inline-start" />
            Novo resumo da IA
          </Button>
          <Button ref={novoRef} size="sm" onClick={openSetup}>
            <FilePlus2 data-icon="inline-start" />
            Novo relatório
          </Button>
        </div>
        {lastChange ? <StatusNote message={lastChange} action={undo ? { label: "Desfazer", onClick: undo } : null} focusAfterAction={novoRef} /> : resumos.note}
      </header>

      <CreditsNote falta={resumos.falta} />

      <PeriodGap />

      {/* Seção vazia não aparece (zero não aparece); sem relatório nenhum, o convite a criar o primeiro. */}
      {reports.length === 0 && resumos.count === 0 && (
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

      {agendados.length + resumos.count > 0 && (
        <Panel title={`Agendados · ${agendados.length + resumos.count}`} titleId="agendados">
          {/* Relatório e resumo da IA no mesmo item agendado (`ScheduledRow` · PD-062): nome e agenda, última e
              próxima, interruptor, ação. O resumo leva "Resumo da IA" e o custo por execução. */}
          <ScheduledList label="Relatórios e resumos da IA agendados">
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
                      {/* Dois segmentos no máximo (PD-046): agenda e período, depois para quem vai. */}
                      {quando(r.schedule)}
                      {r.period && r.period !== PERIODO_PADRAO && <>, {r.period.replace(/^Personalizado: /, "").toLowerCase()}</>}
                      {(r.recipients.trim() || r.whatsapp) && " · "}
                      {r.recipients.trim() && <Destinatarios value={r.recipients} />}
                      {r.recipients.trim() && r.whatsapp && ", "}
                      {r.whatsapp && <>WhatsApp {r.whatsapp}</>}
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
            {resumos.rows}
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

      {runs.length + resumos.history.length > 0 && (
        <Panel flat title={`Histórico · ${runs.length + resumos.history.length}`} titleId="execucoes" meta="últimos 30 dias">
          <ul className="divide-y divide-border/70">
            {[
              ...runs.map((run) => {
                const r = reports.find((x) => x.id === run.reportId)
                const entrega = formato(run.format)
                return {
                  id: run.id,
                  when: run.when,
                  node: (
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
                  ),
                }
              }),
              ...resumos.history.map((h) => ({
                id: h.id,
                when: h.when,
                node: (
                  <li key={h.id} className={cn("grid grid-cols-1 gap-1 rounded-lg py-2.5 text-sm transition-colors duration-1000 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_4.5rem] sm:items-center sm:gap-6", h.highlight && "bg-accent")}>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium">{h.title}</span>
                      <span className="line-clamp-2 text-xs text-muted-foreground">{h.note}</span>
                    </span>
                    <Field label="Quando">
                      <span className="tabular-nums">{quando(h.when)}</span>
                    </Field>
                    <Field label="Formato">Resumo da IA</Field>
                    <Button variant="ghost" size="xs" className="justify-self-start sm:justify-self-end" onClick={h.open} aria-label={`Ver o resultado de ${h.title}, ${quando(h.when)}`}>
                      <FileText data-icon="inline-start" />
                      Abrir
                    </Button>
                  </li>
                ),
              })),
            ]
              .sort((a, b) => ordemDaData(b.when) - ordemDaData(a.when))
              .map((x) => x.node)}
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
                  {draft.dashboardId && (
                    <>
                      <span className="text-muted-foreground">Sobre</span>
                      <span className="flex flex-wrap items-center gap-x-2 text-sm">
                        Dashboard {dashboardOf(draft.dashboardId)?.title}
                        <button type="button" className="text-xs text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground" onClick={() => setDraft({ ...draft, dashboardId: undefined })}>
                          Usar a empresa toda
                        </button>
                      </span>
                    </>
                  )}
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
                      <SelectValue>{(v: string) => escopo(v).replace(/, 1–30 set$/, "")}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {SCOPES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {escopo(s).replace(/, 1–30 set$/, "")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {/* Período (PD-062): o relatório diz de quando é; "Personalizado" abre o calendário. */}
                  <Label htmlFor="rel-periodo" className="text-muted-foreground">
                    Período
                  </Label>
                  <Select value={draft.period} onValueChange={(v) => setDraft({ ...draft, period: String(v ?? PERIODO_PADRAO) })}>
                    <SelectTrigger id="rel-periodo" className="w-full">
                      <SelectValue>{(v: string) => (v === "Personalizado" && intervalo(draft.range) ? `Personalizado: ${intervalo(draft.range)}` : v)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {PERIODOS.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {draft.period === "Personalizado" && (
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-xs text-muted-foreground">{intervalo(draft.range) ? `De ${intervalo(draft.range)}. Dados até ${period.dataUntil}.` : "Escolha o primeiro e o último dia."}</span>
                    <Calendar
                      mode="range"
                      locale={ptBR}
                      defaultMonth={ULTIMO_DADO}
                      selected={draft.range}
                      onSelect={(range) => setDraft({ ...draft, range })}
                      disabled={{ after: HOJE }}
                      className="rounded-xl border"
                    />
                  </div>
                )}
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
                    {!emailOk && <span className="text-xs text-destructive">Confira o e-mail.</span>}
                  </div>
                  <Label htmlFor="rel-whatsapp" className="self-start pt-2 text-muted-foreground">
                    WhatsApp
                  </Label>
                  <div className="flex min-w-0 flex-col gap-1">
                    <Input id="rel-whatsapp" type="tel" value={draft.whatsapp} onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} placeholder="11 91234-5678" aria-describedby="rel-whatsapp-nota" aria-invalid={!whatsappOk} />
                    <span id="rel-whatsapp-nota" className={cn("text-xs", whatsappOk ? "text-muted-foreground" : "text-destructive")}>
                      {whatsappOk ? "Números com DDD, separados por vírgula. Opcional." : "Confira o número: DDD e telefone, como 11 91234-5678."}
                    </span>
                  </div>
                </div>
                {!manual && !alguem && emailOk && whatsappOk && <p className="text-xs text-muted-foreground">Com agenda, informe um e-mail ou um WhatsApp para receber.</p>}
                {/* O passo 3 pedia agenda sem mostrar o que foi escolhido nos passos 1 e 2. */}
                <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{draft.name || "Sem nome"}</span>, {entityLabel(draft.entity) ?? escopo(draft.scope).replace(/, 1–30 set$/, "")}, {draft.period === "Personalizado" ? intervalo(draft.range) : draft.period.toLowerCase()}. Seções: {lista(draft.sections) || "nenhuma"}.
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

      {resumos.dialogs}

      <Dialog open={!!shown} onOpenChange={(v) => { if (!v) closeView() }}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{shown?.report.name}</DialogTitle>
            <DialogDescription>
              {shown?.run ? `Execução de ${dia(shown.run.when)}` : `Prévia com dados até ${period.dataUntil}`} · {entityLabel(shown?.report.entity) ?? escopo(shown?.report.scope ?? "").replace(/, 1–30 set$/, "")}, {(shown?.report.period ?? PERIODO_PADRAO).replace(/^Personalizado: /, "").toLowerCase()}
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
