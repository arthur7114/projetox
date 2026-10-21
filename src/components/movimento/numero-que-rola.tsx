import { animate, useReducedMotion } from "motion/react"
import { useLayoutEffect, useMemo, useRef } from "react"

import { algarismos, lerNumero } from "@/components/movimento/numero"
import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { cn } from "@/lib/utils"

const naTela = (el: Element) => {
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight
}

/**
 * O número que rola (PD-163 · direção visual › 4, receita 4): recebe o texto já formatado e anima só os algarismos, em
 * 600 ms na curva de chegada. Na primeira vez sai do zero quando aparece na tela; depois, do valor que estava (trocar o
 * período). Fora da tela, o texto fica no valor final (foto da página inteira, busca pelo texto), e com movimento
 * reduzido vai direto ao final. O leitor de tela lê só o valor final (`aria-label`).
 *
 * `duracao`: a rolagem em segundos (600 ms por padrão); o gráfico que atualiza o número (o scrub do destaque) usa uma
 * mais curta, para o número acompanhar o dedo.
 *
 * `decimaisMenores`: centavos e casas decimais do valor-chave em 60% do tamanho e no texto de meta (como a Mercury faz
 * no saldo); `classeDosDecimais` troca a cor deles (no oceano, por exemplo).
 */
export function NumeroQueRola({
  valor,
  className,
  decimaisMenores = false,
  classeDosDecimais,
  duracao = DURACAO.dado,
}: {
  valor: string
  className?: string
  decimaisMenores?: boolean
  classeDosDecimais?: string
  duracao?: number
}) {
  const numero = useMemo(() => lerNumero(valor), [valor])
  const reduzido = useReducedMotion()
  const raiz = useRef<HTMLSpanElement>(null)
  const inteiro = useRef<HTMLSpanElement>(null)
  const decimais = useRef<HTMLSpanElement>(null)
  /** O valor que está escrito agora; `null` até a primeira rolagem. */
  const mostrado = useRef<number | null>(null)

  useLayoutEffect(() => {
    const el = raiz.current
    if (!numero || !el) return
    // Escreve no nó de texto que o React criou (`nodeValue`), para a reconciliação seguir com o mesmo nó.
    const escrever = (v: number) => {
      mostrado.current = v
      const a = algarismos(numero, v)
      const noInteiro = inteiro.current?.firstChild
      if (noInteiro) noInteiro.nodeValue = decimaisMenores ? a.inteiro : a.inteiro + a.decimais
      const noDecimais = decimais.current?.firstChild
      if (noDecimais) noDecimais.nodeValue = a.decimais
    }
    if (reduzido) {
      mostrado.current = numero.valor
      return
    }
    let controles: ReturnType<typeof animate> | undefined
    let observador: IntersectionObserver | undefined
    const rolar = (de: number) => {
      escrever(de)
      controles = animate(de, numero.valor, { duration: duracao, ease: CURVA.chegada, onUpdate: escrever })
    }
    if (mostrado.current === null) {
      if (naTela(el)) rolar(0)
      else {
        observador = new IntersectionObserver(([e]) => {
          if (!e?.isIntersecting) return
          observador?.disconnect()
          rolar(0)
        })
        observador.observe(el)
      }
    } else if (mostrado.current !== numero.valor) rolar(mostrado.current)
    return () => {
      controles?.stop()
      observador?.disconnect()
    }
  }, [numero, reduzido, decimaisMenores, duracao])

  if (!numero) return <span className={cn("tabular-nums whitespace-nowrap", className)}>{valor}</span>
  const final = algarismos(numero, numero.valor)
  const separar = decimaisMenores && final.decimais !== ""
  return (
    <span ref={raiz} role="img" aria-label={valor} data-slot="numero-que-rola" className={cn("tabular-nums whitespace-nowrap", className)}>
      {numero.antes}
      <span ref={inteiro}>{separar ? final.inteiro : final.inteiro + final.decimais}</span>
      {separar && (
        <span ref={decimais} className={cn("text-[0.6em] tracking-normal text-muted-foreground", classeDosDecimais)}>
          {final.decimais}
        </span>
      )}
      {numero.depois}
    </span>
  )
}
