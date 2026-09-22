import { createContext } from "react"

// Progresso de curso e materiais baixados. O contrato 09/10 promete "Output: progresso · download",
// e a tela inteira não tinha um único handler: "Começar", "Continuar", "Rever" e "Baixar" eram
// botões mortos (critique 09/10 · 2026-09-21).
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

export type LearnValue = {
  /** Aulas concluídas do curso, já considerando o que foi avançado nesta sessão. */
  doneOf: (courseId: string) => number
  advance: (courseId: string) => void
  /** Zera o progresso para refazer: "Rever" desabilitado não era ação, era um beco. */
  restart: (courseId: string) => void
  downloadedOf: (assetId: string) => boolean
  markDownloaded: (assetId: string) => void
  downloadsOf: (assetId: string) => number
  lastChange: string | null
  clearLastChange: () => void
}

export const LearnContext = createContext<LearnValue | null>(null)
