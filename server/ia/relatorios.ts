import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import { z } from "zod"

import { SECOES } from "../relatorios/tipos.js"
import type { ConteudoDoUsuario } from "./anexos.js"
import { comCache, criarModelo, OPCOES, somarUso, type IaPronta, type PassoDoModelo, type Uso } from "./modelo.js"
import { hojeEmBrasilia, nomes, VOZ, type Vocabulario } from "./textos.js"

// Criar relatório conversando (PD-147 · contrato 08): a IA pergunta para quem é, a frequência, as informações-chave e
// o que o relatório quer transmitir, e monta o rascunho (nome, leitor, foco, seções, período e agenda) que a pessoa
// confere e cria. Um agente por pedido, com duas ferramentas que entregam e encerram: `perguntar_sobre_o_relatorio` e
// `montar_relatorio`. A IA nunca grava: quem cria é a pessoa, pelo botão do rascunho.

export const FOCOS = ["geral", "diretoria", "midia", "criativos"] as const
export const PERIODOS = ["ontem", "7d", "mes_atual", "mes_anterior"] as const
export const FREQUENCIAS = ["nenhuma", "diaria", "semanal", "mensal"] as const

/** O rascunho que a tela mostra para criar (os mesmos campos do Novo relatório, mais o leitor). */
export type RascunhoDoRelatorio = {
  nome: string
  publico: string
  foco: (typeof FOCOS)[number]
  objetivo: string
  escopo: "empresa" | "midia"
  secoes: (typeof SECOES)[number][]
  periodo: (typeof PERIODOS)[number]
  agenda: { freq: "diaria"; hora: string } | { freq: "semanal" | "mensal"; dia: number; hora: string } | null
}

export type EntregaDoRedator = { tipo: "rascunho"; rascunho: RascunhoDoRelatorio; resumo: string } | { tipo: "pergunta"; texto: string; sugestoes: string[] }

export type TurnoDoRedator = { role: "user" | "assistant"; content: string }

export const ROTULO_DA_SECAO: Record<(typeof SECOES)[number], string> = {
  resumo_do_dia: "o último dia, curto",
  resumo_executivo: "o período numa frase, a leitura pelas metas e a principal recomendação",
  indicadores_vs_meta: "cada indicador do mês contra a meta, com a cascata e o progresso",
  o_que_mudou: "a comparação com o período anterior, em gráfico, e quem mais puxou",
  precisa_de_acao: "os achados abertos que pedem decisão",
  campanhas: "o resultado e o custo de cada campanha",
  recomendacoes: "o que fazer nos achados abertos",
  proximas_acoes: "as decisões em acompanhamento",
}

function instrucoes(empresa: { nome: string; segmento: string | null; vocabulario: Vocabulario }): string {
  const n = nomes(empresa.vocabulario)
  return [
    `Você ajuda a criar um relatório da The Growth para a empresa ${empresa.nome}${empresa.segmento ? ` (${empresa.segmento})` : ""}. Hoje é ${hojeEmBrasilia()} em Brasília. O dado é o da Meta Ads; o resultado se chama ${n.Resultado} e o custo, ${n.Custo}.`,
    "O relatório é uma foto de um período, gerada na agenda e entregue por e-mail (e no Histórico do app). Ele não se compartilha por link.",
    "",
    "Para o relatório sair intencional, você precisa saber, nesta ordem:",
    "1. Para quem é: quem vai ler (diretoria, cliente, gestor de mídia, analista de criativos).",
    "2. A frequência: todo dia, toda semana, todo mês ou só quando pedir.",
    "3. As informações-chave: o que não pode faltar.",
    "4. O que quer transmitir: a mensagem que o leitor deve levar.",
    "Pergunte uma coisa por vez, com 2 ou 3 respostas prontas como sugestão. Não pergunte o que a pessoa já disse. Se ela pedir para montar logo, monte com o que tem.",
    "",
    "Seções (use o id):",
    ...SECOES.map((s) => `- ${s}: ${ROTULO_DA_SECAO[s]}`),
    "",
    "Como montar:",
    "- Diretoria ou cliente: foco diretoria, resumo_executivo, indicadores_vs_meta, o_que_mudou e proximas_acoes; período mes_atual (semanal) ou mes_anterior (mensal).",
    "- Gestor de mídia: foco midia, resumo_executivo, o_que_mudou, campanhas, precisa_de_acao e recomendacoes; escopo midia.",
    "- Analista de criativos: foco criativos (o relatório ganha o bloco dos anúncios com a miniatura), o_que_mudou, campanhas e recomendacoes.",
    "- Diário: resumo_do_dia com período ontem, às 07:00. Semanal: segunda (dia 1), 08:00. Mensal: dia 1, 09:00.",
    "- O nome diz para quem e o quê, como \"Resultados do mês para a diretoria\". O objetivo, numa frase, é o que transmitir.",
    "",
    "Entregue sempre por uma ferramenta: perguntar_sobre_o_relatorio enquanto falta saber; montar_relatorio quando der.",
    VOZ,
  ].join("\n")
}

export async function conversarSobreRelatorio(
  ia: IaPronta,
  empresa: { nome: string; segmento: string | null; vocabulario: Vocabulario },
  historico: TurnoDoRedator[],
  /** O pedido, com os prints que a pessoa anexou (PD-209). */
  pedido: ConteudoDoUsuario,
  uso: Uso,
  abortSignal?: AbortSignal,
): Promise<{ entrega: EntregaDoRedator | null; texto: string }> {
  let entrega: EntregaDoRedator | null = null
  const perguntar = createTool({
    id: "perguntar_sobre_o_relatorio",
    description: "Faz a próxima pergunta para montar o relatório, com respostas prontas como sugestão.",
    inputSchema: z.object({
      texto: z.string().min(1).max(400),
      sugestoes: z.array(z.string().min(1).max(80)).min(1).max(3).describe("Respostas prontas, como a pessoa escreveria."),
    }),
    execute: async (d) => {
      entrega = { tipo: "pergunta", texto: d.texto.trim(), sugestoes: d.sugestoes.map((s) => s.trim()).filter(Boolean).slice(0, 3) }
      return { ok: true }
    },
  })
  const montar = createTool({
    id: "montar_relatorio",
    description: "Entrega o rascunho do relatório para a pessoa conferir e criar. Chame uma vez.",
    inputSchema: z.object({
      nome: z.string().min(1).max(120),
      publico: z.string().min(1).max(80).describe("Quem lê, como a pessoa disse (\"Diretoria\", \"Analista de criativos\")."),
      foco: z.enum(FOCOS),
      objetivo: z.string().min(1).max(400).describe("O que o relatório quer transmitir, numa frase."),
      escopo: z.enum(["empresa", "midia"]),
      secoes: z.array(z.enum(SECOES)).min(1).max(SECOES.length),
      periodo: z.enum(PERIODOS),
      frequencia: z.enum(FREQUENCIAS),
      dia: z.number().int().nullable().describe("Semanal: 1 (segunda) a 7 · mensal: 1 a 28 · diária ou nenhuma: null"),
      hora: z.string().nullable().describe("HH:MM em Brasília; null sem agenda"),
      resumo: z.string().min(1).max(500).describe("Para a pessoa: o que você montou e por quê, em 1 ou 2 frases."),
    }),
    execute: async (d) => {
      const hora = d.hora && /^([01]\d|2[0-3]):[0-5]\d$/.test(d.hora) ? d.hora : d.frequencia === "diaria" ? "07:00" : d.frequencia === "mensal" ? "09:00" : "08:00"
      const agenda: RascunhoDoRelatorio["agenda"] =
        d.frequencia === "nenhuma"
          ? null
          : d.frequencia === "diaria"
            ? { freq: "diaria", hora }
            : { freq: d.frequencia, dia: Math.min(d.frequencia === "semanal" ? 7 : 28, Math.max(1, d.dia ?? 1)), hora }
      const secoes = SECOES.filter((s) => d.secoes.includes(s))
      entrega = {
        tipo: "rascunho",
        resumo: d.resumo.trim(),
        rascunho: { nome: d.nome.trim(), publico: d.publico.trim(), foco: d.foco, objetivo: d.objetivo.trim(), escopo: d.escopo, secoes, periodo: d.periodo, agenda },
      }
      return { ok: true }
    },
  })
  const agente = new Agent({
    id: "redator-de-relatorios",
    name: "Redator de relatórios",
    instructions: comCache(instrucoes(empresa)),
    model: criarModelo(ia),
    tools: { perguntar_sobre_o_relatorio: perguntar, montar_relatorio: montar },
  })
  const r = await agente.generate([...historico.slice(-12), { role: "user" as const, content: pedido }] as never, {
    maxSteps: 3,
    providerOptions: OPCOES,
    modelSettings: { maxOutputTokens: 4000 },
    abortSignal,
    onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
    stopWhen: (() => entrega !== null) as never,
  })
  return { entrega, texto: ((r as { text?: string }).text ?? "").trim() }
}
