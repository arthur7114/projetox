import { LazyMotion, MotionConfig, domMax } from "motion/react"
import type { ReactNode } from "react"

import { CURVA, DURACAO } from "@/components/movimento/tokens"

/**
 * A raiz do movimento (PD-163): `reducedMotion="user"` segue o "Efeitos de animação" do sistema (tira transform e layout
 * e mantém a opacidade) e a transição padrão é a base, 240 ms na curva de chegada. `LazyMotion` com `domMax` (o
 * `layoutId` do indicador da barra lateral e das abas precisa do layout) para as telas usarem o componente `m.`, mais
 * leve que o `motion.`. Carregado junto, não sob demanda: o conteúdo nunca espera a biblioteca para aparecer.
 */
export function ProvedorDeMovimento({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax}>
      <MotionConfig reducedMotion="user" transition={{ duration: DURACAO.base, ease: CURVA.chegada }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  )
}
