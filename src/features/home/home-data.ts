import { BarChart3, ShoppingBag, ShoppingCart, Users, type LucideIcon } from "lucide-react"

import { activeCompany, vocab } from "@/mocks/companies"
import type { AttentionItem, Kpi, Opportunity, TrendPoint } from "@/mocks/seed"
import type { ChangeItem } from "@/mocks/seed"

/** Destaque da Geração de demanda no nome do resultado da empresa (Q35 A): "Conversões" na Norte, que vende;
 *  "Leads gerados" na clínica, que capta. O número secundário é o custo dele (CPA · CPL, rótulo do KPI `cpl`). */
const RESULTADO_TITULO = vocab.resultado === "Leads" ? "Leads gerados" : vocab.resultado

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
  /** Visão que só existe com loja (receita · pedidos): some na empresa sem loja (PD-040). */
  precisaDeLoja?: boolean
  /** Composição na empresa sem receita, quando a visão existe sem loja mas lia ROAS. */
  semReceita?: { secondary?: string; cards: string[] }
}

export const HOME_VIEWS: HomeView[] = [
  { id: "ecommerce", label: "E-commerce", hero: { kpi: "revenue", secondary: "orders", series: "revenue", title: "Receita do e-commerce", icon: ShoppingBag }, cards: ["roas", "cpl", "cvr", "spend"], precisaDeLoja: true },
  { id: "marketing", label: "Marketing", hero: { kpi: "spend", secondary: "roas", series: "spend", title: "Investimento em mídia", icon: BarChart3 }, cards: ["roas", "cpl", "ctr", "cpm"], semReceita: { secondary: "cpl", cards: ["cpl", "leads", "ctr", "cpm"] } },
  // Vendas tinha o mesmo hero de E-commerce (Receita): trocar a pílula não mudava o bloco mais pesado
  // da tela (critique 01 · 2026-09-22). Pedidos + ticket médio é a leitura de vendas. A meta do hero
  // vem de Metas (`kpi` da meta = id do KPI), não daqui: definir uma meta muda o hero na hora.
  { id: "vendas", label: "Vendas", hero: { kpi: "orders", secondary: "aov", series: "orders", title: "Pedidos", icon: ShoppingCart }, cards: ["revenue", "newCustomers", "cvr", "roas"], precisaDeLoja: true },
  { id: "demanda", label: "Geração de demanda", hero: { kpi: "leads", secondary: "cpl", series: "leads", title: RESULTADO_TITULO, icon: Users }, cards: ["cpl", "sessions", "cvr", "spend"] },
]

/**
 * Visões que a empresa ativa consegue preencher (PD-040). Sem loja não há receita nem pedido: E-commerce e
 * Vendas somem (não ficam desabilitadas — a clínica não tem o que ligar ali pelo Início), Marketing troca o
 * ROAS por leads, e a visão padrão da empresa vem primeiro.
 */
export const VIEWS: HomeView[] = HOME_VIEWS.filter((v) => activeCompany.hasStore || !v.precisaDeLoja)
  .map((v) => (activeCompany.hasStore || !v.semReceita ? v : { ...v, hero: { ...v.hero, secondary: v.semReceita.secondary ?? v.hero.secondary }, cards: v.semReceita.cards }))
  .sort((a, b) => Number(b.id === activeCompany.defaultView) - Number(a.id === activeCompany.defaultView))

export const DEFAULT_VIEW: HomeViewId = activeCompany.defaultView

/** Visão válida para a empresa ativa: `?visao=ecommerce` numa empresa sem loja cai na visão padrão dela. */
export const isHomeViewId = (v: string | null | undefined): v is HomeViewId => VIEWS.some((x) => x.id === v)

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
