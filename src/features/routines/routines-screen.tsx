import { CalendarClock, FileText, Plus } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"

import { useAskLive } from "@/app/use-ask-live"
import { useCredits } from "@/app/use-credits"
import { useRoutines } from "@/app/use-routines"
import { CreditsNote } from "@/components/domain/credits-note"
import { Panel } from "@/components/domain/panel"
import { PeriodGap } from "@/components/domain/period-gap"
import { RowActions } from "@/components/domain/row-actions"
import { ScheduledList, ScheduledRow } from "@/components/domain/scheduled-row"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { AnswerBlocks } from "@/components/shell/ask-thread"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { agents, findAgent, type AgentId } from "@/mocks/agents"
import { vocab } from "@/mocks/companies"
import { creditos, custoRotina, execucoesNoMes } from "@/mocks/credits"
import { proximaDe, routineReading, ROUTINE_DELIVERIES, ROUTINE_SCHEDULES, type Routine, type RoutineDelivery, type RoutineRun } from "@/mocks/routines"

/** Quem executa sem agente é o Perguntar à IA — o nome que o produto usa (PD-023); o PRD chama de Copiloto. */
const NONE = "Perguntar à IA"
/** O Select do Rhea mostra o próprio valor: os valores são os rótulos, e o id do agente vem do nome. */
const agentIdFromLabel = (label: string): AgentId | undefined => agents.find((a) => `Agente: ${a.name}` === label)?.id
const labelFromAgentId = (id?: AgentId) => (id ? `Agente: ${findAgent(id)?.name ?? ""}` : NONE)

/** Data e hora sem cadeia de "·": "21 set · 08:00" → "21 set, 08:00"; "Diária · 07:30" → "Diária, 07:30". */
const quando = (s: string) => s.replace(/ · | (?=\d{1,2}:\d{2}$)/, ", ")

type Draft = { name: string; prompt: string; agentId: string; schedule: string; delivery: RoutineDelivery; recipients: string }
type Errors = Partial<Record<"name" | "prompt" | "recipients", string>>
/** O diálogo serve para criar, editar (id) e duplicar (cópia preenchida, sem id). */
type Mode = { kind: "create" } | { kind: "edit"; id: string } | { kind: "duplicate" }

const EMPTY: Draft = { name: "", prompt: "", agentId: NONE, schedule: ROUTINE_SCHEDULES[0], delivery: ROUTINE_DELIVERIES[0], recipients: "" }
const draftOf = (r: Routine): Draft => ({ name: r.name, prompt: r.prompt, agentId: labelFromAgentId(r.agentId), schedule: r.schedule, delivery: r.delivery, recipients: r.recipients ?? "" })
/** Rotina "a cada hora" confere o dado sem IA e só gasta quando avisa (PD-057). */
const porAviso = (schedule: string) => schedule === "A cada hora"
/** Custo na linha da rotina: "1 crédito por execução" · "1 crédito por aviso". */
const custoLinha = (r: Pick<Routine, "agentId" | "schedule">) => `${creditos(custoRotina(r))} por ${porAviso(r.schedule) ? "aviso" : "execução"}`

// 13 Programação (screen-contracts.md › 13 · PD-027 · PD-044): rotinas = prompts agendados. Lista + criação/edição em um
// passo; executar agora gera uma entrada no histórico. Estado no `RoutinesProvider`.
export function RoutinesScreen() {
  const { routines, runs, addRoutine, updateRoutine, removeRoutine, toggleRoutine, runNow, lastChange, undo, clearLastChange } = useRoutines()
  const [params, setParams] = useSearchParams()
  // `?nova=1` (paleta Ctrl/Cmd+K) abre o formulário já na chegada; a URL é limpa em seguida.
  const [mode, setMode] = useState<Mode | null>(params.get("nova") === "1" ? { kind: "create" } : null)
  const [highlight, setHighlight] = useState<string | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [draft, setDraft] = useState<Draft>(EMPTY)
  // Execução aberta: o resultado que a rotina entregou (antes o histórico era uma linha e não abria).
  // Vive na URL (`?leitura=`): o sino do header (PD-037) leva direto a ela, mesmo com a tela já aberta.
  const leitura = params.get("leitura")
  const aberta = leitura ? (runs.find((x) => x.id === leitura) ?? null) : null
  const setAberta = (run: RoutineRun | null) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        if (run) p.set("leitura", run.id)
        else p.delete("leitura")
        return p
      },
      { replace: true }
    )
  const live = useAskLive()
  // Executar gasta o custo de quem executa (PD-057); sem saldo a rotina não roda e o aviso diz quanto falta.
  const { gastar } = useCredits()
  const [falta, setFalta] = useState<{ custo: number; oque: string } | null>(null)
  // Fechar o diálogo devolve o foco a quem o abriu; o Base UI o deixava no <body> (critique 13).
  const returnFocus = useRef<HTMLElement | null>(null)
  const novaRef = useRef<HTMLButtonElement>(null)

  const ativas = routines.filter((r) => r.status === "Ativa")
  const proximaGeral = proxima(ativas)
  useAskScreenContext("Programação", [
    ativas.length ? `${ativas.length} ${ativas.length === 1 ? "rotina ativa" : "rotinas ativas"}` : "Nenhuma rotina ativa",
    `${runs.length} execuções registradas`,
    ...ativas.map((r) => `${r.name} · ${quando(r.schedule)}`),
  ])

  useEffect(() => {
    if (params.get("nova") === "1") setParams({}, { replace: true })
  }, [params, setParams])
  useEffect(() => {
    if (!lastChange) return
    // Com "Desfazer" a nota fica mais tempo: é a única volta da exclusão.
    const t = setTimeout(() => {
      clearLastChange()
      setHighlight(null)
    }, undo ? 8000 : 4000)
    return () => clearTimeout(t)
  }, [lastChange, undo, clearLastChange])

  const open = (m: Mode, d: Draft, from?: HTMLElement | null) => {
    returnFocus.current = from ?? novaRef.current
    setErrors({})
    setDraft(d)
    setMode(m)
  }
  const close = () => {
    setMode(null)
    const el = returnFocus.current
    requestAnimationFrame(() => (el && document.contains(el) ? el : novaRef.current)?.focus())
  }

  const validate = (): Errors => {
    const e: Errors = {}
    if (!draft.name.trim()) e.name = "Dê um nome à rotina."
    if (!draft.prompt.trim()) e.prompt = "Escreva a instrução que a IA vai seguir."
    if (draft.delivery === "E-mail" && !/\S+@\S+\.\S+/.test(draft.recipients)) e.recipients = "Informe ao menos um e-mail para a entrega."
    return e
  }

  const submit = () => {
    if (!mode) return
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length > 0) {
      document.getElementById(e.name ? "rot-nome" : e.prompt ? "rot-prompt" : "rot-dest")?.focus()
      return
    }
    const base = { name: draft.name.trim(), prompt: draft.prompt.trim(), agentId: agentIdFromLabel(draft.agentId), schedule: draft.schedule, delivery: draft.delivery, recipients: draft.delivery === "E-mail" ? draft.recipients : undefined }
    if (mode.kind === "edit") {
      const atual = routines.find((x) => x.id === mode.id)
      updateRoutine(mode.id, { ...base, nextRun: atual?.status === "Ativa" ? proximaDe(draft.schedule) : "—" })
    } else {
      addRoutine({ ...base, status: "Ativa", nextRun: proximaDe(draft.schedule) })
    }
    close()
    setDraft(EMPTY)
  }

  const titulo = mode?.kind === "edit" ? "Editar rotina" : mode?.kind === "duplicate" ? "Duplicar rotina" : "Nova rotina"

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Programação</h1>
          {routines.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {ativas.length === 0 ? "Todas pausadas" : `${ativas.length} de ${routines.length} ${ativas.length === 1 ? "ativa" : "ativas"}`}
              {proximaGeral && ` · próxima em ${quando(proximaGeral)}`}
            </p>
          )}
        </div>
        <Button ref={novaRef} size="sm" onClick={() => open({ kind: "create" }, EMPTY)}>
          <Plus data-icon="inline-start" />
          Nova rotina
        </Button>
        <StatusNote
          message={lastChange}
          action={
            undo
              ? { label: "Desfazer", onClick: undo }
              : highlight && runs.find((x) => x.id === highlight)
                ? { label: "Ver resultado", icon: <FileText data-icon="inline-start" />, onClick: () => setAberta(runs.find((x) => x.id === highlight) ?? null) }
                : null
          }
          // Só o Desfazer devolve o foco ao "Nova rotina": "Ver resultado" abre um diálogo, que leva o foco.
          focusAfterAction={undo ? novaRef : undefined}
        />
      </header>

      <CreditsNote falta={falta} />

      <PeriodGap />

      <Card>
        <CardContent>
          {routines.length === 0 ? (
            <div className="flex flex-col items-start gap-2 text-sm">
              <span className="font-medium">Nenhuma rotina ainda.</span>
              <span className="text-muted-foreground">Ex.: resumo das campanhas toda manhã, alerta de orçamento.</span>
              <Button variant="outline" size="sm" onClick={() => open({ kind: "create" }, EMPTY)}>
                <Plus data-icon="inline-start" />
                Criar a primeira
              </Button>
            </div>
          ) : (
            // Mesmo item agendado de Relatórios (`ScheduledRow`). Pausada: o interruptor e a "Próxima" vazia dizem o
            // estado; antes "pausada" aparecia no selo, na data, no interruptor e no botão da mesma linha.
            <ScheduledList label="Rotinas">
              {routines.map((r) => {
                const agente = findAgent(r.agentId)
                const pausada = r.status !== "Ativa"
                return (
                  <ScheduledRow
                    key={r.id}
                    id={`rotina-${r.id}`}
                    subject={r.name}
                    title={r.name}
                    badge={
                      agente && (
                        <Badge variant="outline" className="font-normal">
                          Agente: {agente.shortName}
                        </Badge>
                      )
                    }
                    description={r.prompt}
                    schedule={`${quando(r.schedule)} · ${r.delivery} · ${custoLinha(r)}`}
                    last={r.lastRun ? quando(r.lastRun) : "—"}
                    next={pausada ? <span className="text-muted-foreground">—</span> : quando(r.nextRun)}
                    active={!pausada}
                    onActiveChange={() => toggleRoutine(r.id)}
                    activeLabel="Ativa"
                    // Executar uma rotina pausada a reativa (critique 13): o rótulo diz isso antes do clique.
                    action={{
                      label: pausada ? "Ativar e executar" : "Executar agora",
                      onClick: () => {
                        const custo = custoRotina(r)
                        if (!gastar({ feature: "rotinas", amount: custo, title: r.name })) return setFalta({ custo, oque: `“${r.name}”` })
                        setFalta(null)
                        const id = runNow(r.id, routineReading(r, live))
                        if (id) setHighlight(id)
                      },
                    }}
                    menu={
                      <RowActions
                        subject={r.name}
                        onEdit={(from) => open({ kind: "edit", id: r.id }, draftOf(r), from)}
                        onDuplicate={(from) => open({ kind: "duplicate" }, { ...draftOf(r), name: `${r.name} (cópia)` }, from)}
                        onDelete={() => removeRoutine(r.id)}
                        focusAfterDelete={novaRef}
                      />
                    }
                  />
                )
              })}
            </ScheduledList>
          )}
        </CardContent>
      </Card>

      <Panel flat title={`Histórico · ${runs.length}`} titleId="historico">
        <ul className="divide-y divide-border/70">
          {runs.map((run) => {
            const r = routines.find((x) => x.id === run.routineId)
            const nome = r?.name ?? run.routineName ?? "Rotina excluída"
            return (
              <li key={run.id} className={cn("-mx-2 grid grid-cols-1 gap-1 rounded-lg px-2 py-3 text-sm transition-colors duration-1000 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-center sm:gap-6", run.id === highlight && "bg-accent")}>
                <span className="text-xs text-muted-foreground tabular-nums">{quando(run.when)}</span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  {/* O histórico é registro: o nome da rotina fica na execução, não some com a exclusão. */}
                  <span className="font-medium">{nome}</span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">{run.note}</span>
                </span>
                <Button variant="ghost" size="xs" className="justify-self-start sm:justify-self-end" onClick={() => setAberta(run)} aria-label={`Abrir o resultado de ${nome}, ${quando(run.when)}`}>
                  <FileText data-icon="inline-start" />
                  Abrir
                </Button>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Dialog open={!!aberta} onOpenChange={(v) => { if (!v) setAberta(null) }}>
        <DialogContent className="sm:max-w-2xl">
          {aberta && (() => {
            const r = routines.find((x) => x.id === aberta.routineId)
            const agente = findAgent(r?.agentId)
            return (
              <>
                <DialogHeader>
                  <DialogTitle>{r?.name ?? aberta.routineName ?? "Rotina excluída"}</DialogTitle>
                  <DialogDescription>
                    {quando(aberta.when)} · {r ? (agente ? `Agente: ${agente.shortName}` : "Perguntar à IA") : "Rotina excluída"}
                  </DialogDescription>
                </DialogHeader>
                <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto text-sm" data-slot="routine-reading">
                  {r && <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">Instrução: {r.prompt}</p>}
                  {aberta.result ? <AnswerBlocks a={aberta.result} onNavigate={() => setAberta(null)} /> : <p className="text-foreground">{aberta.note}</p>}
                </div>
                <DialogFooter>
                  <Button onClick={() => setAberta(null)}>Fechar</Button>
                </DialogFooter>
              </>
            )
          })()}
        </DialogContent>
      </Dialog>

      <Dialog open={mode !== null} onOpenChange={(v) => { if (!v) close() }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            <DialogDescription>O resultado de cada execução fica no histórico.</DialogDescription>
          </DialogHeader>
          <form
            id="form-rotina"
            noValidate
            className="flex flex-col gap-3 text-sm"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3">
              <Label htmlFor="rot-nome" className="text-muted-foreground">
                Nome
              </Label>
              <div className="flex flex-col gap-1">
                <Input id="rot-nome" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ex.: Resumo das campanhas" autoFocus aria-invalid={!!errors.name} aria-describedby={errors.name ? "rot-nome-erro" : undefined} />
                {errors.name && <span id="rot-nome-erro" className="text-xs text-destructive">{errors.name}</span>}
              </div>
              <Label htmlFor="rot-prompt" className="self-start pt-2 text-muted-foreground">
                Instrução
              </Label>
              <div className="flex flex-col gap-1">
                <Textarea id="rot-prompt" value={draft.prompt} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} placeholder={`Ex.: Compare o ${vocab.custo} de cada campanha com a meta e destaque o que mudou mais de 15%.`} aria-invalid={!!errors.prompt} aria-describedby={errors.prompt ? "rot-prompt-erro" : undefined} />
                {errors.prompt && <span id="rot-prompt-erro" className="text-xs text-destructive">{errors.prompt}</span>}
              </div>
              <Label htmlFor="rot-agente" className="text-muted-foreground">
                Quem executa
              </Label>
              <Select value={draft.agentId} onValueChange={(v) => setDraft({ ...draft, agentId: String(v ?? NONE) })}>
                <SelectTrigger id="rot-agente" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{NONE}</SelectItem>
                  {agents.map((a) => (
                    <SelectItem key={a.id} value={`Agente: ${a.name}`}>
                      Agente: {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label htmlFor="rot-agenda" className="text-muted-foreground">
                Frequência
              </Label>
              <Select value={draft.schedule} onValueChange={(v) => setDraft({ ...draft, schedule: String(v ?? "") })}>
                <SelectTrigger id="rot-agenda" className="w-full">
                  <SelectValue>{(v: string) => quando(v)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ROUTINE_SCHEDULES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {quando(s)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label htmlFor="rot-entrega" className="text-muted-foreground">
                Entrega
              </Label>
              <Select value={draft.delivery} onValueChange={(v) => setDraft({ ...draft, delivery: (v as RoutineDelivery) ?? ROUTINE_DELIVERIES[0] })}>
                <SelectTrigger id="rot-entrega" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROUTINE_DELIVERIES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {draft.delivery === "E-mail" && (
                <>
                  <Label htmlFor="rot-dest" className="text-muted-foreground">
                    Destinatários
                  </Label>
                  <div className="flex flex-col gap-1">
                    <Input id="rot-dest" type="email" multiple value={draft.recipients} onChange={(e) => setDraft({ ...draft, recipients: e.target.value })} placeholder="email@empresa.com" aria-invalid={!!errors.recipients} aria-describedby={errors.recipients ? "rot-dest-erro" : undefined} />
                    {errors.recipients && <span id="rot-dest-erro" className="text-xs text-destructive">{errors.recipients}</span>}
                  </div>
                </>
              )}
            </div>
            <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              <CalendarClock aria-hidden className="mr-1 inline size-3.5 align-[-2px]" />
              {mode?.kind === "edit" ? "Próxima execução" : "Primeira execução"} em {quando(proximaDe(draft.schedule))}.{" "}
              {/* Custo estimado antes de agendar (PRD § 22): o de quem executa, vezes as execuções do mês. */}
              {(() => {
                const custo = custoRotina({ agentId: agentIdFromLabel(draft.agentId) })
                const n = execucoesNoMes(draft.schedule)
                if (porAviso(draft.schedule)) return `Confere o dado a cada hora e gasta ${creditos(custo)} só quando avisa.`
                return `Cada execução gasta ${creditos(custo)}${n && n > 1 ? `, cerca de ${n * custo} no mês` : ""}.`
              })()}
            </p>
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            {/* Sempre habilitado: `disabled` tirava o botão da ordem de Tab e não dizia o que faltava. */}
            <Button type="submit" form="form-rotina">
              {mode?.kind === "edit" ? "Salvar" : "Criar rotina"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Mais cedo entre as próximas execuções (ordem cronológica das agendas conhecidas); `null` sem nenhuma. */
function proxima(ativas: Routine[]): string | null {
  // Hoje é 21 set 07:45: uma execução das 08:00 ainda é futura, uma de 07:30 já passou.
  const ordem = ["21 set · 08:00", "22 set · 07:30", "25 set · 18:00", "1 out · 09:00"]
  const next = ativas
    .map((r) => r.nextRun)
    .filter((n) => n !== "—" && ordem.includes(n))
    .sort((a, b) => (ordem.indexOf(a) === -1 ? 99 : ordem.indexOf(a)) - (ordem.indexOf(b) === -1 ? 99 : ordem.indexOf(b)))[0]
  return next ?? null
}
