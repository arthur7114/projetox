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
  /** Por que está desligada: sem chave nenhuma, ou a reserva da plataforma acabou no mês (PD-131). */
  motivo?: "ia_sem_configuracao" | "ia_limite_da_reserva" | null
  espaco: string
  saldo: number
  custo: number
  modelo: { id: string; nome: string; imagem: boolean } | null
  gerente?: string | null
}
export const useIa = (empresa: string | null) => useApi<EstadoDaIa>(empresa ? `/api/empresas/${empresa}/ia` : null)

/** Um modelo do catálogo curto (server/ia/modelo.ts › MODELOS). `imagem`: lê o print anexado (PD-089). `provedor`: roda
 *  pela chave direta desse fornecedor, quando o espaço tem (PD-130). */
export type ModeloDaIa = { id: string; nome: string; fornecedor: string; imagem: boolean; nota: string; provedor: ProvedorDireto | null }

/** Fornecedores com chave direta no espaço (PD-130). */
export type ProvedorDireto = "anthropic" | "openai"

/**
 * A IA do espaço em Integrações › Inteligência artificial (PD-088 · server/rotas/ia-config.ts). `origem`: de onde vem a
 * chave que responde agora (nula: a IA está desligada). `chave`: a chave própria do espaço, quando há (como entrou,
 * quando e por quem). `escolhido`: o modelo do espaço (nulo: o padrão da plataforma, `padrao`). `plataforma`: o deploy
 * tem a chave da plataforma, a reserva. `podeConectar`: o servidor consegue guardar a chave do espaço.
 */
export type IaDoEspaco = {
  ligada: boolean
  /** Quem paga agora: o OpenRouter do espaço, a chave direta da Anthropic ou da OpenAI, ou a reserva da plataforma. */
  origem: "espaco" | ProvedorDireto | "plataforma" | null
  motivo: "ia_sem_configuracao" | "ia_limite_da_reserva" | null
  /** O modelo que responde agora (com só uma chave direta, o do fornecedor dela). */
  modelo: string
  escolhido: string | null
  padrao: string
  modelos: ModeloDaIa[]
  gerencia: boolean
  chave: { origem: "oauth" | "colada"; em: string; por: string | null } | null
  /** As chaves diretas guardadas (nunca a chave: o final dela, quando e por quem). */
  diretas: { provedor: ProvedorDireto; final: string | null; em: string; por: string | null }[]
  /** O que a reserva da plataforma pagou no mês para o espaço, e o limite (dólar). */
  reserva: { usadoUsd: number; limiteUsd: number; existe: boolean }
  plataforma: boolean
  podeConectar: boolean
}
export const useIaDoEspaco = (espaco: string) => useApi<IaDoEspaco>(`/api/espacos/${espaco}/ia`)
/** O nome do modelo ("GPT-6.1 Sol"); fora do catálogo, o id que o servidor mandou. */
export const nomeDoModelo = (ia: Pick<IaDoEspaco, "modelos">, id: string) => ia.modelos.find((m) => m.id === id)?.nome ?? id
/** Na volta do login no OpenRouter, a tela troca o código pela chave com a sessão (`login_vencido` se passou de 10 min). */
export const trocarCodigoDaIa = (espaco: string, code: string, state: string) =>
  chamarApi<{ ok: true }>(`/api/espacos/${espaco}/ia/trocar`, { method: "POST", corpo: { code, state } })
/** O endereço do login no OpenRouter (OAuth com PKCE): a tela sai para lá e volta em `/integrations?ia=`. */
export const conectarOpenRouter = (espaco: string) => chamarApi<{ url: string }>(`/api/espacos/${espaco}/ia/conectar`, { method: "POST" })
/** Chave colada: o servidor confere no OpenRouter antes de guardar (`chave_invalida` · `ia_indisponivel`). */
export const colarChaveDaIa = (espaco: string, chave: string) => chamarApi(`/api/espacos/${espaco}/ia/chave`, { method: "PUT", corpo: { chave } })
/** Tira a chave do espaço: a IA volta à da plataforma, se houver. */
export const desconectarIa = (espaco: string) => chamarApi(`/api/espacos/${espaco}/ia/chave`, { method: "DELETE" })
/** Chave direta da Anthropic ou da OpenAI: o servidor confere no fornecedor antes de guardar. */
export const colarChaveDireta = (espaco: string, provedor: ProvedorDireto, chave: string) => chamarApi(`/api/espacos/${espaco}/ia/chave/${provedor}`, { method: "PUT", corpo: { chave } })
export const desconectarChaveDireta = (espaco: string, provedor: ProvedorDireto) => chamarApi(`/api/espacos/${espaco}/ia/chave/${provedor}`, { method: "DELETE" })
/** `null` volta ao padrão da plataforma. */
export const escolherModeloDaIa = (espaco: string, modelo: string | null) => chamarApi(`/api/espacos/${espaco}/ia/modelo`, { method: "PUT", corpo: { modelo } })

export type ItemDeInsight = {
  grupo: "melhorar" | "bem"
  titulo: string
  dado: string
  recomendacao?: string
  nivel: "conta" | "campanha"
  entidadeId?: string
  entidade?: string
  /** A métrica de que o item fala (desde 20/10 · PD-136): o item da conta inteira leva ao Desempenho nela. */
  metrica?: "leads" | "cpl" | "ctr" | "cpm" | "cpc" | "spend" | "roas"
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
