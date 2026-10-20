import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"
import type { Vocabulario } from "@/lib/conta/tipos"

// A empresa e o contexto dela (Configurações › Contexto da empresa · server/rotas/empresa.ts): o que os agentes do
// Marketing OS leem sobre o negócio antes da entrega. O Perguntar à IA lê só o nome, o segmento e o resultado da mídia
// (`contexto_da_pergunta`). Quem é da empresa lê; só o Administrador edita.

export type CampoDoContexto = "segmento" | "site" | "descricao" | "publico" | "ofertas" | "canais" | "objetivos"

/** `vocabularioAutomatico`: o resultado segue o que as campanhas otimizam (PD-097) até o Administrador escolher à mão. */
export type ContextoDaEmpresa = { nome: string; vocabulario: Vocabulario; vocabularioAutomatico: boolean; administrador: boolean } & Record<CampoDoContexto, string | null>

/** Edição: campo ausente mantém o valor; texto vazio apaga. */
export type EdicaoDaEmpresa = Partial<{ nome: string; vocabulario: Vocabulario | "automatico" } & Record<CampoDoContexto, string | null>>

export const useContextoDaEmpresa = (empresa: string) => useApi<ContextoDaEmpresa>(`/api/empresas/${empresa}/contexto`)

export const salvarContexto = (empresa: string, edicao: EdicaoDaEmpresa) =>
  chamarApi<ContextoDaEmpresa>(`/api/empresas/${empresa}/contexto`, { method: "PUT", corpo: edicao })

/**
 * Os campos do contexto que já existiam, com os nomes do dossiê (PD-129), para Comece por aqui dizer o que falta. A tela
 * de Configurações edita pelo dossiê (lib/conta/dossie.ts). Canais saiu (reunião de 19/10).
 */
export const CAMPOS: { id: CampoDoContexto; rotulo: string; max: number; longo: boolean; exemplo: string }[] = [
  { id: "segmento", rotulo: "Segmento", max: 120, longo: false, exemplo: "Ex.: Moda feminina" },
  { id: "site", rotulo: "Site", max: 200, longo: false, exemplo: "Ex.: www.suaempresa.com.br" },
  { id: "descricao", rotulo: "Sobre o negócio", max: 2000, longo: true, exemplo: "O que a empresa faz, para quem e o que a diferencia." },
  { id: "publico", rotulo: "Clientes-alvo", max: 1000, longo: true, exemplo: "Quem compra: perfil, região, faixa de renda, momento de compra." },
  { id: "ofertas", rotulo: "Principais produtos ou recursos", max: 2000, longo: true, exemplo: "Produtos ou serviços principais, preço e condições." },
  { id: "objetivos", rotulo: "Objetivos", max: 1000, longo: true, exemplo: "O que a mídia precisa entregar neste trimestre." },
]

/** O mínimo para os agentes falarem do negócio: para quem, o que a empresa vende e o que a mídia precisa entregar. */
export const ESSENCIAIS = ["publico", "ofertas", "objetivos"] as const satisfies readonly CampoDoContexto[]

/**
 * O passo "Contar sobre a empresa" está feito (as duas listas de Comece por aqui: a do Início e a da Configuração
 * inicial): público, ofertas e objetivos preenchidos. Descrição, segmento, site e canais ajudam, mas não contam.
 */
export const contextoPreenchido = (c: Partial<Record<(typeof ESSENCIAIS)[number], string | null>> | null) =>
  !!c && ESSENCIAIS.every((f) => (c[f] ?? "").trim() !== "")

// A IA do espaço (PD-088): o tipo e a leitura moram em lib/conta/ia.ts; Configurações e Comece por aqui só leem.
export { nomeDoModelo, useIaDoEspaco, type IaDoEspaco } from "@/lib/conta/ia"

/** Onde quem gerencia o espaço conecta a chave da IA (Anthropic, OpenAI ou OpenRouter) e escolhe o modelo. */
export const CONFIGURAR_A_IA = "/integrations?categoria=ia"
