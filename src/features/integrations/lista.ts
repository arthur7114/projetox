// A grade de cartões de Integrações (PD-122 · PD-179): responde à largura da área (container query), não à da janela,
// para o Perguntar à IA aberto encolher a grade sem quebrar o cartão. Uma coluna no celular, duas a partir de 36rem,
// três a partir de 56rem. Constantes fora dos arquivos de componente por causa do Fast Refresh.

/** Quem mede a largura: a área das fontes. */
export const MEDIDA = "@container"
/** A grade de cartões de um grupo. */
export const GRADE_DE_CARTOES = "grid grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-3"
