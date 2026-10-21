import { useReducedMotion } from "motion/react"
import { useCallback } from "react"

import { DESENHO } from "@/components/movimento/tokens"

/** As props de animação de uma série do Recharts. */
export type DesenhoDaSerie = {
  isAnimationActive: boolean
  animationDuration: number
  animationEasing: "ease-out"
  animationBegin: number
}

/**
 * O gráfico que se desenha (PD-163 · direção visual › 4, receita 5): a linha desenha da esquerda, a área sobe da base e a
 * barra cresce, em 600 ms, com 60 ms entre as séries. Reanima quando a `key` do gráfico muda (período, métrica); nada
 * anima no hover além do cursor. Com movimento reduzido, o gráfico aparece pronto.
 *
 * Uso: `const desenho = useDesenhoDoGrafico()` e `<Line {...desenho(0)} />`, `<Area {...desenho(1)} />`.
 */
export function useDesenhoDoGrafico() {
  const reduzido = useReducedMotion()
  return useCallback(
    (serie = 0): DesenhoDaSerie => ({
      isAnimationActive: !reduzido,
      animationDuration: DESENHO.duracao,
      animationEasing: "ease-out",
      animationBegin: serie * DESENHO.entreSeries,
    }),
    [reduzido],
  )
}
