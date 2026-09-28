// Rotinas (PD-027): prompts agendados. Sem checklist, sem gestão de tarefas — nome, instrução,
// agente opcional, frequência, entrega. Datas coerentes com Relatórios: hoje é 21 set (segunda),
// o dado vai até 19 set.

import type { AgentId } from "@/mocks/agents"
import { activeCompanyId, type CompanyId } from "@/mocks/companies"
import { answerFor, seedLive, type Answer, type AskLive } from "@/mocks/ask"
import { period } from "@/mocks/seed"

export type RoutineDelivery = "E-mail" | "WhatsApp" | "Notificação no aplicativo" | "Só no histórico"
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
export const ROUTINE_DELIVERIES: RoutineDelivery[] = ["Notificação no aplicativo", "E-mail", "WhatsApp", "Só no histórico"]

const ROUTINES: Record<CompanyId, Routine[]> = {
  norte: [
  { id: "rt1", name: "Campanhas da manhã", prompt: "Compare CPA e ROAS de cada campanha com o dia anterior e com a meta. Destaque o que mudou mais de 15% e aponte a hipótese.", schedule: "Diária · 07:30", delivery: "Notificação no aplicativo", status: "Ativa", lastRun: "21 set · 07:30", nextRun: "22 set · 07:30" },
  { id: "rt2", name: "Resumo semanal para a diretoria", prompt: "Resuma receita, pedidos, investimento e metas da semana em cinco linhas. Termine com o que precisa de ação.", schedule: "Toda segunda · 08:00", delivery: "E-mail", recipients: "board@norte.com.br", status: "Ativa", lastRun: "14 set · 08:00", nextRun: "21 set · 08:00" },
  { id: "rt3", name: "Produtos com queda no funil", prompt: "Liste produtos com taxa de conversão 20% abaixo da média dos 7 dias anteriores e proponha uma hipótese por produto.", agentId: "landing", schedule: "Toda sexta · 18:00", delivery: "Só no histórico", status: "Ativa", lastRun: "18 set · 18:00", nextRun: "25 set · 18:00" },
  { id: "rt4", name: "Alerta de orçamento", prompt: "Avise quando o investimento do mês passar de 90% do orçamento previsto em qualquer plataforma.", schedule: "A cada hora", delivery: "Notificação no aplicativo", status: "Pausada", lastRun: "12 set · 15:00", nextRun: "—" },
  ],
  // Clínica Aurora: a rotina da manhã em leads e CPL e o resumo da semana para a dona da clínica, sem jargão.
  // A Norte vende e fala CPA e conversões; a clínica capta e fala leads e CPL (Q35 A).
  aurora: [
    { id: "rta1", name: "Leads da manhã", prompt: "Compare leads e CPL de cada campanha com o dia anterior e com a meta. Destaque o que mudou mais de 15% e aponte a hipótese.", schedule: "Diária · 07:30", delivery: "Notificação no aplicativo", status: "Ativa", lastRun: "21 set · 07:30", nextRun: "22 set · 07:30" },
    { id: "rta2", name: "Resumo semanal para a Dra. Helena", prompt: "Resuma leads, custo por lead, investimento e metas da semana em cinco linhas, sem jargão. Termine com o que precisa de decisão.", schedule: "Toda segunda · 08:00", delivery: "E-mail", recipients: "helena@clinicaaurora.com.br", status: "Ativa", lastRun: "14 set · 08:00", nextRun: "21 set · 08:00" },
  ],
}
export const routines: Routine[] = ROUTINES[activeCompanyId]
/** Rotinas do seed de qualquer empresa: o saldo de créditos é da conta e soma as duas (PD-057). */
export const routinesFor = (id: CompanyId): Routine[] => ROUTINES[id]

/**
 * `routineName` guarda o nome no momento da execução: excluir a rotina não reescreve o histórico.
 * `result` é o resultado entregue (mesmo motor do Perguntar à IA). Execuções anteriores à sessão guardam
 * só o resumo, porque o protótipo não tem o dado de cada dia passado.
 */
export type RoutineRun = { id: string; routineId: string; routineName?: string; when: string; note: string; result?: Answer; /** Entrega no momento da execução: "Notificação no aplicativo" acende o sino (PD-037). */ delivery?: RoutineDelivery }

/**
 * O que a rotina pergunta, em termos que o motor de respostas entende. Uma rotina é uma instrução
 * que o Perguntar à IA (ou um agente) executa numa frequência (PD-027): o resultado entregue sai do
 * mesmo motor, com fonte · conta · período, em vez de um texto genérico ("resultado salvo").
 */
export function routineQuery(r: Pick<Routine, "prompt">): { scope: string; question: string } {
  const p = r.prompt.toLowerCase()
  if (/orçamento|orcamento/.test(p)) return { scope: "Metas", question: "estou no ritmo do orçamento?" }
  if (/produto|funil|conversão|conversao/.test(p)) return { scope: "E-commerce", question: "onde a conversão caiu?" }
  // "custo" casa com o motor nas duas empresas: a pergunta é interna, e a sigla (CPA · CPL) é da resposta.
  if (/campanha|cpl|cpa|roas/.test(p)) return { scope: "Desempenho", question: "quais campanhas estão acima da meta de custo?" }
  if (/resum|semana|diretoria|receita/.test(p)) return { scope: "Visão geral", question: "resuma" }
  return { scope: "Visão geral", question: r.prompt }
}

export function routineReading(r: Pick<Routine, "prompt">, live: AskLive = seedLive): Answer {
  const { scope, question } = routineQuery(r)
  return answerFor({ scope }, question, period.label, live)
}

/** Uma linha do histórico a partir do resultado: a interpretação, que é o "porquê" da entrega. */
export const noteOf = (a: Answer) => a.evidence.interpretacao ?? a.evidence.dado ?? "Resultado entregue"
// Função por empresa: o resultado sai do motor do Perguntar à IA sobre o seed da empresa ativa.
const ROUTINE_RUNS: Record<CompanyId, () => RoutineRun[]> = {
  norte: () => [
    { id: "rr1", routineId: "rt1", delivery: "Notificação no aplicativo", when: "21 set · 07:30", note: "CPA da Prospecção | Coleção Primavera +21%; ROAS geral estável em 4,3x", result: routineReading(routines[0]) },
    { id: "rr2", routineId: "rt1", delivery: "Notificação no aplicativo", when: "20 set · 07:30", note: "Sem variação acima de 15%" },
    { id: "rr3", routineId: "rt3", delivery: "Só no histórico", when: "18 set · 18:00", note: "Vestido Midi Linho: conversão −40%, queda no pagamento; hipótese: frete acima do esperado", result: routineReading(routines[2]) },
    { id: "rr4", routineId: "rt2", delivery: "E-mail", when: "14 set · 08:00", note: "Receita +9% na semana. CPA acima da meta entre os achados que precisam de ação" },
    { id: "rr5", routineId: "rt4", delivery: "Notificação no aplicativo", when: "12 set · 15:00", note: "Meta Ads acima do previsto do mês: R$\u00a015.200 de R$\u00a09.000. Rotina pausada depois do aviso." },
  ],
  aurora: () => [
    { id: "rra1", routineId: "rta1", delivery: "Notificação no aplicativo", when: "21 set · 07:30", note: "CPL de Leads | Implante Dentário +40%; envios do formulário caíram no celular", result: routineReading(routines[0]) },
    { id: "rra2", routineId: "rta1", delivery: "Notificação no aplicativo", when: "20 set · 07:30", note: "CPL de Leads | Alinhadores Invisíveis segue acima de R$\u00a060" },
    { id: "rra3", routineId: "rta2", delivery: "E-mail", when: "14 set · 08:00", note: "Leads no ritmo da meta; CPL da Meta Ads no limite" },
  ],
}
export const routineRuns: RoutineRun[] = ROUTINE_RUNS[activeCompanyId]()

/** Próxima ocorrência de uma agenda sabendo que hoje é 21 set (segunda), 07:45. */
export function proximaDe(schedule: string): string {
  switch (schedule) {
    case "Diária · 07:30":
      return "22 set · 07:30"
    case "Toda segunda · 08:00":
      return "21 set · 08:00"
    case "Toda sexta · 18:00":
      return "25 set · 18:00"
    case "Dia 1 · 09:00":
      return "1 out · 09:00"
    default:
      return "21 set · 08:00"
  }
}
