import { createContext } from "react"

// Marketing OS (PD-090): os agentes favoritos da pessoa. É preferência de interface, guardada neste navegador (PD-087);
// as conversas ficam no banco e são lidas da API (`src/lib/conta/agentes.ts`).

export type AgentsValue = {
  favorites: string[]
  toggleFavorite: (id: string) => void
}

export const AgentsContext = createContext<AgentsValue | null>(null)
