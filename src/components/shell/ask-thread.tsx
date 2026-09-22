import { ArrowRight, CornerDownLeft } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { sameContext, useAskContext, type AskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { useAskLive } from "@/app/use-ask-live"
import { answerFor, statusStepsFor, suggestionsFor, type Answer, type Message } from "@/mocks/ask"

let seq = 0
const nextId = (p: string) => `${p}-${++seq}`
const stamp = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

export function ContextChips({ ctx, company, period, compact = false }: { ctx: AskScreenContext; company: string; period: string; compact?: boolean }) {
  const chips = [company, ctx.scope, period, ...(ctx.details ?? [])]
  return (
    <ul className={cn("flex flex-wrap gap-1", compact && "gap-x-1 gap-y-1")} data-slot="ask-context" aria-label="Contexto da conversa">
      {chips.map((c) => (
        <li key={c} className="rounded-md border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground">{c}</li>
      ))}
    </ul>
  )
}

/** Resposta no padrão de evidência; também é o corpo da leitura entregue por uma rotina. */
export function AnswerBlocks({ a, onNavigate }: { a: Answer; onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-3" data-slot="answer">
      {a.note && <p className="rounded-md bg-muted/60 px-2.5 py-1.5 text-xs text-foreground/80">{a.note}</p>}
      <div className="flex flex-col gap-1.5">
        {a.evidence.dado && <EvidenceLine layer="dado" compact strong>{a.evidence.dado}</EvidenceLine>}
        {a.evidence.interpretacao && <EvidenceLine layer="interpretacao" compact>{a.evidence.interpretacao}</EvidenceLine>}
        {a.evidence.hipotese && <EvidenceLine layer="hipotese" compact>{a.evidence.hipotese}</EvidenceLine>}
        {a.evidence.recomendacao && <EvidenceLine layer="recomendacao" compact>{a.evidence.recomendacao}</EvidenceLine>}
      </div>
      {a.kpis && (
        <div className="grid grid-cols-3 gap-3">
          {a.kpis.map((k) => (
            <div key={k.label} className="flex flex-col"><span className="text-[11px] text-muted-foreground">{k.label}</span><span className="text-base font-semibold tabular-nums tracking-tight">{k.value}</span>{k.delta && <span className="text-[11px] text-muted-foreground tabular-nums">{k.delta}</span>}</div>
          ))}
        </div>
      )}
      {a.table && (
        <div className="overflow-x-auto rounded-md border">
          <Table className="text-xs">
            <TableHeader><TableRow className="hover:bg-transparent">{a.table.columns.map((c, i) => <TableHead key={c} className={cn("h-7 px-1.5 text-[11px] whitespace-nowrap", i > 0 && "text-right")}>{c}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{a.table.rows.map((r) => <TableRow key={r[0]}>{r.map((v, i) => <TableCell key={i} className={cn("px-1.5 py-1 whitespace-nowrap", i > 0 && "text-right tabular-nums")}>{v}</TableCell>)}</TableRow>)}</TableBody>
          </Table>
        </div>
      )}
      {(a.actions?.length || a.openInExplorer) && (
        <div className="flex flex-wrap items-center gap-2">
          {a.actions?.map((ac) => <Button key={ac.label} variant="outline" size="xs" nativeButton={false} render={<Link to={ac.to} onClick={onNavigate} />}>{ac.label}</Button>)}
          {a.openInExplorer && <Link to={a.openInExplorer} onClick={onNavigate} className="inline-flex items-center gap-1 text-xs font-medium hover:underline">abrir no Explorador<ArrowRight aria-hidden className="size-3" /></Link>}
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">fontes: {a.sources}</p>
    </div>
  )
}

// Conversa do Ask AI (mock): chips do contexto pinned, banner quando a tela muda, sugestões, mensagens,
// status operacional observável e composer. Respostas roteirizadas em src/mocks/ask.ts.
export function AskThread({ company, period, messages, onMessages, className, onNavigate }: { company: string; period: string; messages: Message[]; onMessages: (m: Message[]) => void; className?: string; onNavigate?: () => void }) {
  const { screen, pinned, repin } = useAskContext()
  const describe = (c: AskScreenContext) => [c.scope, ...(c.details ?? []).slice(0, 1)].join(" · ")
  const updateContext = () => {
    // Sem esta linha, as respostas antigas ficariam sob chips de outra tela — o passado mudaria de assunto.
    if (messages.length > 0 && pinned) {
      onMessages([...messages, { id: nextId("s"), role: "system" as const, text: `Contexto atualizado: ${describe(pinned)} → ${describe(screen)}. As respostas acima seguem valendo para o contexto anterior.`, at: stamp() }])
    }
    repin()
  }
  const ctx = pinned ?? screen
  const stale = !sameContext(pinned, screen)
  // A resposta lê o estado vivo da sessão: um achado decidido ou uma fonte desconectada mudam o que ela diz.
  const live = useAskLive()
  const [status, setStatus] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const bottom = useRef<HTMLDivElement>(null)
  const composer = useRef<HTMLInputElement>(null)
  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }) }, [messages, status])
  // O campo fica desabilitado durante o status; quando a resposta chega ele recupera o foco,
  // senão quem usa teclado é devolvido ao body a cada pergunta.
  useEffect(() => { if (!status) composer.current?.focus() }, [status])

  const ask = (q: string) => {
    if (!q.trim() || status) return
    const now = stamp()
    const next = [...messages, { id: nextId("u"), role: "user" as const, text: q, at: now }]
    onMessages(next)
    setDraft("")
    let i = 0
    const steps = statusStepsFor(ctx)
    const answer = answerFor(ctx, q, period, live)
    setStatus(steps[0])
    const tick = setInterval(() => {
      i += 1
      if (i < steps.length) setStatus(steps[i])
      else { clearInterval(tick); setStatus(null); onMessages([...next, { id: nextId("a"), role: "assistant", answer, at: now }]) }
    }, 350)
  }

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div className="flex flex-col gap-2 border-b px-4 py-3">
        <div className="flex items-center justify-between"><span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Contexto fixado</span>{messages.length > 0 && <button type="button" className="text-[11px] text-muted-foreground hover:text-foreground hover:underline" onClick={() => { onMessages([]); repin() }}>nova conversa</button>}</div>
        <ContextChips ctx={ctx} company={company} period={period} />
        {stale && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/60 px-2.5 py-2 text-xs" data-slot="stale-banner">
            <span className="text-muted-foreground">Tela atual: <span className="text-foreground">{[screen.scope, ...(screen.details ?? []).slice(0, 1)].join(" · ")}</span></span>
            <span className="flex gap-1"><Button size="xs" variant="outline" onClick={updateContext}>Atualizar contexto</Button><Button size="xs" variant="ghost" onClick={() => { onMessages([]); repin() }}>Nova conversa</Button></span>
          </div>
        )}
      </div>
      {/* A conversa é uma região viva: sem isso a resposta nunca é anunciada a quem usa leitor de tela. */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-3" role="log" aria-live="polite" aria-label="Conversa">
        {messages.length === 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Sugestões</span>
            {suggestionsFor(ctx).map((s) => <button key={s} type="button" onClick={() => ask(s)} className="rounded-md px-2 py-1 text-left text-sm hover:bg-muted">· {s}</button>)}
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("flex flex-col gap-1.5", m.role === "user" && "border-t pt-4 first:border-0 first:pt-0")}>
            {m.role === "user" ? (
              <p className="text-sm">
                <span className="text-muted-foreground">Você, {m.at}: </span>
                {m.text}
              </p>
            ) : m.role === "system" ? (
              <p className="rounded-md bg-muted/60 px-2.5 py-1.5 text-xs text-muted-foreground">{m.text}</p>
            ) : (
              m.answer && <AnswerBlocks a={m.answer} onNavigate={onNavigate} />
            )}
          </div>
        ))}
        {status && <p className="flex items-center gap-2 text-xs text-muted-foreground" data-slot="status" role="status"><span aria-hidden className="inline-block size-1.5 animate-pulse rounded-full bg-foreground" />{status}</p>}
        <div ref={bottom} />
      </div>
      <form className="flex items-center gap-2 border-t px-4 py-3" onSubmit={(e) => { e.preventDefault(); ask(draft) }}>
        <Input id="ask-composer" ref={composer} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Pergunte sobre ${ctx.details?.[0]?.replace(/^\w+: /, "") ?? ctx.scope}…`} aria-label="Pergunte sobre os dados desta tela" disabled={!!status} />
        <Button type="submit" size="icon-sm" variant="ghost" aria-label="Enviar" disabled={!draft.trim() || !!status}><CornerDownLeft /></Button>
      </form>
    </div>
  )
}
