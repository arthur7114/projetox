import { fmt } from "@/lib/format"
import { commerceMetricMeta, type CommerceMetric } from "@/mocks/commerce"

export function formatCommerce(m: CommerceMetric, v: number): string {
  const unit = commerceMetricMeta[m].unit
  if (unit === "brl") return fmt.brl(v)
  if (unit === "pct") return fmt.pct(v, 1)
  return fmt.int(Math.round(v))
}

export const formatCompactCount = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(".", ",")}k` : fmt.int(Math.round(v)))
