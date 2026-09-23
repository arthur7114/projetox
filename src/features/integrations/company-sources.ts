import { activeCompany } from "@/mocks/companies"
import type { Connection } from "@/mocks/misc"

/**
 * Fontes que contam para a empresa ativa (Integrações e o cabeçalho de Configurações dizem o mesmo número).
 * Empresa sem loja (PD-040): Shopify e Nuvemshop nunca conectadas não são fonte fora do ar, são fonte que não
 * existe. Não entram na lista nem na contagem; Integrações mostra no lugar delas uma linha só, "Loja". Uma loja
 * que a pessoa conecte passa a contar como qualquer fonte.
 */
export function companySources(connections: Connection[]) {
  const semLoja = !activeCompany.hasStore
  const lojas = connections.filter((c) => c.domain === "E-commerce")
  const fontes = semLoja ? connections.filter((c) => c.domain !== "E-commerce" || c.status !== "Desconectada") : connections
  /** Linha "Loja: nenhuma conectada" no lugar das lojas nunca conectadas. */
  const semLojaConectada = semLoja && lojas.every((c) => c.status === "Desconectada")
  /** Em primeira sincronização a fonte já está conectada (Q33 A), só não tem dado ainda. */
  const conectadas = fontes.filter((c) => c.status === "Ativa" || c.status === "Sincronizando").length
  return { fontes, lojas, semLojaConectada, conectadas }
}
