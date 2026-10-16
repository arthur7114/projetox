import { useCallback, useMemo, useState, type ReactNode } from "react"

import { AgentsContext, type AgentsValue } from "@/app/agents-context"
import { contaGuardada } from "@/lib/conta/empresa-aberta"

// Favoritos do Marketing OS (PD-090): preferência de cada pessoa neste navegador (PD-087 permite localStorage para
// preferência de interface). Sem armazenamento, a lista vale só nesta aba.

const chave = () => `growthco:agentes:favoritos:${contaGuardada()?.pessoa?.id ?? "anonimo"}`

function ler(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(chave()) ?? "[]") as unknown
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 50) : []
  } catch {
    return []
  }
}

export function AgentsProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>(ler)

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((f) => {
      const nova = f.includes(id) ? f.filter((x) => x !== id) : [...f, id]
      try {
        localStorage.setItem(chave(), JSON.stringify(nova))
      } catch {
        /* sem armazenamento: vale até recarregar */
      }
      return nova
    })
  }, [])

  const value = useMemo<AgentsValue>(() => ({ favorites, toggleFavorite }), [favorites, toggleFavorite])
  return <AgentsContext.Provider value={value}>{children}</AgentsContext.Provider>
}
