import { fmt } from "@/lib/format"
import type { MetricKey } from "@/mocks/performance"

export function formatMetric(m: MetricKey, v: number): string {
  if (m === "spend" || m === "cpl") return fmt.brl(v)
  if (m === "conversions") return fmt.int(Math.round(v))
  return fmt.multiple(v)
}
