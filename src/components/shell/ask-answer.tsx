import { useState, type ReactNode } from "react"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import type { AskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AnswerFeedback } from "@/features/ask-ai/answer-feedback"
import { cn } from "@/lib/utils"
import type { Answer, Feedback } from "@/lib/ia/resposta"

// Blocos de domínio da resposta da IA (PD-016), fora do chat: usados pela conversa do Perguntar à IA
// (`ask-conversation.tsx`, sobre AI Elements) e pelo resultado entregue por um resumo da IA (Relatórios · PD-066).

/** Chips visíveis antes de "+N": empresa, tela, período e o primeiro detalhe. */
const CHIPS_VISIVEIS = 4

export function ContextChips({ ctx, company, period, compact = false }: { ctx: AskScreenContext; company: string; period: string; compact?: boolean }) {
  // Uma linha por padrão: a lista inteira de uma tela como Desempenho chegava a 14 chips (~300px) antes da
  // primeira sugestão. O resto abre em "+N" (revisão de slop · 2026-09-23).
  const [todos, setTodos] = useState(false)
  // Sem repetição: uma visão pode citar o mesmo KPI no destaque e num cartão (a Demanda da clínica cita o CPL duas vezes).
  const chips = [...new Set([company, ctx.scope, period, ...(ctx.details ?? [])])]
  const escondidos = chips.length - CHIPS_VISIVEIS
  const visiveis = todos || escondidos <= 0 ? chips : chips.slice(0, CHIPS_VISIVEIS)
  return (
    // Fechada, a lista é uma linha só: o último chip visível encolhe com reticências e o "+N" não cai sozinho na linha de baixo.
    <ul className={cn("flex gap-1", todos ? "flex-wrap" : "min-w-0 flex-nowrap", compact && "gap-x-1 gap-y-1")} data-slot="ask-context" aria-label="Contexto da conversa">
      {visiveis.map((c, i) => (
        <li key={c} title={c} className={cn("rounded-md border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground", !todos && (i === visiveis.length - 1 ? "min-w-0 truncate" : "shrink-0"))}>
          {c}
        </li>
      ))}
      {escondidos > 0 && (
        <li className="shrink-0">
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
  showSources = true,
  widgets,
  onRetry,
}: {
  a: Answer
  onNavigate?: () => void
  /** Linha "Para aprofundar" com o playbook ou a formação do assunto (`a.related`). */
  showRelated?: boolean
  /** Avaliação guardada na mensagem. Sem `onFeedback`, os botões não aparecem. */
  feedback?: Feedback
  onFeedback?: (f: Feedback | undefined) => void
  /** Na conversa as fontes vão para o `Sources` do AI Elements, com o link de onde conferir. */
  showSources?: boolean
  /** Entre a evidência e os números: os widgets da resposta (PD-104). */
  widgets?: ReactNode
  /** A IA não entregou: "Tentar de novo" manda a mesma pergunta. */
  onRetry?: () => void
}) {
  const fontes = (className?: string) => <p className={cn("min-w-0 text-[11px] text-muted-foreground", className)}>fontes: {a.sources}</p>
  return (
    <div className="flex flex-col gap-3" data-slot="answer">
      {a.note && <p className="rounded-md bg-muted/60 px-2.5 py-1.5 text-xs text-foreground/80">{a.note}</p>}
      <div className="flex flex-col gap-1.5">
        {/* Saudação e falha não são dado (defeito da reunião de 19/10): o texto vai sem o rótulo "dado:". */}
        {a.evidence.dado && (a.tipo ? <p className={cn("text-[13px] leading-snug", a.tipo === "falha" ? "text-muted-foreground" : "font-medium")}>{a.evidence.dado}</p> : <EvidenceLine layer="dado" compact strong>{a.evidence.dado}</EvidenceLine>)}
        {a.evidence.interpretacao && <EvidenceLine layer="interpretacao" compact>{a.evidence.interpretacao}</EvidenceLine>}
        {a.evidence.hipotese && <EvidenceLine layer="hipotese" compact>{a.evidence.hipotese}</EvidenceLine>}
        {a.evidence.recomendacao && <EvidenceLine layer="recomendacao" compact>{a.evidence.recomendacao}</EvidenceLine>}
      </div>
      {a.tipo === "falha" && onRetry && (
        <Button type="button" variant="outline" size="xs" className="self-start" onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
      {widgets}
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
          {a.actions?.map((ac) => <Link to={ac.to} onClick={onNavigate} key={ac.label} className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>{ac.label}</Link>)}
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
          {showSources ? fontes("pt-1") : <span />}
          <AnswerFeedback value={feedback} onChange={onFeedback} label="Avaliar esta resposta" />
        </div>
      ) : (
        showSources && fontes()
      )}
    </div>
  )
}
