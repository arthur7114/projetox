import { ArrowRight, Star } from "lucide-react"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { Sparkline } from "@/features/home/components/sparkline"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import type { HomeData } from "@/features/home/variants/data"
import { anterior, seriesByKpi } from "@/features/home/variants/series"
import { cn } from "@/lib/utils"
import { period, type Kpi } from "@/mocks/seed"

const tone = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const

/** Coluna de métrica: rótulo, valor, período anterior e a forma da série. Sem moldura. */
function Coluna({ k, serie }: { k: Kpi; serie?: { values: number[]; goal?: number } }) {
  const antes = anterior(k.value, k.delta)
  return (
    <Link
      to={k.to}
      className="group -mx-2 flex min-w-0 flex-col gap-1 rounded-lg px-2 py-2 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="text-xs text-muted-foreground">{k.label}</span>
      <span className="font-heading text-[28px] leading-none font-semibold tracking-tight tabular-nums">{k.value}</span>
      <span className="flex flex-wrap items-baseline gap-x-2 text-xs">
        <span className={cn("font-medium tabular-nums", tone[k.deltaTone])}>{k.delta}</span>
        {antes && <span className="text-muted-foreground tabular-nums">de {antes}</span>}
      </span>
      {serie && <Sparkline values={serie.values} goal={serie.goal} label={k.label} />}
      <span className="text-xs text-muted-foreground">
        {k.goal ? (
          <>
            <span aria-hidden className={cn("mr-1 inline-block size-1.5 rounded-full align-middle", k.goal.status === "on-track" ? "bg-emerald-600" : k.goal.status === "at-risk" ? "bg-amber-600" : "bg-destructive")} />
            {k.goal.label}
          </>
        ) : (
          <span className="group-hover:underline">definir meta</span>
        )}
      </span>
    </Link>
  )
}

/**
 * Versão E — o número carrega o próprio contexto.
 *
 * Lição da home da Stripe: cada métrica mostra valor, período anterior e a forma da série, e com isso
 * responde sozinha "isso é bom?". Não sobra motivo para um bloco de gráfico separado nem para barra
 * de ritmo. Sem moldura em volta dos grupos: a superfície é contínua e quem separa Loja de Mídia é o
 * rótulo mais o espaço.
 */
export function HomeE({ d }: { d: HomeData }) {
  const s = seriesByKpi()
  const loja = d.kpis.filter((k) => k.domain === "commerce")
  const midia = d.kpis.filter((k) => k.domain === "growth")
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-7">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="font-heading text-xl font-semibold tracking-tight">Início</h1>
        <p className="text-xs text-muted-foreground">
          {period.label} · dados até {period.dataUntil}
        </p>
      </header>

      <div className="@container">
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 @2xl:grid-cols-2">
          {[
            { label: "Loja", to: "/commerce", items: loja },
            { label: "Mídia", to: "/performance", items: midia },
          ].map((g) => (
            <section key={g.label} aria-label={g.label} className="flex min-w-0 flex-col gap-3">
              <div className="flex items-baseline justify-between gap-3 border-b pb-2">
                <h2 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{g.label}</h2>
                <Link to={g.to} className="rounded-sm text-xs font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                  abrir
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-4 @max-lg:grid-cols-1">
                {g.items.map((k) => (
                  <Coluna key={k.id} k={k} serie={s[k.id]} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-10 gap-y-8 border-t pt-6 lg:grid-cols-2 lg:divide-x lg:divide-border">
        <section aria-labelledby="acao" className="flex min-w-0 flex-col gap-2 lg:pr-10">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="acao" className="font-heading text-base font-semibold tracking-tight">
              Precisa de ação
            </h2>
            <Link to="/intelligence" className="rounded-sm text-xs font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              ver todos · {d.attention.total}
            </Link>
          </div>
          <ul className="flex flex-col divide-y divide-border/70">
            {d.attention.items.map((i) => (
              <li key={i.id}>
                <Link to={i.to} className="group flex gap-3 py-3 outline-none first:pt-1 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                  <SeverityMark severity={i.severity} className="h-5 shrink-0" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-semibold tracking-tight">{i.title}</span>
                      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-primary group-hover:underline">
                        Investigar
                        <ArrowRight aria-hidden className="size-3" />
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {i.entity} · {i.source} · há {i.since}
                    </span>
                    <span className="text-sm text-foreground/80">
                      <span className="text-muted-foreground">dado: </span>
                      {i.evidence}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="mudou" className="flex min-w-0 flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="mudou" className="font-heading text-base font-semibold tracking-tight">
              O que mudou
            </h2>
            <span className="text-xs text-muted-foreground">IA · {d.changes.length} mudanças</span>
          </div>
          <ol className="flex flex-col divide-y divide-border/70">
            {d.changes.map((c) => (
              <li key={c.id} className="flex flex-col gap-1 py-3 first:pt-1">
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

      <section aria-labelledby="oport" className="flex flex-col gap-2 border-t pt-4">
        <h2 id="oport" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          Oportunidades · {d.opportunities.length}
        </h2>
        <ul className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
          {d.opportunities.map((o) => (
            <li key={o.id}>
              <Link to={o.to} className="group -mx-2 flex items-baseline gap-2 rounded-lg px-2 py-2 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring">
                <Star aria-hidden className="size-3.5 shrink-0 translate-y-0.5 text-muted-foreground" />
                <span className="min-w-0 text-sm">
                  <span className="font-medium">{o.title}</span> <span className="text-muted-foreground">{o.evidence}</span>{" "}
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-primary group-hover:underline">
                    {o.actionLabel}
                    <ArrowRight aria-hidden className="size-3" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
