import { CalendarClock, Play, Plus } from "lucide-react"
import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"

import { Panel } from "@/components/domain/panel"
import { StatusBadge } from "@/components/domain/status-badge"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { agents, findAgent, type AgentId } from "@/mocks/agents"
import { ROUTINE_DELIVERIES, ROUTINE_SCHEDULES, routineRuns as seedRuns, routines as seedRoutines, type Routine, type RoutineDelivery, type RoutineRun } from "@/mocks/routines"

const NONE = "Copiloto (Perguntar à IA)"
/** O Select do Rhea mostra o próprio valor: os valores são os rótulos, e o id do agente vem do nome. */
const agentIdFromLabel = (label: string): AgentId | undefined => agents.find((a) => `Agente: ${a.name}` === label)?.id

/** Rótulo visível também no modo bloco (abaixo de `sm` as colunas viram pilha). */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col text-xs text-muted-foreground">
      <span className="sm:hidden">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </span>
  )
}

// 13 Rotinas (screen-contracts.md › 13 · PD-027): prompts agendados. Lista + criação em um passo;
// executar agora gera uma entrada no histórico. Estado local nesta fase (uma tela consome).
export function RoutinesScreen() {
  const [routines, setRoutines] = useState<Routine[]>(seedRoutines)
  const [runs, setRuns] = useState<RoutineRun[]>(seedRuns)
  const [params, setParams] = useSearchParams()
  // `?nova=1` (paleta Ctrl/Cmd+K) abre o formulário já na chegada; a URL é limpa em seguida.
  const [creating, setCreating] = useState(params.get("nova") === "1")
  const [lastChange, setLastChange] = useState<string | null>(null)
  const empty = { name: "", prompt: "", agentId: NONE, schedule: ROUTINE_SCHEDULES[0], delivery: ROUTINE_DELIVERIES[0] as RoutineDelivery, recipients: "" }
  const [draft, setDraft] = useState(empty)

  const ativas = routines.filter((r) => r.status === "Ativa")
  useAskScreenContext("Rotinas", [`${ativas.length} rotinas ativas`, `${runs.length} execuções registradas`, ...ativas.map((r) => `${r.name} · ${r.schedule}`)])

  useEffect(() => {
    if (params.get("nova") === "1") setParams({}, { replace: true })
  }, [params, setParams])
  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(() => setLastChange(null), 4000)
    return () => clearTimeout(t)
  }, [lastChange])

  const valid = draft.name.trim().length > 0 && draft.prompt.trim().length > 0 && (draft.delivery !== "E-mail" || /\S+@\S+\.\S+/.test(draft.recipients))

  const submit = () => {
    if (!valid) return
    const id = `rt${Date.now()}`
    setRoutines((rs) => [
      { id, name: draft.name.trim(), prompt: draft.prompt.trim(), agentId: agentIdFromLabel(draft.agentId), schedule: draft.schedule, delivery: draft.delivery, recipients: draft.delivery === "E-mail" ? draft.recipients : undefined, status: "Ativa", nextRun: proximaDe(draft.schedule) },
      ...rs,
    ])
    setCreating(false)
    setDraft(empty)
    setLastChange(`Rotina "${draft.name.trim()}" criada. Primeira execução ${proximaDe(draft.schedule)}.`)
  }

  const toggle = (r: Routine) =>
    setRoutines((rs) => rs.map((x) => (x.id === r.id ? { ...x, status: x.status === "Ativa" ? "Pausada" : "Ativa", nextRun: x.status === "Ativa" ? "—" : proximaDe(x.schedule) } : x)))

  const runNow = (r: Routine) => {
    setRuns((rr) => [{ id: `rr${Date.now()}`, routineId: r.id, when: "21 Set · agora", note: "Executada manualmente · resultado salvo no espaço de trabalho" }, ...rr])
    setRoutines((rs) => rs.map((x) => (x.id === r.id ? { ...x, lastRun: "21 Set · agora" } : x)))
    setLastChange(`"${r.name}" executada. Resultado no histórico.`)
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Rotinas</h1>
          <p className="text-sm text-muted-foreground">
            {ativas.length} {ativas.length === 1 ? "ativa" : "ativas"} de {routines.length} · próxima: {proxima(ativas)}
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus data-icon="inline-start" />
          Nova rotina
        </Button>
      </header>

      <p aria-live="polite" className="sr-only">
        {lastChange ?? ""}
      </p>

      <Card>
        <CardContent>
          <ul className="divide-y divide-border/70">
            {routines.map((r) => {
              const agente = findAgent(r.agentId)
              return (
                <li key={r.id} className="grid grid-cols-1 gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1.7fr)_9rem_9rem_auto] sm:items-center sm:gap-6">
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold tracking-tight">{r.name}</span>
                      <StatusBadge status={r.status} />
                    </span>
                    <span className="line-clamp-2 text-xs text-muted-foreground">{r.prompt}</span>
                    <span className="text-xs text-muted-foreground">
                      {r.schedule} · {r.delivery}
                      {r.recipients && ` · ${r.recipients}`} · {agente ? `Agente: ${agente.shortName}` : "Copiloto"}
                    </span>
                  </span>
                  <Field label="Última execução">{r.lastRun ?? "nunca"}</Field>
                  <Field label="Próxima">{r.nextRun}</Field>
                  <span className="flex items-center gap-3 sm:justify-end">
                    <Switch checked={r.status === "Ativa"} onCheckedChange={() => toggle(r)} aria-label={`${r.status === "Ativa" ? "Pausar" : "Ativar"} ${r.name}`} />
                    <Button variant="ghost" size="xs" onClick={() => runNow(r)} aria-label={`Executar ${r.name} agora`}>
                      <Play data-icon="inline-start" />
                      Executar agora
                    </Button>
                  </span>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>

      <Panel flat title={`Histórico · ${runs.length}`} titleId="historico" meta="o resultado de cada execução fica salvo no espaço de trabalho">
        <ul className="divide-y divide-border/70">
          {runs.map((run) => {
            const r = routines.find((x) => x.id === run.routineId)
            return (
              <li key={run.id} className="grid grid-cols-1 gap-1 py-3 text-sm first:pt-0 last:pb-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-6">
                <span className="text-xs text-muted-foreground tabular-nums">{run.when}</span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-medium">{r?.name ?? "Rotina removida"}</span>
                  <span className="text-xs text-muted-foreground">{run.note}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Nova rotina</DialogTitle>
            <DialogDescription>Uma instrução, uma frequência, uma forma de entrega. O Copiloto ou um agente executa e o resultado fica salvo.</DialogDescription>
          </DialogHeader>
          <form
            id="nova-rotina"
            className="flex flex-col gap-3 text-sm"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3">
              <Label htmlFor="rot-nome" className="text-muted-foreground">
                Nome
              </Label>
              <Input id="rot-nome" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ex.: Leitura das campanhas" autoFocus />
              <Label htmlFor="rot-prompt" className="self-start pt-2 text-muted-foreground">
                Instrução
              </Label>
              <Textarea id="rot-prompt" value={draft.prompt} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} placeholder="Ex.: Compare o CPL de cada campanha com a meta e destaque o que mudou mais de 15%." />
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
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROUTINE_SCHEDULES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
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
                  <Input id="rot-dest" type="email" multiple value={draft.recipients} onChange={(e) => setDraft({ ...draft, recipients: e.target.value })} placeholder="email@empresa.com" />
                </>
              )}
            </div>
            <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              <CalendarClock aria-hidden className="mr-1 inline size-3.5 align-[-2px]" />
              Primeira execução {proximaDe(draft.schedule)} · {draft.delivery}
            </p>
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="nova-rotina" disabled={!valid}>
              Criar rotina
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Próxima ocorrência sabendo que hoje é 21 Set (segunda), 07:45. */
function proximaDe(schedule: string): string {
  switch (schedule) {
    case "Diária · 07:30":
      return "22 Set · 07:30"
    case "Toda segunda · 08:00":
      return "21 Set · 08:00"
    case "Toda sexta · 18:00":
      return "25 Set · 18:00"
    case "Dia 1 · 09:00":
      return "01 Out · 09:00"
    default:
      return "21 Set · 08:00"
  }
}

function proxima(ativas: Routine[]): string {
  const ordem = ["21 Set · 08:00", "22 Set · 07:30", "25 Set · 18:00", "01 Out · 09:00"]
  const next = [...ativas].map((r) => r.nextRun).sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b))[0]
  return next ?? "nenhuma agendada"
}
