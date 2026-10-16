import { Agent } from "@mastra/core/agent"
import { createTool } from "@mastra/core/tools"
import type { SupabaseClient } from "@supabase/supabase-js"
import { z } from "zod"

import { diasEntre, periodoDeComparacao, somas, type LinhaDoBanco } from "../rotas/midia.js"
import { comCache, criarModelo, type IaPronta } from "./modelo.js"
import { comMetricas, faixa, hojeEmBrasilia, horaEDia, nomes, somar, variacoes, VOZ, type Vocabulario } from "./textos.js"

// O Copiloto de Growth (Perguntar à IA · contrato 05 · ADR-001 · PD-084) no Mastra, com o dado de verdade da Meta Ads.
// Um agente por pergunta: as ferramentas leem o banco com a sessão de quem perguntou (o banco confere se a pessoa é da
// empresa), e o agente não fica registrado no servidor do Mastra, que não cobra crédito nem guarda a conversa.
// A resposta sai pela ferramenta `responder`, no padrão de evidência que a tela já desenha (`data-answer`).

const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("AAAA-MM-DD")
const Comparar = z.enum(["anterior", "ano", "nenhum"]).default("anterior").describe("anterior: o período do mesmo tamanho logo antes · ano: as mesmas datas um ano antes")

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

const METAS: Record<string, (v: Vocabulario) => string> = {
  spend: () => "Orçamento do mês (investimento)",
  leads: (v) => nomes(v).Resultado,
  cpl: (v) => nomes(v).Custo,
  roas: () => "ROAS",
  ctr: () => "CTR (%)",
  cpm: () => "CPM",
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
  const v = p.vocabulario
  const n = nomes(v)

  const periodoValido = (de: string, ate: string) => de <= ate && ate <= hojeEmBrasilia() && diasEntre(de, ate) <= 400

  const dias = async (de: string, ate: string, campanha?: string) => {
    const { data, error } = await banco.rpc("midia_dias_da_empresa", { p_empresa: p.empresa, p_de: de, p_ate: ate, p_campanha: campanha ?? null })
    if (error) throw new Error(error.message)
    return ((data ?? []) as (LinhaDoBanco & { dia: string })[]).map((l) => ({ dia: l.dia, ...somas(l) }))
  }

  type Entidade = LinhaDoBanco & { id: string; nome: string; status: string | null; orcamento_diario: number | string | null }
  const entidades = async (nivel: string, de: string, ate: string, pai?: string) => {
    const { data, error } = await banco.rpc("midia_por_entidade", { p_empresa: p.empresa, p_de: de, p_ate: ate, p_nivel: nivel, p_pai: pai ?? null, p_id: null })
    if (error) throw new Error(error.message)
    return (data ?? []) as Entidade[]
  }

  const consultarMidia = createTool({
    id: "consultar_midia",
    title: "Meta Ads",
    description: `Totais da Meta Ads num período (investimento, ${n.resultado}, ${n.custo}, CTR, CPM, CPC${v === "venda" ? ", receita, ROAS" : ""}), com a comparação e a série por dia. Uma campanha só com "campanha" (o id).`,
    inputSchema: z.object({ de: Dia, ate: Dia, comparar: Comparar, campanha: z.string().max(40).optional() }),
    execute: async ({ de, ate, comparar, campanha }) => {
      if (!periodoValido(de, ate)) return { erro: "Período inválido: até 400 dias, terminando hoje ou antes." }
      const comp = periodoDeComparacao(de, ate, comparar)
      const [atual, antes] = await Promise.all([dias(de, ate, campanha), comp ? dias(comp.de, comp.ate, campanha) : Promise.resolve([])])
      const total = comMetricas(somar(atual), v)
      const anterior = comp ? comMetricas(somar(antes), v) : null
      const rotulo = comp ? `${faixa(de, ate)} vs ${faixa(comp.de, comp.ate)}` : faixa(de, ate)
      lidos.add(rotulo)
      return {
        resumo: { periodo: rotulo, investimento: total.investimento, [n.resultado]: total[n.resultado], [n.custo]: total[n.custo] },
        periodo: { de, ate },
        comparacao: comp,
        total,
        anterior,
        variacaoEmPct: anterior ? variacoes(total, anterior) : null,
        // A série vai inteira até 62 dias; acima disso, o modelo pede um período menor se precisar do dia a dia.
        dias: atual.length <= 62 ? atual.map((d) => ({ dia: d.dia, investimento: Math.round(d.investimento * 100) / 100, [n.resultado]: d.resultado })) : undefined,
      }
    },
  })

  const detalharMidia = createTool({
    id: "detalhar_midia",
    title: "Campanhas, conjuntos e anúncios",
    description: "Campanhas, conjuntos de anúncios ou anúncios de um período, com a comparação, do maior investimento para o menor. Os filhos de uma campanha ou de um conjunto com \"pai\" (o id).",
    inputSchema: z.object({ nivel: z.enum(["campanha", "conjunto", "anuncio"]), de: Dia, ate: Dia, comparar: Comparar, pai: z.string().max(40).optional() }),
    execute: async ({ nivel, de, ate, comparar, pai }) => {
      if (!periodoValido(de, ate)) return { erro: "Período inválido: até 400 dias, terminando hoje ou antes." }
      const comp = periodoDeComparacao(de, ate, comparar)
      const [atuais, antes] = await Promise.all([entidades(nivel, de, ate, pai), comp ? entidades(nivel, comp.de, comp.ate, pai) : Promise.resolve([])])
      const porId = new Map(antes.map((l) => [l.id, l]))
      const rotulo = comp ? `${faixa(de, ate)} vs ${faixa(comp.de, comp.ate)}` : faixa(de, ate)
      lidos.add(rotulo)
      const linhas = atuais.slice(0, 15).map((l) => {
        const b = porId.get(l.id)
        return {
          id: l.id,
          nome: l.nome,
          status: l.status,
          orcamentoDiario: l.orcamento_diario === null ? null : Number(l.orcamento_diario),
          atual: comMetricas(somas(l), v),
          anterior: comp ? comMetricas(b ? somas(b) : somar([]), v) : null,
        }
      })
      return { resumo: { periodo: rotulo, [nivel === "campanha" ? "campanhas" : nivel === "conjunto" ? "conjuntos" : "anuncios"]: linhas.length }, nivel, periodo: { de, ate }, comparacao: comp, linhas }
    },
  })

  const buscarMetas = createTool({
    id: "buscar_metas",
    title: "Metas",
    description: "Metas do mês corrente da empresa (alvo por métrica). Para o atual, consulte a mídia do mês.",
    inputSchema: z.object({}),
    execute: async () => {
      const mes = `${hojeEmBrasilia().slice(0, 7)}-01`
      const { data, error } = await banco.rpc("metas_da_empresa", { p_empresa: p.empresa, p_mes: mes })
      if (error) throw new Error(error.message)
      const metas = ((data as { metas?: { metrica: string; alvo: number }[] } | null)?.metas ?? []).map((m) => ({ metrica: METAS[m.metrica]?.(v) ?? m.metrica, alvo: Number(m.alvo) }))
      return { resumo: { mes: mes.slice(0, 7), metas: metas.length }, mes, metas }
    },
  })

  const buscarAchados = createTool({
    id: "buscar_achados",
    title: "Achados",
    description: "Achados abertos da empresa: o que as regras de detecção encontraram na Meta Ads (variação de 7 dias, orçamento, metas, qualidade do dado).",
    inputSchema: z.object({}),
    execute: async () => {
      const { data, error } = await banco.rpc("achados_da_empresa", { p_empresa: p.empresa })
      if (error) throw new Error(error.message)
      type A = { id: string; titulo: string; regra: string; entidade: string; estado: string; severidade: string; evidencia: Record<string, unknown> }
      const abertos = ((data ?? []) as A[]).filter((a) => a.estado !== "resolvido").slice(0, 15)
      return {
        resumo: { abertos: abertos.length },
        achados: abertos.map((a) => ({ id: a.id, titulo: a.titulo, regra: a.regra, entidade: a.entidade, estado: a.estado, severidade: a.severidade, atual: a.evidencia.atual, referencia: a.evidencia.referencia, janela: a.evidencia.janela })),
      }
    },
  })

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
