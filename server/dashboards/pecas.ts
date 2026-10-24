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

/**
 * As etapas do funil que a Meta Ads manda nas ações de cada dia (requisitos do William, página 7 · PD-151): page view,
 * ver o conteúdo, carrinho, início do checkout, inclusão de pagamento, compra, lead e conversa, e o custo de cada uma.
 * Leem a soma das ações (`midia_do_dashboard_com_acoes`). Alcance não vem na sincronização: o funil começa nas impressões.
 */
export const METRICAS_DE_ACAO = [
  "pageviews",
  "view_content",
  "carrinhos",
  "checkouts",
  "pagamentos",
  "compras",
  "leads_meta",
  "conversas",
  "cpv",
  "custo_view_content",
  "custo_carrinho",
  "custo_checkout",
  "custo_pagamento",
  "custo_compra",
  "custo_lead",
  "custo_conversa",
] as const
export type MetricaDeAcao = (typeof METRICAS_DE_ACAO)[number]
/** Qualquer métrica da mídia: as das somas e as das ações. */
export type MetricaDaMidia = Metrica | MetricaDeAcao
export const ehMetricaDeAcao = (m: string): m is MetricaDeAcao => (METRICAS_DE_ACAO as readonly string[]).includes(m)

/** Os nomes de cada etapa nas ações da Meta (o "omni_" já soma site, app e loja; vale o maior). */
const ACOES_DA_ETAPA: Record<"pageviews" | "view_content" | "carrinhos" | "checkouts" | "pagamentos" | "compras" | "leads_meta" | "conversas", string[]> = {
  pageviews: ["landing_page_view", "omni_landing_page_view"],
  view_content: ["omni_view_content", "view_content", "offsite_conversion.fb_pixel_view_content"],
  carrinhos: ["omni_add_to_cart", "add_to_cart", "offsite_conversion.fb_pixel_add_to_cart"],
  checkouts: ["omni_initiated_checkout", "initiate_checkout", "offsite_conversion.fb_pixel_initiate_checkout"],
  pagamentos: ["add_payment_info", "omni_add_payment_info", "offsite_conversion.fb_pixel_add_payment_info"],
  compras: ["omni_purchase", "purchase", "offsite_conversion.fb_pixel_purchase"],
  leads_meta: ["lead", "onsite_conversion.lead_grouped", "offsite_conversion.fb_pixel_lead"],
  conversas: ["onsite_conversion.messaging_conversation_started_7d"],
}
const CUSTO_DA_ETAPA: Partial<Record<MetricaDeAcao, keyof typeof ACOES_DA_ETAPA>> = {
  cpv: "pageviews",
  custo_view_content: "view_content",
  custo_carrinho: "carrinhos",
  custo_checkout: "checkouts",
  custo_pagamento: "pagamentos",
  custo_compra: "compras",
  custo_lead: "leads_meta",
  custo_conversa: "conversas",
}

export type Acoes = Record<string, number>

/** A contagem de uma etapa nas ações somadas. */
export const contagemDaEtapa = (etapa: keyof typeof ACOES_DA_ETAPA, a: Acoes | undefined) => Math.max(0, ...ACOES_DA_ETAPA[etapa].map((k) => Number(a?.[k]) || 0))

/** O valor de uma métrica de ação: a contagem da etapa ou o investimento dividido por ela (`null` sem a etapa). */
export function valorDeAcao(m: MetricaDeAcao, s: Somas, a: Acoes | undefined): number | null {
  const etapa = CUSTO_DA_ETAPA[m]
  if (etapa) {
    const n = contagemDaEtapa(etapa, a)
    return n > 0 ? s.investimento / n : null
  }
  return contagemDaEtapa(m as keyof typeof ACOES_DA_ETAPA, a)
}

/** O valor de qualquer métrica da mídia. */
export const valorDaMidia = (m: MetricaDaMidia, s: Somas, a?: Acoes): number | null => (ehMetricaDeAcao(m) ? valorDeAcao(m, s, a) : valorDe(m, s))

export type DefinicaoDeAcao = { id: MetricaDeAcao; rotulo: string; unidade: Unidade; maiorMelhor: boolean; descricao: string }
export const DEF_DE_ACAO: Record<MetricaDeAcao, DefinicaoDeAcao> = {
  pageviews: { id: "pageviews", rotulo: "Page views", unidade: "int", maiorMelhor: true, descricao: "visitas à página de destino" },
  view_content: { id: "view_content", rotulo: "Viram o produto", unidade: "int", maiorMelhor: true, descricao: "visualizações de conteúdo (view content)" },
  carrinhos: { id: "carrinhos", rotulo: "Carrinhos", unidade: "int", maiorMelhor: true, descricao: "adições ao carrinho" },
  checkouts: { id: "checkouts", rotulo: "Checkouts", unidade: "int", maiorMelhor: true, descricao: "inícios de checkout" },
  pagamentos: { id: "pagamentos", rotulo: "Inclusões de pagamento", unidade: "int", maiorMelhor: true, descricao: "dados de pagamento incluídos" },
  compras: { id: "compras", rotulo: "Compras", unidade: "int", maiorMelhor: true, descricao: "compras atribuídas à Meta" },
  leads_meta: { id: "leads_meta", rotulo: "Leads", unidade: "int", maiorMelhor: true, descricao: "cadastros (leads) da Meta" },
  conversas: { id: "conversas", rotulo: "Conversas", unidade: "int", maiorMelhor: true, descricao: "conversas por mensagem iniciadas" },
  cpv: { id: "cpv", rotulo: "CPV", unidade: "brl", maiorMelhor: false, descricao: "custo por page view" },
  custo_view_content: { id: "custo_view_content", rotulo: "Custo por view content", unidade: "brl", maiorMelhor: false, descricao: "investimento dividido pelas visualizações de conteúdo" },
  custo_carrinho: { id: "custo_carrinho", rotulo: "Custo por carrinho", unidade: "brl", maiorMelhor: false, descricao: "investimento dividido pelos carrinhos" },
  custo_checkout: { id: "custo_checkout", rotulo: "Custo por checkout", unidade: "brl", maiorMelhor: false, descricao: "investimento dividido pelos checkouts" },
  custo_pagamento: { id: "custo_pagamento", rotulo: "Custo por inclusão de pagamento", unidade: "brl", maiorMelhor: false, descricao: "investimento dividido pelas inclusões de pagamento" },
  custo_compra: { id: "custo_compra", rotulo: "Custo por compra", unidade: "brl", maiorMelhor: false, descricao: "investimento dividido pelas compras" },
  custo_lead: { id: "custo_lead", rotulo: "CPL", unidade: "brl", maiorMelhor: false, descricao: "investimento dividido pelos leads" },
  custo_conversa: { id: "custo_conversa", rotulo: "Custo por conversa", unidade: "brl", maiorMelhor: false, descricao: "investimento dividido pelas conversas" },
}

/** O tipo da campanha (a tag da taxonomia ou o do objetivo da Meta · PD-151), para o filtro das peças. */
export const TIPOS_DE_CAMPANHA = ["leads", "vendas", "mensagens", "trafego", "engajamento", "reconhecimento", "app", "outro"] as const
export type TipoDeCampanha = (typeof TIPOS_DE_CAMPANHA)[number]
export const ROTULO_DO_TIPO: Record<TipoDeCampanha, string> = {
  leads: "Captação de leads",
  vendas: "Vendas",
  mensagens: "Mensagens",
  trafego: "Tráfego",
  engajamento: "Engajamento",
  reconhecimento: "Reconhecimento",
  app: "App",
  outro: "Outro",
}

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
export const VISUAIS = ["rosca", "ranking", "combinado", "area", "funil", "antes_depois", "dispersao", "cartoes", "avaliacao", "dias_da_semana"] as const
export type Visual = (typeof VISUAIS)[number]
//   dispersao, cartoes, avaliacao  tabela por campanha, conjunto ou anúncio (os públicos do William, páginas 4 e 5): a
//                                  dispersão das duas primeiras métricas, os cartões com a avaliação (acima, na média,
//                                  abaixo, sem avaliação) ou a tabela com a % da verba e a avaliação
//   dias_da_semana                 barras por dia: a média de cada dia da semana (o padrão dos melhores e piores dias)
const VISUAL_DO_TIPO: Record<Visual, TipoDePeca> = {
  rosca: "barras",
  ranking: "barras",
  combinado: "serie",
  area: "serie",
  funil: "numeros",
  antes_depois: "numeros",
  dispersao: "tabela",
  cartoes: "tabela",
  avaliacao: "tabela",
  dias_da_semana: "barras",
}
/** As métricas do funil, na ordem das etapas. */
export const ETAPAS_DO_FUNIL: Metrica[] = ["impressoes", "cliques", "cliques_no_link", "resultados"]
/** O que pode ser etapa de funil (volume que só diminui de uma etapa para a outra). */
const VOLUME_DE_FUNIL = new Set<string>(["impressoes", "cliques", "cliques_no_link", "resultados", "pageviews", "view_content", "carrinhos", "checkouts", "pagamentos", "compras", "leads_meta", "conversas"])

export type Unidade = "brl" | "int" | "x" | "pct" | "dec"
export type DefinicaoDaMetrica = { id: Metrica; rotulo: string; unidade: Unidade; maiorMelhor: boolean; descricao: string }

/** As métricas no vocabulário da empresa (PD-048): Conversões e CPA para quem vende; Leads e CPL para quem capta. */
export function metricas(v: Vocabulario): Record<Metrica, DefinicaoDaMetrica> {
  return metricasDasSomas(v)
}

/** A definição de qualquer métrica da mídia (das somas ou das ações), no vocabulário da empresa. */
export function definicaoDaMidia(m: MetricaDaMidia, v: Vocabulario): { id: MetricaDaMidia; rotulo: string; unidade: Unidade; maiorMelhor: boolean; descricao: string } {
  return ehMetricaDeAcao(m) ? DEF_DE_ACAO[m] : metricasDasSomas(v)[m]
}

function metricasDasSomas(v: Vocabulario): Record<Metrica, DefinicaoDaMetrica> {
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
/** As das somas e as das ações (o funil por etapa vale para todas: a etapa que a conta não tem fica vazia). */
export const metricasDaMidiaDaEmpresa = (v: Vocabulario): MetricaDaMidia[] => [...metricasDaEmpresa(v), ...METRICAS_DE_ACAO]

export const ROTULO_DA_DIMENSAO: Record<Dimensao, string> = { campanha: "Campanha", conjunto: "Conjunto", anuncio: "Anúncio", dia: "Dia" }

/** Peça de fonte nova: todas as métricas são de GA4, Search Console, loja ou CRM (a primeira decide a família). */
export const ehPecaDeFonte = (p: Pick<Peca, "metricas">) => p.metricas.length > 0 && ehMetricaDeFonte(p.metricas[0])

/** Custo ordena do menor ao maior; volume e taxa boa, do maior ao menor (contrato 16.2). */
export const ordemPadrao = (m: string): "asc" | "desc" => (m === "custo" || m === "cpm" || m === "cpc" || m === "cpv" || m.startsWith("custo_") ? "asc" : "desc")

/** O valor da métrica nas somas; `null` quando a conta não fecha (CPA sem resultado, CTR sem impressão). */
export function valorDe(m: Metrica, s: Somas): number | null {
  switch (m) {
    case "investimento":
      return s.investimento
    case "resultados":
      return s.resultado
    case "custo":
      return s.resultado > 0 ? s.investimento / s.resultado : null
    // Venda sem valor de compra (o pixel não manda o valor) não é ROAS zero: é receita que a conta não mede (L-003).
    case "receita":
      return s.resultado > 0 && s.valor === 0 ? null : s.valor
    case "roas":
      return s.investimento > 0 && !(s.resultado > 0 && s.valor === 0) ? s.valor / s.investimento : null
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
  /** Só as campanhas deste tipo (a tag da taxonomia ou o objetivo · PD-151). */
  tipo: z.enum(TIPOS_DE_CAMPANHA).optional(),
})
export type Filtro = z.infer<typeof Filtro>

/**
 * A métrica sua numa peça (PD-213): a fórmula da métrica da empresa (Dados da empresa › Métricas), copiada para o spec
 * na hora de montar, com o filtro dela no filtro da peça. A cópia deixa o link público ler sem a tabela das métricas;
 * mudar a métrica depois não muda o dashboard já salvo (ele mostra a fórmula de quando foi montado).
 */
export const BASES_DA_FORMULA = ["investimento", "resultados", "impressoes", "cliques", "cliques_no_link", "receita"] as const
export const Formula = z.object({
  id: z.uuid(),
  nome: z.string().trim().min(1).max(60),
  a: z.enum(BASES_DA_FORMULA),
  operacao: z.enum(["dividir", "subtrair"]).nullable(),
  b: z.enum(BASES_DA_FORMULA).nullable(),
  unidade: z.enum(["int", "brl", "pct", "x"]),
  maiorMelhor: z.boolean(),
})
export type Formula = z.infer<typeof Formula>

/** A conta da fórmula nas somas; `null` quando ela não fecha (divide por zero). */
export function valorDaFormula(f: Formula, s: Somas): number | null {
  const a = valorDe(f.a, s)
  if (a === null) return null
  if (!f.operacao || !f.b) return a
  const b = valorDe(f.b, s)
  if (b === null) return null
  if (f.operacao === "subtrair") return a - b
  if (b === 0) return null
  return f.unidade === "pct" ? (a / b) * 100 : a / b
}

export const Peca = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  tipo: z.enum(TIPOS),
  titulo: z.string().trim().min(1).max(80),
  largura: z.union([z.literal(4), z.literal(6), z.literal(12)]),
  // Até 4; o funil, até 7 etapas (o do e-commerce).
  metricas: z.array(z.enum([...METRICAS, ...METRICAS_DE_ACAO, ...METRICAS_DE_FONTE])).min(1).max(8),
  dimensao: z.enum([...DIMENSOES, ...DIMENSOES_DE_FONTE]).nullable(),
  ordem: z.enum(["asc", "desc"]).nullable(),
  limite: z.number().int().min(1).max(20).nullable(),
  filtro: Filtro.optional(),
  /** O desenho além do padrão do tipo (opcional: o spec gravado antes segue valendo). */
  visual: z.enum(VISUAIS).optional(),
  /** A métrica sua (PD-213): a peça mostra só ela; `metricas` guarda as bases da fórmula. */
  formula: Formula.optional(),
})
export type Peca = z.infer<typeof Peca>

/**
 * O visual que vale para a peça já higienizada: só no tipo dele, a rosca e o ranking por entidade (não por dia), o
 * combinado com duas métricas e a rosca só em métrica de volume (a participação de uma taxa não soma).
 */
function visualQueVale(p: Pick<Peca, "tipo" | "dimensao" | "metricas" | "visual">): Visual | undefined {
  const x = p.visual
  if (!x || VISUAL_DO_TIPO[x] !== p.tipo) return undefined
  const porEntidade = !!p.dimensao && p.dimensao !== "dia"
  if ((x === "rosca" || x === "ranking" || x === "dispersao" || x === "cartoes" || x === "avaliacao") && !porEntidade) return undefined
  if (x === "dias_da_semana" && p.dimensao !== "dia") return undefined
  if (x === "rosca" && !VOLUME_DE_FUNIL.has(p.metricas[0]) && !["investimento", "receita"].includes(p.metricas[0])) return undefined
  if ((x === "combinado" || x === "dispersao") && p.metricas.length < 2) return undefined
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
  const permitidas = new Set<string>(metricasDaMidiaDaEmpresa(v))
  const ids = new Set<string>()
  const out: Peca[] = []
  for (const p of pecas) {
    if (ehPecaDeFonte(p)) {
      const h = higienizarDeFonte(p, ids)
      if (h) out.push(h)
      continue
    }
    if (p.formula) {
      const h = higienizarFormula(p, p.formula, ids)
      if (h) out.push(h)
      continue
    }
    // O funil: as etapas pedidas, se todas forem volume (até 7, na ordem); senão, as do padrão.
    const pedidas = [...new Set(p.metricas)].filter((m) => permitidas.has(m))
    const funil = p.tipo === "numeros" && p.visual === "funil"
    const ms = funil ? (pedidas.length >= 2 && pedidas.every((m) => VOLUME_DE_FUNIL.has(m)) ? pedidas.slice(0, 7) : ETAPAS_DO_FUNIL) : pedidas.slice(0, p.tipo === "numeros" || p.tipo === "tabela" ? 6 : 4)
    if (!ms.length) continue
    let id = p.id
    for (let n = 2; ids.has(id); n++) id = `${p.id.slice(0, 36)}-${n}`
    ids.add(id)
    const filtro: Filtro = {}
    if (p.filtro?.nomeContem) filtro.nomeContem = p.filtro.nomeContem
    if (p.filtro?.status === "ativas") filtro.status = "ativas"
    if (p.filtro?.tipo) filtro.tipo = p.filtro.tipo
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
      else h = { ...base, tipo: p.tipo, metricas, dimensao, ordem: p.ordem ?? ordemPadrao(metricas[0]), limite: p.limite ?? (p.tipo === "barras" ? 8 : 10) }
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
export type Leitura = { nivel: Dimensao; nome: string | null; ativas: boolean; tipo?: TipoDeCampanha | null }

/**
 * Peça da métrica sua: as bases da fórmula como métricas, o filtro da peça (o da métrica) e o desenho padrão do tipo
 * (os visuais leem as métricas da peça, que aqui são só as bases).
 */
function higienizarFormula(p: Peca, f: Formula, ids: Set<string>): Peca | null {
  let id = p.id
  for (let n = 2; ids.has(id); n++) id = `${p.id.slice(0, 36)}-${n}`
  ids.add(id)
  const metricas: Metrica[] = f.b && f.operacao ? [f.a, f.b] : [f.a]
  const filtro: Filtro = {}
  if (p.filtro?.nomeContem) filtro.nomeContem = p.filtro.nomeContem
  if (p.filtro?.status === "ativas") filtro.status = "ativas"
  if (p.filtro?.tipo) filtro.tipo = p.filtro.tipo
  const base = { id, titulo: p.titulo, largura: p.largura, metricas, formula: f, ...(Object.keys(filtro).length ? { filtro } : {}) }
  if (p.tipo === "numeros") return { ...base, tipo: "numeros", dimensao: null, ordem: null, limite: null }
  if (p.tipo === "serie") return { ...base, tipo: "serie", dimensao: "dia", ordem: null, limite: null }
  const dimensao = p.dimensao && !ehDimensaoDeFonte(p.dimensao) ? p.dimensao : "campanha"
  if (dimensao === "dia") return { ...base, tipo: p.tipo, dimensao, ordem: null, limite: null }
  return { ...base, tipo: p.tipo, dimensao, ordem: p.ordem ?? (f.maiorMelhor ? "desc" : "asc"), limite: p.limite ?? (p.tipo === "barras" ? 8 : 10) }
}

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
  // O tipo só entra quando há: a leitura sem tipo fica igual à de antes (os links e os dashboards já gravados).
  return { nivel, nome: p.filtro?.nomeContem ?? null, ativas: p.filtro?.status === "ativas", ...(p.filtro?.tipo ? { tipo: p.filtro.tipo } : {}) }
}

/** A leitura lê as ações (o funil por etapa) ou filtra pelo tipo: precisa da leitura nova (`midia_do_dashboard_com_acoes`). */
export const leituraNova = (l: Leitura) => !!l.tipo

export const chaveDaLeitura = (l: Leitura) => `${l.nivel}|${l.ativas ? 1 : 0}|${l.nome ?? ""}${l.tipo ? `|${l.tipo}` : ""}`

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
    (leituras as Partial<Leitura>[]).map((l) =>
      chaveDaLeitura({ nivel: l.nivel as Dimensao, nome: typeof l.nome === "string" && l.nome.trim() ? l.nome.trim() : null, ativas: l.ativas === true, tipo: typeof l.tipo === "string" ? (l.tipo as TipoDeCampanha) : null }),
    ),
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
