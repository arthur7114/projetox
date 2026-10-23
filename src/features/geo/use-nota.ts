import { useCallback, useEffect, useRef, useState } from "react"

// A confirmação de toda escrita da área do GEO na StatusNote do cabeçalho: 4 s, ou 8 s com Desfazer (DESIGN.md › Row
// actions).

export type Nota = { texto: string; desfazer?: () => Promise<void> }
export type Avisar = (texto: string, desfazer?: () => Promise<void>) => void

export function useNota() {
  const [nota, setNota] = useState<Nota | null>(null)
  const relogio = useRef<number | undefined>(undefined)
  const avisar = useCallback<Avisar>((texto, desfazer) => {
    window.clearTimeout(relogio.current)
    setNota({ texto, desfazer })
    relogio.current = window.setTimeout(() => setNota(null), desfazer ? 8000 : 4000)
  }, [])
  useEffect(() => () => window.clearTimeout(relogio.current), [])
  const limpar = useCallback(() => {
    window.clearTimeout(relogio.current)
    setNota(null)
  }, [])
  return { nota, avisar, limpar }
}
