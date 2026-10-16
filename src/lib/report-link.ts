import { secaoDe, type Escopo, type Secao } from "@/lib/conta/relatorios"

/**
 * Link para criar um relatório **com contexto** (critique geral · 2026-09-22): campanha, achado ou resultado de agente
 * abrem o Novo relatório no passo 1 com nome, escopo e seções preenchidos, em vez da lista vazia.
 * `/reports?novo=1&nome=…&escopo=empresa|midia&secoes=resumo_executivo,campanhas&entidade=campaign:<id da Meta>`.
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
}

const escopoDe = (s: string): Escopo => (/^m[ií]dia/i.test(s) ? "midia" : "empresa")

export function reportLink(o: ReportOrigin): string {
  const secoes = o.sections.map(secaoDe).filter((s): s is Secao => !!s)
  const p = new URLSearchParams({ novo: "1", nome: o.name, escopo: escopoDe(o.scope), secoes: [...new Set(secoes)].join(",") })
  if (o.entity?.kind === "campaign" && o.entity.id) p.set("entidade", `campaign:${o.entity.id}`)
  return `/reports?${p.toString()}`
}

export type OrigemDoRelatorio = { nome: string; escopo: Escopo; secoes: Secao[]; campanha: string | null }

/** Lê o contexto da URL de volta (`reportLink`); nulo sem nome. */
export function lerOrigem(params: URLSearchParams): OrigemDoRelatorio | null {
  const nome = params.get("nome")?.trim()
  if (!nome) return null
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
  }
}
