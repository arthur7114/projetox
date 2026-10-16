import { createContext } from "react"

// Relatórios e execuções moram no banco (PD-092 · `src/lib/conta/relatorios.ts`): a tela lê da API. Este contexto
// sobrou para o sino antigo (`src/app/notifications.tsx`), que montava "Relatório pronto" das execuções guardadas no
// navegador; o aviso de verdade vem da tabela de notificações (PD-093), então aqui as listas ficam vazias até o sino
// deixar de ler daqui.

/** O que o sino antigo lê de uma execução. */
export type ExecucaoNoSino = { id: string; reportId: string; when: string; format: string; note: string }

export type ReportsValue = {
  reports: { id: string; name: string }[]
  runs: ExecucaoNoSino[]
}

export const ReportsContext = createContext<ReportsValue | null>(null)
