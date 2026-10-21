// A tabela densa do modo análise (direção visual › 2.6 e 3.6) nas telas de Mercado e do Monitor de GEO/AEO: dentro do
// cartão, sem padding vertical, cabeçalho de 32 px em muted a 60% e 12/500, linhas de 36 px com hairline e número à
// direita em algarismos tabulares. Constantes fora dos arquivos de componente por causa do Fast Refresh.

/** O cabeçalho da coluna. */
export const CABECA = "h-8 bg-muted/60 text-xs font-medium text-muted-foreground"
/** A primeira e a última coluna encostam no padding do cartão (20 px). */
export const PRIMEIRA = "pl-5"
export const ULTIMA = "pr-5"
/** Célula de número. */
export const NUMERO = "text-right tabular-nums"
/** Link de texto. */
export const LINK = "font-medium text-link underline-offset-4 hover:underline"
/**
 * A grade dos anúncios (direção visual › 3.5): 4 colunas a partir de `lg`, 2 no tablet e, no celular, uma fileira que
 * rola de lado com o próximo cartão aparecendo (Foreplay), em vez de quatro cartões 4:5 empilhados na largura toda.
 */
export const GRADE_DE_ANUNCIOS =
  "flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-4"
/** Um cartão da grade: 78% da largura no celular, para o seguinte aparecer na borda. */
export const ITEM_DA_GRADE = "w-[78%] shrink-0 snap-start sm:w-auto"
