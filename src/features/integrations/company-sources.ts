// A apagar junto com o ramo de exemplo de Configurações e do Onboarding (PD-087), os únicos que ainda importam este
// arquivo. Integrações não usa mais.
import { activeCompany } from "@/mocks/companies"
import type { Connection } from "@/mocks/misc"

/**
 * Fontes que contam para a empresa ativa (Integrações e o cabeçalho de Configurações dizem o mesmo número).
 * Empresa sem loja (PD-040): Shopify e Nuvemshop nunca conectadas não são fonte fora do ar, são fonte que não
 * existe. Não entram na lista nem na contagem; Integrações mostra no lugar delas uma linha só, "Loja". O CRM
 * (PD-069) segue a mesma regra em toda empresa: um por empresa, então os não conectados saem da lista e, sem
 * nenhum, a linha "CRM" oferece conectar. Uma loja ou um CRM que a pessoa conecte passa a contar como qualquer fonte.
 */
export function companySources(connections: Connection[]) {
  const semLoja = !activeCompany.hasStore
  const lojas = connections.filter((c) => c.domain === "E-commerce")
  const crms = connections.filter((c) => c.domain === "CRM")
  const fontes = connections.filter((c) => {
    if (c.domain === "E-commerce") return !semLoja || c.status !== "Desconectada"
    if (c.domain === "CRM") return c.status !== "Desconectada"
    return true
  })
  /** Linha "Loja: nenhuma conectada" no lugar das lojas nunca conectadas. */
  const semLojaConectada = semLoja && lojas.every((c) => c.status === "Desconectada")
  /** Linha "CRM: nenhum conectado" no lugar dos CRMs não conectados. */
  const semCrmConectado = crms.every((c) => c.status === "Desconectada")
  /** Em primeira sincronização a fonte já está conectada (Q33 A), só não tem dado ainda. */
  const conectadas = fontes.filter((c) => c.status === "Ativa" || c.status === "Sincronizando").length
  return { fontes, lojas, crms, semLojaConectada, semCrmConectado, conectadas }
}
