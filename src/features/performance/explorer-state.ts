import { METRICS, PLATFORMS, STATUSES, hasMetric, type CampaignStatus, type MetricKey, type Platform } from "@/mocks/performance"

export type Dimension = "campaign" | "platform"
export type Viz = "line" | "bar"
export type PresetId = "visao-geral" | "por-campanha" | "eficiencia" | "aquisicao" | "midia"

export type ExplorerState = {
  preset: PresetId | "custom"
  /** Último preset escolhido; "voltar" retorna a ele. */
  basePreset: PresetId
  metrics: MetricKey[]
  dimension: Dimension
  platforms: Platform[]
  statuses: CampaignStatus[]
  attentionOnly: boolean
  viz: Viz
  chartMetric: MetricKey
  sortBy: MetricKey
}

export const PRESETS: Record<PresetId, { label: string; apply: (s: ExplorerState) => ExplorerState }> = {
  "visao-geral": {
    label: "Visão geral",
    apply: (s) => ({ ...s, metrics: [...METRICS], dimension: "campaign", platforms: [...PLATFORMS], statuses: [...STATUSES], attentionOnly: false, viz: "line", chartMetric: "cpl", sortBy: "spend" }),
  },
  "por-campanha": {
    label: "Por campanha",
    apply: (s) => ({ ...s, metrics: [...METRICS], dimension: "campaign", platforms: [...PLATFORMS], statuses: ["Ativa", "Em aprendizado"], attentionOnly: false, viz: "bar", chartMetric: "spend", sortBy: "spend" }),
  },
  eficiencia: {
    label: "Eficiência",
    // Sem receita a eficiência é só o custo por resultado (a empresa não tem ROAS · PD-040).
    apply: (s) => ({ ...s, metrics: (["cpl", "roas"] as MetricKey[]).filter(hasMetric), dimension: "campaign", platforms: [...PLATFORMS], statuses: [...STATUSES], attentionOnly: false, viz: "line", chartMetric: "cpl", sortBy: "cpl" }),
  },
  aquisicao: {
    label: "Aquisição",
    apply: (s) => ({ ...s, metrics: ["spend", "conversions"], dimension: "platform", platforms: [...PLATFORMS], statuses: [...STATUSES], attentionOnly: false, viz: "bar", chartMetric: "conversions", sortBy: "conversions" }),
  },
  midia: {
    label: "Mídia",
    // O que acontece antes do clique, por campanha (Q36 A): os cartões CTR e CPM do Início e o dashboard Mídia
    // paga abrem aqui. O gráfico abre no CPM, a métrica que subiu nas duas empresas.
    apply: (s) => ({ ...s, metrics: ["spend", "impressions", "ctr", "cpm", "cpc"], dimension: "campaign", platforms: [...PLATFORMS], statuses: [...STATUSES], attentionOnly: false, viz: "line", chartMetric: "cpm", sortBy: "spend" }),
  },
}

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[]

export function applyPreset(id: PresetId, s?: ExplorerState): ExplorerState {
  const base: ExplorerState = s ?? {
    preset: id, basePreset: id, metrics: [...METRICS], dimension: "campaign", platforms: [...PLATFORMS], statuses: [...STATUSES], attentionOnly: false, viz: "line", chartMetric: "cpl", sortBy: "spend",
  }
  return { ...PRESETS[id].apply(base), preset: id, basePreset: id }
}

/** Qualquer alteração de controle sai do preset (chip "personalizado · voltar"). */
export function customize(s: ExplorerState, patch: Partial<ExplorerState>): ExplorerState {
  const next = { ...s, ...patch, preset: "custom" as const }
  if (!next.metrics.includes(next.chartMetric) && next.metrics.length) next.chartMetric = next.metrics[0]
  return next
}

export const DIMENSION_LABEL: Record<Dimension, string> = { campaign: "Campanha", platform: "Plataforma" }
export const VIZ_LABEL: Record<Viz, string> = { line: "Linha", bar: "Barra" }
