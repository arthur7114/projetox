import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"

import { AgentsContext, type AgentsValue } from "@/app/agents-context"
import { contaGuardada, quandoAEmpresaAbrir } from "@/lib/conta/empresa-aberta"
import { loadState, saveState } from "@/lib/persist"

// Favoritos do Marketing OS (PD-090): preferência de cada pessoa neste navegador, pelo `persist` (PD-087), com o id da
// pessoa na chave (quem entra depois no mesmo navegador não herda). Sem armazenamento, a lista vale só nesta aba.

const chave = () => `agentes:favoritos:${contaGuardada()?.pessoa?.id ?? "anonimo"}`

function ler(): string[] {
  const v = loadState<unknown>(chave(), [], "pessoa")
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 50) : []
}

export function AgentsProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>(ler)
  // Quem entrou sem recarregar (PD-183) traz os favoritos dele, não os de quem estava antes neste navegador.
  useEffect(() => quandoAEmpresaAbrir(() => setFavorites(ler())), [])

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((f) => {
      const nova = f.includes(id) ? f.filter((x) => x !== id) : [...f, id]
      saveState(chave(), nova, "pessoa")
      return nova
    })
  }, [])

  const value = useMemo<AgentsValue>(() => ({ favorites, toggleFavorite }), [favorites, toggleFavorite])
  return <AgentsContext.Provider value={value}>{children}</AgentsContext.Provider>
}
