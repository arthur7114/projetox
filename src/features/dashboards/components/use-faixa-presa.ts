import { useEffect, useState } from "react"

/**
 * A faixa grudou no topo ao rolar: um marcador de 1 px logo acima dela sai da tela. Com a faixa presa, ela ganha a
 * hairline de baixo e o nome do dashboard (quem rolou não perde de vista onde está).
 */
export function useFaixaPresa() {
  // Ref por função: a faixa só aparece depois que o dado chega, e o marcador nasce com ela.
  const [marcador, setMarcador] = useState<HTMLDivElement | null>(null)
  const [presa, setPresa] = useState(false)
  useEffect(() => {
    if (!marcador || typeof IntersectionObserver === "undefined") return
    const o = new IntersectionObserver(([e]) => setPresa(!!e && !e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 })
    o.observe(marcador)
    return () => o.disconnect()
  }, [marcador])
  return { marcador: setMarcador, presa: marcador ? presa : false }
}
