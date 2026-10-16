import { createContext } from "react"

// Os Resumos da IA (as antigas rotinas · PD-066) moram no banco junto com os relatórios (PD-092 ·
// `src/lib/conta/relatorios.ts`). Este contexto sobrou para o sino antigo (`src/app/notifications.tsx`); o aviso de
// "resumo pronto" vem da tabela de notificações (PD-093), então aqui as listas ficam vazias até o sino deixar de ler
// daqui.

/** O que o sino antigo lê de uma execução de resumo. */
export type ResumoNoSino = { id: string; routineId: string; routineName?: string; when: string; delivery: string; note: string }

export type RoutinesValue = {
  routines: { id: string; name: string }[]
  runs: ResumoNoSino[]
}

export const RoutinesContext = createContext<RoutinesValue | null>(null)
