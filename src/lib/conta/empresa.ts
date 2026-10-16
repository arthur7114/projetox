import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"
import type { Vocabulario } from "@/lib/conta/tipos"

// A empresa e o contexto dela (Configurações › Contexto da empresa · server/rotas/empresa.ts): o que o Perguntar à IA e
// os agentes do Marketing OS leem sobre o negócio. Quem é da empresa lê; só o Administrador edita.

export type CampoDoContexto = "segmento" | "site" | "descricao" | "publico" | "ofertas" | "canais" | "objetivos"

export type ContextoDaEmpresa = { nome: string; vocabulario: Vocabulario; administrador: boolean } & Record<CampoDoContexto, string | null>

/** Edição: campo ausente mantém o valor; texto vazio apaga. */
export type EdicaoDaEmpresa = Partial<{ nome: string; vocabulario: Vocabulario } & Record<CampoDoContexto, string | null>>

export const useContextoDaEmpresa = (empresa: string) => useApi<ContextoDaEmpresa>(`/api/empresas/${empresa}/contexto`)

export const salvarContexto = (empresa: string, edicao: EdicaoDaEmpresa) =>
  chamarApi<ContextoDaEmpresa>(`/api/empresas/${empresa}/contexto`, { method: "PUT", corpo: edicao })

/** Os campos do contexto, na ordem da tela, com o limite da API (server/rotas/empresa.ts). */
export const CAMPOS: { id: CampoDoContexto; rotulo: string; max: number; longo: boolean; exemplo: string }[] = [
  { id: "segmento", rotulo: "Segmento", max: 120, longo: false, exemplo: "Ex.: Moda feminina" },
  { id: "site", rotulo: "Site", max: 200, longo: false, exemplo: "Ex.: www.suaempresa.com.br" },
  { id: "descricao", rotulo: "Descrição", max: 2000, longo: true, exemplo: "O que a empresa faz, para quem e o que a diferencia." },
  { id: "publico", rotulo: "Público", max: 1000, longo: true, exemplo: "Quem compra: perfil, região, faixa de renda, momento de compra." },
  { id: "ofertas", rotulo: "Ofertas", max: 2000, longo: true, exemplo: "Produtos ou serviços principais, preço e condições." },
  { id: "canais", rotulo: "Canais", max: 500, longo: false, exemplo: "Ex.: Meta Ads, Google Ads, WhatsApp, loja física" },
  { id: "objetivos", rotulo: "Objetivos", max: 1000, longo: true, exemplo: "O que a mídia precisa entregar neste trimestre." },
]

/** O mínimo para a IA responder sobre o negócio (Comece por aqui): descrição, público e ofertas. */
export const ESSENCIAIS: CampoDoContexto[] = ["descricao", "publico", "ofertas"]

/**
 * A IA do espaço da empresa (PD-088 · `GET /api/espacos/:id/ia`): se está ligada (chave do espaço ou da plataforma) e o
 * modelo escolhido. Configurar é em Integrações › Inteligência artificial; Configurações e Comece por aqui só leem.
 */
export type IaDoEspaco = {
  ligada: boolean
  modelo: string
  modelos: { id: string; nome: string; fornecedor: string }[]
  gerencia: boolean
}
export const useIaDoEspaco = (espaco: string) => useApi<IaDoEspaco>(`/api/espacos/${espaco}/ia`)
export const nomeDoModelo = (ia: IaDoEspaco) => ia.modelos.find((m) => m.id === ia.modelo)?.nome ?? ia.modelo

/** Onde quem gerencia o espaço conecta o OpenRouter e escolhe o modelo. */
export const CONFIGURAR_A_IA = "/integrations?categoria=ia"
