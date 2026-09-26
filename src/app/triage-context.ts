import { createContext } from "react"

import type { IntelligenceItem, ItemStatus } from "@/mocks/intelligence"

// Estado de triagem de Intelligence (aberto · visto · snoozed · resolvido).
// Vive acima das rotas: o contrato 04 promete "fila triada" como saída, então snooze/resolver
// precisam sobreviver ao Feed → Detail → voltar, e a Home tem que enxergar a mesma fila.
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

/** Verificação da decisão: 7 dias após o último dia de dado do seed (19 set). */
export const FOLLOW_UP_DATE = "26 set"

export type TriageChange = { id: string; title: string; from: ItemStatus; to: ItemStatus }
/** Decisão registrada (PD-031): o que foi decidido, o critério que a regra vai reler e quando. */
export type Decision = { text: string; criterion: string; followUp: string }
/** Proposta de um agente registrada no histórico de um achado (PD-062): a conversa diz que foi registrada e a prévia não registra de novo. */
export type ProposalRecord = { achadoId: string; text: string }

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
  /** Data em que a decisão registrada deve ser verificada ("26 set"). */
  followUpOf: (id: string) => string | null
  /** Registra uma decisão em qualquer achado com recomendação — não só nos que têm ajuste de orçamento. */
  decide: (item: IntelligenceItem, text: string) => void
  decisionOf: (id: string) => Decision | null
  /**
   * Registra a proposta de um agente no histórico do achado sem mudar o status (PD-062): uma decisão que não mexe
   * no número da regra (mover verba entre plataformas não muda o total do mês) não encerra o achado. Uma vez por proposta.
   */
  recordProposal: (item: Pick<IntelligenceItem, "id">, proposalId: string, text: string) => void
  undoProposal: (proposalId: string) => void
  proposalOf: (proposalId: string) => ProposalRecord | null
}

export const TriageContext = createContext<TriageValue | null>(null)
