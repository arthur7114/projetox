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
