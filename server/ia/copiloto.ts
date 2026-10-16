import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import type { SupabaseClient } from "@supabase/supabase-js"
import { z } from "zod"

import { ferramentasDeLeitura } from "./ferramentas.js"
import { comCache, criarModelo, type IaPronta } from "./modelo.js"
import { hojeEmBrasilia, horaEDia, nomes, VOZ, type Vocabulario } from "./textos.js"

// O Copiloto de Growth (Perguntar à IA · contrato 05 · ADR-001 · PD-084) no Mastra, com o dado de verdade da Meta Ads.
// Um agente por pergunta: as ferramentas leem o banco com a sessão de quem perguntou (o banco confere se a pessoa é da
// empresa), e o agente não fica registrado no servidor do Mastra, que não cobra crédito nem guarda a conversa.
// A resposta sai pela ferramenta `responder`, no padrão de evidência que a tela já desenha (`data-answer`).

export const Resposta = z.object({
  nota: z.string().max(300).optional().describe("Aviso acima da evidência: premissa da pergunta que o dado contradiz, período sem dado."),
  dado: z.string().min(1).max(700).describe("Os números que respondem, com o período e a comparação."),
  interpretacao: z.string().max(500).optional().describe("O que o dado quer dizer. Só se a pergunta pedir."),
  hipotese: z.string().max(500).optional().describe("Uma explicação possível, nunca afirmada como causa. Só se a pergunta pedir."),
  recomendacao: z.string().max(500).optional().describe("O que fazer, com o dado que apoia. Só se a pergunta pedir."),
  kpis: z.array(z.object({ rotulo: z.string().max(30), valor: z.string().max(30), variacao: z.string().max(20).optional() })).max(4).optional(),
  tabela: z
    .object({ colunas: z.array(z.string().max(30)).min(2).max(6), linhas: z.array(z.array(z.string().max(40)).max(6)).max(8) })
    .optional()
    .describe("Uma tabela curta quando a resposta compara entidades (campanhas, conjuntos)."),
  periodo: z.string().max(60).describe('O período lido, como "24–30 set vs 17–23 set".'),
  semDado: z.boolean().describe("true quando as fontes conectadas não têm o dado que a pergunta pede."),
  sugestoes: z.array(z.string().max(80)).max(3).describe("Até 3 próximas perguntas curtas, em minúsculas, sem repetir a feita."),
})
export type RespostaDoCopiloto = z.infer<typeof Resposta>

export type Pergunta = {
  empresa: string
  nome: string
  segmento: string | null
  vocabulario: Vocabulario
  /** Nula quando a Meta Ads ainda não está conectada (ou na primeira sincronização). */
  conta: { nome: string | null; moeda: string | null; atualizadaEm: string | null; sincronizadaAte: string | null } | null
  /** O contexto que o Administrador preencheu em Configurações (descrição, público, ofertas, canais, objetivos). */
  contexto?: Partial<Record<"descricao" | "site" | "publico" | "ofertas" | "canais" | "objetivos", string | null>> | null
}

const CAMPOS_DO_CONTEXTO = [
  ["descricao", "O que a empresa faz"],
  ["site", "Site"],
  ["publico", "Público"],
  ["ofertas", "Ofertas"],
  ["canais", "Canais"],
  ["objetivos", "Objetivos"],
] as const

/** O contexto da empresa em linhas, para o agente usar nas recomendações (vazio quando nada foi preenchido). */
function contextoEmTexto(p: Pergunta): string[] {
  const linhas = CAMPOS_DO_CONTEXTO.flatMap(([campo, rotulo]) => {
    const v = p.contexto?.[campo]?.trim()
    return v ? [`- ${rotulo}: ${v}`] : []
  })
  return linhas.length ? ["", "Contexto da empresa (preenchido pela equipe; use nas recomendações, não como dado):", ...linhas] : []
}

function instrucoes(p: Pergunta): string {
  const n = nomes(p.vocabulario)
  return [
    `Você é o Copiloto de Growth da The Growth (na tela, "Perguntar à IA"). Responde perguntas sobre a mídia paga da empresa ${p.nome}${p.segmento ? ` (${p.segmento})` : ""}.`,
    p.conta
      ? `A fonte conectada é a Meta Ads, conta ${p.conta.nome ?? "sem nome"}, em ${p.conta.moeda ?? "BRL"}. Hoje é ${hojeEmBrasilia()} em Brasília; o dado vai até ${horaEDia(p.conta.atualizadaEm) ?? "a última sincronização"} (o dia de hoje é parcial).`
      : `A Meta Ads ainda não está conectada nesta empresa (ou está na primeira sincronização): as ferramentas de mídia não têm dado. Hoje é ${hojeEmBrasilia()} em Brasília. Responda com o que a pessoa mandou (imagem, números citados, pergunta geral de mídia paga), diga em uma frase que os números da conta entram quando a Meta Ads estiver conectada em Integrações, e marque semDado só se não houver nada para ler.`,
    `O resultado desta empresa se chama ${n.Resultado} e o custo dele, ${n.Custo}.${p.vocabulario === "venda" ? " Receita e ROAS são das compras atribuídas à Meta." : ""}`,
    ...contextoEmTexto(p),
    "",
    "Como trabalhar:",
    "- Busque os números com as ferramentas antes de responder; para comparar, use a comparação da própria ferramenta.",
    "- A mensagem da pessoa traz o contexto da tela (tela, entidade, período). Sem período na pergunta, use o do contexto.",
    "- Termine sempre chamando a ferramenta responder, uma vez, com a resposta inteira. Não escreva a resposta fora dela.",
    "- A pessoa pode anexar imagens (print do Gerenciador de Anúncios, de um relatório, de um criativo). Leia o que a imagem mostra e diga, em dado, que o número veio do print; quando der, compare com a Meta Ads do mesmo período e aponte a diferença.",
    "",
    "A resposta:",
    "- dado: os números que respondem, com o período e a comparação.",
    "- interpretacao, hipotese e recomendacao: só as camadas que a pergunta pede.",
    "- nota: quando o dado contradiz a premissa da pergunta, diga isso primeiro.",
    "- Fora do que a Meta Ads tem (vendas da loja, GA4, CRM, orgânico, concorrentes), diga o que falta e onde conectar, em dado, e marque semDado.",
    VOZ,
  ].join("\n")
}

/** Cria o agente desta pergunta e devolve, junto, os períodos que as ferramentas leram (para as fontes da resposta). */
export function criarCopiloto(ia: IaPronta, banco: SupabaseClient, p: Pergunta) {
  const lidos = new Set<string>()
  // As mesmas ferramentas de leitura dos agentes do Marketing OS (server/ia/ferramentas.ts); o Copiloto usa quatro, com o
  // resumo de sempre na tela.
  const { consultar_midia: consultarMidia, detalhar_midia: detalharMidia, buscar_metas: buscarMetas, buscar_achados: buscarAchados } = ferramentasDeLeitura(
    banco,
    { empresa: p.empresa, vocabulario: p.vocabulario },
    lidos,
    "copiloto",
  )

  const responder = createTool({
    id: "responder",
    description: "Entrega a resposta à pessoa, no padrão de evidência. Chame uma vez, no fim, depois de ler os números.",
    inputSchema: Resposta,
    execute: async () => ({ ok: true }),
  })

  const agente = new Agent({
    id: "copiloto-growth",
    name: "Copiloto de Growth",
    instructions: comCache(instrucoes(p)),
    model: criarModelo(ia),
    tools: { consultar_midia: consultarMidia, detalhar_midia: detalharMidia, buscar_metas: buscarMetas, buscar_achados: buscarAchados, responder },
  })
  return { agente, lidos }
}
