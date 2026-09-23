// Resumos dos gatilhos da barra do Explorador (Desempenho · E-commerce): o valor do botão é curto; a
// lista inteira fica no menu e no contexto do Perguntar à IA.

/** Resumo de uma seleção múltipla no gatilho: "Todas", uma ou duas pelo nome, e "3 de 5" daí para cima. */
export function selectionSummary(selected: string[], total: number): string {
  if (selected.length === total) return "Todas"
  if (selected.length === 0) return "—"
  if (selected.length <= 2) return selected.join(" e ")
  return `${selected.length} de ${total}`
}

/**
 * Resumo dos filtros no gatilho: "Todos" sem filtro, o filtro pelo nome quando é um só, e "2 ativos" com
 * mais de um. A lista inteira ("Meta Ads · Ativa · Pausada · com item de Intelligence") não cabia no botão.
 */
export function filterSummary(parts: string[]): string {
  if (parts.length === 0) return "Todos"
  if (parts.length === 1) return parts[0]
  return `${parts.length} ativos`
}
