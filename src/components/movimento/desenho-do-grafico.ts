import { useReducedMotion } from "motion/react"
import { useEffect, useMemo, useState } from "react"

import { DESENHO } from "@/components/movimento/tokens"

/** As props de animação de uma série do Recharts. */
export type DesenhoDaSerie = {
  isAnimationActive: boolean
  animationDuration: number
  animationEasing: "ease-out"
  animationBegin: number
}

/** A função que dá as props de cada série, com o estado do desenho para a superfície (`data-desenhando`). */
export type Desenho = ((serie?: number) => DesenhoDaSerie) & { desenhando: boolean }

/**
 * A janela do desenho: as séries (até 4, 60 ms entre elas) em 600 ms e folga para um recomeço (a largura que muda logo
 * depois da entrada redesenha a linha). Passada a janela, o gráfico fica parado no desenho final, aconteça o que
 * acontecer com a animação.
 */
const JANELA = 2 * DESENHO.duracao + 3 * DESENHO.entreSeries

/**
 * O gráfico que se desenha (PD-163 · direção visual › 4, receita 5): a linha desenha da esquerda, a área sobe da base e a
 * barra cresce, em 600 ms, com 60 ms entre as séries. Reanima quando o dado muda (`chave`: a assinatura dos dados, ou o
 * período e a métrica) ou quando a `key` do gráfico muda; nada anima no hover além do cursor. Com movimento reduzido, o
 * gráfico aparece pronto.
 *
 * Sempre termina desenhado: o Recharts anima a linha pelo `stroke-dasharray` com o comprimento do traço medido quando a
 * animação começa e conta o tempo pelo `requestAnimationFrame`. Se a largura muda no meio (o contêiner que mede depois
 * da primeira pintura, a barra lateral, o painel da IA), a linha termina cortada no comprimento antigo; com a aba em
 * segundo plano, o desenho para onde estava. Passada a janela do desenho, a animação desliga e o Recharts pinta o traço
 * inteiro, sem tracejado de animação. `desenhando` vai para a superfície (`data-desenhando`), e a foto do e2e espera
 * nenhum gráfico desenhando.
 *
 * Uso: `const desenho = useDesenhoDoGrafico(dados)`, `<ChartContainer data-desenhando={desenho.desenhando || undefined}>`
 * e `<Line {...desenho(0)} />`, `<Area {...desenho(1)} />`.
 */
export function useDesenhoDoGrafico(chave?: unknown): Desenho {
  const reduzido = useReducedMotion()
  const [desenhando, setDesenhando] = useState(true)
  const [chaveDoDesenho, setChaveDoDesenho] = useState(chave)
  // Dado novo (outro período, outra métrica): desenha de novo, com a janela inteira.
  if (!Object.is(chave, chaveDoDesenho)) {
    setChaveDoDesenho(chave)
    setDesenhando(true)
  }
  useEffect(() => {
    if (!desenhando) return
    const t = window.setTimeout(() => setDesenhando(false), JANELA)
    return () => window.clearTimeout(t)
  }, [desenhando, chaveDoDesenho])
  const ativo = desenhando && !reduzido
  return useMemo(
    () =>
      Object.assign(
        (serie = 0): DesenhoDaSerie => ({
          isAnimationActive: ativo,
          animationDuration: DESENHO.duracao,
          animationEasing: "ease-out",
          animationBegin: serie * DESENHO.entreSeries,
        }),
        { desenhando: ativo },
      ),
    [ativo],
  )
}
