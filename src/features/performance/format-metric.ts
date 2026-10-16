import { fmt } from "@/lib/format"

/** As métricas do Explorador dos Dashboards. */
export type MetricKey = "spend" | "conversions" | "cpl" | "roas" | "impressions" | "clicks" | "ctr" | "cpm" | "cpc"

/** Custo por clique tem centavos ("R$ 2,29"): em reais inteiros, R$ 2 e R$ 2,49 pareceriam o mesmo. */
const centavos = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 })

// CTR com uma casa e CPM em reais inteiros, a mesma precisão do Início (1,4% · R$ 32).
export function formatMetric(m: MetricKey, v: number): string {
  if (m === "spend" || m === "cpl" || m === "cpm") return fmt.brl(v)
  if (m === "cpc") return centavos.format(v)
  if (m === "conversions" || m === "impressions" || m === "clicks") return fmt.int(Math.round(v))
  if (m === "ctr") return fmt.pct(v, 1)
  return fmt.multiple(v)
}

/** Frequência (impressões ÷ alcance) com uma casa: "3,8", como nos achados. */
export const formatFrequency = (v: number) => v.toFixed(1).replace(".", ",")
