import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import { z } from "zod"

import { DIMENSOES, metricas, metricasDaEmpresa, ROTULO_DA_DIMENSAO, ROTULO_DO_TIPO, TIPOS, TIPOS_DE_CAMPANHA, VISUAIS } from "../dashboards/pecas.js"
import { lerBlocos, MAXIMO_DE_BLOCOS, type BlocoDoDocumento } from "../relatorios/blocos.js"
import { SECOES } from "../relatorios/tipos.js"
import type { ConteudoDoUsuario } from "./anexos.js"
import { mesclar } from "./dashboards.js"
import { comCache, criarModelo, OPCOES, somarUso, type IaPronta, type PassoDoModelo, type Uso } from "./modelo.js"
import { ROTULO_DA_SECAO } from "./relatorios.js"
import { nomes, VOZ, type Vocabulario } from "./textos.js"

// O editor do relatório em blocos (PD-211 · contrato 08.5): a pessoa pede e a IA devolve o documento inteiro, com o id
// de cada bloco que continua; com blocos selecionados, só eles mudam (a mesma mescla do editor de dashboard · PD-210).
// Um agente por pedido, com duas ferramentas que entregam e encerram: `montar_documento` e `perguntar`. O schema é
// plano (sem união na raiz) para valer em todos os modelos do OpenRouter. A IA nunca grava: Salvar é da pessoa.

export type ContextoDoDocumento = {
  nome: string
  segmento: string | null
  vocabulario: Vocabulario
  relatorio: { nome: string; periodo: string }
  campanhas: { nome: string; status: string | null }[]
}

export type EntregaDoDocumento = { tipo: "montou"; blocos: BlocoDoDocumento[]; resumo: string; sugestoes: string[] } | { tipo: "pergunta"; texto: string; sugestoes: string[] }

export type TurnoDoDocumento = { role: "user" | "assistant"; content: string }

function instrucoes(c: ContextoDoDocumento): string {
  const n = nomes(c.vocabulario)
  const defs = metricas(c.vocabulario)
  return [
    `Você monta o documento de um relatório de marketing da empresa ${c.nome}${c.segmento ? ` (${c.segmento})` : ""}: "${c.relatorio.nome}", sobre ${c.relatorio.periodo}. O relatório é uma lista de blocos, de cima para baixo, e vai por e-mail e no aplicativo.`,
    `O resultado desta empresa se chama ${n.Resultado} e o custo dele, ${n.Custo}. A fonte é a Meta Ads.`,
    "",
    "Blocos (campo tipo):",
    "- titulo: um título de parte do documento (texto).",
    "- texto: um texto fixo, que vai como está em todo envio (texto). Use quando a pessoa ditar o texto.",
    "- texto_ia: um texto que a IA escreve a cada envio, sobre os números do período (instrucao: o que escrever, numa frase, como \"explique o que puxou o resultado da semana\"). destaque true para a abertura do relatório.",
    "- secao: uma seção pronta, montada com o dado do período (secao):",
    ...SECOES.map((s) => `  - ${s}: ${ROTULO_DA_SECAO[s]}`),
    "- peca: uma peça de dado como as dos dashboards (peca). Tipos: numeros (até 4 métricas, os totais), barras (1 métrica por campanha, conjunto, anúncio ou dia), tabela (até 4 métricas por dimensão), serie (1 ou 2 métricas por dia).",
    `  Métricas: ${metricasDaEmpresa(c.vocabulario).map((m) => `${m} (${defs[m].rotulo})`).join(", ")}.`,
    `  Dimensões: ${DIMENSOES.map((d) => `${d} (${ROTULO_DA_DIMENSAO[d].toLowerCase()})`).join(", ")}. filtro_tipo: ${TIPOS_DE_CAMPANHA.map((t) => `${t} = ${ROTULO_DO_TIPO[t].toLowerCase()}`).join(", ")}.`,
    "",
    "Regras:",
    `- De 1 a ${MAXIMO_DE_BLOCOS} blocos. Uma seção não se repete. O período quem define é o relatório: não crie bloco para período.`,
    "- Se a mensagem traz o documento atual, a pessoa pede mudança: parta dele e mude só o que ela pediu. Cada bloco que continua (mudado ou igual) volta com o id dele; bloco novo vai com id null.",
    "- Com blocos selecionados, mude só esses e devolva o documento inteiro; para tirar um selecionado, deixe-o de fora.",
    "- Quando o pedido é vago demais, chame perguntar com 2 ou 3 pedidos prontos.",
    "- Entregue chamando uma ferramenta, uma vez: montar_documento ou perguntar.",
    VOZ,
  ].join("\n")
}

/** A mensagem do pedido: as campanhas (para o filtro), o documento atual com os ids e o que está selecionado. */
export function mensagemDoDocumento(c: ContextoDoDocumento, atual: BlocoDoDocumento[] | null, pedido: string, selecionados: string[]): string {
  const campanhas = c.campanhas.slice(0, 40).map((x) => `${x.nome}${x.status === "ACTIVE" ? " (ativa)" : ""}`)
  const escolhidos = selecionados.filter((id) => atual?.some((b) => b.id === id))
  return [
    campanhas.length ? `Campanhas da Meta Ads nos últimos 30 dias: ${campanhas.join("; ")}.` : "",
    atual?.length ? `Documento atual (para mudar): ${JSON.stringify(atual)}` : "",
    escolhidos.length ? `A pessoa selecionou os blocos ${escolhidos.join(", ")}: mude só esses e devolva o documento inteiro.` : "",
    "",
    `Pedido: ${pedido}`,
  ]
    .filter((l, i, todas) => l || i === todas.length - 2)
    .join("\n")
}

export async function comporDocumento(
  ia: IaPronta,
  c: ContextoDoDocumento,
  historico: TurnoDoDocumento[],
  conteudo: ConteudoDoUsuario,
  uso: Uso,
  abortSignal: AbortSignal | undefined,
  edicao: { atual: BlocoDoDocumento[] | null; selecionados: string[] },
): Promise<{ entrega: EntregaDoDocumento | null; texto: string }> {
  let entrega: EntregaDoDocumento | null = null
  const permitidas = metricasDaEmpresa(c.vocabulario) as unknown as [string, ...string[]]
  const PecaDaIa = z.object({
    tipo: z.enum(TIPOS),
    titulo: z.string().min(1).max(80),
    metricas: z.array(z.enum(permitidas)).min(1).max(4),
    dimensao: z.enum(DIMENSOES).nullable().describe("null em numeros; dia em serie"),
    ordem: z.enum(["asc", "desc"]).nullable(),
    limite: z.number().int().nullable(),
    filtro_tipo: z.enum(TIPOS_DE_CAMPANHA).nullable(),
    filtro_nome: z.string().max(60).nullable(),
    visual: z.enum(VISUAIS).nullable(),
  })
  const BlocoDaIa = z.object({
    id: z.string().max(40).nullable().describe("o id do bloco do documento atual que este é; null em bloco novo"),
    tipo: z.enum(["titulo", "texto", "texto_ia", "secao", "peca"]),
    texto: z.string().max(2000).nullable().describe("o texto do titulo ou do texto fixo"),
    instrucao: z.string().max(400).nullable().describe("o que a IA escreve a cada envio, no texto_ia"),
    destaque: z.boolean().nullable(),
    secao: z.enum(SECOES).nullable(),
    peca: PecaDaIa.nullable(),
  })

  const montar = createTool({
    id: "montar_documento",
    description: "Entrega o documento do relatório (o que a pessoa vê no editor e pode salvar). Chame uma vez.",
    inputSchema: z.object({
      resumo: z.string().min(1).max(400).describe("Para a pessoa: o que você mudou ou montou."),
      blocos: z.array(BlocoDaIa).min(1).max(MAXIMO_DE_BLOCOS),
      sugestoes: z.array(z.string().max(80)).max(3).describe("Até 3 pedidos de mudança curtos, em minúsculas."),
    }),
    execute: async (d) => {
      const brutos = d.blocos.map((b, i) => {
        const id = b.id && /^[a-z0-9-]{1,40}$/.test(b.id) ? b.id : `n${i + 1}`
        if (b.tipo === "titulo") return { id, tipo: "titulo", texto: b.texto ?? "" }
        if (b.tipo === "texto") return { id, tipo: "texto", modo: "fixo", texto: b.texto ?? "", ...(b.destaque ? { destaque: true } : {}) }
        if (b.tipo === "texto_ia") return { id, tipo: "texto", modo: "ia", instrucao: b.instrucao ?? b.texto ?? "", ...(b.destaque ? { destaque: true } : {}) }
        if (b.tipo === "secao") return { id, tipo: "secao", secao: b.secao }
        const p = b.peca
        return p
          ? {
              id,
              tipo: "peca",
              peca: {
                id,
                tipo: p.tipo,
                titulo: p.titulo.trim(),
                largura: 12,
                metricas: p.metricas,
                dimensao: p.dimensao,
                ordem: p.ordem,
                limite: p.limite === null ? null : Math.min(20, Math.max(1, p.limite)),
                filtro: { ...(p.filtro_nome?.trim() ? { nomeContem: p.filtro_nome.trim() } : {}), ...(p.filtro_tipo ? { tipo: p.filtro_tipo } : {}) },
                ...(p.visual ? { visual: p.visual } : {}),
              },
            }
          : null
      })
      const validos = lerBlocos(brutos.filter(Boolean), c.vocabulario)
      if (!validos) return { erro: "Nenhum bloco válido: use os tipos, as seções e as métricas da lista." }
      // A peça leva o id do bloco (o corpo casa a peça calculada com o bloco pelo id dela).
      const comId = validos.map((b) => (b.tipo === "peca" ? { ...b, peca: { ...b.peca, id: b.id } } : b))
      const blocos = mesclar(edicao.atual, edicao.selecionados, comId, MAXIMO_DE_BLOCOS)
      if (!blocos.length) return { erro: "O documento ficaria vazio: mantenha ao menos um bloco." }
      entrega = { tipo: "montou", blocos, resumo: d.resumo.trim(), sugestoes: d.sugestoes.map((s) => s.trim()).filter(Boolean).slice(0, 3) }
      return { ok: true, blocos: blocos.length }
    },
  })

  const perguntar = createTool({
    id: "perguntar",
    description: "Pede à pessoa o que falta para montar, com pedidos prontos como sugestão.",
    inputSchema: z.object({
      texto: z.string().min(1).max(400),
      sugestoes: z.array(z.string().min(1).max(80)).min(1).max(3),
    }),
    execute: async (d) => {
      entrega = { tipo: "pergunta", texto: d.texto.trim(), sugestoes: d.sugestoes.map((s) => s.trim()).filter(Boolean).slice(0, 3) }
      return { ok: true }
    },
  })

  const agente = new Agent({
    id: "editor-de-relatorio",
    name: "Editor de relatório",
    instructions: comCache(instrucoes(c)),
    model: criarModelo(ia),
    tools: { montar_documento: montar, perguntar },
  })
  const r = await agente.generate([...historico, { role: "user" as const, content: conteudo }] as never, {
    maxSteps: 3,
    providerOptions: OPCOES,
    modelSettings: { maxOutputTokens: 8000 },
    abortSignal,
    onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
    stopWhen: (() => entrega !== null) as never,
  })
  return { entrega, texto: ((r as { text?: string }).text ?? "").trim() }
}
