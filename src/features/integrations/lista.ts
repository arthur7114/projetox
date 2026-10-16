// A lista de Integrações (PD-095): uma grade só para todos os grupos (subgrid em dois níveis), para as colunas de
// nome, estado, selo e ação ficarem alinhadas de um grupo ao outro. A grade responde à largura do cartão (container
// query `@3xl`, 48rem), não à da janela: com o Perguntar à IA aberto o cartão encolhe, e abaixo disso cada linha vira
// bloco. A coluna do estado nunca cai abaixo de 10rem; a das ações cresce até 16rem e, passando disso, os botões quebram.
// Constantes fora dos arquivos de componente por causa do Fast Refresh.

/** Quem mede a largura da lista: o cartão que a envolve. */
export const MEDIDA = "@container"
/** A grade da lista inteira: nome · estado · selo · ações. */
export const GRADE = "grid grid-cols-1 gap-y-8 text-sm @3xl:grid-cols-[minmax(8rem,0.7fr)_minmax(10rem,1.5fr)_auto_fit-content(16rem)] @3xl:gap-x-6"
/** Um grupo (título e linhas), nas colunas da grade. */
export const GRUPO = "grid grid-cols-1 gap-y-3 @3xl:col-span-4 @3xl:grid-cols-subgrid"
/** As linhas de um grupo. */
export const LISTA = "grid grid-cols-1 divide-y divide-border/70 @3xl:col-span-4 @3xl:grid-cols-subgrid"
/** Uma linha (uma fonte). */
export const LINHA = "grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0 @3xl:col-span-4 @3xl:grid-cols-subgrid @3xl:items-center @3xl:gap-x-6"
/** A célula das ações: à esquerda no bloco, à direita na grade; os botões quebram linha em vez de alargar a coluna. */
export const ACOES = "flex min-w-0 flex-wrap gap-1.5 justify-self-start @3xl:justify-self-end"
