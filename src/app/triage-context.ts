import { createContext } from "react"

import type { IntelligenceItem, ItemStatus } from "@/mocks/intelligence"

// Estado de triagem de Intelligence (aberto · visto · snoozed · resolvido).
// Vive acima das rotas: o contrato 04 promete "fila triada" como saída, então snooze/resolver
// precisam sobreviver ao Feed → Detail → voltar, e a Home tem que enxergar a mesma fila.
// Fase de mockup: memória da sessão, sem persistência (PD-021).

export type TriageChange = { id: string; title: string; from: ItemStatus; to: ItemStatus }

export type TriageValue = {
  statusOf: (id: string) => ItemStatus
  setStatus: (item: Pick<IntelligenceItem, "id" | "title">, to: ItemStatus) => void
  /** Última mudança, para o aviso ao vivo e o desfazer. */
  lastChange: TriageChange | null
  undoLast: () => void
  clearLastChange: () => void
  /** Itens cuja regra de detecção está ativa em Goals (PD-020): desligar a regra tira o item do feed. */
  allItems: IntelligenceItem[]
  /** Itens abertos segundo a triagem atual (a Home consome isto). */
  openItems: IntelligenceItem[]
  /** Decisões registradas por item (Action Preview, ignorar, snooze, resolver). */
  recordsOf: (id: string) => { at: string; text: string }[]
  addRecord: (id: string, text: string) => void
  /** Itens com decisão registrada, em acompanhamento até a data de verificação (PD-031). */
  decidedItems: IntelligenceItem[]
  /** Data em que a decisão registrada deve ser verificada ("26 Set"). */
  followUpOf: (id: string) => string | null
}

export const TriageContext = createContext<TriageValue | null>(null)
