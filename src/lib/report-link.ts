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
}

export function reportLink(o: ReportOrigin): string {
  const p = new URLSearchParams({ novo: "1", nome: o.name, escopo: o.scope, secoes: o.sections.join(",") })
  return `/reports?${p.toString()}`
}
