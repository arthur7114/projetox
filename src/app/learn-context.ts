import { createContext } from "react"

// Progresso de formação, posição do player, anotações e materiais baixados (contratos 09 · 09.1 ·
// 09.2). O progresso é por aula, não mais um contador: com o player, a aula concluída é a que foi
// assistida até o fim ou marcada, e o catálogo, a formação e a aula leem o mesmo registro. O progresso
// dos playbooks é outro, da empresa (`playbooks.tsx` · Q37 A); o material baixado segue da pessoa.
// Fase de mockup: persistido neste navegador (PD-036 · `lib/persist.ts`), sem backend.

export type LearnValue = {
  /** Aulas concluídas da formação, já considerando o que foi feito nesta sessão. */
  doneOf: (courseId: string) => number
  isDone: (courseId: string, lessonId: string) => boolean
  complete: (courseId: string, lessonId: string) => void
  /** Zera o progresso para refazer: "Rever" desabilitado não era ação, era um beco. */
  restart: (courseId: string) => void
  /** Data da conclusão (seed ou sessão); `null` enquanto faltar aula. */
  completedAtOf: (courseId: string) => string | null
  /** Onde o player parou na aula, em segundos. */
  positionOf: (lessonId: string) => number
  savePosition: (lessonId: string, seconds: number) => void
  noteOf: (lessonId: string) => string
  saveNote: (lessonId: string, text: string) => void
  downloadedOf: (assetId: string) => boolean
  markDownloaded: (assetId: string) => void
  downloadsOf: (assetId: string) => number
  lastChange: string | null
  clearLastChange: () => void
}

export const LearnContext = createContext<LearnValue | null>(null)
