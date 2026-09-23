import { ArrowRight } from "lucide-react"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import type { AskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import type { Answer } from "@/mocks/ask"

// Blocos de domínio da resposta da IA (PD-016), fora do chat: usados pela conversa do Perguntar à IA
// (`ask-conversation.tsx`, sobre AI Elements) e pela leitura entregue por uma rotina (Programação).

export function ContextChips({ ctx, company, period, compact = false }: { ctx: AskScreenContext; company: string; period: string; compact?: boolean }) {
  // Sem repetição: uma visão pode citar o mesmo KPI no destaque e num cartão (a Demanda da clínica cita o CPL duas vezes).
  const chips = [...new Set([company, ctx.scope, period, ...(ctx.details ?? [])])]
  return (
    <ul className={cn("flex flex-wrap gap-1", compact && "gap-x-1 gap-y-1")} data-slot="ask-context" aria-label="Contexto da conversa">
      {chips.map((c) => (
        <li key={c} className="rounded-md border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground">{c}</li>
      ))}
    </ul>
  )
}

/** Resposta no padrão de evidência; também é o corpo da leitura entregue por uma rotina. Na conversa as
 *  fontes vão para o `Sources` do AI Elements (`showSources={false}`), com o link de onde conferir. */
export function AnswerBlocks({ a, onNavigate, showSources = true }: { a: Answer; onNavigate?: () => void; showSources?: boolean }) {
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
      {showSources && <p className="text-[11px] text-muted-foreground">fontes: {a.sources}</p>}
    </div>
  )
}
