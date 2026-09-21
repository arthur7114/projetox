import type { AttentionItem, Kpi, Opportunity, TrendPoint } from "@/mocks/seed"
import type { ChangeItem } from "@/mocks/seed"

/** Dados que as três versões da Home consomem, montados uma vez na tela. */
export type HomeData = {
  kpis: Kpi[]
  attention: { total: number; items: AttentionItem[] }
  opportunities: Opportunity[]
  changes: ChangeItem[]
  trend: { points: TrendPoint[]; goal: number }
  dataUntil: string
  summary: string
}
