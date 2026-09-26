import { CalendarClock, FileText } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react"
import { useSearchParams } from "react-router"

import { useAskLive } from "@/app/use-ask-live"
import { useCredits } from "@/app/use-credits"
import { useRoutines } from "@/app/use-routines"
import { RowActions } from "@/components/domain/row-actions"
import { ScheduledRow } from "@/components/domain/scheduled-row"
import { StatusNote } from "@/components/domain/status-note"
import { AnswerBlocks } from "@/components/shell/ask-answer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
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

/** Números de WhatsApp com DDD (10 a 13 dígitos cada), separados por vírgula. */
export const whatsappValido = (s: string) => {
  const nums = s.split(/[,;]+/).map((x) => x.replace(/\D/g, "")).filter(Boolean)
  return nums.length > 0 && nums.every((n) => n.length >= 10 && n.length <= 13)
}
/** O diálogo serve para criar, editar (id) e duplicar (cópia preenchida, sem id). */
type Mode = { kind: "create" } | { kind: "edit"; id: string } | { kind: "duplicate" }

const EMPTY: Draft = { name: "", prompt: "", agentId: NONE, schedule: ROUTINE_SCHEDULES[0], delivery: ROUTINE_DELIVERIES[0], recipients: "" }
const draftOf = (r: Routine): Draft => ({ name: r.name, prompt: r.prompt, agentId: labelFromAgentId(r.agentId), schedule: r.schedule, delivery: r.delivery, recipients: r.recipients ?? "" })
/** Rotina "a cada hora" confere o dado sem IA e só gasta quando avisa (PD-057). */
const porAviso = (schedule: string) => schedule === "A cada hora"
/** Custo na linha da rotina: "1 crédito por execução" · "1 crédito por aviso". */
const custoLinha = (r: Pick<Routine, "agentId" | "schedule">) => `${creditos(custoRotina(r))} por ${porAviso(r.schedule) ? "aviso" : "execução"}`

/** Execução de resumo da IA no Histórico de Relatórios: a mesma linha das execuções de relatório. */
export type ResumoHistorico = { id: string; when: string; title: string; note: string; open: () => void; highlight: boolean }

/**
 * Resumos da IA dentro de Relatórios (PD-062 · contrato 08; antes 13 Programação · PD-027): a rotina virou um tipo
 * de item agendado. O hook devolve as linhas (entram na mesma lista de Agendados), o histórico (entra no Histórico
 * de Relatórios), os diálogos (criar, editar, duplicar e ver o resultado) e as notas; o estado segue no
 * `RoutinesProvider`. `?nova=1` abre o Novo resumo da IA; `?resumo=` abre o resultado (link do sino · PD-037).
 */
export function useResumosDaIa(novoRef: RefObject<HTMLButtonElement | null>) {
  const { routines, runs, addRoutine, updateRoutine, removeRoutine, toggleRoutine, runNow, lastChange, undo, clearLastChange } = useRoutines()
  const [params, setParams] = useSearchParams()
  const [mode, setMode] = useState<Mode | null>(params.get("nova") === "1" ? { kind: "create" } : null)
  const [highlight, setHighlight] = useState<string | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const resumo = params.get("resumo")
  const aberta = resumo ? (runs.find((x) => x.id === resumo) ?? null) : null
  const setAberta = (run: RoutineRun | null) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        if (run) p.set("resumo", run.id)
        else p.delete("resumo")
        return p
      },
      { replace: true }
    )
  const live = useAskLive()
  // Executar gasta o custo de quem escreve (PD-057); sem saldo o resumo não roda e o aviso diz quanto falta.
  const { gastar } = useCredits()
  const [falta, setFalta] = useState<{ custo: number; oque: string } | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  const ativas = routines.filter((r) => r.status === "Ativa")

  useEffect(() => {
    if (params.get("nova") === "1")
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          p.delete("nova")
          return p
        },
        { replace: true }
      )
  }, [params, setParams])
  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(() => {
      clearLastChange()
      setHighlight(null)
    }, undo ? 8000 : 4000)
    return () => clearTimeout(t)
  }, [lastChange, undo, clearLastChange])

  const open = (m: Mode, d: Draft, from?: HTMLElement | null) => {
    returnFocus.current = from ?? null
    setErrors({})
    setDraft(d)
    setMode(m)
  }
  const close = () => {
    setMode(null)
    const el = returnFocus.current
    requestAnimationFrame(() => (el && document.contains(el) ? el : novoRef.current)?.focus())
  }

  const validate = (): Errors => {
    const e: Errors = {}
    if (!draft.name.trim()) e.name = "Dê um nome ao resumo."
    if (!draft.prompt.trim()) e.prompt = "Escreva a instrução que a IA vai seguir."
    if (draft.delivery === "E-mail" && !/\S+@\S+\.\S+/.test(draft.recipients)) e.recipients = "Informe ao menos um e-mail para a entrega."
    if (draft.delivery === "WhatsApp" && !whatsappValido(draft.recipients)) e.recipients = "Informe ao menos um número com DDD, como 11 91234-5678."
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
    const comDestino = draft.delivery === "E-mail" || draft.delivery === "WhatsApp"
    const base = { name: draft.name.trim(), prompt: draft.prompt.trim(), agentId: agentIdFromLabel(draft.agentId), schedule: draft.schedule, delivery: draft.delivery, recipients: comDestino ? draft.recipients : undefined }
    if (mode.kind === "edit") {
      const atual = routines.find((x) => x.id === mode.id)
      updateRoutine(mode.id, { ...base, nextRun: atual?.status === "Ativa" ? proximaDe(draft.schedule) : "—" })
    } else {
      addRoutine({ ...base, status: "Ativa", nextRun: proximaDe(draft.schedule) })
    }
    close()
    setDraft(EMPTY)
  }

  const titulo = mode?.kind === "edit" ? "Editar resumo da IA" : mode?.kind === "duplicate" ? "Duplicar resumo da IA" : "Novo resumo da IA"

  const rows: ReactNode = routines.map((r) => {
    const agente = findAgent(r.agentId)
    const pausada = r.status !== "Ativa"
    return (
      <ScheduledRow
        key={r.id}
        id={`rotina-${r.id}`}
        subject={r.name}
        title={r.name}
        badge={
          <Badge variant="outline" className="font-normal">
            {agente ? `Resumo da IA · ${agente.shortName}` : "Resumo da IA"}
          </Badge>
        }
        description={r.prompt}
        schedule={`${quando(r.schedule)} · ${r.delivery}${r.recipients ? ` para ${r.recipients}` : ""}, ${custoLinha(r)}`}
        last={r.lastRun ? quando(r.lastRun) : "—"}
        next={pausada ? <span className="text-muted-foreground">—</span> : quando(r.nextRun)}
        active={!pausada}
        onActiveChange={() => toggleRoutine(r.id)}
        activeLabel="Agenda ativa"
        action={{
          label: pausada ? "Ativar e gerar" : "Gerar agora",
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
            focusAfterDelete={novoRef}
          />
        }
      />
    )
  })

  const history: ResumoHistorico[] = runs.map((run) => {
    const r = routines.find((x) => x.id === run.routineId)
    return { id: run.id, when: run.when, title: r?.name ?? run.routineName ?? "Resumo excluído", note: run.note, open: () => setAberta(run), highlight: run.id === highlight }
  })

  const note = (
    <StatusNote
      message={lastChange}
      action={
        undo
          ? { label: "Desfazer", onClick: undo }
          : highlight && runs.find((x) => x.id === highlight)
            ? { label: "Ver resultado", icon: <FileText data-icon="inline-start" />, onClick: () => setAberta(runs.find((x) => x.id === highlight) ?? null) }
            : null
      }
      focusAfterAction={undo ? novoRef : undefined}
    />
  )

  const dialogs = (
    <>
      <Dialog open={!!aberta} onOpenChange={(v) => { if (!v) setAberta(null) }}>
        <DialogContent className="sm:max-w-2xl">
          {aberta && (() => {
            const r = routines.find((x) => x.id === aberta.routineId)
            const agente = findAgent(r?.agentId)
            return (
              <>
                <DialogHeader>
                  <DialogTitle>{r?.name ?? aberta.routineName ?? "Resumo excluído"}</DialogTitle>
                  <DialogDescription>
                    {quando(aberta.when)} · {r ? (agente ? `Agente: ${agente.shortName}` : "Perguntar à IA") : "Resumo excluído"}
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
            <DialogDescription>A IA segue a instrução na frequência escolhida. O resultado de cada execução fica no histórico.</DialogDescription>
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
                <Input id="rot-nome" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ex.: Campanhas da manhã" autoFocus aria-invalid={!!errors.name} aria-describedby={errors.name ? "rot-nome-erro" : undefined} />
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
                Quem escreve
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
              {(draft.delivery === "E-mail" || draft.delivery === "WhatsApp") && (
                <>
                  <Label htmlFor="rot-dest" className="text-muted-foreground">
                    {draft.delivery === "WhatsApp" ? "Números" : "Destinatários"}
                  </Label>
                  <div className="flex flex-col gap-1">
                    <Input
                      id="rot-dest"
                      type={draft.delivery === "WhatsApp" ? "tel" : "email"}
                      multiple={draft.delivery === "E-mail"}
                      value={draft.recipients}
                      onChange={(e) => setDraft({ ...draft, recipients: e.target.value })}
                      placeholder={draft.delivery === "WhatsApp" ? "11 91234-5678" : "email@empresa.com"}
                      aria-invalid={!!errors.recipients}
                      aria-describedby={errors.recipients ? "rot-dest-erro" : undefined}
                    />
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
              {mode?.kind === "edit" ? "Salvar" : "Criar resumo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )

  return {
    rows,
    history,
    note,
    dialogs,
    falta,
    count: routines.length,
    activeCount: ativas.length,
    askContext: ativas.map((r) => `Resumo da IA: ${r.name} · ${quando(r.schedule)}`),
    openNew: (from?: HTMLElement | null) => open({ kind: "create" }, EMPTY, from),
  }
}
