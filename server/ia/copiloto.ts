import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import type { SupabaseClient } from "@supabase/supabase-js"
import { z } from "zod"

import type { Mercado } from "../mercado/consulta.js"
import { ferramentasDoMercado } from "../mercado/ferramentas.js"
import { ferramentasDeLeitura } from "./ferramentas.js"
import { ferramentaDeWidgets } from "./widgets.js"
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

/** Célula, valor ou rótulo: o modelo às vezes manda número onde o schema pedia texto ("7.57"); `lerResposta` formata. */
const Texto = z.union([z.string(), z.number(), z.null()])

export const EsquemaDaResposta = z.object({
  nota: z.string().nullish().describe("Aviso acima da evidência: premissa da pergunta que o dado contradiz, período sem dado. Até 300 caracteres."),
  dado: z.string().describe("Os números que respondem, com o período e a comparação. Até 700 caracteres. Numa saudação ou pergunta sem número, a resposta curta."),
  interpretacao: z.string().nullish().describe("O que o dado quer dizer. Só se a pergunta pedir. Até 500 caracteres."),
  hipotese: z.string().nullish().describe("Uma explicação possível, nunca afirmada como causa. Só se a pergunta pedir. Até 500 caracteres."),
  recomendacao: z.string().nullish().describe("O que fazer, com o dado que apoia. Só se a pergunta pedir. Até 500 caracteres."),
  kpis: z
    .array(
      z.object({
        rotulo: Texto.describe("Até 30 caracteres."),
        valor: Texto.describe("O número formatado, até 30 caracteres."),
        variacao: Texto.optional().describe('Como "+12%", até 20 caracteres.'),
      }),
    )
    .nullish()
    .describe("Até 4 números com rótulo."),
  tabela: z
    .object({
      colunas: z.array(Texto).describe("De 2 a 6 colunas, até 30 caracteres cada."),
      linhas: z.array(z.array(Texto)).describe("Até 8 linhas, uma célula por coluna, até 40 caracteres cada."),
    })
    .nullish()
    .describe("Uma tabela curta quando a resposta compara entidades (campanhas, conjuntos)."),
  periodo: z.string().nullish().describe('O período lido, como "24–30 set vs 17–23 set". Até 60 caracteres.'),
  semDado: z.boolean().nullish().describe("true quando as fontes conectadas não têm o dado que a pergunta pede."),
  conversa: z.boolean().nullish().describe("true quando a mensagem não pede número (saudação, agradecimento, pergunta sobre como usar): a tela mostra o texto sem o rótulo de dado."),
  sugestoes: z.array(z.string()).nullish().describe("Até 3 próximas perguntas curtas (até 80 caracteres), em minúsculas, sem repetir a feita."),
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
  /** Saudação ou pergunta sem número: a tela não põe o rótulo "dado". */
  conversa?: boolean
  sugestoes: string[]
}

/** Número que veio no lugar de texto vira texto no formato brasileiro ("7.57" → "7,57"). */
const comoTexto = (x: unknown): string => (typeof x === "number" && Number.isFinite(x) ? x.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : typeof x === "string" ? x : "")

const cortar = (s: unknown, n: number): string => {
  const t = comoTexto(s).trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}

const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : [])

/**
 * O que o modelo mandou em `responder` (a entrada crua, como vem no stream ou no passo), cortado e limpo, campo a campo:
 * null vira ausente; número vira texto; texto acima do limite termina em "…"; KPIs, sugestões, colunas e linhas além do
 * limite saem; a tabela com menos de 2 colunas sai. Um campo torto não derruba a resposta inteira (era a causa do "Não
 * consegui responder agora" intermitente: uma célula numérica na tabela invalidava tudo). Nula só sem `dado`.
 */
export function lerResposta(entrada: unknown): RespostaDoCopiloto | null {
  if (!entrada || typeof entrada !== "object") return null
  const r = entrada as Record<string, unknown>
  const dado = cortar(r.dado, 700)
  if (!dado) return null
  const opcional = <K extends "nota" | "interpretacao" | "hipotese" | "recomendacao">(k: K, n: number) => {
    const t = cortar(r[k], n)
    return t ? ({ [k]: t } as { [P in K]: string }) : {}
  }
  const kpis = lista(r.kpis)
    .map((x) => {
      const k = (x ?? {}) as Record<string, unknown>
      const variacao = cortar(k.variacao, 20)
      return { rotulo: cortar(k.rotulo, 30), valor: cortar(k.valor, 30), ...(variacao ? { variacao } : {}) }
    })
    .filter((k) => k.rotulo && k.valor)
    .slice(0, 4)
  const t = (r.tabela ?? {}) as Record<string, unknown>
  const colunas = lista(t.colunas).slice(0, 6).map((c) => cortar(c, 30))
  const linhas = colunas.length >= 2 ? lista(t.linhas).filter(Array.isArray).slice(0, 8).map((l) => colunas.map((_, i) => cortar((l as unknown[])[i], 40))) : []
  return {
    ...opcional("nota", 300),
    dado,
    ...opcional("interpretacao", 500),
    ...opcional("hipotese", 500),
    ...opcional("recomendacao", 500),
    ...(kpis.length ? { kpis } : {}),
    ...(linhas.length ? { tabela: { colunas, linhas } } : {}),
    periodo: cortar(r.periodo, 60),
    semDado: r.semDado === true,
    ...(r.conversa === true ? { conversa: true } : {}),
    sugestoes: lista(r.sugestoes).map((s) => cortar(s, 80)).filter(Boolean).slice(0, 3),
  }
}

export type Pergunta = {
  empresa: string
  nome: string
  segmento: string | null
  vocabulario: Vocabulario
  /** Moeda da conta (dos widgets). */
  moeda?: string | null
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
    "- Quando ver ajuda (evolução por dia, ranking, comparação, os criativos com a imagem, as metas do mês), chame mostrar_widget antes de responder: a tela desenha o gráfico ou os cartões junto da resposta, com o dado do banco. Até 2 por resposta; não repita em kpis ou tabela o que o widget mostra, e cite no dado os números do resumo que ele devolve.",
    "- Saudação, agradecimento ou pergunta sobre como usar: responda curto em dado, marque conversa e não chame ferramenta de leitura.",
    "- A pessoa pode anexar imagens (print do Gerenciador de Anúncios, de um relatório, de um criativo). Leia o que a imagem mostra e diga, em dado, que o número veio do print; quando der, compare com a Meta Ads do mesmo período e aponte a diferença.",
    "",
    "A resposta:",
    "- dado: os números que respondem, com o período e a comparação.",
    "- interpretacao, hipotese e recomendacao: só as camadas que a pergunta pede.",
    "- nota: quando o dado contradiz a premissa da pergunta, diga isso primeiro.",
    "- Site (GA4), busca orgânica (Search Console), loja (Nuvemshop) e CRM (HubSpot ou RD Station CRM): leia com consultar_fontes. A fonte que não estiver conectada volta dizendo isso: diga o que falta e onde conectar (Integrações), em dado, e marque semDado. O Google Ads não está nas ferramentas.",
    "- Concorrentes, os anúncios deles e o SEO (orgânico, do site da empresa ou de um concorrente) vêm das ferramentas concorrentes, anuncios_dos_concorrentes e seo_de_dominio (Mercado). Sem concorrente cadastrado, diga que dá para cadastrar em Mercado › Concorrentes.",
    VOZ,
  ].join("\n")
}

/**
 * Cria o agente desta pergunta e devolve, junto, os períodos que as ferramentas leram (para as fontes da resposta) e se
 * `responder` recebeu uma resposta válida (a conversa só para aí: um `responder` recusado volta ao modelo para ele
 * corrigir, em vez de encerrar sem resposta).
 */
export function criarCopiloto(ia: IaPronta, banco: SupabaseClient, p: Pergunta, mercado: Mercado | null = null) {
  const lidos = new Set<string>()
  const entrega: { resposta: RespostaDoCopiloto | null } = { resposta: null }
  // As mesmas ferramentas de leitura dos agentes do Marketing OS (server/ia/ferramentas.ts); o Copiloto usa cinco, com o
  // resumo de sempre na tela (a das fontes novas, GA4, Search Console, loja e CRM, entrou com a PD-127).
  const { consultar_midia: consultarMidia, detalhar_midia: detalharMidia, buscar_metas: buscarMetas, buscar_achados: buscarAchados, consultar_fontes: consultarFontes } = ferramentasDeLeitura(
    banco,
    { empresa: p.empresa, vocabulario: p.vocabulario },
    lidos,
    // O resumo que a tela mostra de cada consulta sai com acento e dinheiro em reais ("Custo por conversa R$ 7,57"), não
    // com a chave crua ("Custo_por_conversa 7.57"), como nos Agentes.
    "agentes",
  )

  const responder = createTool({
    id: "responder",
    description: "Entrega a resposta à pessoa, no padrão de evidência. Chame uma vez, no fim, depois de ler os números.",
    inputSchema: EsquemaDaResposta,
    execute: async (entrada) => {
      const lida = lerResposta(entrada)
      if (!lida) return { erro: "A resposta precisa de dado (texto). Chame responder de novo com o dado preenchido." }
      entrega.resposta = lida
      return { ok: true }
    },
  })
  const mostrar_widget = ferramentaDeWidgets(banco, { empresa: p.empresa, vocabulario: p.vocabulario, moeda: p.moeda ?? p.conta?.moeda ?? null }, lidos)

  const agente = new Agent({
    id: "copiloto-growth",
    name: "Copiloto de Growth",
    instructions: comCache(instrucoes(p)),
    model: criarModelo(ia),
    tools: { consultar_midia: consultarMidia, detalhar_midia: detalharMidia, buscar_metas: buscarMetas, buscar_achados: buscarAchados, consultar_fontes: consultarFontes, mostrar_widget, ...ferramentasDoMercado(banco, mercado, { empresa: p.empresa }), responder },
  })
  return { agente, lidos, entrega }
}
