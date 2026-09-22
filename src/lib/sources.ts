import { activeCompany } from "@/mocks/companies"
import type { Connection } from "@/mocks/misc"

/**
 * De que fonte cada dado depende (PD-030). Uma fonte fora do ar ("Desconectada" · "Erro" ·
 * "Autorização expirada") faz o cartão, a faixa ou a linha que dependem dela virar chamada para
 * conectar, em vez de seguir mostrando o último número como se fosse de hoje.
 */
export type SourceId = "meta" | "google" | "ga4" | "shopify" | "nuvemshop"

const MEDIA: SourceId[] = ["meta", "google"]
const STORE: SourceId[] = ["shopify"]

/** KPI do Início → fontes. */
export const KPI_SOURCES: Record<string, SourceId[]> = {
  revenue: STORE,
  orders: STORE,
  aov: STORE,
  newCustomers: STORE,
  // Na empresa sem loja a taxa de conversão é lead ÷ sessão do site: depende só do GA4 (PD-040).
  cvr: activeCompany.hasStore ? ["shopify", "ga4"] : ["ga4"],
  sessions: ["ga4"],
  spend: MEDIA,
  roas: MEDIA,
  cpl: MEDIA,
  leads: MEDIA,
  ctr: MEDIA,
  cpm: MEDIA,
}

/** Rótulo de fonte de um achado ("Meta Ads" · "Google Ads" · "E-commerce") → ids (PD-030). */
export function sourcesFromItem(label: string): SourceId[] {
  if (label === "E-commerce") return STORE
  return sourcesFromLabel(label)
}

/** Rótulo de fonte das metas ("Meta · Google" · "GA4 · Shopify" · "Nuvemshop") → ids. */
export function sourcesFromLabel(label: string): SourceId[] {
  const l = label.toLowerCase()
  const out: SourceId[] = []
  if (l.includes("meta")) out.push("meta")
  if (l.includes("google")) out.push("google")
  if (l.includes("ga4")) out.push("ga4")
  if (l.includes("shopify")) out.push("shopify")
  if (l.includes("nuvemshop")) out.push("nuvemshop")
  return out
}

/** Fontes exigidas que não estão ativas. */
export function missingSources(connections: Connection[], required: SourceId[]): Connection[] {
  return required.map((id) => connections.find((c) => c.id === id)).filter((c): c is Connection => !!c && c.status !== "Ativa" && c.status !== "Sincronizando")
}
