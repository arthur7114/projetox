// Tokens de movimento (PD-163 · direção visual de 20/10 › 4): os mesmos de `src/styles/globals.css` (`--dur-*`,
// `--ease-*`) para a biblioteca motion. Tese: o dado sobe, uma vez, rápido, e para. Sem quique nem elástico; a saída
// leva 2/3 da entrada e acelera.

/** Durações em segundos (o motion conta em segundos). */
export const DURACAO = {
  /** Pressionar (escala 0,98), cor no hover. */
  instantaneo: 0.1,
  /** Hover de linha e cartão, dica, chip. */
  rapido: 0.16,
  /** Popover, menu, abrir seção, item que entra. */
  base: 0.24,
  /** Gaveta, widget novo no chat. */
  enfase: 0.36,
  /** Número que rola, gráfico que desenha, a cascata inteira. */
  dado: 0.6,
} as const

/** Curvas: `chegada` é o `--ease-out` (desacelera), `saida` o `--ease-in` (acelera), `troca` o `--ease-in-out`. */
export const CURVA = {
  chegada: [0.16, 1, 0.3, 1],
  saida: [0.4, 0, 1, 1],
  troca: [0.65, 0, 0.35, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>

/** Indicador de aba e da barra lateral, Cartões/Lista, reordenar: mola de 0,25 s sem quique. */
export const MOLA = { type: "spring", visualDuration: 0.25, bounce: 0 } as const

/** Entrada de lista: 40 ms entre itens, 50 ms antes do primeiro, até 8 itens; o resto entra junto com o oitavo. */
export const CASCATA = { passo: 0.04, inicio: 0.05, teto: 8, subida: 6 } as const

/** O atraso do item `i` (a partir de 0) na cascata, com o teto de 8. */
export const atrasoDaCascata = (i: number) => CASCATA.inicio + Math.min(Math.max(0, i), CASCATA.teto - 1) * CASCATA.passo

/** Troca de rota: 180 ms de opacidade e 4 px de subida, sem segurar a tela velha. */
export const ROTA = { duracao: 0.18, subida: 4 } as const

/** Gráfico que se desenha: 600 ms, 60 ms entre as séries. */
export const DESENHO = { duracao: 600, entreSeries: 60 } as const

/** A saída de qualquer coisa: 2/3 da entrada. */
export const saidaDe = (entrada: number) => Math.round((entrada * 2000) / 3) / 1000
