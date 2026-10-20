import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import { z } from "zod"

import { ROTULO_DO_TIPO, TIPOS_DE_CAMPANHA, type TipoDeCampanha } from "../dashboards/pecas.js"
import { comCache, criarModelo, OPCOES, somarUso, type IaPronta, type PassoDoModelo, type Uso } from "./modelo.js"
import { VOZ } from "./textos.js"

// A taxonomia das campanhas (requisitos do William, página 8 · PD-151): a IA propõe um nome normalizado para cada
// campanha, no mesmo padrão para todas, e a tag com o tipo dela. A pessoa confere, ajusta e salva; a IA nunca grava.
// O nome normalizado aparece nos dashboards (a leitura por campanha); o tipo vira o filtro "Tipo de campanha".

export type CampanhaParaTaxonomia = { id: string; nomeDaMeta: string; objetivo: string | null; tipoDoObjetivo: TipoDeCampanha | null }
export type ItemDaTaxonomia = { id: string; nome: string; tipo: TipoDeCampanha }

export async function proporTaxonomia(ia: IaPronta, empresa: string, campanhas: CampanhaParaTaxonomia[], uso: Uso, abortSignal?: AbortSignal): Promise<ItemDaTaxonomia[] | null> {
  let entregue: ItemDaTaxonomia[] | null = null
  const ids = new Set(campanhas.map((c) => c.id))
  const propor = createTool({
    id: "propor_taxonomia",
    description: "Entrega o nome normalizado e o tipo de cada campanha. Chame uma vez, com todas.",
    inputSchema: z.object({
      itens: z.array(z.object({ id: z.string().min(1).max(40), nome: z.string().min(1).max(120), tipo: z.enum(TIPOS_DE_CAMPANHA) })).min(1).max(200),
    }),
    execute: async (d) => {
      const itens = d.itens.filter((i) => ids.has(i.id)).map((i) => ({ id: i.id, nome: i.nome.trim().slice(0, 120), tipo: i.tipo }))
      if (!itens.length) return { erro: "Use os ids das campanhas da lista." }
      entregue = [...new Map(itens.map((i) => [i.id, i])).values()]
      return { ok: true, itens: entregue.length }
    },
  })
  const agente = new Agent({
    id: "taxonomia-das-campanhas",
    name: "Taxonomia das campanhas",
    instructions: comCache(
      [
        `Você organiza os nomes das campanhas da Meta Ads da empresa ${empresa} numa taxonomia única, para os relatórios e dashboards ficarem legíveis.`,
        "Padrão do nome: Tipo · Produto ou oferta · Público ou praça · Detalhe (só o que existir no nome original), separado por \" · \", em português, sem código interno nem data solta. Mantenha o sentido do nome original; não invente produto nem público.",
        `Tipos (use o id): ${TIPOS_DE_CAMPANHA.map((t) => `${t} = ${ROTULO_DO_TIPO[t]}`).join("; ")}. Use o tipo do objetivo da Meta, salvo quando o nome diz claramente outro (uma campanha de engajamento que pede mensagem é "mensagens").`,
        "Entregue pela ferramenta propor_taxonomia, com todas as campanhas da lista.",
        VOZ,
      ].join("\n"),
    ),
    model: criarModelo(ia),
    tools: { propor_taxonomia: propor },
  })
  const lista = campanhas
    .slice(0, 200)
    .map((c) => `- ${c.id}: "${c.nomeDaMeta}" (objetivo ${c.objetivo ?? "não informado"}${c.tipoDoObjetivo ? `, tipo ${c.tipoDoObjetivo}` : ""})`)
    .join("\n")
  await agente.generate([{ role: "user" as const, content: `Campanhas:\n${lista}` }] as never, {
    maxSteps: 2,
    providerOptions: OPCOES,
    modelSettings: { maxOutputTokens: 8000 },
    abortSignal,
    onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
    stopWhen: (() => entregue !== null) as never,
  })
  return entregue
}
