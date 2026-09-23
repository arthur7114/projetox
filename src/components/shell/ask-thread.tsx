import { CornerDownLeft, Plus } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link } from "react-router"

import { CreditsNote } from "@/components/domain/credits-note"
import { EvidenceLine } from "@/components/domain/evidence-line"
import { sameContext, useAskContext, type AskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AnswerFeedback } from "@/features/ask-ai"
import { cn } from "@/lib/utils"
import { useAskLive } from "@/app/use-ask-live"
import { useCredits } from "@/app/use-credits"
import { answerFor, statusStepsFor, suggestionsFor, type Answer, type Feedback, type Message } from "@/mocks/ask"
import { CUSTO_RESPOSTA } from "@/mocks/credits"

/** De quem a tela fala, para o placeholder: a entidade ou a visão; senão, o nome da tela. O `\w` antigo não
 * casava letra acentuada e o placeholder saía "Pergunte sobre Visão: E-commerce…" (revisão · 2026-09-23).
 * O detalhe de playbook abre com "Playbook: {título}" (Q37 A). */
const assunto = (ctx: AskScreenContext) => ctx.details?.[0]?.match(/^(?:Visão|Campanha|Produto|Achado|Formação|Playbook): (.+)$/u)?.[1] ?? ctx.scope

let seq = 0
// O contador recomeça a cada carga da página, e as conversas salvas (PD-036) guardam ids antigos: sem o
// carimbo de tempo, a pergunta nova de uma conversa retomada repetia o id de outra e a avaliação de uma
// resposta marcava as duas.
const nextId = (p: string) => `${p}-${Date.now().toString(36)}-${++seq}`
const stamp = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

/** Chips visíveis antes de "+N": empresa, tela, período e o primeiro detalhe. */
const CHIPS_VISIVEIS = 4

export function ContextChips({ ctx, company, period, compact = false }: { ctx: AskScreenContext; company: string; period: string; compact?: boolean }) {
  // Uma linha por padrão: a lista inteira de uma tela como Desempenho chegava a 14 chips (~300px) antes da
  // primeira sugestão. O resto abre em "+N" (revisão de slop · 2026-09-23).
  const [todos, setTodos] = useState(false)
  const chips = [company, ctx.scope, period, ...(ctx.details ?? [])]
  const escondidos = chips.length - CHIPS_VISIVEIS
  const visiveis = todos || escondidos <= 0 ? chips : chips.slice(0, CHIPS_VISIVEIS)
  return (
    <ul className={cn("flex flex-wrap gap-1", compact && "gap-x-1 gap-y-1")} data-slot="ask-context" aria-label="Contexto da conversa">
      {visiveis.map((c) => (
        <li key={c} className="rounded-md border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground">{c}</li>
      ))}
      {escondidos > 0 && (
        <li>
          <button type="button" onClick={() => setTodos((v) => !v)} aria-expanded={todos} className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            {todos ? "Mostrar menos" : `+${escondidos}`}
          </button>
        </li>
      )}
    </ul>
  )
}

const LINK_TEXTO = "rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"

/**
 * Resposta no padrão de evidência; também é o corpo da leitura entregue por uma rotina. Na conversa a resposta
 * termina com "Para aprofundar" e com Útil / Não útil (Q44 A); a leitura da rotina não passa essas props e
 * mostra só o corpo.
 */
export function AnswerBlocks({
  a,
  onNavigate,
  showRelated = false,
  feedback,
  onFeedback,
}: {
  a: Answer
  onNavigate?: () => void
  /** Linha "Para aprofundar" com o playbook ou a formação do assunto (`a.related`). */
  showRelated?: boolean
  /** Avaliação guardada na mensagem. Sem `onFeedback`, os botões não aparecem. */
  feedback?: Feedback
  onFeedback?: (f: Feedback | undefined) => void
}) {
  const fontes = (className?: string) => <p className={cn("min-w-0 text-[11px] text-muted-foreground", className)}>fontes: {a.sources}</p>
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
          {a.openInExplorer && <Link to={a.openInExplorer} onClick={onNavigate} className="rounded-sm text-xs font-medium underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">Abrir no Explorador</Link>}
        </div>
      )}
      {showRelated && a.related && (
        <p className="text-xs text-muted-foreground">
          Para aprofundar:{" "}
          <Link to={a.related.to} onClick={onNavigate} className={LINK_TEXTO}>
            {a.related.label}
          </Link>
        </p>
      )}
      {onFeedback ? (
        // A avaliação fecha a resposta na linha das fontes: quieta, à direita, sem frase própria.
        // `pt-1` alinha a primeira linha das fontes ao centro dos botões de 24px.
        <div className="flex items-start justify-between gap-2">
          {fontes("pt-1")}
          <AnswerFeedback value={feedback} onChange={onFeedback} label="Avaliar esta resposta" />
        </div>
      ) : (
        fontes()
      )}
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
      onMessages([...messages, { id: nextId("s"), role: "system" as const, text: `Contexto trocado para ${describe(screen)}. As respostas acima são sobre ${describe(pinned)}.`, at: stamp() }])
    }
    repin()
  }
  const ctx = pinned ?? screen
  const stale = !sameContext(pinned, screen)
  // A resposta lê o estado vivo da sessão: um achado decidido ou uma fonte desconectada mudam o que ela diz.
  const live = useAskLive()
  // Cada resposta gasta um crédito (PD-057); sem saldo a pergunta não sai e a nota acima do campo leva à compra.
  const { podeGastar, gastar } = useCredits()
  const semSaldo = !podeGastar(CUSTO_RESPOSTA)
  const [status, setStatus] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const bottom = useRef<HTMLDivElement>(null)
  const composer = useRef<HTMLInputElement>(null)
  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }) }, [messages, status])
  // O campo fica desabilitado durante o status; quando a resposta chega ele recupera o foco,
  // senão quem usa teclado é devolvido ao body a cada pergunta.
  useEffect(() => { if (!status) composer.current?.focus() }, [status])
  // A resposta chega depois do status operacional e entra nas mensagens de agora, não nas do momento da
  // pergunta: uma avaliação dada nesse meio-tempo se perderia (Q44 A). Se a conversa trocou (outra conversa
  // retomada, nova conversa), a resposta não entra na conversa errada.
  const latest = useRef(messages)
  useEffect(() => { latest.current = messages }, [messages])

  /** Útil / Não útil fica na própria mensagem: a conversa salva (PD-036) guarda a avaliação junto. */
  const avaliar = (id: string, feedback: Feedback | undefined) => onMessages(messages.map((m) => (m.id === id ? { ...m, feedback } : m)))

  const ask = (q: string) => {
    if (!q.trim() || status) return
    if (!gastar({ feature: "perguntar", amount: CUSTO_RESPOSTA, title: `“${q.trim()}”` })) return
    const now = stamp()
    const pergunta: Message = { id: nextId("u"), role: "user", text: q, at: now }
    onMessages([...messages, pergunta])
    setDraft("")
    let i = 0
    const steps = statusStepsFor(ctx)
    const answer = answerFor(ctx, q, period, live)
    setStatus(steps[0])
    const tick = setInterval(() => {
      i += 1
      if (i < steps.length) return setStatus(steps[i])
      clearInterval(tick)
      setStatus(null)
      const atual = latest.current
      if (atual.some((m) => m.id === pergunta.id)) onMessages([...atual, { id: nextId("a"), role: "assistant", answer, at: now }])
    }, 350)
  }

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div className="flex flex-col gap-2 border-b px-4 py-3">
        <div className="flex min-h-6 items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Contexto</span>
          {messages.length > 0 && (
            <Button type="button" variant="ghost" size="xs" onClick={() => { onMessages([]); repin() }}>
              <Plus data-icon="inline-start" />
              Nova conversa
            </Button>
          )}
        </div>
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
            <span className="text-xs font-medium text-muted-foreground">Sugestões</span>
            {suggestionsFor(ctx).map((s) => <button key={s} type="button" onClick={() => ask(s)} disabled={semSaldo} className="-mx-2 rounded-md px-2 py-1 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:text-muted-foreground disabled:hover:bg-transparent">{s}</button>)}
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
              m.answer && <AnswerBlocks a={m.answer} onNavigate={onNavigate} showRelated feedback={m.feedback} onFeedback={(f) => avaliar(m.id, f)} />
            )}
          </div>
        ))}
        {status && <p className="flex items-center gap-2 text-xs text-muted-foreground" data-slot="status" role="status"><span aria-hidden className="inline-block size-1.5 animate-pulse rounded-full bg-foreground" />{status}</p>}
        <div ref={bottom} />
      </div>
      {/* Saldo baixo ou esgotado (PD-057): uma nota só, acima do campo, em vez de uma a cada resposta. */}
      <CreditsNote compact className="mx-4 mb-3" />
      <form className="flex items-center gap-2 border-t px-4 py-3" onSubmit={(e) => { e.preventDefault(); ask(draft) }}>
        <Input id="ask-composer" ref={composer} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Pergunte sobre ${assunto(ctx)}…`} aria-label="Pergunte sobre os dados desta tela" disabled={!!status} />
        <Button type="submit" size="icon-sm" variant="ghost" aria-label="Enviar" disabled={!draft.trim() || !!status || semSaldo}><CornerDownLeft /></Button>
      </form>
    </div>
  )
}
