import { createTool } from "@mastra/core/tools"
import type { SupabaseClient } from "@supabase/supabase-js"
import { z } from "zod"

import { DEF_DE_FONTE, FAMILIAS, type Familia, type MetricaDeFonte } from "../dashboards/fontes.js"
import { diasEntre, periodoDeComparacao, somas, type LinhaDoBanco } from "../rotas/midia.js"
import { miniaturasDe } from "../fontes/miniaturas.js"
import { lerCriativos, montarConta } from "../criativos/leitura.js"
import { comMetricas, faixa, hojeEmBrasilia, nomes, somar, variacoes, type Vocabulario } from "./textos.js"

// Ferramentas de leitura da IA (ADR-001 · PD-084 · PD-085), as mesmas para o Copiloto (Perguntar à IA) e para os agentes
// do Marketing OS. Leem o banco com a sessão de quem conversa: o banco confere se a pessoa é da empresa, e nada aqui usa
// a chave secreta. Cada uma devolve o dado inteiro ao modelo e um `resumo` curto, que é o que a tela mostra da consulta.

const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("AAAA-MM-DD")
const Comparar = z.enum(["anterior", "ano", "nenhum"]).default("anterior").describe("anterior: o período do mesmo tamanho logo antes · ano: as mesmas datas um ano antes")

/** O que a tela mostra como título de cada consulta ("Consultou Meta Ads e Metas"). */
export const TITULOS: Record<string, string> = {
  consultar_midia: "Meta Ads",
  detalhar_midia: "Campanhas, conjuntos e anúncios",
  buscar_metas: "Metas",
  buscar_achados: "Achados",
  contexto_da_empresa: "Contexto da empresa",
  anuncios: "Anúncios",
  consultar_fontes: "Site, busca, loja, CRM e Google Ads",
}

/** O que `consultar_fontes` lê de cada família (PD-127): as métricas e os detalhes que ela tem. */
const DA_FAMILIA: Record<Familia, { nome: string; metricas: MetricaDeFonte[]; detalhes: Record<string, string> }> = {
  site: {
    nome: "GA4",
    metricas: ["site_sessoes", "site_sessoes_engajadas", "site_taxa_engajamento", "site_novos_usuarios", "site_conversoes", "site_taxa_conversao", "site_receita", "site_transacoes"],
    detalhes: { canal: "canal", campanha: "campanha" },
  },
  busca: { nome: "Search Console", metricas: ["busca_cliques", "busca_impressoes", "busca_ctr", "busca_posicao"], detalhes: { consulta: "consulta", pagina: "pagina" } },
  loja: { nome: "loja", metricas: ["loja_pedidos", "loja_pedidos_pagos", "loja_receita", "loja_ticket", "loja_unidades", "loja_clientes_novos"], detalhes: { produto: "produto" } },
  crm: { nome: "CRM", metricas: ["crm_negocios", "crm_valor_criado", "crm_ganhos", "crm_perdidos", "crm_valor_ganho", "crm_taxa_ganho", "crm_contatos_novos"], detalhes: { etapa: "etapa" } },
  anuncios_google: {
    nome: "Google Ads",
    metricas: ["google_investimento", "google_impressoes", "google_cliques", "google_ctr", "google_conversoes", "google_receita", "google_cpa", "google_roas"],
    detalhes: { campanha: "campanha" },
  },
}

/** O resumo que a tela mostra da consulta (chave → valor, `ToolResult`): dinheiro já em reais. */
const reaisNoResumo = (x: number | null | undefined) => (x === null || x === undefined ? "sem dado" : `R$\u00a0${x.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`)

export type EmpresaDaLeitura = { empresa: string; vocabulario: Vocabulario }

/**
 * O formato do `resumo` que a tela mostra. "agentes": chaves com acento e dinheiro em reais (Marketing OS). "copiloto": o
 * resumo de sempre do Perguntar à IA, que esta extração não muda (as chaves e os números como estavam).
 */
export type EstiloDoResumo = "agentes" | "copiloto"

const METAS: Record<string, (v: Vocabulario) => string> = {
  spend: () => "Orçamento do mês (investimento)",
  leads: (v) => nomes(v).Resultado,
  cpl: (v) => nomes(v).Custo,
  roas: () => "ROAS",
  ctr: () => "CTR (%)",
  cpm: () => "CPM",
}

const periodoValido = (de: string, ate: string) => de <= ate && ate <= hojeEmBrasilia() && diasEntre(de, ate) <= 400
const PERIODO_INVALIDO = { erro: "Período inválido: até 400 dias, terminando hoje ou antes." }

type Entidade = LinhaDoBanco & { id: string; nome: string; status: string | null; orcamento_diario: number | string | null }

/** Campanhas, conjuntos ou anúncios de um período, como o banco soma (só a conta atual da Meta Ads). */
async function entidades(banco: SupabaseClient, empresa: string, nivel: string, de: string, ate: string, pai?: string): Promise<Entidade[]> {
  const { data, error } = await banco.rpc("midia_por_entidade", { p_empresa: empresa, p_de: de, p_ate: ate, p_nivel: nivel, p_pai: pai ?? null, p_id: null })
  if (error) throw new Error(error.message)
  return (data ?? []) as Entidade[]
}

/**
 * As ferramentas que leem a empresa. `lidos` junta os períodos que as ferramentas leram (as fontes da resposta).
 * O Copiloto usa as quatro primeiras; os agentes escolhem as suas no catálogo.
 */
export function ferramentasDeLeitura(banco: SupabaseClient, p: EmpresaDaLeitura, lidos: Set<string>, estilo: EstiloDoResumo = "agentes") {
  const v = p.vocabulario
  const n = nomes(v)
  const doCopiloto = estilo === "copiloto"

  const dias = async (de: string, ate: string, campanha?: string) => {
    const { data, error } = await banco.rpc("midia_dias_da_empresa", { p_empresa: p.empresa, p_de: de, p_ate: ate, p_campanha: campanha ?? null })
    if (error) throw new Error(error.message)
    return ((data ?? []) as (LinhaDoBanco & { dia: string })[]).map((l) => ({ dia: l.dia, ...somas(l) }))
  }

  const consultar_midia = createTool({
    id: "consultar_midia",
    title: TITULOS.consultar_midia,
    description: `Totais da Meta Ads num período (investimento, ${n.resultado}, ${n.custo}, CTR, CPM, CPC${v === "venda" ? ", receita, ROAS" : ""}), com a comparação e a série por dia. Uma campanha só com "campanha" (o id).`,
    inputSchema: z.object({ de: Dia, ate: Dia, comparar: Comparar, campanha: z.string().max(40).optional() }),
    execute: async ({ de, ate, comparar, campanha }) => {
      if (!periodoValido(de, ate)) return PERIODO_INVALIDO
      const comp = periodoDeComparacao(de, ate, comparar)
      const [atual, antes] = await Promise.all([dias(de, ate, campanha), comp ? dias(comp.de, comp.ate, campanha) : Promise.resolve([])])
      const total = comMetricas(somar(atual), v)
      const anterior = comp ? comMetricas(somar(antes), v) : null
      const rotulo = comp ? `${faixa(de, ate)} vs ${faixa(comp.de, comp.ate)}` : faixa(de, ate)
      lidos.add(rotulo)
      return {
        resumo: doCopiloto
          ? { periodo: rotulo, investimento: total.investimento, [n.resultado]: total[n.resultado], [n.custo]: total[n.custo] }
          : { "período": rotulo, investimento: reaisNoResumo(total.investimento), [n.Resultado.toLowerCase()]: total[n.resultado] ?? 0, [n.Custo]: reaisNoResumo(total[n.custo]) },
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

  const detalhar_midia = createTool({
    id: "detalhar_midia",
    title: TITULOS.detalhar_midia,
    description: "Campanhas, conjuntos de anúncios ou anúncios de um período, com a comparação, do maior investimento para o menor. Os filhos de uma campanha ou de um conjunto com \"pai\" (o id).",
    inputSchema: z.object({ nivel: z.enum(["campanha", "conjunto", "anuncio"]), de: Dia, ate: Dia, comparar: Comparar, pai: z.string().max(40).optional() }),
    execute: async ({ nivel, de, ate, comparar, pai }) => {
      if (!periodoValido(de, ate)) return PERIODO_INVALIDO
      const comp = periodoDeComparacao(de, ate, comparar)
      const [atuais, antes] = await Promise.all([entidades(banco, p.empresa, nivel, de, ate, pai), comp ? entidades(banco, p.empresa, nivel, comp.de, comp.ate, pai) : Promise.resolve([])])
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
      const resumo = doCopiloto
        ? { periodo: rotulo, [nivel === "campanha" ? "campanhas" : nivel === "conjunto" ? "conjuntos" : "anuncios"]: linhas.length }
        : { "período": rotulo, [nivel === "campanha" ? "campanhas" : nivel === "conjunto" ? "conjuntos" : "anúncios"]: linhas.length }
      return { resumo, nivel, periodo: { de, ate }, comparacao: comp, linhas }
    },
  })

  const buscar_metas = createTool({
    id: "buscar_metas",
    title: TITULOS.buscar_metas,
    description: "Metas do mês corrente da empresa (alvo por métrica). Para o atual, consulte a mídia do mês.",
    inputSchema: z.object({}),
    execute: async () => {
      const mes = `${hojeEmBrasilia().slice(0, 7)}-01`
      const { data, error } = await banco.rpc("metas_da_empresa", { p_empresa: p.empresa, p_mes: mes })
      if (error) throw new Error(error.message)
      const metas = ((data as { metas?: { metrica: string; alvo: number }[] } | null)?.metas ?? []).map((m) => ({ metrica: METAS[m.metrica]?.(v) ?? m.metrica, alvo: Number(m.alvo) }))
      const resumo = doCopiloto ? { mes: mes.slice(0, 7), metas: metas.length } : { "mês": `${mes.slice(5, 7)}/${mes.slice(0, 4)}`, metas: metas.length }
      return { resumo, mes, metas }
    },
  })

  const buscar_achados = createTool({
    id: "buscar_achados",
    title: TITULOS.buscar_achados,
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

  const contexto_da_empresa = createTool({
    id: "contexto_da_empresa",
    title: TITULOS.contexto_da_empresa,
    description: "O contexto que o Administrador preencheu em Configurações: segmento, site, descrição, público, ofertas, canais e objetivos. Campo vazio é contexto que falta: pergunte na conversa se for essencial.",
    inputSchema: z.object({}),
    execute: async () => {
      const { data, error } = await banco.rpc("contexto_da_empresa", { p_empresa: p.empresa })
      if (error) throw new Error(error.message)
      const c = (data ?? {}) as Record<string, string | null>
      const campos = ["segmento", "site", "descricao", "publico", "ofertas", "canais", "objetivos"] as const
      const preenchidos = campos.filter((k) => !!c[k]?.trim())
      return {
        resumo: { "campos preenchidos": `${preenchidos.length} de ${campos.length}` },
        nome: c.nome,
        ...Object.fromEntries(campos.map((k) => [k, c[k] ?? null])),
        faltam: campos.filter((k) => !preenchidos.includes(k)),
      }
    },
  })

  const anuncios = createTool({
    id: "anuncios",
    title: TITULOS.anuncios,
    description: `Os anúncios da Meta Ads de um período (até 20, do maior investimento para o menor), com o texto do criativo (título, texto e chamada), as métricas (investimento, ${n.resultado}, ${n.custo}, CTR), desde quando está no ar, a avaliação da Reven (acima da média, na média, abaixo da média ou sem avaliação, comparada dentro da campanha no custo por resultado do objetivo dela, com o motivo) e se está saturando. Uma campanha só com "campanha" (o id). A imagem do criativo não vem para você; "temMiniatura" diz se a tela tem a prévia para mostrar (mostrar_widget com grade_criativos).`,
    inputSchema: z.object({ de: Dia, ate: Dia, campanha: z.string().max(40).optional() }),
    execute: async ({ de, ate, campanha }) => {
      if (!periodoValido(de, ate)) return PERIODO_INVALIDO
      const { data, error } = await banco.rpc("anuncios_da_empresa", { p_empresa: p.empresa, p_de: de, p_ate: ate, p_campanha: campanha ?? null })
      if (error) throw new Error(error.message)
      type Anuncio = { id: string; nome: string; status: string | null; conjunto: string | null; criativo: { titulo?: string; texto?: string; chamada?: string } | null; investimento: number; impressoes: number; cliques: number; cliquesNoLink: number; resultado: number; valor: number }
      const lidas = (data ?? []) as Anuncio[]
      // A avaliação e a saturação das mesmas regras dos cartões da campanha (PD-153), comparadas dentro de cada campanha.
      const [miniaturas, lidos2] = await Promise.all([miniaturasDe(banco, p.empresa, lidas.map((a) => a.id)), lerCriativos(banco, p.empresa, de, ate, campanha ?? null, 50).catch(() => [])])
      const montados = new Map(montarConta(lidos2, de, ate, v).map((x) => [x.id, x]))
      const linhas = lidas.map((a) => ({
        id: a.id,
        temMiniatura: !!miniaturas[a.id]?.url,
        nome: a.nome,
        status: a.status,
        conjunto: a.conjunto,
        campanha: montados.get(a.id)?.campanha ?? campanha ?? null,
        noArDesde: montados.get(a.id)?.inicio ?? null,
        avaliacao: montados.get(a.id)?.avaliacao ? { texto: montados.get(a.id)!.avaliacao!.texto, motivo: montados.get(a.id)!.avaliacao!.motivo } : null,
        saturando: montados.get(a.id)?.saturacao?.motivo ?? null,
        criativo: a.criativo ?? null,
        metricas: comMetricas({ investimento: Number(a.investimento), impressoes: Number(a.impressoes), cliques: Number(a.cliques), cliquesNoLink: Number(a.cliquesNoLink), resultado: Number(a.resultado), valor: Number(a.valor) }, v),
      }))
      const rotulo = faixa(de, ate)
      lidos.add(rotulo)
      return { resumo: { "período": rotulo, "anúncios": linhas.length, "com texto": linhas.filter((l) => l.criativo).length }, periodo: { de, ate }, anuncios: linhas }
    },
  })

  /** As somas de uma família num período (o banco confere se a pessoa é da empresa). */
  const somasDa = async (f: Familia, recorte: string, de: string, ate: string, por: "dia" | "chave" | "retrato", ordem: string | null, limite = 15) => {
    const { data, error } = await banco.rpc("fonte_somas", { p_empresa: p.empresa, p_fontes: FAMILIAS[f].fontes, p_recorte: recorte, p_de: de, p_ate: ate, p_por: por, p_ordem: ordem, p_limite: limite })
    if (error) throw new Error(error.message)
    return data as { fonte: string | null; contaNome: string | null; dia: string | null; linhas: { chave?: string; dia?: string; valores: Record<string, number> }[] }
  }
  const metricasDe = (ms: MetricaDeFonte[], s: Record<string, number>) =>
    Object.fromEntries(
      ms.map((m) => {
        const x = DEF_DE_FONTE[m].valor(s)
        return [DEF_DE_FONTE[m].rotulo, x === null ? null : Math.round(x * 100) / 100]
      }),
    )
  const somarValores = (ls: { valores: Record<string, number> }[]) => {
    const out: Record<string, number> = {}
    for (const l of ls) for (const [k, x] of Object.entries(l.valores)) out[k] = (out[k] ?? 0) + Number(x)
    return out
  }

  const consultar_fontes = createTool({
    id: "consultar_fontes",
    title: TITULOS.consultar_fontes,
    description:
      'Totais de uma fonte além da mídia num período, com a comparação: site (GA4: sessões, engajamento, novos usuários, conversões, receita), busca (Search Console: cliques, impressões, CTR, posição), loja (Nuvemshop ou Shopify: pedidos, receita, ticket, unidades, clientes novos), crm (HubSpot ou RD Station CRM: negócios, vendas, valor, taxa de ganho, contatos) ou anuncios_google (Google Ads: investimento, impressões, cliques, CTR, conversões, receita, CPA e ROAS). Com "detalhe", as 15 maiores linhas: canal ou campanha (site), consulta ou pagina (busca), produto (loja), etapa (crm: o funil aberto hoje), campanha (anuncios_google). Sem a fonte conectada, volta dizendo isso.',
    inputSchema: z.object({
      fonte: z.enum(["site", "busca", "loja", "crm", "anuncios_google"]),
      de: Dia,
      ate: Dia,
      comparar: Comparar,
      detalhe: z.enum(["canal", "campanha", "consulta", "pagina", "produto", "etapa"]).optional(),
    }),
    execute: async ({ fonte, de, ate, comparar, detalhe }) => {
      if (!periodoValido(de, ate)) return PERIODO_INVALIDO
      const f = DA_FAMILIA[fonte]
      const comp = periodoDeComparacao(de, ate, comparar)
      const [atual, antes] = await Promise.all([somasDa(fonte, "total", de, ate, "dia", null, 500), comp ? somasDa(fonte, "total", comp.de, comp.ate, "dia", null, 500) : null])
      if (!atual.fonte) return { resumo: { fonte: f.nome, dado: "não conectada" }, erro: `Sem ${f.nome} conectado nesta empresa (ou a primeira sincronização ainda não terminou). Conecte em Integrações.` }
      const rotulo = comp ? `${faixa(de, ate)} vs ${faixa(comp.de, comp.ate)}` : faixa(de, ate)
      lidos.add(rotulo)
      const recorte = detalhe ? f.detalhes[detalhe] : undefined
      let linhas: Record<string, unknown>[] | undefined
      if (recorte) {
        const retrato = recorte === "etapa"
        const r = await somasDa(fonte, recorte, de, ate, retrato ? "retrato" : "chave", retrato ? "ordem" : fonte === "busca" ? "cliques" : fonte === "loja" ? "receita" : fonte === "anuncios_google" ? "investimento" : "sessoes")
        const ms: MetricaDeFonte[] = retrato ? ["crm_abertos", "crm_valor_aberto"] : f.metricas
        linhas = r.linhas.map((l) => ({ nome: l.chave, ...metricasDe(ms, l.valores) }))
      }
      return {
        resumo: { fonte: f.nome, "período": rotulo, ...(linhas ? { linhas: linhas.length } : {}) },
        fonte: atual.fonte,
        conta: atual.contaNome,
        periodo: { de, ate },
        comparacao: comp,
        total: metricasDe(f.metricas, somarValores(atual.linhas)),
        anterior: antes ? metricasDe(f.metricas, somarValores(antes.linhas)) : null,
        dias: atual.linhas.length <= 62 ? atual.linhas.map((l) => ({ dia: l.dia, ...metricasDe(f.metricas.slice(0, 3), l.valores) })) : undefined,
        ...(linhas ? { detalhe, linhas } : {}),
      }
    },
  })

  return { consultar_midia, detalhar_midia, buscar_metas, buscar_achados, contexto_da_empresa, anuncios, consultar_fontes }
}

export type FerramentaDeLeitura = keyof ReturnType<typeof ferramentasDeLeitura>

/** A proposta de mover verba que a ferramenta valida e a tela mostra para a pessoa confirmar (PD-058 · PD-085). */
export type PropostaDeVerba = {
  de: { id: string; nome: string; orcamentoDiario: number | null }
  para: { id: string; nome: string; orcamentoDiario: number | null }
  valorPorDia: number
  motivo: string
  estimativa: string | null
}

/**
 * `propor_redistribuicao`: o agente propõe mover verba diária de uma campanha para outra. Nada é aplicado (a conexão com
 * a Meta Ads só lê): a tela pede confirmação e confirmar registra a decisão no achado (ou fica na conversa).
 */
export function proporRedistribuicao(banco: SupabaseClient, p: EmpresaDaLeitura) {
  return createTool({
    id: "propor_redistribuicao",
    title: "Proposta de verba",
    description:
      "Propõe mover verba diária de uma campanha para outra, com o motivo no dado. A pessoa confirma ou recusa na tela; nada muda na Meta Ads. Use os ids de detalhar_midia. Uma proposta por vez, a de menor risco.",
    inputSchema: z.object({
      de: z.string().max(40).describe("Id da campanha que perde verba."),
      para: z.string().max(40).describe("Id da campanha que ganha verba."),
      valorPorDia: z.number().positive().describe("Quanto mover, em reais por dia."),
      motivo: z.string().describe("Por que, com o dado (custo por resultado, ROAS, período). Até 300 caracteres."),
      estimativa: z.string().optional().describe("Efeito estimado, com faixa. A tela já mostra \"Estimativa:\" antes do texto: não repita o rótulo. Até 200 caracteres."),
    }),
    execute: async ({ de, para, valorPorDia, motivo, estimativa }) => {
      if (de === para) return { erro: "A campanha de origem e a de destino são a mesma." }
      const ate = hojeEmBrasilia()
      const desde = new Date(`${ate}T12:00:00Z`)
      desde.setUTCDate(desde.getUTCDate() - 30)
      const campanhas = await entidades(banco, p.empresa, "campanha", desde.toISOString().slice(0, 10), ate)
      const a = campanhas.find((c) => c.id === de)
      const b = campanhas.find((c) => c.id === para)
      if (!a || !b) return { erro: "Campanha não encontrada nos últimos 30 dias: use os ids que detalhar_midia devolveu." }
      const orcamento = (c: Entidade) => (c.orcamento_diario === null ? null : Number(c.orcamento_diario))
      const valor = Math.round(valorPorDia * 100) / 100
      const doDe = orcamento(a)
      if (doDe !== null && valor > doDe) return { erro: `O valor passa do orçamento diário de ${a.nome} (R$ ${doDe}).` }
      const proposta: PropostaDeVerba = {
        de: { id: a.id, nome: a.nome, orcamentoDiario: doDe },
        para: { id: b.id, nome: b.nome, orcamentoDiario: orcamento(b) },
        valorPorDia: valor,
        motivo: motivo.trim().slice(0, 300),
        // A tela já diz "Estimativa:" antes do texto; o modelo, pedido para marcar como estimativa, costuma escrever também.
        estimativa: estimativa?.trim().replace(/^estimativa\s*[:–—-]\s*/i, "").slice(0, 200) || null,
      }
      return { ok: true, resumo: { de: a.nome, para: b.nome, valorPorDia: valor }, proposta, aviso: "A pessoa confirma ou recusa na tela. Não repita a proposta no texto." }
    },
  })
}
