import { z } from "zod"

import { nomes, type Somas, type Vocabulario } from "../ia/textos.js"
import { DIMENSOES_DE_FONTE, ehDimensaoDeFonte, ehMetricaDeFonte, FAMILIAS, familiaDa, METRICAS_DE_FONTE, type DimensaoDeFonte, type MetricaDeFonte } from "./fontes.js"

// As peças dos dashboards (PD-070 · PD-091): números, barras, tabela e série, sobre o que a Meta Ads tem. O spec é
// o mesmo para os predefinidos (server/dashboards/predefinidos.ts), os que a IA monta (server/ia/dashboards.ts) e os
// salvos no banco (`dashboards.spec`): a API valida e higieniza aqui antes de gravar ou calcular. Frequência e alcance
// ficam de fora (a Meta Ads não manda alcance na sincronização). As peças das fontes novas (GA4, Search Console, loja e
// CRM · PD-127) usam o mesmo spec, com as métricas e as dimensões de server/dashboards/fontes.ts; a IA que monta
// dashboards segue só com as da mídia, e Google Ads não tem conector (PD-095).

export const METRICAS = ["investimento", "resultados", "custo", "receita", "roas", "ctr", "cpm", "cpc", "impressoes", "cliques", "cliques_no_link"] as const
export type Metrica = (typeof METRICAS)[number]

export const DIMENSOES = ["campanha", "conjunto", "anuncio", "dia"] as const
export type Dimensao = (typeof DIMENSOES)[number]

export const TIPOS = ["numeros", "barras", "tabela", "serie"] as const
export type TipoDePeca = (typeof TIPOS)[number]

/**
 * Como a peça aparece, além do desenho padrão do tipo (PD-145): o cálculo e a leitura são os do tipo, só muda o widget.
 *   rosca, ranking     barras por campanha, conjunto ou anúncio: a participação no total ou a posição com a variação
 *   combinado, area    série por dia: barras da 1ª métrica com a linha da 2ª, ou a área com o período anterior
 *   funil, antes_depois  números: impressões → cliques → cliques no link → resultado, ou cada número antes e depois
 */
export const VISUAIS = ["rosca", "ranking", "combinado", "area", "funil", "antes_depois"] as const
export type Visual = (typeof VISUAIS)[number]
const VISUAL_DO_TIPO: Record<Visual, TipoDePeca> = { rosca: "barras", ranking: "barras", combinado: "serie", area: "serie", funil: "numeros", antes_depois: "numeros" }
/** As métricas do funil, na ordem das etapas. */
export const ETAPAS_DO_FUNIL: Metrica[] = ["impressoes", "cliques", "cliques_no_link", "resultados"]

export type Unidade = "brl" | "int" | "x" | "pct" | "dec"
export type DefinicaoDaMetrica = { id: Metrica; rotulo: string; unidade: Unidade; maiorMelhor: boolean; descricao: string }

/** As métricas no vocabulário da empresa (PD-048): Conversões e CPA para quem vende; Leads e CPL para quem capta. */
export function metricas(v: Vocabulario): Record<Metrica, DefinicaoDaMetrica> {
  const venda = v === "venda"
  const { Resultado: resultado, Custo: custo } = nomes(v)
  return {
    investimento: { id: "investimento", rotulo: "Investimento", unidade: "brl", maiorMelhor: false, descricao: "valor gasto na mídia" },
    resultados: { id: "resultados", rotulo: resultado, unidade: "int", maiorMelhor: true, descricao: venda ? "compras atribuídas à Meta" : v === "conversa" ? "conversas por mensagem iniciadas pelos anúncios" : "cadastros (leads) da Meta" },
    custo: { id: "custo", rotulo: custo, unidade: "brl", maiorMelhor: false, descricao: `investimento dividido por ${resultado.toLowerCase()}` },
    receita: { id: "receita", rotulo: "Receita atribuída", unidade: "brl", maiorMelhor: true, descricao: "valor das compras atribuídas à Meta" },
    roas: { id: "roas", rotulo: "ROAS", unidade: "x", maiorMelhor: true, descricao: "receita atribuída dividida pelo investimento" },
    ctr: { id: "ctr", rotulo: "CTR", unidade: "pct", maiorMelhor: true, descricao: "cliques divididos por impressões" },
    cpm: { id: "cpm", rotulo: "CPM", unidade: "brl", maiorMelhor: false, descricao: "custo por mil impressões" },
    cpc: { id: "cpc", rotulo: "CPC", unidade: "brl", maiorMelhor: false, descricao: "custo por clique" },
    impressoes: { id: "impressoes", rotulo: "Impressões", unidade: "int", maiorMelhor: true, descricao: "vezes que os anúncios apareceram" },
    cliques: { id: "cliques", rotulo: "Cliques", unidade: "int", maiorMelhor: true, descricao: "todos os cliques nos anúncios" },
    cliques_no_link: { id: "cliques_no_link", rotulo: "Cliques no link", unidade: "int", maiorMelhor: true, descricao: "cliques que levaram ao site ou ao destino" },
  }
}

/** Receita e ROAS só existem para quem vende (sem valor de compra não há ROAS). */
export const metricasDaEmpresa = (v: Vocabulario): Metrica[] => METRICAS.filter((m) => v === "venda" || (m !== "receita" && m !== "roas"))

export const ROTULO_DA_DIMENSAO: Record<Dimensao, string> = { campanha: "Campanha", conjunto: "Conjunto", anuncio: "Anúncio", dia: "Dia" }

/** Peça de fonte nova: todas as métricas são de GA4, Search Console, loja ou CRM (a primeira decide a família). */
export const ehPecaDeFonte = (p: Pick<Peca, "metricas">) => p.metricas.length > 0 && ehMetricaDeFonte(p.metricas[0])

/** Custo ordena do menor ao maior; volume e taxa boa, do maior ao menor (contrato 16.2). */
export const ordemPadrao = (m: Metrica): "asc" | "desc" => (m === "custo" || m === "cpm" || m === "cpc" ? "asc" : "desc")

/** O valor da métrica nas somas; `null` quando a conta não fecha (CPA sem resultado, CTR sem impressão). */
export function valorDe(m: Metrica, s: Somas): number | null {
  switch (m) {
    case "investimento":
      return s.investimento
    case "resultados":
      return s.resultado
    case "custo":
      return s.resultado > 0 ? s.investimento / s.resultado : null
    case "receita":
      return s.valor
    case "roas":
      return s.investimento > 0 ? s.valor / s.investimento : null
    case "ctr":
      return s.impressoes > 0 ? (s.cliques / s.impressoes) * 100 : null
    case "cpm":
      return s.impressoes > 0 ? (s.investimento / s.impressoes) * 1000 : null
    case "cpc":
      return s.cliques > 0 ? s.investimento / s.cliques : null
    case "impressoes":
      return s.impressoes
    case "cliques":
      return s.cliques
    case "cliques_no_link":
      return s.cliquesNoLink
  }
}

// ─── Spec ──────────────────────────────────────────────────────────────────────────────────────────────────────

export const Filtro = z.object({
  /** Só as linhas cujo nome contém o texto (sem diferenciar maiúscula e acento). Em números e série, o nome da campanha. */
  nomeContem: z.string().trim().min(1).max(60).optional(),
  /** "ativas": só o que está ativo agora na Meta Ads. */
  status: z.enum(["ativas", "todas"]).optional(),
})
export type Filtro = z.infer<typeof Filtro>

export const Peca = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  tipo: z.enum(TIPOS),
  titulo: z.string().trim().min(1).max(80),
  largura: z.union([z.literal(4), z.literal(6), z.literal(12)]),
  metricas: z.array(z.enum([...METRICAS, ...METRICAS_DE_FONTE])).min(1).max(4),
  dimensao: z.enum([...DIMENSOES, ...DIMENSOES_DE_FONTE]).nullable(),
  ordem: z.enum(["asc", "desc"]).nullable(),
  limite: z.number().int().min(1).max(20).nullable(),
  filtro: Filtro.optional(),
  /** O desenho além do padrão do tipo (opcional: o spec gravado antes segue valendo). */
  visual: z.enum(VISUAIS).optional(),
})
export type Peca = z.infer<typeof Peca>

/**
 * O visual que vale para a peça já higienizada: só no tipo dele, a rosca e o ranking por entidade (não por dia), o
 * combinado com duas métricas e a rosca só em métrica de volume (a participação de uma taxa não soma).
 */
function visualQueVale(p: Pick<Peca, "tipo" | "dimensao" | "metricas" | "visual">): Visual | undefined {
  const x = p.visual
  if (!x || VISUAL_DO_TIPO[x] !== p.tipo) return undefined
  if ((x === "rosca" || x === "ranking") && (!p.dimensao || p.dimensao === "dia")) return undefined
  if (x === "rosca" && !["investimento", "resultados", "receita", "impressoes", "cliques", "cliques_no_link"].includes(p.metricas[0])) return undefined
  if (x === "combinado" && p.metricas.length < 2) return undefined
  return x
}

export const Pecas = z.array(Peca).min(1).max(8)

/** O que o banco guarda em `dashboards.spec`. */
export type Spec = { versao: 1; pecas: Peca[] }

/**
 * Deixa as peças coerentes com o tipo e com a empresa: tira receita e ROAS de quem não vende, uma métrica nas barras,
 * até duas na série (por dia), a dimensão e a ordem padrão onde faltam, ids únicos. Peça sem métrica sai.
 */
export function higienizar(pecas: Peca[], v: Vocabulario): Peca[] {
  const permitidas = new Set<string>(metricasDaEmpresa(v))
  const ids = new Set<string>()
  const out: Peca[] = []
  for (const p of pecas) {
    if (ehPecaDeFonte(p)) {
      const h = higienizarDeFonte(p, ids)
      if (h) out.push(h)
      continue
    }
    // O funil tem as etapas fixas, na ordem (as métricas pedidas não valem nele).
    const ms = p.tipo === "numeros" && p.visual === "funil" ? ETAPAS_DO_FUNIL : [...new Set(p.metricas)].filter((m) => permitidas.has(m))
    if (!ms.length) continue
    let id = p.id
    for (let n = 2; ids.has(id); n++) id = `${p.id.slice(0, 36)}-${n}`
    ids.add(id)
    const filtro: Filtro = {}
    if (p.filtro?.nomeContem) filtro.nomeContem = p.filtro.nomeContem
    if (p.filtro?.status === "ativas") filtro.status = "ativas"
    const base = { id, titulo: p.titulo, largura: p.largura, ...(Object.keys(filtro).length ? { filtro } : {}) }
    let h: Peca
    if (p.tipo === "numeros") {
      h = { ...base, tipo: "numeros", metricas: ms, dimensao: null, ordem: null, limite: null }
    } else if (p.tipo === "serie") {
      h = { ...base, tipo: "serie", metricas: ms.slice(0, 2), dimensao: "dia", ordem: null, limite: null }
    } else {
      const metricas = p.tipo === "barras" ? ms.slice(0, 1) : ms
      const dimensao = p.dimensao && !ehDimensaoDeFonte(p.dimensao) ? p.dimensao : "campanha"
      // Por dia, na ordem do calendário e o período inteiro.
      if (dimensao === "dia") h = { ...base, tipo: p.tipo, metricas, dimensao, ordem: null, limite: null }
      else h = { ...base, tipo: p.tipo, metricas, dimensao, ordem: p.ordem ?? ordemPadrao(metricas[0] as Metrica), limite: p.limite ?? (p.tipo === "barras" ? 8 : 10) }
    }
    const visual = visualQueVale({ ...h, visual: p.visual })
    out.push(visual ? { ...h, visual } : h)
  }
  return out.slice(0, 8)
}

/**
 * O que uma peça lê da mídia (PD-091): números e série leem por dia, com o filtro sobre a campanha; barras e tabela, no
 * nível delas (dia, campanha, conjunto ou anúncio), com o filtro sobre a própria linha. O banco aplica o filtro
 * (`interno.midia_do_dashboard`) e o link só abre as leituras das peças do dashboard (`dashboard_publico_midia`).
 */
export type Leitura = { nivel: Dimensao; nome: string | null; ativas: boolean }

/** Peça de fonte: as métricas da mesma família, a dimensão da família (ou por dia), sem filtro de nome nem de status. */
function higienizarDeFonte(p: Peca, ids: Set<string>): Peca | null {
  const ms = [...new Set(p.metricas)].filter(ehMetricaDeFonte) as MetricaDeFonte[]
  if (!ms.length) return null
  const familia = familiaDa(ms[0])
  const mesmas = ms.filter((m) => familiaDa(m) === familia)
  let id = p.id
  for (let n = 2; ids.has(id); n++) id = `${p.id.slice(0, 36)}-${n}`
  ids.add(id)
  const base = { id, titulo: p.titulo, largura: p.largura }
  // Nas fontes novas, só os visuais que não dependem de uma métrica da mídia (o funil é o da Meta Ads).
  const comVisual = (h: Peca): Peca => {
    const visual = p.visual === "funil" ? undefined : visualQueVale({ ...h, visual: p.visual })
    return visual ? { ...h, visual } : h
  }
  if (p.tipo === "numeros") return comVisual({ ...base, tipo: "numeros", metricas: mesmas, dimensao: null, ordem: null, limite: null })
  if (p.tipo === "serie") return comVisual({ ...base, tipo: "serie", metricas: mesmas.slice(0, 2), dimensao: "dia", ordem: null, limite: null })
  const daFamilia = Object.keys(FAMILIAS[familia].dimensoes) as DimensaoDeFonte[]
  const dimensao = p.dimensao === "dia" ? "dia" : ehDimensaoDeFonte(p.dimensao) && daFamilia.includes(p.dimensao) ? p.dimensao : daFamilia[0]
  const metricas = p.tipo === "barras" ? mesmas.slice(0, 1) : mesmas
  if (dimensao === "dia") return { ...base, tipo: p.tipo, metricas, dimensao, ordem: null, limite: null }
  return comVisual({ ...base, tipo: p.tipo, metricas, dimensao, ordem: p.ordem, limite: p.limite ?? (p.tipo === "barras" ? 8 : 10) })
}

export function leituraDa(p: Peca): Leitura {
  const nivel: Dimensao = p.tipo === "numeros" || p.tipo === "serie" || ehDimensaoDeFonte(p.dimensao) ? "dia" : (p.dimensao ?? "campanha")
  return { nivel, nome: p.filtro?.nomeContem ?? null, ativas: p.filtro?.status === "ativas" }
}

export const chaveDaLeitura = (l: Leitura) => `${l.nivel}|${l.ativas ? 1 : 0}|${l.nome ?? ""}`

/** As leituras distintas das peças: o que o banco grava no dashboard (ou no link do predefinido). */
export function leiturasDe(pecas: Peca[]): Leitura[] {
  const porChave = new Map<string, Leitura>()
  for (const p of pecas) {
    const l = leituraDa(p)
    porChave.set(chaveDaLeitura(l), l)
  }
  return [...porChave.values()]
}

/**
 * As peças que o link pode mostrar: as que fazem uma das leituras dele. No personalizado são todas (o dashboard grava as
 * leituras junto com as peças); no predefinido, sai a peça de leitura nova que entrou no código depois do link.
 */
export function pecasDoLink(pecas: Peca[], leituras: unknown): Peca[] {
  if (!Array.isArray(leituras)) return []
  const permitidas = new Set(
    (leituras as Partial<Leitura>[]).map((l) => chaveDaLeitura({ nivel: l.nivel as Dimensao, nome: typeof l.nome === "string" && l.nome.trim() ? l.nome.trim() : null, ativas: l.ativas === true })),
  )
  return pecas.filter((p) => permitidas.has(chaveDaLeitura(leituraDa(p))))
}

/** Lê um spec gravado (banco ou link): só as peças válidas, higienizadas. */
export function lerSpec(spec: unknown, v: Vocabulario): Peca[] {
  const pecas = (spec as { pecas?: unknown } | null)?.pecas
  if (!Array.isArray(pecas)) return []
  const validas = pecas.map((p) => Peca.safeParse(p)).filter((r) => r.success).map((r) => r.data)
  return higienizar(validas, v)
}
