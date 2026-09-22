// Rotinas (PD-027): prompts agendados. Sem checklist, sem gestão de tarefas — nome, instrução,
// agente opcional, frequência, entrega. Datas coerentes com Relatórios: hoje é 21 Set (segunda),
// o dado vai até 19 Set.

import type { AgentId } from "@/mocks/agents"
import { activeCompanyId, type CompanyId } from "@/mocks/companies"
import { answerFor, seedLive, type Answer, type AskLive } from "@/mocks/ask"
import { period } from "@/mocks/seed"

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

const ROUTINES: Record<CompanyId, Routine[]> = {
  norte: [
  { id: "rt1", name: "Leitura das campanhas pela manhã", prompt: "Compare CPL e ROAS de cada campanha com o dia anterior e com a meta. Destaque o que mudou mais de 15% e diga por quê.", schedule: "Diária · 07:30", delivery: "Notificação no aplicativo", status: "Ativa", lastRun: "21 Set · 07:30", nextRun: "22 Set · 07:30" },
  { id: "rt2", name: "Resumo semanal para a diretoria", prompt: "Resuma receita, pedidos, investimento e metas da semana em cinco linhas. Termine com o que precisa de ação.", schedule: "Toda segunda · 08:00", delivery: "E-mail", recipients: "board@norte.com.br", status: "Ativa", lastRun: "14 Set · 08:00", nextRun: "21 Set · 08:00" },
  { id: "rt3", name: "Produtos com queda no funil", prompt: "Liste produtos com taxa de conversão 20% abaixo da média dos 7 dias anteriores e proponha uma hipótese por produto.", agentId: "landing", schedule: "Toda sexta · 18:00", delivery: "Salvo no espaço de trabalho", status: "Ativa", lastRun: "18 Set · 18:00", nextRun: "25 Set · 18:00" },
  { id: "rt4", name: "Alerta de orçamento", prompt: "Avise quando o investimento do mês passar de 90% do orçamento previsto em qualquer plataforma.", schedule: "A cada hora", delivery: "Notificação no aplicativo", status: "Pausada", lastRun: "12 Set · 15:00", nextRun: "—" },
  ],
  // Clínica Aurora: a leitura da manhã em leads e CPL e o resumo da semana para a dona da clínica, sem jargão.
  aurora: [
    { id: "rta1", name: "Leads da manhã", prompt: "Compare leads e CPL de cada campanha com o dia anterior e com a meta. Destaque o que mudou mais de 15% e diga por quê.", schedule: "Diária · 07:30", delivery: "Notificação no aplicativo", status: "Ativa", lastRun: "21 Set · 07:30", nextRun: "22 Set · 07:30" },
    { id: "rta2", name: "Resumo semanal para a Dra. Helena", prompt: "Resuma leads, custo por lead, investimento e metas da semana em cinco linhas, sem jargão. Termine com o que precisa de decisão.", schedule: "Toda segunda · 08:00", delivery: "E-mail", recipients: "helena@clinicaaurora.com.br", status: "Ativa", lastRun: "14 Set · 08:00", nextRun: "21 Set · 08:00" },
  ],
}
export const routines: Routine[] = ROUTINES[activeCompanyId]

/**
 * `routineName` guarda o nome no momento da execução: excluir a rotina não reescreve o histórico.
 * `result` é a leitura entregue (mesmo motor do Perguntar à IA). Execuções anteriores à sessão guardam
 * só o resumo, porque o protótipo não tem o dado de cada dia passado.
 */
export type RoutineRun = { id: string; routineId: string; routineName?: string; when: string; note: string; result?: Answer; /** Entrega no momento da execução: "Notificação no aplicativo" acende o sino (PD-037). */ delivery?: RoutineDelivery }

/**
 * O que a rotina pergunta, em termos que o motor de respostas entende. Uma rotina é uma instrução
 * que o Perguntar à IA (ou um agente) executa numa frequência (PD-027): a leitura entregue sai do
 * mesmo motor, com fonte · conta · período, em vez de um texto genérico ("resultado salvo").
 */
export function routineQuery(r: Pick<Routine, "prompt">): { scope: string; question: string } {
  const p = r.prompt.toLowerCase()
  if (/orçamento|orcamento/.test(p)) return { scope: "Metas", question: "estou no ritmo do orçamento?" }
  if (/produto|funil|conversão|conversao/.test(p)) return { scope: "E-commerce", question: "onde a conversão caiu?" }
  if (/campanha|cpl|roas/.test(p)) return { scope: "Desempenho", question: "quais campanhas estão acima da meta de CPL?" }
  if (/resum|semana|diretoria|receita/.test(p)) return { scope: "Visão geral", question: "resuma" }
  return { scope: "Visão geral", question: r.prompt }
}

export function routineReading(r: Pick<Routine, "prompt">, live: AskLive = seedLive): Answer {
  const { scope, question } = routineQuery(r)
  return answerFor({ scope }, question, period.label, live)
}

/** Uma linha do histórico a partir da leitura: a interpretação, que é o "porquê" da entrega. */
export const noteOf = (a: Answer) => a.evidence.interpretacao ?? a.evidence.dado ?? "Leitura entregue"
// Função por empresa: a leitura sai do motor do Perguntar à IA sobre o seed da empresa ativa.
const ROUTINE_RUNS: Record<CompanyId, () => RoutineRun[]> = {
  norte: () => [
    { id: "rr1", routineId: "rt1", delivery: "Notificação no aplicativo", when: "21 Set · 07:30", note: "CPL da Prospecção | Coleção Primavera +21%; ROAS geral estável em 4,3x", result: routineReading(routines[0]) },
    { id: "rr2", routineId: "rt1", delivery: "Notificação no aplicativo", when: "20 Set · 07:30", note: "Sem variação acima de 15%" },
    { id: "rr3", routineId: "rt3", delivery: "Salvo no espaço de trabalho", when: "18 Set · 18:00", note: "Vestido Midi Linho: CVR -40% no pagamento; hipótese: frete acima do esperado", result: routineReading(routines[2]) },
    { id: "rr4", routineId: "rt2", delivery: "E-mail", when: "14 Set · 08:00", note: "Receita +9% na semana; CPL acima da meta em Precisa de ação" },
    { id: "rr5", routineId: "rt4", delivery: "Notificação no aplicativo", when: "12 Set · 15:00", note: "Meta Ads passou de 90% do previsto: R$ 15.200 de R$ 9.000 no mês. Rotina pausada depois do aviso." },
  ],
  aurora: () => [
    { id: "rra1", routineId: "rta1", delivery: "Notificação no aplicativo", when: "21 Set · 07:30", note: "CPL da Leads | Implante Dentário +40%; envios do formulário caíram no celular", result: routineReading(routines[0]) },
    { id: "rra2", routineId: "rta1", delivery: "Notificação no aplicativo", when: "20 Set · 07:30", note: "CPL da Leads | Alinhadores Invisíveis segue acima de R$ 60" },
    { id: "rra3", routineId: "rta2", delivery: "E-mail", when: "14 Set · 08:00", note: "Leads no ritmo da meta; CPL da Meta no limite" },
  ],
}
export const routineRuns: RoutineRun[] = ROUTINE_RUNS[activeCompanyId]()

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
