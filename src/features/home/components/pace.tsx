import { fmt } from "@/lib/format"
import { PERIOD_ELAPSED } from "@/mocks/misc"
import { period } from "@/mocks/seed"

type Linha = { label: string; atual: number; alvo: number; alvoLabel: string; menorEMelhor?: boolean }

/**
 * Ritmo do mês, no lugar do gráfico de linhas acumuladas.
 *
 * O gráfico anterior cobrava mais de 300px para desenhar duas curvas monotônicas e dizer o que a
 * faixa de KPIs já dizia. A informação que faltava era outra: quanto do alvo já foi feito **contra
 * quanto do mês já passou**. Receita em 90% da meta com 63% do mês decorrido é estar adiantado;
 * investimento em 93% do orçamento no mesmo ponto é estar gastando rápido demais. A marca no trilho
 * é o ponto do período, e é ela que transforma a barra em leitura.
 */
function Barra({ l }: { l: Linha }) {
  const pct = Math.round((100 * l.atual) / l.alvo)
  const decorrido = Math.round(PERIOD_ELAPSED * 100)
  const adiantado = l.menorEMelhor ? pct <= decorrido : pct >= decorrido
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="font-medium">{l.label}</span>
        <span className="tabular-nums">{fmt.brl(l.atual)}</span>
        <span className="text-xs text-muted-foreground">
          de {l.alvoLabel} {fmt.brl(l.alvo)}
        </span>
        <span className={adiantado ? "ml-auto text-xs font-medium text-emerald-700" : "ml-auto text-xs font-medium text-amber-700"}>
          {pct}% · {adiantado ? "adiantado" : "acima do ritmo"}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${l.label}: ${pct}% de ${l.alvoLabel} com ${decorrido}% do período decorrido`}
        className="relative h-2 w-full overflow-hidden rounded-full border border-brand-slate/40 bg-background"
      >
        {/* Semântica de dado, não cor de marca: azul nunca significa bom nem ruim (DESIGN.md). */}
        <span className={adiantado ? "block h-full rounded-full bg-emerald-600" : "block h-full rounded-full bg-amber-600"} style={{ width: `${Math.min(100, pct)}%` }} />
        {/* Marca do período decorrido: sem ela a barra só repete o número. */}
        <span aria-hidden className="absolute inset-y-0 w-px bg-foreground" style={{ left: `${decorrido}%` }} />
      </div>
    </div>
  )
}

export function Pace({ revenue, revenueGoal, spend, budget }: { revenue: number; revenueGoal: number; spend: number; budget: number }) {
  return (
    <section aria-labelledby="ritmo" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="ritmo" className="font-sans text-sm font-medium text-muted-foreground">
          Ritmo do mês
        </h2>
        <span className="text-xs text-muted-foreground">
          {Math.round(PERIOD_ELAPSED * 100)}% do período · dados até {period.dataUntil}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2">
        <Barra l={{ label: "Receita", atual: revenue, alvo: revenueGoal, alvoLabel: "meta" }} />
        <Barra l={{ label: "Investimento", atual: spend, alvo: budget, alvoLabel: "orçamento", menorEMelhor: true }} />
      </div>
    </section>
  )
}
