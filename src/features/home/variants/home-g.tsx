import { ArrowRight, Star } from "lucide-react"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { Sparkline } from "@/features/home/components/sparkline"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import type { HomeData } from "@/features/home/variants/data"
import { seriesByKpi } from "@/features/home/variants/series"
import { cn } from "@/lib/utils"
import { period } from "@/mocks/seed"

const tone = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const

/**
 * Versão G — o painel denso.
 *
 * Lição da redesenha do Linear: reduzir ruído e aumentar densidade ao mesmo tempo, com alinhamento
 * obsessivo. O estado vira tabela de métricas — rótulo à esquerda, números alinhados à direita, uma
 * régua só para as seis linhas —, e as duas colunas de trabalho usam a mesma régua. Tipo menor,
 * linhas mais apertadas, nenhuma moldura: tudo cabe numa tela, para quem abre isto dez vezes por dia.
 */
export function HomeG({ d }: { d: HomeData }) {
  const s = seriesByKpi()
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="font-heading text-lg font-semibold tracking-tight">Início</h1>
        <p className="text-xs text-muted-foreground">
          {period.label} · dados até {period.dataUntil}
        </p>
      </header>

      {/* Tabela de métricas: mesma régua de colunas para as seis linhas, números à direita. */}
      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
        {[
          { label: "Loja", to: "/commerce", items: d.kpis.filter((k) => k.domain === "commerce") },
          { label: "Mídia", to: "/performance", items: d.kpis.filter((k) => k.domain === "growth") },
        ].map((g) => (
          <section key={g.label} aria-label={g.label} className="flex min-w-0 flex-col">
            <div className="flex items-baseline justify-between gap-3 border-b pb-1.5">
              <h2 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{g.label}</h2>
              <Link to={g.to} className="rounded-sm text-xs font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                abrir
              </Link>
            </div>
            <ul className="divide-y divide-border/60">
              {g.items.map((k) => (
                <li key={k.id}>
                  <Link
                    to={k.to}
                    className="grid grid-cols-[minmax(0,1fr)_6rem_3.5rem_6rem] items-center gap-x-3 py-1.5 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  >
                    <span className="min-w-0 truncate text-sm">{k.label}</span>
                    <span className="text-right text-sm font-medium whitespace-nowrap tabular-nums">{k.value}</span>
                    <span className={cn("text-right text-xs tabular-nums", tone[k.deltaTone])}>{k.delta}</span>
                    <span className="flex items-center justify-end gap-1.5">
                      {s[k.id] && (
                        <span className="w-16">
                          <Sparkline values={s[k.id].values} goal={s[k.id].goal} label={k.label} />
                        </span>
                      )}
                      {k.goal ? (
                        <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", k.goal.status === "on-track" ? "bg-emerald-600" : k.goal.status === "at-risk" ? "bg-amber-600" : "bg-destructive")} />
                      ) : (
                        <span aria-hidden className="size-1.5 shrink-0 rounded-full border border-brand-slate" />
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-12">
        <section aria-labelledby="acao" className="flex min-w-0 flex-col lg:col-span-7">
          <div className="flex items-baseline justify-between gap-3 border-b pb-1.5">
            <h2 id="acao" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              Precisa de ação · {d.attention.total}
            </h2>
            <Link to="/intelligence" className="rounded-sm text-xs font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              ver todos
            </Link>
          </div>
          <ul className="divide-y divide-border/60">
            {d.attention.items.map((i) => (
              <li key={i.id}>
                <Link
                  to={i.to}
                  className="group grid grid-cols-[1rem_minmax(0,1fr)_auto] items-baseline gap-x-2.5 py-2 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <SeverityMark severity={i.severity} className="h-4" />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium">{i.title}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {i.entity} · {i.source} · há {i.since} · {i.evidence}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-primary group-hover:underline">
                    Investigar
                    <ArrowRight aria-hidden className="size-3" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-baseline justify-between gap-3 border-b pb-1.5">
            <h2 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Oportunidades · {d.opportunities.length}</h2>
          </div>
          <ul className="divide-y divide-border/60">
            {d.opportunities.map((o) => (
              <li key={o.id}>
                <Link
                  to={o.to}
                  className="group grid grid-cols-[1rem_minmax(0,1fr)_auto] items-baseline gap-x-2.5 py-2 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <Star aria-hidden className="size-3.5 translate-y-0.5 text-muted-foreground" />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium">{o.title}</span>
                    <span className="truncate text-xs text-muted-foreground">{o.evidence}</span>
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-primary group-hover:underline">
                    {o.actionLabel}
                    <ArrowRight aria-hidden className="size-3" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="mudou" className="flex min-w-0 flex-col lg:col-span-5">
          <div className="flex items-baseline justify-between gap-3 border-b pb-1.5">
            <h2 id="mudou" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              O que mudou
            </h2>
            <span className="text-xs text-muted-foreground">IA · {d.changes.length}</span>
          </div>
          <ol className="divide-y divide-border/60">
            {d.changes.map((c) => (
              <li key={c.id} className="flex flex-col gap-0.5 py-2">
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
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
