import type { Agent } from "@/mocks/agents"
import { PLANS, activeCompany } from "@/mocks/companies"

/** Plano da empresa abaixo do mínimo do agente (PRD § 13: apresentações e imagens a partir de Crescimento). */
export const planLocked = (a: Agent) => PLANS.indexOf(activeCompany.plan) < PLANS.indexOf(a.minPlan)
/** Fonte de que o agente depende não existe nesta empresa: loja (E-commerce) ou CRM (em breve). */
export const sourceMissing = (a: Agent) => (a.requires === "loja" && !activeCompany.hasStore) || a.requires === "crm"
