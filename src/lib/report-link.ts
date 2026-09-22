/**
 * Link para criar um relatório **com contexto** (critique geral · 2026-09-22): as quatro telas que
 * ofereciam "Relatório" jogavam o usuário na lista vazia. Agora o wizard abre no passo 1 com nome,
 * escopo e seções pré-preenchidos pela entidade de origem.
 */
export type ReportOrigin = {
  /** Nome sugerido ("Prospecção | Coleção Primavera · Set 01–30"). */
  name: string
  /** Escopo do relatório; precisa ser um dos escopos de Relatórios. */
  scope: "Empresa · Set 01–30 vs anterior" | "Mídia · mensal" | "E-commerce · semanal"
  /** Seções que fazem sentido para a origem. */
  sections: string[]
  /** Campanha ou produto de origem: o corpo do relatório fala só dela (análise de usabilidade · 2026-09-22). */
  entity?: { kind: "campaign" | "product"; id: string }
}

export function reportLink(o: ReportOrigin): string {
  const p = new URLSearchParams({ novo: "1", nome: o.name, escopo: o.scope, secoes: o.sections.join(",") })
  if (o.entity) p.set("entidade", `${o.entity.kind}:${o.entity.id}`)
  return `/reports?${p.toString()}`
}

/** Lê `?entidade=campaign:campaign-x` de volta. */
export function parseReportEntity(v: string | null): ReportOrigin["entity"] {
  const [kind, id] = (v ?? "").split(":")
  return (kind === "campaign" || kind === "product") && id ? { kind, id } : undefined
}
