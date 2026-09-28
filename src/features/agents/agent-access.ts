import type { Agent } from "@/mocks/agents"
import { activeCompany } from "@/mocks/companies"
import { crmFunnel } from "@/mocks/crm"
import { PLANO, PLANOS } from "@/mocks/team"

/** Plano da conta abaixo do mínimo do agente (PRD § 13: apresentações e imagens a partir de Crescimento). */
export const planLocked = (a: Agent) => PLANOS.indexOf(PLANO.nome) < PLANOS.indexOf(a.minPlan)
/** Sem a fonte que o agente lê: loja na empresa sem loja; CRM na empresa sem o CRM de exemplo (PD-069). */
export const sourceMissing = (a: Agent) => (a.requires === "loja" && !activeCompany.hasStore) || (a.requires === "crm" && !crmFunnel)
