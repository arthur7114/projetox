import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import type { SupabaseClient } from "@supabase/supabase-js"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { cacheDaIa } from "./configuracao.js"
import { comCache, criarModelo, OPCOES, registrarUso, somarUso, usoVazio, type IaPronta, type PassoDoModelo } from "./modelo.js"
import { hojeEmBrasilia, VOZ } from "./textos.js"

// A IA que roda sozinha (Q86 A · PD-084), no job de hora em hora, depois das rodadas da Meta Ads e com a chave secreta:
//   leitura   uma por achado de Precisa de ação quando ele abre: interpretação, hipótese e recomendação (contrato 04.1)
//   insights  Pode melhorar e Indo bem do Início, uma vez por dia, depois da revisão (contrato 01 · PD-068)
// Nenhuma das duas gasta crédito da conta; as duas entram na medição. O contexto vem pronto do banco (`ia_contexto_*`):
// uma chamada ao modelo por execução, com a resposta numa ferramenta.

// Os schemas das ferramentas não têm limite de tamanho, como o `responder` do Copiloto (copiloto.ts): o Mastra recusa a
// entrada inteira quando um campo passa do limite (um título de Insight com 81 caracteres derrubava os Insights do dia,
// e a rodada seguinte pagava de novo). Os limites vão na descrição e o texto é cortado depois (`lerLeitura`,
// `lerInsights`).

const Leitura = z.object({
  interpretacao: z.string().describe("O que os números mostram juntos, em 1 ou 2 frases. Até 320 caracteres."),
  hipotese: z.string().describe("Uma explicação possível, dita como possível, nunca como causa. Até 320 caracteres."),
  recomendacao: z.string().describe("Uma ação concreta e o que observar depois dela. Até 320 caracteres."),
})

/** As métricas a que um item dos Insights pode levar (o Desempenho aberto nela · PD-136), nos ids da tela. */
const METRICAS_DO_INSIGHT = ["leads", "cpl", "ctr", "cpm", "cpc", "spend", "roas"] as const

const Insights = z.object({
  itens: z
    .array(
      z.object({
        grupo: z.enum(["melhorar", "bem"]).describe("melhorar: Pode melhorar · bem: Indo bem"),
        titulo: z.string().describe('Curto, com o número, até 80 caracteres: "Remarketing com CPA 37% menor".'),
        dado: z.string().describe("Os números que sustentam, com o período. Até 200 caracteres."),
        recomendacao: z.string().optional().describe("Só em Pode melhorar: o que fazer. Até 200 caracteres."),
        campanha: z.string().optional().describe("O id da campanha de que o item fala, se falar de uma."),
        metrica: z
          .enum(METRICAS_DO_INSIGHT)
          .optional()
          .describe("A métrica principal de que o item fala: leads (o resultado: conversões, leads ou conversas), cpl (o custo por resultado), ctr, cpm, cpc, spend (investimento) ou roas."),
      }),
    )
    .describe("Até 4 itens."),
})

const cortar = (s: string | null | undefined, n: number): string => {
  const t = (s ?? "").trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}

/** A leitura nos limites da tela (320 por camada); nula se faltar uma das três. */
function lerLeitura(l: z.infer<typeof Leitura>) {
  const leitura = { interpretacao: cortar(l.interpretacao, 320), hipotese: cortar(l.hipotese, 320), recomendacao: cortar(l.recomendacao, 320) }
  return leitura.interpretacao && leitura.hipotese && leitura.recomendacao ? leitura : null
}

/** Os Insights nos limites da tela: até 4 itens, título até 80, dado e recomendação até 200; sai o item sem título ou dado. */
function lerInsights(r: z.infer<typeof Insights>) {
  return r.itens
    .map((i) => {
      const recomendacao = cortar(i.recomendacao, 200)
      const campanha = i.campanha?.trim()
      return { grupo: i.grupo, titulo: cortar(i.titulo, 80), dado: cortar(i.dado, 200), ...(recomendacao ? { recomendacao } : {}), ...(campanha ? { campanha } : {}), ...(i.metrica ? { metrica: i.metrica } : {}) }
    })
    .filter((i) => i.titulo && i.dado)
    .slice(0, 4)
}

type Execucao<T> = { saida: T | null; uso: ReturnType<typeof usoVazio> }

/** Uma chamada ao modelo que entrega o resultado na ferramenta `nome` (com o schema dela). */
export async function escrever<T>(ia: IaPronta, nome: string, descricao: string, schema: z.ZodType<T>, sistema: string, pedido: string): Promise<Execucao<T>> {
  const uso = usoVazio()
  let saida: T | null = null
  // A saída vem do `execute`, que recebe a entrada já validada e limpa pelo Mastra: com o modelo da OpenAI, o opcional
  // que o modelo não usa chega null na chamada crua do passo (o item de Indo bem sem recomendação, o da conta sem
  // campanha), e o schema recusava.
  const ferramenta = createTool({
    id: nome,
    description: descricao,
    inputSchema: schema,
    execute: async (entrada) => {
      const lido = schema.safeParse(entrada)
      if (lido.success) saida = lido.data
      return { ok: true }
    },
  })
  const agente = new Agent({
    id: `ia-${nome}`,
    name: nome,
    instructions: comCache(sistema),
    model: criarModelo(ia),
    tools: { [nome]: ferramenta },
  })
  await agente.generate(pedido, {
    maxSteps: 2,
    providerOptions: OPCOES,
    modelSettings: { maxOutputTokens: 8000 },
    onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
    // Entregue a ferramenta, não há mais o que fazer.
    stopWhen: (({ steps }: { steps: { toolCalls?: unknown[] }[] }) => steps.some((s) => (s.toolCalls ?? []).length > 0)) as never,
  })
  return { saida, uso }
}

type Contexto = Record<string, unknown> & { empresa: { nome: string; segmento: string | null; vocabulario: string } }

function sistemaDaLeitura(): string {
  return [
    "Você escreve a leitura da IA de um achado da The Growth para quem opera a mídia paga da empresa.",
    "O achado vem de uma regra determinística (variação de 7 dias, orçamento ou meta) sobre a Meta Ads. Você recebe o achado, a série por dia que a regra leu e o detalhe um nível abaixo (conjuntos da campanha, ou campanhas da conta) nas duas janelas.",
    "Escreva três camadas: interpretação (o que os números mostram juntos), hipótese (o que pode explicar, apontando quem puxa a variação no detalhe) e recomendação (uma ação e o que observar depois).",
    "Entregue chamando a ferramenta escrever_leitura uma vez.",
    VOZ,
  ].join("\n")
}

function sistemaDosInsights(): string {
  return [
    "Você escreve os Insights do Início da The Growth: o que pode melhorar e o que vai bem na mídia paga da empresa, lendo a Meta Ads.",
    "Você recebe o mês até ontem, o mês passado, a semana contra a anterior (total e por campanha), as metas do mês e os achados abertos.",
    "Até 2 itens por grupo, só quando o dado sustenta; nenhum é melhor que um item fraco. Não repita o que já é um achado aberto.",
    "Pode melhorar traz o dado e a recomendação; Indo bem traz o dado. Diga a métrica principal de cada item: o Início leva a ela.",
    "Entregue chamando a ferramenta escrever_insights uma vez.",
    VOZ,
  ].join("\n")
}

/** Leituras pendentes e Insights do dia, até o prazo. Devolve quantas leituras e quantos Insights foram escritos. */
export async function escreverComIA(ambiente: Ambiente, job: SupabaseClient, prazo: number): Promise<{ leituras: number; insights: number }> {
  const feito = { leituras: 0, insights: 0 }
  // Uma chamada leva de segundos a um minuto: não começa outra a menos de 60 s do prazo.
  const temTempo = () => Date.now() < prazo - 60_000
  // A IA de cada empresa é a do espaço dela (chave e modelo · PD-088); sem chave, a empresa fica para a próxima rodada.
  const iaDe = cacheDaIa(ambiente, job)

  const { data: fila } = await job.rpc("ia_achados_para_ler", { p_limite: 8 })
  for (const item of (fila ?? []) as { achado: string; empresa: string }[]) {
    if (!temTempo()) break
    try {
      const ia = await iaDe(item.empresa)
      if (!ia) continue
      const { data: ctx, error } = await job.rpc("ia_contexto_do_achado", { p_achado: item.achado })
      if (error || !ctx) continue
      const c = ctx as Contexto
      const r = await escrever(ia, "escrever_leitura", "Entrega a leitura do achado.", Leitura, sistemaDaLeitura(), `Empresa: ${c.empresa.nome}${c.empresa.segmento ? ` (${c.empresa.segmento})` : ""}. Hoje: ${hojeEmBrasilia()}.\n\n${JSON.stringify(ctx)}`)
      await registrarUso(job, { empresa: item.empresa, pessoa: null, funcionalidade: "leitura", modelo: ia.modelo, uso: r.uso, origem: ia.origem })
      const leitura = r.saida && lerLeitura(r.saida)
      if (!leitura) continue
      const { error: e2 } = await job.rpc("ia_gravar_leitura", { p_achado: item.achado, p_leitura: leitura })
      if (!e2) feito.leituras++
    } catch (e) {
      console.error("ia: leitura", item.achado, e)
    }
  }

  const { data: empresas } = await job.rpc("ia_empresas_para_insights", { p_limite: 5 })
  for (const { empresa } of (empresas ?? []) as { empresa: string }[]) {
    if (!temTempo()) break
    try {
      const ia = await iaDe(empresa)
      if (!ia) continue
      const { data: ctx, error } = await job.rpc("ia_contexto_da_empresa", { p_empresa: empresa })
      if (error || !ctx) continue
      const c = ctx as Contexto & { ontem: string; semana: { campanhas: { id: string; nome: string }[] }; semanaAnterior: { campanhas: { id: string; nome: string }[] } }
      const r = await escrever(ia, "escrever_insights", "Entrega os Insights do Início.", Insights, sistemaDosInsights(), `Empresa: ${c.empresa.nome}${c.empresa.segmento ? ` (${c.empresa.segmento})` : ""}. Hoje: ${hojeEmBrasilia()}.\n\n${JSON.stringify(ctx)}`)
      await registrarUso(job, { empresa, pessoa: null, funcionalidade: "insights", modelo: ia.modelo, uso: r.uso, origem: ia.origem })
      if (!r.saida) continue
      const lidos = lerInsights(r.saida)
      // Todos os itens vieram sem título ou dado: a rodada seguinte tenta de novo, em vez de gravar uma lista vazia.
      if (!lidos.length && r.saida.itens.length) continue
      // O item que fala de uma campanha leva o nome dela, para a tela ligar ao detalhe.
      const nomes = new Map([...c.semana.campanhas, ...c.semanaAnterior.campanhas].map((x) => [x.id, x.nome]))
      const itens = lidos.map(({ campanha, ...i }) =>
        campanha && nomes.has(campanha) ? { ...i, nivel: "campanha", entidadeId: campanha, entidade: nomes.get(campanha) } : { ...i, nivel: "conta" },
      )
      const { error: e2 } = await job.rpc("ia_gravar_insights", { p_empresa: empresa, p_itens: itens, p_dado_ate: c.ontem })
      if (!e2) feito.insights++
    } catch (e) {
      console.error("ia: insights", empresa, e)
    }
  }
  return feito
}
