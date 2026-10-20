// A resposta da IA no padrão de evidência (PD-016 · contrato 05): o formato da parte `data-answer` que o servidor
// emite (server/rotas/ia.ts) e que a tela desenha (`AnswerBlocks`). Vale para o Perguntar à IA, os resumos da IA e as
// perguntas depois da entrega no Marketing OS.

export type EvidenceBlock = { dado?: string; interpretacao?: string; hipotese?: string; recomendacao?: string }
export type AnswerTable = { columns: string[]; rows: string[][] }
export type AnswerAction = { label: string; to: string }

export type Answer = {
  /** Aviso acima da evidência (período sem dado, premissa que não se confirma). */
  note?: string
  evidence: EvidenceBlock
  kpis?: { label: string; value: string; delta?: string }[]
  table?: AnswerTable
  actions?: AnswerAction[]
  openInExplorer?: string
  sources: string
  /** "Para aprofundar" (Q44 A): o playbook ou a formação do assunto da resposta, um só. */
  related?: { label: string; to: string }
  /** A resposta não achou o dado nas fontes (PD-063). */
  semDado?: true
  /** "conversa": saudação ou pergunta sem número, sem o rótulo "dado" · "falha": a IA não entregou, com "Tentar de novo". */
  tipo?: "conversa" | "falha"
}

/** Avaliação de uma resposta ou de um resultado de agente (Q44 A). */
export type Feedback = "util" | "nao-util"
