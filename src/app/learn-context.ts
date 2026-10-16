import { createContext } from "react"

// Confirmações de Formações e Processos (contratos 09 · 09.1 · 09.2 · 10). O progresso, a posição, as anotações, os
// certificados e os documentos baixados são da pessoa, no banco (PD-094 · `lib/conta/conteudo.ts`): aqui fica só a nota
// da última ação, que sobrevive à troca de aula (concluir e seguir para a próxima mantém o "3 de 8" na tela).

export type LearnValue = {
  lastChange: string | null
  avisar: (texto: string) => void
  clearLastChange: () => void
}

export const LearnContext = createContext<LearnValue | null>(null)
