import { aggregateProducts, type CommerceTotals, type Product } from "@/mocks/commerce"
import { items as intel } from "@/mocks/intelligence"

export type CommerceDimension = "product" | "category" | "channel"
export const COMMERCE_DIMENSION_LABEL: Record<CommerceDimension, string> = { product: "Product", category: "Category", channel: "Channel" }

export type Row = CommerceTotals & { id: string; name: string; kind: "group" | "product"; status?: Product["status"]; delta?: string; deltaTone?: Product["deltaTone"]; attention?: { id: string; label: string; kind: "alert" | "opportunity" }; subRows?: Row[] }

function productRow(p: Product): Row {
  const it = intel.find((i) => i.entity.to === `/commerce/products/${p.id}` && i.status === "open")
  return { ...aggregateProducts([p]), id: p.id, name: p.name, kind: "product", status: p.status, delta: p.delta, deltaTone: p.deltaTone, attention: it ? { id: it.id, label: it.title, kind: it.type === "opportunity" ? "opportunity" : "alert" } : undefined }
}

export function buildCommerceRows(list: Product[], dim: CommerceDimension): Row[] {
  if (dim === "product") return list.map(productRow)
  if (dim === "category") {
    const groups = new Map<string, Product[]>()
    for (const p of list) groups.set(p.category, [...(groups.get(p.category) ?? []), p])
    return [...groups.entries()].map(([name, ps]) => ({ ...aggregateProducts(ps), id: `cat-${name}`, name, kind: "group", subRows: ps.map(productRow) }))
  }
  const channels = ["Loja online", "Marketplace", "Social"] as const
  return channels.map((ch) => {
    const parts = list.map((p) => ({ revenue: p.revenue * p.channels[ch], orders: p.orders * p.channels[ch], units: p.units * p.channels[ch], sessions: p.sessions * p.channels[ch] })).filter((x) => x.revenue > 0)
    return { ...aggregateProducts(parts), id: `ch-${ch}`, name: ch, kind: "group" as const, subRows: list.filter((p) => p.channels[ch] > 0).map((p) => ({ ...productRow(p), ...aggregateProducts([{ revenue: p.revenue * p.channels[ch], orders: p.orders * p.channels[ch], units: p.units * p.channels[ch], sessions: p.sessions * p.channels[ch] }]), id: `${ch}-${p.id}` })) }
  })
}
