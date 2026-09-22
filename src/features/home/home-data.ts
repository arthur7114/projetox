import { BarChart3, ShoppingBag, ShoppingCart, Users, type LucideIcon } from "lucide-react"

import type { AttentionItem, Kpi, Opportunity, TrendPoint } from "@/mocks/seed"
import type { ChangeItem } from "@/mocks/seed"

export type HomeViewId = "ecommerce" | "marketing" | "vendas" | "demanda"

/** Visão predefinida do Início (PD-029): o que ocupa o cartão navy e os quatro cartões de meta. */
export type HomeView = {
  id: HomeViewId
  label: string
  hero: {
    kpi: string
    /** Número secundário à direita do hero (ex.: pedidos ao lado da receita). */
    secondary?: string
    series: "revenue" | "spend" | "leads" | "orders"
    title: string
    icon: LucideIcon
  }
  cards: string[]
}

export const HOME_VIEWS: HomeView[] = [
  { id: "ecommerce", label: "E-commerce", hero: { kpi: "revenue", secondary: "orders", series: "revenue", title: "Receita do e-commerce", icon: ShoppingBag }, cards: ["roas", "cpl", "cvr", "spend"] },
  { id: "marketing", label: "Marketing", hero: { kpi: "spend", secondary: "roas", series: "spend", title: "Investimento em mídia", icon: BarChart3 }, cards: ["roas", "cpl", "ctr", "cpm"] },
  // Vendas tinha o mesmo hero de E-commerce (Receita): trocar a pílula não mudava o bloco mais pesado
  // da tela (critique 01 · 2026-09-22). Pedidos + ticket médio é a leitura de vendas. A meta do hero
  // vem de Metas (`kpi` da meta = id do KPI), não daqui: definir uma meta muda o hero na hora.
  { id: "vendas", label: "Vendas", hero: { kpi: "orders", secondary: "aov", series: "orders", title: "Pedidos", icon: ShoppingCart }, cards: ["revenue", "newCustomers", "cvr", "roas"] },
  { id: "demanda", label: "Geração de demanda", hero: { kpi: "leads", secondary: "cpl", series: "leads", title: "Leads gerados", icon: Users }, cards: ["cpl", "sessions", "cvr", "spend"] },
]

export const DEFAULT_VIEW: HomeViewId = "ecommerce"

export const isHomeViewId = (v: string | null | undefined): v is HomeViewId => HOME_VIEWS.some((x) => x.id === v)

/** Dados que o painel do Início consome, montados uma vez na tela. */
export type DecidedItem = { id: string; title: string; entity: string; followUp: string | null; to: string; /** O que a regra vai reler na data (lib/verification.ts). */ criterion?: string }

export type HomeData = {
  view: HomeView
  kpis: Kpi[]
  attention: { total: number; items: AttentionItem[] }
  /** Decisões registradas em acompanhamento (PD-031): saem de "Precisa de ação", não somem da Home. */
  decided: DecidedItem[]
  opportunities: Opportunity[]
  changes: ChangeItem[]
  trend: { points: TrendPoint[] }
  dataUntil: string
  summary: string
}
