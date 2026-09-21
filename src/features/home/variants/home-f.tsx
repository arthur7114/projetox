import { ArrowRight } from "lucide-react"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import type { HomeData } from "@/features/home/variants/data"
import { cn } from "@/lib/utils"
import { period } from "@/mocks/seed"

const tone = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const

/**
 * Versão F — a fila.
 *
 * Leva a tese do produto ao limite: um centro de comando não é um painel de gráficos, é uma fila
 * priorizada. O estado encolhe para uma régua de números no topo, sem número gigante e sem gráfico,
 * e todo o resto da página é uma coluna só, ordenada por severidade, onde cada linha traz a evidência
 * inteira e a ação. É a leitura de uma caixa de entrada: você desce até acabar.
 */
export function HomeF({ d }: { d: HomeData }) {
  // Um fluxo só: o que precisa de ação primeiro, depois o que mudou, depois oportunidade.
  const fila = [
    ...d.attention.items.map((i) => ({ kind: "acao" as const, key: i.id, acao: i, opo: null })),
    ...d.changes.map((c) => ({ kind: "mudanca" as const, key: c.id, mudanca: c })),
    ...d.opportunities.map((o) => ({ kind: "oportunidade" as const, key: o.id, acao: null, opo: o })),
  ]

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="font-heading text-xl font-semibold tracking-tight">Início</h1>
        <p className="text-xs text-muted-foreground">
          {period.label} · dados até {period.dataUntil}
        </p>
      </header>

      {/* Régua de estado: os seis números numa linha, sem virar bloco. Quem quer analisar clica. */}
      <ul className="flex flex-wrap items-baseline gap-x-6 gap-y-2 border-y py-3 text-sm">
        {d.kpis.map((k) => (
          <li key={k.id}>
            <Link to={k.to} className="group -mx-1 inline-flex items-baseline gap-1.5 rounded-sm px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="text-xs text-muted-foreground group-hover:text-foreground">{k.label}</span>
              <span className="font-medium tabular-nums">{k.value}</span>
              <span className={cn("text-xs tabular-nums", tone[k.deltaTone])}>{k.delta}</span>
              {k.goal && <span aria-hidden className={cn("size-1.5 rounded-full", k.goal.status === "on-track" ? "bg-emerald-600" : k.goal.status === "at-risk" ? "bg-amber-600" : "bg-destructive")} />}
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="fila" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="fila" className="font-heading text-base font-semibold tracking-tight">
            {d.attention.total} precisam de ação · {d.changes.length} mudanças · {d.opportunities.length} oportunidades
          </h2>
          <Link to="/intelligence" className="rounded-sm text-xs font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            abrir Inteligência
          </Link>
        </div>

        <ul className="flex flex-col divide-y divide-border/70 border-t">
          {fila.map((linha) => {
            if (linha.kind === "mudanca") {
              const c = linha.mudanca
              return (
                <li key={linha.key} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 py-3.5">
                  <span className="pt-px text-[11px] font-medium tracking-wide text-muted-foreground uppercase">mudança</span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <EvidenceLine layer="dado" strong compact>
                      {c.dado}
                    </EvidenceLine>
                    {c.interpretacao && (
                      <EvidenceLine layer="interpretacao" compact>
                        {c.interpretacao}
                      </EvidenceLine>
                    )}
                    {c.hipotese && (
                      <EvidenceLine layer="hipotese" compact>
                        {c.hipotese}
                      </EvidenceLine>
                    )}
                    {c.recomendacao && (
                      <EvidenceLine layer="recomendacao" compact>
                        {c.recomendacao}
                      </EvidenceLine>
                    )}
                  </span>
                </li>
              )
            }
            const acao = linha.kind === "acao"
            const i = acao ? linha.acao : linha.opo
            return (
              <li key={linha.key}>
                <Link
                  to={i.to}
                  className="group grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 py-3.5 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <span className="flex items-start gap-1.5 pt-px text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    <SeverityMark severity={acao ? linha.acao.severity : "opportunity"} className="h-4 shrink-0" />
                    {linha.kind === "acao" ? "ação" : "oportunidade"}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-semibold tracking-tight">{i.title}</span>
                      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-primary group-hover:underline">
                        {acao ? "Investigar" : linha.opo.actionLabel}
                        <ArrowRight aria-hidden className="size-3" />
                      </span>
                    </span>
                    {acao && (
                      <span className="text-xs text-muted-foreground">
                        {linha.acao.entity} · {linha.acao.source} · há {linha.acao.since}
                      </span>
                    )}
                    <span className="text-sm text-foreground/80">
                      <span className="text-muted-foreground">dado: </span>
                      {i.evidence}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
