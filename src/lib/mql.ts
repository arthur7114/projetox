import { usePersistentState } from "@/lib/persist"
import { activeCompanyId } from "@/mocks/companies"
import { MQL_SEED, type MqlCriterion } from "@/mocks/crm"
import { crmFunnel } from "@/mocks/crm"

/**
 * Critério de lead qualificado da empresa (PD-065), guardado por empresa (PD-042). Configurações › Contexto edita;
 * o Início e Metas leem. O número de MQL só existe com o critério do seed (a Clínica Aurora lê do formulário):
 * um critério definido agora conta a partir do próximo lead, e a tela diz isso em vez de inventar histórico.
 */
export function useMql() {
  const [criterio, setCriterio] = usePersistentState<MqlCriterion | null>("contexto:mql", MQL_SEED[activeCompanyId])
  const doSeed = !!criterio && !criterio.novo
  const mql = doSeed && crmFunnel ? crmFunnel.mql : null
  const leads = crmFunnel?.leads ?? null
  return { criterio, setCriterio, mql, taxa: mql !== null && leads ? mql / leads : null }
}
