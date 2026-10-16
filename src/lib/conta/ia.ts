import type { AskScreenContext } from "@/components/shell/ask-context"
import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"
import type { MensagemDaIa } from "@/lib/ia/mensagem"

// A IA de verdade na empresa real (fase 4 · PD-084): o estado dela, as conversas do Perguntar à IA (de quem pergunta ·
// Q88 A), os Insights do Início (Q86 A) e os Créditos de IA do espaço (Q87 A), lidos da API (server/rotas/ia.ts).

/**
 * `ligada`: há chave do OpenRouter para o espaço (a dele ou a da plataforma · PD-088). O saldo é do espaço; `custo`, o
 * da resposta com dado (PD-064). `modelo`: quem responde e se lê imagem (PD-089). `gerente`: o nome de quem gerencia o
 * espaço, para quem não gerencia saber a quem pedir (opcional: a API pode não mandar).
 */
export type EstadoDaIa = {
  ligada: boolean
  espaco: string
  saldo: number
  custo: number
  modelo: { id: string; nome: string; imagem: boolean } | null
  gerente?: string | null
}
export const useIa = (empresa: string | null) => useApi<EstadoDaIa>(empresa ? `/api/empresas/${empresa}/ia` : null)

export type ItemDeInsight = {
  grupo: "melhorar" | "bem"
  titulo: string
  dado: string
  recomendacao?: string
  nivel: "conta" | "campanha"
  entidadeId?: string
  entidade?: string
}
export type InsightsDaIa = { itens: ItemDeInsight[]; dadoAte: string; sincronizadaEm: string | null; geradoEm: string }
export const useInsights = (empresa: string) => useApi<{ insights: InsightsDaIa | null }>(`/api/empresas/${empresa}/insights`)

export type ConversaSalva = { id: string; titulo: string; contexto: AskScreenContext; periodo: string; criadaEm: string; atualizadaEm: string }
export const listarConversas = (empresa: string) => chamarApi<{ conversas: ConversaSalva[] }>(`/api/empresas/${empresa}/conversas`)
export const abrirConversa = (id: string) => chamarApi<ConversaSalva & { mensagens: MensagemDaIa[] }>(`/api/conversas/${encodeURIComponent(id)}`)
export const gravarConversa = (empresa: string, id: string, c: { titulo: string; contexto: AskScreenContext; periodo: string; mensagens: MensagemDaIa[] }) =>
  chamarApi(`/api/empresas/${empresa}/conversas/${encodeURIComponent(id)}`, { method: "PUT", corpo: c })

export type LancamentoReal = {
  id: string
  tipo: "franquia" | "consumo" | "recarga" | "ajuste"
  quantidade: number
  titulo: string
  funcionalidade?: string | null
  empresa?: string | null
  pessoa?: string | null
  valor?: number | null
  em: string
}
export type CreditosReais = {
  nome: string
  saldo: { total: number; franquia: number; franquiaRestante: number; comprado: number; usadosNoMes: number }
  custos: { perguntar: number }
  gerencia: boolean
  porFuncionalidade: { funcionalidade: string; creditos: number }[]
  porPessoa: { nome: string; creditos: number }[]
  porEmpresa: { nome: string; creditos: number }[]
  historico: LancamentoReal[]
  pedido: { id: string; pacote: number; valor: number; em: string; pessoa: string | null } | null
}
export const useCreditosReais = (espaco: string) => useApi<CreditosReais>(`/api/espacos/${espaco}/creditos`)
export const pedirCreditos = (espaco: string, pacote: 100 | 300 | 500) => chamarApi<{ pedido: string }>(`/api/espacos/${espaco}/creditos/pedido`, { method: "POST", corpo: { pacote } })

/** Primeiro dia do mês que vem (a franquia renova): "1 nov". */
export function renovaEm(hoje = new Date()): string {
  const d = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() + 1, 1))
  return `1 ${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][d.getUTCMonth()]}`
}
