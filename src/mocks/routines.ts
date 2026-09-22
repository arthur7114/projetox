// Rotinas (PD-027): prompts agendados. Sem checklist, sem gestão de tarefas — nome, instrução,
// agente opcional, frequência, entrega. Datas coerentes com Relatórios: hoje é 21 Set (segunda),
// o dado vai até 19 Set.

import type { AgentId } from "@/mocks/agents"

export type RoutineDelivery = "E-mail" | "Notificação no aplicativo" | "Salvo no espaço de trabalho"
export type RoutineStatus = "Ativa" | "Pausada"

export type Routine = {
  id: string
  name: string
  prompt: string
  /** Agente que executa; sem agente, quem responde é o Copiloto (Perguntar à IA). */
  agentId?: AgentId
  schedule: string
  delivery: RoutineDelivery
  recipients?: string
  status: RoutineStatus
  lastRun?: string
  nextRun: string
}

export const ROUTINE_SCHEDULES = ["Diária · 07:30", "Toda segunda · 08:00", "Toda sexta · 18:00", "Dia 1 · 09:00", "A cada hora"]
export const ROUTINE_DELIVERIES: RoutineDelivery[] = ["Notificação no aplicativo", "E-mail", "Salvo no espaço de trabalho"]

export const routines: Routine[] = [
  { id: "rt1", name: "Leitura das campanhas pela manhã", prompt: "Compare CPL e ROAS de cada campanha com o dia anterior e com a meta. Destaque o que mudou mais de 15% e diga por quê.", schedule: "Diária · 07:30", delivery: "Notificação no aplicativo", status: "Ativa", lastRun: "21 Set · 07:30", nextRun: "22 Set · 07:30" },
  { id: "rt2", name: "Resumo semanal para a diretoria", prompt: "Resuma receita, pedidos, investimento e metas da semana em cinco linhas. Termine com o que precisa de ação.", schedule: "Toda segunda · 08:00", delivery: "E-mail", recipients: "board@norte.com.br", status: "Ativa", lastRun: "14 Set · 08:00", nextRun: "21 Set · 08:00" },
  { id: "rt3", name: "Produtos com queda no funil", prompt: "Liste produtos com taxa de conversão 20% abaixo da média dos 7 dias anteriores e proponha uma hipótese por produto.", agentId: "landing", schedule: "Toda sexta · 18:00", delivery: "Salvo no espaço de trabalho", status: "Ativa", lastRun: "18 Set · 18:00", nextRun: "25 Set · 18:00" },
  { id: "rt4", name: "Alerta de orçamento", prompt: "Avise quando o investimento do mês passar de 90% do orçamento previsto em qualquer plataforma.", schedule: "A cada hora", delivery: "Notificação no aplicativo", status: "Pausada", lastRun: "12 Set · 15:00", nextRun: "—" },
]

/** `routineName` guarda o nome no momento da execução: excluir a rotina não reescreve o histórico. */
export type RoutineRun = { id: string; routineId: string; routineName?: string; when: string; note: string }
export const routineRuns: RoutineRun[] = [
  { id: "rr1", routineId: "rt1", when: "21 Set · 07:30", note: "CPL da Prospecção | Coleção Primavera +21%; ROAS geral estável em 4,3x" },
  { id: "rr2", routineId: "rt1", when: "20 Set · 07:30", note: "Sem variação acima de 15%" },
  { id: "rr3", routineId: "rt3", when: "18 Set · 18:00", note: "Vestido Midi Linho: CVR -40% no pagamento; hipótese: frete acima do esperado" },
  { id: "rr4", routineId: "rt2", when: "14 Set · 08:00", note: "Receita +9% na semana; CPL acima da meta em Precisa de ação" },
  { id: "rr5", routineId: "rt4", when: "12 Set · 15:00", note: "Google Ads em 62% do orçamento: sem alerta" },
]

/** Próxima ocorrência de uma agenda sabendo que hoje é 21 Set (segunda), 07:45. */
export function proximaDe(schedule: string): string {
  switch (schedule) {
    case "Diária · 07:30":
      return "22 Set · 07:30"
    case "Toda segunda · 08:00":
      return "21 Set · 08:00"
    case "Toda sexta · 18:00":
      return "25 Set · 18:00"
    case "Dia 1 · 09:00":
      return "01 Out · 09:00"
    default:
      return "21 Set · 08:00"
  }
}
