import { useCallback } from "react"

import { usePersistentState } from "@/lib/persist"

// Favoritos de Dashboards e Relatórios (PD-145): preferência de interface, guardada neste navegador por empresa (PD-087 ·
// src/lib/persist.ts), como os agentes favoritos. Guarda só os ids, na ordem em que a pessoa marcou; o que saiu da
// empresa (dashboard excluído) some da lista na tela, que só mostra o que ainda existe.

export function useFavoritos(area: "dashboards" | "relatorios") {
  const [ids, setIds] = usePersistentState<string[]>(`${area}:favoritos`, [])
  const alternar = useCallback((id: string) => setIds((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id].slice(-50))), [setIds])
  const eFavorito = useCallback((id: string) => ids.includes(id), [ids])
  return { ids, alternar, eFavorito }
}
