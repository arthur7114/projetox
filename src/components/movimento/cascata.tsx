import { m, type HTMLMotionProps } from "motion/react"
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"

import { atrasoDaCascata, CASCATA, CURVA, DURACAO } from "@/components/movimento/tokens"

// Entrada em cascata de lista (PD-163 · direção visual › 4, receita 2): cada item sobe 6 px com opacidade, 40 ms depois do
// anterior, até o oitavo; o resto entra junto com ele. Só na primeira montagem da lista: item que aparece depois (filtro,
// "mostrar mais", item novo) entra parado. Com movimento reduzido, o `MotionConfig` da raiz deixa só a opacidade.

/** Fora de uma `Cascata`, o item anima sempre na montagem. */
const JaEntrou = createContext<() => boolean>(() => false)

/**
 * Marca a primeira montagem da lista. Monte-a com os itens já carregados (depois do esqueleto): o que monta dentro dela
 * depois da primeira pintura não anima.
 */
export function Cascata({ children }: { children: ReactNode }) {
  const montou = useRef(false)
  useEffect(() => {
    montou.current = true
  }, [])
  const jaEntrou = useCallback(() => montou.current, [])
  return <JaEntrou.Provider value={jaEntrou}>{children}</JaEntrou.Provider>
}

function useEntrada(i: number) {
  // Lido uma vez, na montagem do item: dentro de uma lista que já entrou, o item novo nasce parado.
  const [parado] = useState(useContext(JaEntrou))
  return {
    initial: parado ? false : { opacity: 0, y: CASCATA.subida },
    animate: { opacity: 1, y: 0 },
    transition: { duration: DURACAO.enfase, ease: CURVA.chegada, delay: atrasoDaCascata(i) },
  } as const
}

type SemMovimento<T extends "div" | "li"> = Omit<HTMLMotionProps<T>, "initial" | "animate" | "transition" | "children">

/** Item da cascata num `div` (grade de cartões). `i` é a posição, a partir de 0. */
export function ItemEmCascata({ i, ...props }: { i: number; children?: ReactNode } & SemMovimento<"div">) {
  return <m.div {...useEntrada(i)} {...props} />
}

/** Item da cascata num `li` (lista). `i` é a posição, a partir de 0. */
export function LinhaEmCascata({ i, ...props }: { i: number; children?: ReactNode } & SemMovimento<"li">) {
  return <m.li {...useEntrada(i)} {...props} />
}
