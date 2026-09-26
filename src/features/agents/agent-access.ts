import type { Agent } from "@/mocks/agents"
import { activeCompany } from "@/mocks/companies"
import { PLANO, PLANOS } from "@/mocks/team"

/** Plano da conta abaixo do mínimo do agente (PRD § 13: apresentações e imagens a partir de Crescimento). */
export const planLocked = (a: Agent) => PLANOS.indexOf(PLANO.nome) < PLANOS.indexOf(a.minPlan)
/** Fonte de que o agente depende não existe nesta empresa: loja (E-commerce) ou CRM (em breve). */
export const sourceMissing = (a: Agent) => (a.requires === "loja" && !activeCompany.hasStore) || a.requires === "crm"
/** Sem a fonte, o agente não entrega (loja numa empresa sem loja): a conversa abre pelo fato e nada ali tem preço (crítica 25/40). */
export const semFonte = (a: Agent) => a.requires === "loja" && !activeCompany.hasStore
