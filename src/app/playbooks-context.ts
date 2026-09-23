import { createContext } from "react"

import type { PlaybookProgress } from "@/mocks/playbooks"

// Progresso dos playbooks (Q37 A · PD-050): itens marcados e datas de início e conclusão. É **da empresa**,
// porque o processo roda na empresa: a Revisão do funil da Norte não é a da Clínica Aurora. Formações e
// materiais baixados seguem da pessoa (`learn.tsx`).
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

export type PlaybooksValue = {
  /** Progresso guardado, só dos playbooks começados (sem item marcado não há registro). */
  progress: Record<string, PlaybookProgress>
  isChecked: (playbookId: string, itemId: string) => boolean
  /** Marca ou desmarca um item. O primeiro item marcado registra o início; o último, a conclusão. */
  toggle: (playbookId: string, itemId: string) => void
  /** Zera o progresso para rodar o processo de novo, reversível por `undo` enquanto o aviso estiver na tela. */
  restart: (playbookId: string) => void
  /** Última alteração, para o aviso ao vivo ("Item marcado · 5 de 12"). */
  lastChange: string | null
  undo: (() => void) | null
  clearLastChange: () => void
}

export const PlaybooksContext = createContext<PlaybooksValue | null>(null)
