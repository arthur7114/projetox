import type { Dimension } from "@/features/performance/explorer-state"
import { aggregate, type Campaign, type CampaignStatus, type Platform, type Totals } from "@/mocks/performance"

export type PerfRow = Totals & {
  id: string
  name: string
  kind: "platform" | "campaign" | "child"
  platform: Platform
  status?: CampaignStatus
  attention?: Campaign["attention"]
  /** Rótulo do nível abaixo (Conjuntos de anúncios · Grupos de anúncios · Campanhas). */
  childLabel?: string
  subRows?: PerfRow[]
}

function campaignRow(c: Campaign): PerfRow {
  return {
    ...aggregate([c]), id: c.id, name: c.name, kind: "campaign", platform: c.platform, status: c.status, attention: c.attention, childLabel: c.childLabel,
    subRows: c.children.map((ch) => ({ ...aggregate([ch]), id: ch.id, name: ch.name, kind: "child", platform: c.platform })),
  }
}

export function buildRows(campaigns: Campaign[], dimension: Dimension): PerfRow[] {
  if (dimension === "campaign") return campaigns.map(campaignRow)
  const byPlatform = new Map<Platform, Campaign[]>()
  for (const c of campaigns) byPlatform.set(c.platform, [...(byPlatform.get(c.platform) ?? []), c])
  // A linha de plataforma não herda o ⚠ de uma campanha: o alerta é da campanha (aparece ao expandir).
  return [...byPlatform.entries()].map(([platform, list]) => ({
    ...aggregate(list), id: `platform-${platform}`, name: platform, kind: "platform", platform, childLabel: "Campanhas",
    subRows: list.map(campaignRow),
  }))
}
