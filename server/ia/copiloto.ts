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
//
// O schema da ferramenta é generoso de propósito, como o da entrega (agentes/entrega.ts): as camadas de compatibilidade
// do Mastra levam os limites de tamanho ao modelo só como texto da descrição, e com o modelo da OpenAI os opcionais vão
// como obrigatórios que aceitam null (o modelo manda null no que a pergunta não pede). Um limite recusado derrubava a
// resposta inteira (um nome de campanha com mais de 40 caracteres na tabela). `lerResposta` corta e limpa, e a tela
// recebe sempre o formato de `RespostaDoCopiloto`.

export const EsquemaDaResposta = z.object({
  nota: z.string().nullish().describe("Aviso acima da evidência: premissa da pergunta que o dado contradiz, período sem dado. Até 300 caracteres."),
  dado: z.string().describe("Os números que respondem, com o período e a comparação. Até 700 caracteres."),
  interpretacao: z.string().nullish().describe("O que o dado quer dizer. Só se a pergunta pedir. Até 500 caracteres."),
  hipotese: z.string().nullish().describe("Uma explicação possível, nunca afirmada como causa. Só se a pergunta pedir. Até 500 caracteres."),
  recomendacao: z.string().nullish().describe("O que fazer, com o dado que apoia. Só se a pergunta pedir. Até 500 caracteres."),
  kpis: z
    .array(
      z.object({
        rotulo: z.string().describe("Até 30 caracteres."),
        valor: z.string().describe("O número formatado, até 30 caracteres."),
        variacao: z.string().nullish().describe('Como "+12%", até 20 caracteres.'),
      }),
    )
    .nullish()
    .describe("Até 4 números com rótulo."),
  tabela: z
    .object({
      colunas: z.array(z.string()).describe("De 2 a 6 colunas, até 30 caracteres cada."),
      linhas: z.array(z.array(z.string())).describe("Até 8 linhas, uma célula por coluna, até 40 caracteres cada."),
    })
    .nullish()
    .describe("Uma tabela curta quando a resposta compara entidades (campanhas, conjuntos)."),
  periodo: z.string().describe('O período lido, como "24–30 set vs 17–23 set". Até 60 caracteres.'),
  semDado: z.boolean().describe("true quando as fontes conectadas não têm o dado que a pergunta pede."),
  sugestoes: z.array(z.string()).describe("Até 3 próximas perguntas curtas (até 80 caracteres), em minúsculas, sem repetir a feita."),
})

/** A resposta como a API usa e a tela desenha: cortada nos limites, sem null. */
export type RespostaDoCopiloto = {
  nota?: string
  dado: string
  interpretacao?: string
  hipotese?: string
  recomendacao?: string
  kpis?: { rotulo: string; valor: string; variacao?: string }[]
  tabela?: { colunas: string[]; linhas: string[][] }
  periodo: string
  semDado: boolean
  sugestoes: string[]
}

const cortar = (s: string | null | undefined, n: number): string => {
  const t = (s ?? "").trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}

/**
 * O que o modelo mandou em `responder` (a entrada crua, como vem no stream ou no passo), cortado e limpo: null vira
 * ausente; texto acima do limite termina em "…"; KPIs, sugestões, colunas e linhas além do limite saem; a tabela com
 * menos de 2 colunas sai. Nula quando não há `dado`.
 */
export function lerResposta(entrada: unknown): RespostaDoCopiloto | null {
  const lido = EsquemaDaResposta.safeParse(entrada)
  if (!lido.success) return null
  const r = lido.data
  const dado = cortar(r.dado, 700)
  if (!dado) return null
  const opcional = <K extends "nota" | "interpretacao" | "hipotese" | "recomendacao">(k: K, n: number) => {
    const t = cortar(r[k], n)
    return t ? ({ [k]: t } as { [P in K]: string }) : {}
  }
  const kpis = (r.kpis ?? [])
    .map((k) => {
      const variacao = cortar(k.variacao, 20)
      return { rotulo: cortar(k.rotulo, 30), valor: cortar(k.valor, 30), ...(variacao ? { variacao } : {}) }
    })
    .filter((k) => k.rotulo && k.valor)
    .slice(0, 4)
  const colunas = (r.tabela?.colunas ?? []).slice(0, 6).map((c) => cortar(c, 30))
  const linhas = colunas.length >= 2 ? (r.tabela?.linhas ?? []).slice(0, 8).map((l) => colunas.map((_, i) => cortar(l[i], 40))) : []
  return {
    ...opcional("nota", 300),
    dado,
    ...opcional("interpretacao", 500),
    ...opcional("hipotese", 500),
    ...opcional("recomendacao", 500),
    ...(kpis.length ? { kpis } : {}),
    ...(linhas.length ? { tabela: { colunas, linhas } } : {}),
    periodo: cortar(r.periodo, 60),
    semDado: r.semDado,
    sugestoes: r.sugestoes.map((s) => cortar(s, 80)).filter(Boolean).slice(0, 3),
  }
}

export type Pergunta = {
  empresa: string
  nome: string
  segmento: string | null
  vocabulario: Vocabulario
  /** Nula quando a Meta Ads ainda não está conectada (ou na primeira sincronização). */
  conta: { nome: string | null; moeda: string | null; atualizadaEm: string | null; sincronizadaAte: string | null } | null
  /** A Meta Ads está conectada e importando o histórico (primeira sincronização): ainda sem dado, mas não falta conectar. */
  importando?: boolean
  /** O contexto que o Administrador preencheu em Configurações (descrição, público, ofertas, canais, objetivos). */
  contexto?: Partial<Record<"descricao" | "site" | "publico" | "ofertas" | "canais" | "objetivos", string | null>> | null
  /** O dossiê da empresa em texto (`dossieEmTexto` · PD-129): quando vem, toma o lugar do contexto acima. */
  dossie?: string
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
  if (p.dossie) return ["", p.dossie, "Use o dossiê nas recomendações, não como dado da mídia."]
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
      : p.importando
        ? `A Meta Ads está conectada e importando o histórico: as ferramentas de mídia ainda não têm dado. Hoje é ${hojeEmBrasilia()} em Brasília. Responda com o que a pessoa mandou (imagem, números citados, pergunta geral de mídia paga), diga em uma frase que os números da conta entram quando a importação terminar, e marque semDado só se não houver nada para ler.`
        : `A Meta Ads ainda não está conectada nesta empresa: as ferramentas de mídia não têm dado. Hoje é ${hojeEmBrasilia()} em Brasília. Responda com o que a pessoa mandou (imagem, números citados, pergunta geral de mídia paga), diga em uma frase que os números da conta entram quando a Meta Ads estiver conectada em Integrações, e marque semDado só se não houver nada para ler.`,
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
    "- Site (GA4), busca orgânica (Search Console), loja (Nuvemshop) e CRM (HubSpot ou RD Station CRM): leia com consultar_fontes. A fonte que não estiver conectada volta dizendo isso: diga o que falta e onde conectar (Integrações), em dado, e marque semDado. Concorrentes e Google Ads não estão nas ferramentas.",
    VOZ,
  ].join("\n")
}

/** Cria o agente desta pergunta e devolve, junto, os períodos que as ferramentas leram (para as fontes da resposta). */
export function criarCopiloto(ia: IaPronta, banco: SupabaseClient, p: Pergunta) {
  const lidos = new Set<string>()
  // As mesmas ferramentas de leitura dos agentes do Marketing OS (server/ia/ferramentas.ts); o Copiloto usa cinco, com o
  // resumo de sempre na tela (a das fontes novas, GA4, Search Console, loja e CRM, entrou com a PD-127).
  const { consultar_midia: consultarMidia, detalhar_midia: detalharMidia, buscar_metas: buscarMetas, buscar_achados: buscarAchados, consultar_fontes: consultarFontes } = ferramentasDeLeitura(
    banco,
    { empresa: p.empresa, vocabulario: p.vocabulario },
    lidos,
    "copiloto",
  )

  const responder = createTool({
    id: "responder",
    description: "Entrega a resposta à pessoa, no padrão de evidência. Chame uma vez, no fim, depois de ler os números.",
    inputSchema: EsquemaDaResposta,
    execute: async () => ({ ok: true }),
  })

  const agente = new Agent({
    id: "copiloto-growth",
    name: "Copiloto de Growth",
    instructions: comCache(instrucoes(p)),
    model: criarModelo(ia),
    tools: { consultar_midia: consultarMidia, detalhar_midia: detalharMidia, buscar_metas: buscarMetas, buscar_achados: buscarAchados, consultar_fontes: consultarFontes, responder },
  })
  return { agente, lidos }
}
