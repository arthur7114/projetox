import { kpiOfMetric } from "@/lib/kpi-goal"
import { PERIOD_ELAPSED, type Goal, type GoalUnit } from "@/mocks/misc"
import { PLATFORMS, campaigns, dailySeries, type Platform } from "@/mocks/performance"
import { trend, type TrendPoint } from "@/mocks/seed"

// Projeção do mês nas métricas que acumulam (Q42 B): análise preditiva simples, uma função só para Metas, o
// Início (Q34 B) e o contexto do Perguntar à IA. É estimativa, nunca garantia (PRD § 23): a tela diz o método.

/** Dias do período (1–30 set) e dias com dado (até 19 set), na mesma conta de `PERIOD_ELAPSED`. */
const DIAS = 30
const RESTANTES = DIAS - Math.round(PERIOD_ELAPSED * DIAS)

export type Projection = {
  /** Fechamento do mês no ritmo do mês: atual ÷ período decorrido. É o número que o Início mostra. */
  value: number
  /** Faixa entre o ritmo do mês e o dos últimos 7 dias, em ordem crescente. `null` sem série diária. */
  range: [number, number] | null
}

/** Ritmo do mês: o que acumulou até o dia do dado, esticado para o mês inteiro. */
export const projectLinear = (current: number, elapsed = PERIOD_ELAPSED) => (elapsed > 0 ? current / elapsed : current)

/**
 * Com série acumulada por dia (o último ponto é o dia do dado), a outra ponta da faixa é o ritmo dos últimos 7
 * dias: atual + média dos 7 últimos incrementos × dias que faltam. A série vem do mesmo seed do `atual`; se os dois
 * divergirem (meta guardada com outro número), a série vale pela forma e é escalada para o atual.
 */
export function projectFromSeries(current: number, cumulative: number[]): Projection {
  const value = projectLinear(current)
  const n = cumulative.length
  if (n < 8 || !cumulative[n - 1]) return { value, range: null }
  const ritmo7 = (cumulative[n - 1] - cumulative[n - 8]) / 7
  const recente = current + ritmo7 * (current / cumulative[n - 1]) * RESTANTES
  return { value, range: [Math.min(value, recente), Math.max(value, recente)] }
}

/** Série acumulada da empresa no Início (receita · investimento · conversões ou leads · pedidos). */
const TREND_KEY: Record<string, keyof Omit<TrendPoint, "day">> = { revenue: "revenue", spend: "spend", leads: "leads", orders: "orders" }

// Investimento diário por plataforma, do mesmo seed do Desempenho, acumulado dia a dia. Calculado uma vez.
const porPlataforma = new Map<Platform, number[]>()
function platformSpend(p: Platform): number[] {
  const pronto = porPlataforma.get(p)
  if (pronto) return pronto
  let soma = 0
  const serie = dailySeries(campaigns.filter((c) => c.platform === p)).map((d) => (soma += d.spend))
  porPlataforma.set(p, serie)
  return serie
}

/** Série diária da meta, quando o seed tem: empresa (pelo KPI) ou orçamento de uma plataforma. */
function seriesOf(g: Goal): number[] | null {
  const plataforma = PLATFORMS.find((p) => p === g.scope.label)
  if (plataforma) return kpiOfMetric(g.metric) === "spend" ? platformSpend(plataforma) : null
  // Meta de empresa sem `kpi` (uma segunda meta da mesma métrica) lê a mesma série pelo nome da métrica.
  const kpi = g.kpi ?? (g.scope.label.startsWith("Empresa") ? kpiOfMetric(g.metric) : undefined)
  const key = kpi ? TREND_KEY[kpi] : undefined
  if (!key) return null
  const serie = trend.points.map((p) => p[key])
  // Empresa sem loja tem a série de receita e pedidos zerada: sem série, sem faixa.
  return serie.some((v) => v > 0) ? serie : null
}

/** Projeção de uma meta cumulativa com dado; `null` para métrica de taxa ou meta sem dado da fonte. */
export function goalProjection(g: Goal): Projection | null {
  if (!g.cumulative || g.current === null) return null
  const serie = seriesOf(g)
  return serie ? projectFromSeries(g.current, serie) : { value: projectLinear(g.current), range: null }
}

/** Projeção arredondada para leitura: dinheiro na centena (R$ 66.300), contagem na unidade. */
export function roundProjected(v: number, unit: GoalUnit): number {
  if (unit === "brl") return Math.abs(v) >= 1_000 ? Math.round(v / 100) * 100 : Math.round(v)
  if (unit === "int") return Math.round(v)
  return Math.round(v * 10) / 10
}

const numero = (v: number, unit: GoalUnit) => (unit === "brl" || unit === "int" ? roundProjected(v, unit).toLocaleString("pt-BR") : roundProjected(v, unit).toFixed(1).replace(".", ","))
const sufixo: Record<GoalUnit, string> = { brl: "", int: "", x: "x", pct: "%" }

/** "R$ 66.300" · "734". */
export function formatProjected(v: number, unit: GoalUnit): string {
  return `${unit === "brl" ? "R$\u00a0" : ""}${numero(v, unit)}${sufixo[unit]}`
}

/** A faixa quando há ("R$ 66.300–68.800" · "720–734"); sem faixa, ou com as duas pontas iguais, o valor. */
export function formatProjection(p: Projection, unit: GoalUnit): string {
  if (!p.range) return formatProjected(p.value, unit)
  const [lo, hi] = p.range.map((v) => numero(v, unit))
  if (lo === hi) return formatProjected(p.value, unit)
  return `${unit === "brl" ? "R$\u00a0" : ""}${lo}–${hi}${sufixo[unit]}`
}
