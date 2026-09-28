import { BarChart3, Handshake, ShoppingBag, Users, type LucideIcon } from "lucide-react"

import { activeCompany, vocab } from "@/mocks/companies"
import { crmFunnel } from "@/mocks/crm"
import type { AttentionItem, ChangeItem, Kpi, Opportunity, TrendPoint } from "@/mocks/seed"

/** Destaque da Geração de demanda no nome do resultado da empresa (Q35 A): "Conversões" na Norte, que vende;
 *  "Leads gerados" na clínica, que capta. O número secundário é o custo dele (CPA · CPL, rótulo do KPI `cpl`). */
const RESULTADO_TITULO = vocab.resultado === "Leads" ? "Leads gerados" : vocab.resultado

export type HomeViewId = "demanda" | "marketing" | "vendas" | "ecommerce"

/** Painel da visão, ao lado dos Insights (PD-067). */
export type HomePanel = "origem" | "canais" | "funil" | "produtos"

/** Visão do Início (PD-067): o que ocupa o destaque navy, os cartões e o painel. */
export type HomeView = {
  id: HomeViewId
  label: string
  hero: {
    kpi: string
    /** Número secundário à direita do destaque (ex.: o custo ao lado dos leads). */
    secondary?: string
    series: keyof Omit<TrendPoint, "day">
    title: string
    icon: LucideIcon
  }
  cards: string[]
  panel: HomePanel
  /** Conector de que a visão depende (PD-074): sem ele, a aba mostra o que a visão lê e Conectar. */
  precisa?: "loja" | "crm"
  /** O que a visão lê, dito quando falta o conector. */
  le?: string
}

export const HOME_VIEWS: HomeView[] = [
  { id: "demanda", label: "Geração de demanda", hero: { kpi: "leads", secondary: "cpl", series: "leads", title: RESULTADO_TITULO, icon: Users }, cards: ["cpl", "cvr", "spend", "mql"], panel: "origem" },
  { id: "marketing", label: "Marketing", hero: { kpi: "sessions", secondary: "pageviews", series: "sessions", title: "Sessões do site", icon: BarChart3 }, cards: ["sessionTime", "followers", "impressions", "ctr", "frequency", "spend"], panel: "canais" },
  {
    id: "vendas",
    label: "Vendas",
    hero: { kpi: "vendas", secondary: "custoVenda", series: "vendas", title: crmFunnel?.nomes.vendas ?? "Vendas", icon: Handshake },
    cards: ["reunioes", "custoReuniao", "taxaLeadVenda", "mql"],
    panel: "funil",
    precisa: "crm",
    le: "o funil do seu CRM: leads, leads qualificados, reuniões e vendas, com o custo de cada etapa",
  },
  { id: "ecommerce", label: "E-commerce", hero: { kpi: "revenue", secondary: "spend", series: "revenue", title: "Receita do e-commerce", icon: ShoppingBag }, cards: ["roas", "orders", "aov", "cvr"], panel: "produtos", precisa: "loja", le: "a sua loja: receita, pedidos, produtos que mais vendem e os que têm oportunidade" },
]

/** Visões que entram por padrão (PD-067): todas, menos E-commerce na empresa sem loja (PD-040). */
export const DEFAULT_CHOSEN: HomeViewId[] = HOME_VIEWS.filter((v) => v.precisa !== "loja" || activeCompany.hasStore).map((v) => v.id)
/** A visão que abre primeiro quando a pessoa não escolheu outra: Geração de demanda, em toda empresa (Q52 A). */
export const DEFAULT_VIEW: HomeViewId = "demanda"

export const isHomeViewId = (v: string | null | undefined): v is HomeViewId => HOME_VIEWS.some((x) => x.id === v)

/** KPI que tem meta em Metas: o cartão sem meta oferece "Definir meta" só para estes (os de marca não têm). */
export const GOALABLE = new Set(["revenue", "roas", "cpl", "cvr", "spend", "orders", "leads", "sessions", "aov", "newCustomers", "ctr", "cpm", "reunioes", "vendas", "custoReuniao", "custoVenda", "taxaLeadVenda"])

/** Dados que o painel do Início consome, montados uma vez na tela. */
export type DecidedItem = { id: string; title: string; entity: string; followUp: string | null; to: string; /** O que a regra vai reler na data (lib/verification.ts). */ criterion?: string }

export type HomeData = {
  view: HomeView
  views: HomeView[]
  kpis: Kpi[]
  attention: { total: number; items: AttentionItem[] }
  /** Decisões registradas em acompanhamento (PD-031): saem de "Precisa de ação", não somem da Home. */
  decided: DecidedItem[]
  opportunities: Opportunity[]
  /** Leituras do mês, já sem as que repetem um achado aberto (PD-068). */
  changes: ChangeItem[]
  trend: { points: TrendPoint[] }
  dataUntil: string
  summary: string
  /** Conector que falta para a visão (sem ele a aba mostra o que ela lê e Conectar). */
  missing: { kind: "loja" | "crm"; syncing?: string } | null
}
