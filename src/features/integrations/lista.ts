// A lista de Integrações (PD-095): uma grade só para todos os grupos (subgrid em dois níveis), para as colunas de
// nome, estado, selo e ação ficarem alinhadas de um grupo ao outro. Abaixo de `sm` cada linha vira bloco.
// Constantes fora dos arquivos de componente por causa do Fast Refresh.

/** A grade da lista inteira: nome · estado · selo · ações. */
export const GRADE = "grid grid-cols-1 gap-y-8 text-sm sm:grid-cols-[minmax(8rem,0.7fr)_minmax(0,1.5fr)_auto_auto] sm:gap-x-6"
/** Um grupo (título e linhas), nas colunas da grade. */
export const GRUPO = "grid grid-cols-1 gap-y-3 sm:col-span-4 sm:grid-cols-subgrid"
/** As linhas de um grupo. */
export const LISTA = "grid grid-cols-1 divide-y divide-border/70 sm:col-span-4 sm:grid-cols-subgrid"
/** Uma linha (uma fonte). */
export const LINHA = "grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0 sm:col-span-4 sm:grid-cols-subgrid sm:items-center sm:gap-x-6"
