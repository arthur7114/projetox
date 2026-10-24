import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import { z } from "zod"

import { resumoDoWidget } from "../../shared/widgets/resumo.js"
import { comCache, criarModelo, OPCOES, somarUso, type IaPronta, type PassoDoModelo, type Uso } from "../ia/modelo.js"
import { nomes, VOZ, type Vocabulario } from "../ia/textos.js"
import { pecaEmLinhas } from "./pecas-em-texto.js"
import type { Bloco, CorpoDoRelatorio, Leitor } from "./tipos.js"

// A leitura do relatório para quem lê (PD-147): com o leitor gravado (diretoria, analista de criativos, cliente), a IA
// do espaço escreve no topo do retrato o que aquele leitor precisa saber, com o que transmitir em mente. Ela recebe só o
// corpo já montado (os mesmos números do retrato) e entrega por uma ferramenta, para o formato não variar. Sem IA no
// espaço, o relatório sai sem esse bloco: o resto não depende dela.

const FOCO: Record<Leitor["foco"], string> = {
  geral: "o panorama do período",
  diretoria: "o resultado do negócio: se o mês fecha na meta, quanto custa cada resultado e a decisão que cabe",
  midia: "a operação da mídia: verba, entrega, custo e o que ajustar nas campanhas",
  criativos: "os criativos: quais anúncios seguram o resultado, quais cansaram e o que testar",
}

/** O corpo em texto, bloco a bloco: o dado que a IA tem. */
export function corpoEmTexto(corpo: CorpoDoRelatorio): string {
  const linhas = (b: Bloco): string[] => {
    const ws = (b.widgets ?? []).map(resumoDoWidget)
    if (b.tipo === "evidencia") return [b.dado, b.interpretacao, b.recomendacao && `Recomendação: ${b.recomendacao}`, ...ws].filter((x): x is string => !!x)
    if (b.tipo === "kpis") return [b.subtitulo ?? "", ...b.kpis.map((k) => `${k.rotulo}: ${k.valor}${k.nota ? ` (${k.nota})` : ""}`), ...ws].filter(Boolean)
    if (b.tipo === "lista") return [...b.itens, ...ws]
    if (b.tipo === "tabela") return [b.colunas.join(" | "), ...b.linhas.slice(0, 10).map((l) => l.join(" | ")), ...ws]
    if (b.tipo === "titulo") return []
    if (b.tipo === "peca") return pecaEmLinhas(b.dados, corpo.moeda)
    return b.tipo === "texto" && b.semTexto ? [] : [b.texto]
  }
  return [
    `${corpo.titulo}, ${corpo.periodo.rotulo}${corpo.comparacao ? ` vs ${corpo.comparacao.rotulo}` : ""}.`,
    ...corpo.blocos.filter((b) => !(b.tipo === "texto" && b.semTexto)).map((b) => `## ${b.titulo || "Texto"}\n${linhas(b).join("\n")}`),
  ].join("\n\n")
}

export async function escreverLeitura(
  ia: IaPronta,
  corpo: CorpoDoRelatorio,
  leitor: Leitor,
  empresa: { nome: string; vocabulario: Vocabulario },
  uso: Uso,
  abortSignal?: AbortSignal,
): Promise<{ texto: string; destaques: string[] } | null> {
  let entregue: { texto: string; destaques: string[] } | null = null
  const n = nomes(empresa.vocabulario)
  const escrever = createTool({
    id: "escrever_leitura_do_relatorio",
    description: "Entrega a leitura do relatório para quem vai ler. Chame uma vez.",
    inputSchema: z.object({
      texto: z.string().min(1).max(900).describe("De 2 a 4 frases para o leitor: o que aconteceu, o que importa para ele e o que fazer."),
      destaques: z.array(z.string().min(1).max(140)).max(3).describe("Até 3 destaques curtos, cada um com um número do relatório."),
    }),
    execute: async (d) => {
      entregue = { texto: d.texto.trim(), destaques: d.destaques.map((x) => x.trim()).filter(Boolean).slice(0, 3) }
      return { ok: true }
    },
  })
  const agente = new Agent({
    id: "leitura-do-relatorio",
    name: "Leitura do relatório",
    instructions: comCache(
      [
        `Você escreve a abertura de um relatório de marketing da empresa ${empresa.nome} para quem vai ler: ${leitor.publico}.`,
        `Olhe para ${FOCO[leitor.foco]}.${leitor.objetivo ? ` O relatório quer transmitir: ${leitor.objetivo}` : ""}`,
        `O resultado desta empresa se chama ${n.Resultado} e o custo dele, ${n.Custo}.`,
        "Use só os números do relatório, como estão escritos. Não invente meta, campanha nem período. Fale com o leitor no nível dele: diretoria quer decisão e resultado; quem opera quer o que ajustar.",
        "Entregue pela ferramenta escrever_leitura_do_relatorio.",
        VOZ,
      ].join("\n"),
    ),
    model: criarModelo(ia),
    tools: { escrever_leitura_do_relatorio: escrever },
  })
  await agente.generate([{ role: "user" as const, content: corpoEmTexto(corpo) }] as never, {
    maxSteps: 2,
    providerOptions: OPCOES,
    // O teto conta também o que o modelo pensa antes de escrever (o link público ficava sem resposta com 1.200).
    modelSettings: { maxOutputTokens: 6000 },
    abortSignal,
    onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
    stopWhen: (() => entregue !== null) as never,
  })
  return entregue
}

/**
 * Os textos da IA do relatório em blocos (PD-211): cada bloco "texto da IA" tem a instrução da pessoa ("explique o que
 * puxou o resultado da semana"), e a IA escreve todos de uma vez, a cada envio, sobre o retrato já montado. Devolve o
 * texto de cada bloco pelo id; o que ela não escreveu fica de fora (o bloco sai com o aviso).
 */
export async function escreverTextos(
  ia: IaPronta,
  corpo: CorpoDoRelatorio,
  pedidos: { id: string; instrucao: string }[],
  leitor: Leitor | null,
  empresa: { nome: string; vocabulario: Vocabulario },
  uso: Uso,
  abortSignal?: AbortSignal,
): Promise<Map<string, string>> {
  const textos = new Map<string, string>()
  const ids = new Set(pedidos.map((p) => p.id))
  let entregue = false
  const n = nomes(empresa.vocabulario)
  const escrever = createTool({
    id: "escrever_textos_do_relatorio",
    description: "Entrega o texto de cada bloco pedido, pelo id. Chame uma vez.",
    inputSchema: z.object({
      textos: z.array(z.object({ id: z.string().max(40), texto: z.string().min(1).max(1200).describe("De 2 a 5 frases, com os números do relatório.") })).max(20),
    }),
    execute: async (d) => {
      for (const t of d.textos) if (ids.has(t.id)) textos.set(t.id, t.texto.trim())
      entregue = true
      return { ok: true }
    },
  })
  const agente = new Agent({
    id: "textos-do-relatorio",
    name: "Textos do relatório",
    instructions: comCache(
      [
        `Você escreve os textos de um relatório de marketing da empresa ${empresa.nome}${leitor ? ` para ${leitor.publico}` : ""}. Cada bloco de texto tem uma instrução da pessoa que montou o relatório; escreva um texto por bloco, seguindo a instrução dele.`,
        `O resultado desta empresa se chama ${n.Resultado} e o custo dele, ${n.Custo}.`,
        "Use só os números do relatório, como estão escritos. Não invente meta, campanha nem período. Não repita o que outro bloco já diz.",
        "Entregue pela ferramenta escrever_textos_do_relatorio, com o id de cada bloco.",
        VOZ,
      ].join("\n"),
    ),
    model: criarModelo(ia),
    tools: { escrever_textos_do_relatorio: escrever },
  })
  const pedido = [
    "Blocos para escrever:",
    ...pedidos.map((p) => `- ${p.id}: ${p.instrucao}`),
    "",
    ...(corpo.dadoParaIa ? ["O dado do período:", corpo.dadoParaIa, ""] : []),
    "O relatório:",
    corpoEmTexto(corpo),
  ].join("\n")
  await agente.generate([{ role: "user" as const, content: pedido }] as never, {
    maxSteps: 2,
    providerOptions: OPCOES,
    modelSettings: { maxOutputTokens: 8000 },
    abortSignal,
    onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
    stopWhen: (() => entregue) as never,
  })
  return textos
}
