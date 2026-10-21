import { m, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState, type ReactNode } from "react"

import { CURVA } from "@/components/movimento/tokens"
import { cn } from "@/lib/utils"

// Uma volta de luz do azul ao ciano na borda da caixa de conversa quando o Início abre (direção visual de 20/10 › 3.1,
// "opcional para o vídeo"; referência `60fps-borda-de-luz-na-busca`): 1,2 s, uma vez, e some. Nunca em loop; com
// movimento reduzido, não acontece. Decorativa: a caixa e o foco continuam os da caixa única (PD-161).

type Retangulo = { top: number; left: number; right: number; height: number }

/** O anel de 1,5 px: só a borda da camada aparece (a máscara tira o miolo). */
const ANEL = "linear-gradient(black, black) content-box exclude, linear-gradient(black, black)"

export function LuzNaBorda({ children, className }: { children: ReactNode; className?: string }) {
  const raiz = useRef<HTMLDivElement>(null)
  const reduzido = useReducedMotion()
  const [caixa, setCaixa] = useState<Retangulo | null>(null)
  const [acabou, setAcabou] = useState(false)

  useEffect(() => {
    if (reduzido) return
    // Depois da primeira pintura: a caixa já tem o tamanho de verdade.
    const quadro = requestAnimationFrame(() => {
      const fora = raiz.current
      const campo = fora?.querySelector<HTMLElement>('[data-slot="input-group"]')
      if (!fora || !campo) return
      const a = fora.getBoundingClientRect()
      const b = campo.getBoundingClientRect()
      setCaixa({ top: b.top - a.top, left: b.left - a.left, right: a.right - b.right, height: b.height })
    })
    return () => cancelAnimationFrame(quadro)
  }, [reduzido])

  return (
    <div ref={raiz} className={cn("relative", className)}>
      {children}
      {caixa && !acabou && (
        <m.div
          aria-hidden
          data-slot="luz-na-borda"
          className="pointer-events-none absolute overflow-hidden rounded-[12.7px] p-[1.5px]"
          // Presa às bordas da caixa (e não a uma largura medida): mudar o tamanho da janela no meio não estoura a página.
          style={{ top: caixa.top - 1.5, left: caixa.left - 1.5, right: caixa.right - 1.5, height: caixa.height + 3, mask: ANEL }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.4, times: [0, 0.1, 0.78, 1], ease: "linear", delay: 0.25 }}
          onAnimationComplete={() => setAcabou(true)}
        >
          <m.div
            className="absolute top-1/2 left-1/2 aspect-square w-[max(160%,48rem)] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,transparent_240deg,var(--primary)_300deg,var(--brand-aqua)_345deg,transparent_360deg)]"
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 1.2, ease: CURVA.troca, delay: 0.25 }}
          />
        </m.div>
      )}
    </div>
  )
}
