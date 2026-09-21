import { ArrowRight, Star } from "lucide-react"
import { Link } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { KpiCell } from "@/components/domain/kpi-cell"
import { Pace } from "@/features/home/components/pace"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import type { HomeData } from "@/features/home/variants/data"
import { period, type Domain, type Kpi } from "@/mocks/seed"

/** Painel de domínio: LOJA e MÍDIA deixam de ser metade de uma faixa e viram dois blocos legíveis. */
function Painel({ domain, label, to, items }: { domain: Domain; label: string; to: string; items: Kpi[] }) {
  return (
    <section aria-label={label} data-domain={domain} className="@container flex min-w-0 flex-col gap-3 rounded-xl border p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{label}</h2>
        <Link to={to} className="rounded-sm text-xs font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          abrir
        </Link>
      </div>
      <div className="grid grid-cols-3 gap-4 @max-md:grid-cols-1 @max-md:gap-3">
        {items.map((k) => (
          <KpiCell key={k.id} label={k.label} value={k.value} delta={k.delta} deltaTone={k.deltaTone} goal={k.goal} to={k.to} />
        ))}
      </div>
    </section>
  )
}

/**
 * Versão D — a página recomposta.
 *
 * O problema não era o topo: eram quatro faixas de largura total, empilhadas, separadas por régua,
 * todas com a mesma densidade — um relatório impresso, não um centro de comando. Aqui a página vira
 * grade: dois painéis de estado em cima, duas colunas de trabalho embaixo (o que precisa de ação e o
 * que mudou, com o mesmo peso, porque são as duas coisas que se lê de fato), e uma tira de
 * oportunidades fechando. O gráfico sai: duas curvas monotônicas cobravam 300px para repetir o
 * KPI. No lugar entra ritmo — quanto do alvo já foi feito contra quanto do mês já passou. As réguas horizontais saem; quem estrutura agora é a coluna.
 */
export function HomeD({ d }: { d: HomeData }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="font-heading text-xl font-semibold tracking-tight">Início</h1>
        <p className="text-xs text-muted-foreground">
          {period.label} · dados até {period.dataUntil}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Painel domain="commerce" label="Loja" to="/commerce" items={d.kpis.filter((k) => k.domain === "commerce")} />
        <Painel domain="growth" label="Mídia" to="/performance" items={d.kpis.filter((k) => k.domain === "growth")} />
      </div>

      <Pace revenue={d.trend.points[d.trend.points.length - 1].revenue} revenueGoal={d.trend.goal} spend={d.trend.points[d.trend.points.length - 1].spend} budget={45_000} />

      {/* As duas colunas de trabalho. Divisor vertical em vez de régua horizontal: a página é grade. */}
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
          {d.attention.items.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">Tudo dentro do esperado.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border/70">
              {d.attention.items.map((i) => (
                <li key={i.id}>
                  <Link
                    to={i.to}
                    className="group flex gap-3 py-3 outline-none first:pt-1 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  >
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
          )}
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

      {/* Tira de fechamento: oportunidade é leitura curta, não merece seção de largura total. */}
      <section aria-labelledby="oport" className="flex flex-col gap-2 border-t pt-4">
        <h2 id="oport" className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          Oportunidades · {d.opportunities.length}
        </h2>
        <ul className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
          {d.opportunities.map((o) => (
            <li key={o.id}>
              <Link
                to={o.to}
                className="group -mx-2 flex items-baseline gap-2 rounded-lg px-2 py-2 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Star aria-hidden className="size-3.5 shrink-0 translate-y-0.5 text-muted-foreground" />
                <span className="min-w-0 text-sm">
                  <span className="font-medium">{o.title}</span>{" "}
                  <span className="text-muted-foreground">{o.evidence}</span>{" "}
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
