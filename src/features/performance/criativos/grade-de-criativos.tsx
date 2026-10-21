import { animate, m, useReducedMotion, type AnimationPlaybackControls } from "motion/react"
import { useLayoutEffect, useRef, type RefObject } from "react"

import type { Criativo as CartaoDeCriativo } from "@shared/widgets/esquema"
import { Cascata, ItemEmCascata } from "@/components/movimento/cascata"
import { atrasoDaCascata, CURVA, DURACAO, MOLA } from "@/components/movimento/tokens"
import { CartaoDoCriativo } from "@/components/widgets/cartoes"
import type { ContextoDoWidget } from "@/components/widgets/estilo"
import { cn } from "@/lib/utils"

// A grade de criativos do Desempenho (direção visual de 20/10 › 3.5 · PD-173): o cartão da biblioteca de widgets
// (PD-104 · PD-160) na grade dos anúncios do Mercado (PD-178: colunas de 220 px no mínimo, 4 a 1280 px), com o momento autoral da
// tela: os cartões entram em cascata (Cascata da base, 40 ms, até 8) e cada miniatura sobe de baixo para cima, como as
// barras do símbolo, com o selo chegando depois da imagem. Abaixo da dobra, a miniatura sobe quando a grade entra na
// tela (até lá ela fica à vista: a foto da página inteira e a busca não perdem nada). Reordenar e filtrar até 20
// cartões desliza cada um para o lugar novo (FLIP); com mais, troca no lugar. Com movimento reduzido, nada sobe.

const ESCONDIDA = "inset(100% 0% 0% 0%)"
const INTEIRA = "inset(0% 0% 0% 0%)"
/**
 * O respiro do cartão na grade do Desempenho (ciclo de referência de 21/10 · `motion-grade-de-criativos-com-metricas`):
 * o corpo do cartão da biblioteca sai de 10 para 14 px de margem e de 8 para 12 px entre nome, números e minilinha, como
 * o Motion; a miniatura, o selo e o resto ficam como na biblioteca (PD-104). No chat, o cartão segue compacto.
 */
const RESPIRO = "[&_[data-slot=cartao-do-criativo]>div:last-child]:gap-3 [&_[data-slot=cartao-do-criativo]>div:last-child]:p-3.5"

/** Até quantos cartões a reordenação desliza (direção visual › 4: acima de 20, não anima). */
const DESLIZA_ATE = 20

export function GradeDeCriativos({ cartoes, cx, rotulo, className }: { cartoes: CartaoDeCriativo[]; cx: ContextoDoWidget; rotulo: string; className?: string }) {
  const raiz = useRef<HTMLUListElement>(null)
  useMiniaturasQueSobem(raiz)
  const desliza = cartoes.length <= DESLIZA_ATE
  return (
    <Cascata>
      <ul
        ref={raiz}
        aria-label={rotulo}
        className={cn("grid grid-cols-[repeat(auto-fill,minmax(13.75rem,1fr))] gap-4", RESPIRO, className)}
        data-slot="grade-de-criativos"
      >
        {cartoes.map((c, i) => (
          <m.li key={c.id} layout={desliza ? "position" : false} transition={{ layout: MOLA }} className="flex min-w-0">
            <ItemEmCascata i={i} className="flex min-w-0 flex-1">
              <CartaoDoCriativo c={c} cx={cx} />
            </ItemEmCascata>
          </m.li>
        ))}
      </ul>
    </Cascata>
  )
}

/**
 * A miniatura que sobe: no primeiro desenho da grade (ou quando ela entra na tela), cada `[data-slot=miniatura]` abre
 * de baixo para cima por `clip-path` em 600 ms na curva de chegada, no atraso da cascata; o selo (o irmão logo depois
 * dela no cartão) aparece no fim. Escrito direto no estilo antes da pintura, para não piscar; limpo no fim.
 */
function useMiniaturasQueSobem(raiz: RefObject<HTMLElement | null>) {
  const reduzido = useReducedMotion()
  useLayoutEffect(() => {
    const el = raiz.current
    if (!el || reduzido) return
    const miniaturas = () => [...el.querySelectorAll<HTMLElement>('[data-slot="cartao-do-criativo"] [data-slot="miniatura"]')]
    const selos = () => [...el.querySelectorAll<HTMLElement>('[data-slot="cartao-do-criativo"] [data-slot="miniatura"] + span')]
    const controles: AnimationPlaybackControls[] = []
    let escondeu = false
    const esconder = () => {
      escondeu = true
      for (const mi of miniaturas()) mi.style.clipPath = ESCONDIDA
      for (const s of selos()) s.style.opacity = "0"
    }
    const limpar = () => {
      for (const mi of miniaturas()) mi.style.clipPath = ""
      for (const s of selos()) s.style.opacity = ""
    }
    const subir = () => {
      miniaturas().forEach((mi, i) => {
        const a = animate(mi, { clipPath: [ESCONDIDA, INTEIRA] }, { duration: DURACAO.dado, ease: CURVA.chegada, delay: atrasoDaCascata(i) })
        controles.push(a)
        void a.then(() => (mi.style.clipPath = ""))
      })
      selos().forEach((s, i) => {
        const a = animate(s, { opacity: [0, 1] }, { duration: DURACAO.base, ease: CURVA.chegada, delay: atrasoDaCascata(i) + DURACAO.dado * 0.55 })
        controles.push(a)
        void a.then(() => (s.style.opacity = ""))
      })
    }
    const r = el.getBoundingClientRect()
    if (r.top < window.innerHeight && r.bottom > 0) {
      esconder()
      subir()
      return () => {
        for (const c of controles) c.stop()
        limpar()
      }
    }
    // Abaixo (ou acima) da tela: esconde só quando a grade está a 240 px de entrar, e sobe quando ela passa da borda.
    const dentro = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return
        dentro.disconnect()
        if (!escondeu) esconder()
        subir()
      },
      { rootMargin: "0px 0px -10% 0px" },
    )
    const perto = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return
        perto.disconnect()
        // Vindo de cima (a pessoa voltou a rolar), a grade já está à vista: fica como está.
        if (e.boundingClientRect.top < window.innerHeight) return
        esconder()
        dentro.observe(el)
      },
      { rootMargin: "0px 0px 240px 0px" },
    )
    perto.observe(el)
    return () => {
      perto.disconnect()
      dentro.disconnect()
      for (const c of controles) c.stop()
      if (escondeu) limpar()
    }
    // Só no primeiro desenho da grade: cartão que entra depois (filtro, ordem) aparece parado.
  }, [raiz, reduzido])
}
