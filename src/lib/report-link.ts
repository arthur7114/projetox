import { secaoDe, type Escopo, type Secao } from "@/lib/conta/relatorios"

/**
 * Link para criar um relatório **com contexto** (critique geral · 2026-09-22): campanha, achado, resultado de agente ou
 * dashboard abrem o Novo relatório no passo 1 com nome, escopo e seções preenchidos, em vez da lista vazia.
 * `/reports?novo=1&nome=…&escopo=empresa|midia&secoes=resumo_executivo,campanhas&entidade=campaign:<id da Meta>`
 * · `&dashboard=<id>` (o "Enviar como relatório" de um dashboard; sem nome, o diálogo lê o título do dashboard).
 */
export type ReportOrigin = {
  /** Nome sugerido ("Prospecção, últimos 7 dias"). */
  name: string
  /**
   * `empresa` ou `midia`. Telas antigas ainda mandam o rótulo do escopo ("Mídia · mensal"); vale pela primeira palavra,
   * e E-commerce vira Empresa enquanto não houver loja conectada (PD-095).
   */
  scope: Escopo | `Empresa${string}` | `Mídia${string}` | `E-commerce${string}`
  /** Seções pelo id ou pelo rótulo ("Resumo executivo"); Produtos e Funil ficam de fora sem loja. */
  sections: string[]
  /** Campanha de origem (o id da Meta Ads): o corpo do relatório fala só dela. Produto fica de fora sem loja. */
  entity?: { kind: "campaign" | "product"; id: string }
  /** Dashboard de origem (o id do salvo ou do predefinido): o passo 1 diz de onde veio. */
  dashboard?: string
}

const escopoDe = (s: string): Escopo => (/^m[ií]dia/i.test(s) ? "midia" : "empresa")
const ID_DO_DASHBOARD = /^[\w-]{1,80}$/

export function reportLink(o: ReportOrigin): string {
  const secoes = o.sections.map(secaoDe).filter((s): s is Secao => !!s)
  const p = new URLSearchParams({ novo: "1", nome: o.name, escopo: escopoDe(o.scope), secoes: [...new Set(secoes)].join(",") })
  if (o.entity?.kind === "campaign" && o.entity.id) p.set("entidade", `campaign:${o.entity.id}`)
  if (o.dashboard && ID_DO_DASHBOARD.test(o.dashboard)) p.set("dashboard", o.dashboard)
  return `/reports?${p.toString()}`
}

/** `nome` vazio: veio só o dashboard (o diálogo lê o título dele). */
export type OrigemDoRelatorio = { nome: string; escopo: Escopo; secoes: Secao[]; campanha: string | null; dashboard: string | null }

/** Lê o contexto da URL de volta (`reportLink`); nulo sem nome nem dashboard. */
export function lerOrigem(params: URLSearchParams): OrigemDoRelatorio | null {
  const nome = params.get("nome")?.trim() ?? ""
  const dashboard = params.get("dashboard")?.trim() ?? ""
  const doDashboard = ID_DO_DASHBOARD.test(dashboard) ? dashboard : null
  if (!nome && !doDashboard) return null
  const secoes = (params.get("secoes") ?? "")
    .split(",")
    .map(secaoDe)
    .filter((s): s is Secao => !!s)
  const [tipo, id] = (params.get("entidade") ?? "").split(":")
  return {
    nome: nome.slice(0, 120),
    escopo: escopoDe(params.get("escopo") ?? ""),
    secoes: [...new Set(secoes)],
    campanha: tipo === "campaign" && id && id.length <= 40 ? id : null,
    dashboard: doDashboard,
  }
}
