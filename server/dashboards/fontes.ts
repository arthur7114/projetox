import type { SupabaseClient } from "@supabase/supabase-js"

import { somarDias } from "../fontes/meta.js"
import { diasEntre } from "../rotas/midia.js"
import type { Unidade } from "./pecas.js"

// As métricas das fontes novas nos dashboards (PD-127): GA4 (site), Search Console (busca), loja (Nuvemshop) e CRM
// (HubSpot ou RD Station CRM). O banco soma `fonte_dias` no período (`fonte_somas`) e as fórmulas (taxas, ticket,
// posição média) saem aqui, das somas, como as da mídia saem de `valorDe`. As peças são as mesmas da biblioteca
// (números, série, barras e tabela); a dimensão é a da fonte (canal, consulta, produto, etapa…).

export const METRICAS_DE_FONTE = [
  "site_sessoes",
  "site_sessoes_engajadas",
  "site_taxa_engajamento",
  "site_novos_usuarios",
  "site_conversoes",
  "site_taxa_conversao",
  "site_receita",
  "site_transacoes",
  "busca_cliques",
  "busca_impressoes",
  "busca_ctr",
  "busca_posicao",
  "loja_pedidos",
  "loja_pedidos_pagos",
  "loja_receita",
  "loja_ticket",
  "loja_unidades",
  "loja_clientes_novos",
  "crm_negocios",
  "crm_valor_criado",
  "crm_ganhos",
  "crm_perdidos",
  "crm_valor_ganho",
  "crm_taxa_ganho",
  "crm_contatos_novos",
  "crm_abertos",
  "crm_valor_aberto",
  "google_investimento",
  "google_impressoes",
  "google_cliques",
  "google_ctr",
  "google_conversoes",
  "google_receita",
  "google_cpa",
  "google_roas",
] as const
export type MetricaDeFonte = (typeof METRICAS_DE_FONTE)[number]

export const DIMENSOES_DE_FONTE = ["canal", "campanha_site", "consulta", "pagina", "produto", "etapa", "campanha_google"] as const
export type DimensaoDeFonte = (typeof DIMENSOES_DE_FONTE)[number]

export type Familia = "site" | "busca" | "loja" | "crm" | "anuncios_google"

/** De onde vem cada família (a primeira com dado: o CRM pode ser HubSpot ou RD Station CRM) e as dimensões dela. */
export const FAMILIAS: Record<Familia, { fontes: string[]; dimensoes: Partial<Record<DimensaoDeFonte, string>> }> = {
  site: { fontes: ["ga4"], dimensoes: { canal: "canal", campanha_site: "campanha" } },
  busca: { fontes: ["search_console"], dimensoes: { consulta: "consulta", pagina: "pagina" } },
  loja: { fontes: ["nuvemshop", "shopify"], dimensoes: { produto: "produto" } },
  crm: { fontes: ["hubspot", "rd_station_crm"], dimensoes: { etapa: "etapa" } },
  // Google Ads sem conector ainda (PD-095): só a conta de demonstração tem a conexão (PD-231).
  anuncios_google: { fontes: ["google_ads"], dimensoes: { campanha_google: "campanha" } },
}

export const ROTULO_DA_DIMENSAO_DE_FONTE: Record<DimensaoDeFonte, string> = {
  canal: "Canal",
  campanha_site: "Campanha (UTM)",
  consulta: "Consulta",
  pagina: "Página",
  produto: "Produto",
  etapa: "Etapa",
  campanha_google: "Campanha do Google",
}

type Somas = Record<string, number>
type Def = { rotulo: string; unidade: Unidade; maiorMelhor: boolean; descricao: string; familia: Familia; retrato?: boolean; valor: (s: Somas) => number | null }

const v = (s: Somas, k: string) => s[k] ?? 0
const razao = (a: number, b: number, vezes = 1) => (b > 0 ? (a / b) * vezes : null)

export const DEF_DE_FONTE: Record<MetricaDeFonte, Def> = {
  site_sessoes: { rotulo: "Sessões", unidade: "int", maiorMelhor: true, descricao: "visitas ao site no GA4", familia: "site", valor: (s) => v(s, "sessoes") },
  site_sessoes_engajadas: { rotulo: "Sessões engajadas", unidade: "int", maiorMelhor: true, descricao: "sessões com mais de 10 s, conversão ou 2 páginas", familia: "site", valor: (s) => v(s, "sessoesEngajadas") },
  site_taxa_engajamento: { rotulo: "Taxa de engajamento", unidade: "pct", maiorMelhor: true, descricao: "sessões engajadas divididas pelas sessões", familia: "site", valor: (s) => razao(v(s, "sessoesEngajadas"), v(s, "sessoes"), 100) },
  site_novos_usuarios: { rotulo: "Novos usuários", unidade: "int", maiorMelhor: true, descricao: "pessoas que visitaram o site pela primeira vez", familia: "site", valor: (s) => v(s, "novosUsuarios") },
  site_conversoes: { rotulo: "Conversões no site", unidade: "int", maiorMelhor: true, descricao: "eventos-chave do GA4", familia: "site", valor: (s) => v(s, "conversoes") },
  site_taxa_conversao: { rotulo: "Taxa de conversão do site", unidade: "pct", maiorMelhor: true, descricao: "eventos-chave divididos pelas sessões", familia: "site", valor: (s) => razao(v(s, "conversoes"), v(s, "sessoes"), 100) },
  site_receita: { rotulo: "Receita no site", unidade: "brl", maiorMelhor: true, descricao: "receita total registrada no GA4", familia: "site", valor: (s) => v(s, "receita") },
  site_transacoes: { rotulo: "Transações", unidade: "int", maiorMelhor: true, descricao: "compras registradas no GA4", familia: "site", valor: (s) => v(s, "transacoes") },
  busca_cliques: { rotulo: "Cliques na busca", unidade: "int", maiorMelhor: true, descricao: "cliques vindos da busca do Google", familia: "busca", valor: (s) => v(s, "cliques") },
  busca_impressoes: { rotulo: "Impressões na busca", unidade: "int", maiorMelhor: true, descricao: "vezes que o site apareceu na busca do Google", familia: "busca", valor: (s) => v(s, "impressoes") },
  busca_ctr: { rotulo: "CTR na busca", unidade: "pct", maiorMelhor: true, descricao: "cliques divididos pelas impressões", familia: "busca", valor: (s) => razao(v(s, "cliques"), v(s, "impressoes"), 100) },
  busca_posicao: { rotulo: "Posição média", unidade: "dec", maiorMelhor: false, descricao: "posição média nos resultados, ponderada pelas impressões", familia: "busca", valor: (s) => razao(v(s, "posicaoPonderada"), v(s, "impressoes")) },
  loja_pedidos: { rotulo: "Pedidos", unidade: "int", maiorMelhor: true, descricao: "pedidos criados na loja, sem os cancelados", familia: "loja", valor: (s) => v(s, "pedidos") },
  loja_pedidos_pagos: { rotulo: "Pedidos pagos", unidade: "int", maiorMelhor: true, descricao: "pedidos com pagamento aprovado", familia: "loja", valor: (s) => v(s, "pedidosPagos") },
  loja_receita: { rotulo: "Receita da loja", unidade: "brl", maiorMelhor: true, descricao: "valor dos pedidos pagos", familia: "loja", valor: (s) => v(s, "receita") },
  loja_ticket: { rotulo: "Ticket médio", unidade: "brl", maiorMelhor: true, descricao: "receita dividida pelos pedidos pagos", familia: "loja", valor: (s) => razao(v(s, "receita"), v(s, "pedidosPagos")) },
  loja_unidades: { rotulo: "Unidades vendidas", unidade: "int", maiorMelhor: true, descricao: "itens nos pedidos pagos", familia: "loja", valor: (s) => v(s, "unidades") },
  loja_clientes_novos: { rotulo: "Clientes novos", unidade: "int", maiorMelhor: true, descricao: "clientes cadastrados na loja", familia: "loja", valor: (s) => v(s, "clientesNovos") },
  crm_negocios: { rotulo: "Negócios criados", unidade: "int", maiorMelhor: true, descricao: "negociações abertas no CRM", familia: "crm", valor: (s) => v(s, "negocios") },
  crm_valor_criado: { rotulo: "Valor criado", unidade: "brl", maiorMelhor: true, descricao: "valor das negociações abertas", familia: "crm", valor: (s) => v(s, "valorCriado") },
  crm_ganhos: { rotulo: "Vendas", unidade: "int", maiorMelhor: true, descricao: "negociações ganhas no CRM", familia: "crm", valor: (s) => v(s, "ganhos") },
  crm_perdidos: { rotulo: "Perdidas", unidade: "int", maiorMelhor: false, descricao: "negociações perdidas no CRM", familia: "crm", valor: (s) => v(s, "perdidos") },
  crm_valor_ganho: { rotulo: "Valor vendido", unidade: "brl", maiorMelhor: true, descricao: "valor das negociações ganhas", familia: "crm", valor: (s) => v(s, "valorGanho") },
  crm_taxa_ganho: { rotulo: "Taxa de ganho", unidade: "pct", maiorMelhor: true, descricao: "ganhas divididas pelas fechadas (ganhas e perdidas)", familia: "crm", valor: (s) => razao(v(s, "ganhos"), v(s, "ganhos") + v(s, "perdidos"), 100) },
  crm_contatos_novos: { rotulo: "Contatos novos", unidade: "int", maiorMelhor: true, descricao: "contatos criados no CRM (HubSpot)", familia: "crm", valor: (s) => v(s, "contatosNovos") },
  crm_abertos: { rotulo: "Negócios em andamento", unidade: "int", maiorMelhor: true, descricao: "negociações abertas hoje, por etapa", familia: "crm", retrato: true, valor: (s) => v(s, "abertos") },
  crm_valor_aberto: { rotulo: "Valor em andamento", unidade: "brl", maiorMelhor: true, descricao: "valor das negociações abertas hoje", familia: "crm", retrato: true, valor: (s) => v(s, "valorAberto") },
  google_investimento: { rotulo: "Investimento no Google", unidade: "brl", maiorMelhor: false, descricao: "valor investido no Google Ads", familia: "anuncios_google", valor: (s) => v(s, "investimento") },
  google_impressoes: { rotulo: "Impressões no Google", unidade: "int", maiorMelhor: true, descricao: "vezes que os anúncios do Google apareceram", familia: "anuncios_google", valor: (s) => v(s, "impressoes") },
  google_cliques: { rotulo: "Cliques no Google", unidade: "int", maiorMelhor: true, descricao: "cliques nos anúncios do Google", familia: "anuncios_google", valor: (s) => v(s, "cliques") },
  google_ctr: { rotulo: "CTR no Google", unidade: "pct", maiorMelhor: true, descricao: "cliques divididos pelas impressões no Google Ads", familia: "anuncios_google", valor: (s) => razao(v(s, "cliques"), v(s, "impressoes"), 100) },
  google_conversoes: { rotulo: "Conversões no Google", unidade: "int", maiorMelhor: true, descricao: "conversões que o Google Ads atribui", familia: "anuncios_google", valor: (s) => v(s, "conversoes") },
  google_receita: { rotulo: "Receita no Google", unidade: "brl", maiorMelhor: true, descricao: "valor das conversões que o Google Ads atribui", familia: "anuncios_google", valor: (s) => v(s, "receita") },
  google_cpa: { rotulo: "CPA no Google", unidade: "brl", maiorMelhor: false, descricao: "investimento dividido pelas conversões no Google Ads", familia: "anuncios_google", valor: (s) => razao(v(s, "investimento"), v(s, "conversoes")) },
  google_roas: { rotulo: "ROAS no Google", unidade: "x", maiorMelhor: true, descricao: "receita dividida pelo investimento no Google Ads", familia: "anuncios_google", valor: (s) => razao(v(s, "receita"), v(s, "investimento")) },
}

export const ehMetricaDeFonte = (m: string): m is MetricaDeFonte => m in DEF_DE_FONTE
export const ehDimensaoDeFonte = (d: string | null | undefined): d is DimensaoDeFonte => !!d && (DIMENSOES_DE_FONTE as readonly string[]).includes(d)
export const familiaDa = (m: MetricaDeFonte): Familia => DEF_DE_FONTE[m].familia

/** A chave de soma que ordena cada recorte (a mais importante dele). */
const ORDEM_DO_RECORTE: Record<string, string> = { total: "sessoes", canal: "sessoes", campanha: "sessoes", consulta: "cliques", pagina: "cliques", produto: "receita", etapa: "ordem" }
/** A família que ordena diferente do recorte (as campanhas do Google, pelo investimento). */
const ORDEM_DA_FAMILIA: Partial<Record<Familia, string>> = { anuncios_google: "investimento" }

// ─── Leitura ───────────────────────────────────────────────────────────────────────────────────────────────────

export type LinhaSomada = { chave: string; dia?: string; valores: Somas }
export type LeitorDeFontes = {
  ler(f: Familia, recorte: string, de: string, ate: string, por: "dia" | "chave" | "retrato", limite?: number): Promise<{ linhas: LinhaSomada[]; dia: string | null }>
}

/** Com a sessão da pessoa (o banco confere se ela é da empresa); cada leitura sai uma vez por requisição. */
export function leitorDeFontes(db: SupabaseClient, empresa: string): LeitorDeFontes {
  const cache = new Map<string, Promise<{ linhas: LinhaSomada[]; dia: string | null }>>()
  return {
    ler(f, recorte, de, ate, por, limite = 200) {
      const chave = `${f}|${recorte}|${de}|${ate}|${por}|${limite}`
      let p = cache.get(chave)
      if (!p) {
        p = (async () => {
          const { data, error } = await db.rpc("fonte_somas", {
            p_empresa: empresa,
            p_fontes: FAMILIAS[f].fontes,
            p_recorte: recorte,
            p_de: de,
            p_ate: ate,
            p_por: por,
            p_ordem: ORDEM_DA_FAMILIA[f] ?? ORDEM_DO_RECORTE[recorte] ?? null,
            p_limite: limite,
          })
          if (error) throw error
          const r = data as { linhas?: { chave?: string; dia?: string; valores: Record<string, number | string> }[]; dia?: string | null } | null
          return {
            dia: r?.dia ?? null,
            linhas: (r?.linhas ?? []).map((l) => ({ chave: l.chave ?? "", dia: l.dia, valores: Object.fromEntries(Object.entries(l.valores).map(([k, x]) => [k, Number(x) || 0])) })),
          }
        })()
        cache.set(chave, p)
      }
      return p
    },
  }
}

// ─── Cálculo ───────────────────────────────────────────────────────────────────────────────────────────────────

export type ColunaDeFonte = { metrica: MetricaDeFonte; rotulo: string; unidade: Unidade; maiorMelhor: boolean }
type ValoresDaPeca = Partial<Record<MetricaDeFonte, number | null>>
export type PecaDeFonte = { id: string; tipo: "numeros" | "barras" | "tabela" | "serie"; metricas: string[]; dimensao: string | null; ordem: "asc" | "desc" | null; limite: number | null }
export type DadosDeFonte =
  | { id: string; tipo: "numeros"; colunas: ColunaDeFonte[]; atual: ValoresDaPeca; anterior: ValoresDaPeca | null }
  | { id: string; tipo: "barras" | "tabela"; colunas: ColunaDeFonte[]; linhas: { id: string; nome: string; status: null; atual: ValoresDaPeca; anterior: ValoresDaPeca | null }[]; total: number }
  | { id: string; tipo: "serie"; colunas: ColunaDeFonte[]; pontos: { dia: string; atual: ValoresDaPeca; anterior: ValoresDaPeca | null }[] }

type Janela = { de: string; ate: string }

const r4 = (n: number | null) => (n === null || !Number.isFinite(n) ? null : Math.round(n * 10_000) / 10_000)
const valores = (ms: MetricaDeFonte[], s: Somas): ValoresDaPeca => Object.fromEntries(ms.map((m) => [m, r4(DEF_DE_FONTE[m].valor(s))]))
const somar = (ls: Somas[]): Somas => {
  const out: Somas = {}
  for (const l of ls) for (const [k, x] of Object.entries(l)) out[k] = (out[k] ?? 0) + x
  return out
}

/** As colunas de uma peça de fonte (as métricas válidas dela). */
export const colunasDeFonte = (ms: string[]): ColunaDeFonte[] =>
  ms.filter(ehMetricaDeFonte).map((m) => ({ metrica: m, rotulo: DEF_DE_FONTE[m].rotulo, unidade: DEF_DE_FONTE[m].unidade, maiorMelhor: DEF_DE_FONTE[m].maiorMelhor }))

/** O total de uma família no período: a soma dos dias (ou o retrato, para as métricas de retrato). */
async function totalDe(l: LeitorDeFontes, f: Familia, ms: MetricaDeFonte[], j: Janela): Promise<Somas> {
  const doRetrato = ms.some((m) => DEF_DE_FONTE[m].retrato)
  const doPeriodo = ms.some((m) => !DEF_DE_FONTE[m].retrato)
  const [periodo, retrato] = await Promise.all([
    doPeriodo ? l.ler(f, "total", j.de, j.ate, "dia") : null,
    doRetrato ? l.ler(f, "etapa", j.de, j.ate, "retrato") : null,
  ])
  return somar([...(periodo?.linhas ?? []).map((x) => x.valores), ...(retrato?.linhas ?? []).map((x) => x.valores)])
}

/** O dado de uma peça de fonte, com o período de comparação para o Δ (o retrato compara com o do fim do período anterior). */
export async function calcularPecaDeFonte(p: PecaDeFonte, l: LeitorDeFontes, atual: Janela, anterior: Janela | null): Promise<DadosDeFonte> {
  const ms = p.metricas.filter(ehMetricaDeFonte)
  const colunas = colunasDeFonte(ms)
  const f = familiaDa(ms[0])
  if (p.tipo === "numeros") {
    const [a, b] = await Promise.all([totalDe(l, f, ms, atual), anterior ? totalDe(l, f, ms, anterior) : null])
    return { id: p.id, tipo: "numeros", colunas, atual: valores(ms, a), anterior: b ? valores(ms, b) : null }
  }
  if (p.tipo === "serie" || !ehDimensaoDeFonte(p.dimensao)) {
    const porDia = async (j: Janela) => new Map((await l.ler(f, "total", j.de, j.ate, "dia")).linhas.map((x) => [x.dia ?? "", x.valores]))
    const [a, b] = await Promise.all([porDia(atual), anterior ? porDia(anterior) : null])
    const n = Math.min(diasEntre(atual.de, atual.ate), 400)
    const pontos = Array.from({ length: n }, (_, i) => {
      const dia = somarDias(atual.de, i)
      const antes = anterior ? b?.get(somarDias(anterior.de, i)) : undefined
      return { dia, atual: valores(ms, a.get(dia) ?? {}), anterior: anterior ? valores(ms, antes ?? {}) : null }
    })
    if (p.tipo === "serie") return { id: p.id, tipo: "serie", colunas, pontos }
    return { id: p.id, tipo: p.tipo, colunas, linhas: pontos.map((x) => ({ id: x.dia, nome: x.dia, status: null, atual: x.atual, anterior: x.anterior })), total: pontos.length }
  }

  const recorte = FAMILIAS[f].dimensoes[p.dimensao] ?? "total"
  const retrato = recorte === "etapa"
  const ler = (j: Janela) => l.ler(f, recorte, j.de, j.ate, retrato ? "retrato" : "chave", 200)
  const [a, b] = await Promise.all([ler(atual), anterior ? ler(anterior) : null])
  const antes = new Map((b?.linhas ?? []).map((x) => [x.chave, x.valores]))
  const chave = ms[0]
  let linhas = a.linhas.map((x) => ({ id: x.chave, nome: x.chave || "(sem nome)", status: null, atual: valores(ms, x.valores), anterior: b ? valores(ms, antes.get(x.chave) ?? {}) : null, ordem: x.valores.ordem ?? 0 }))
  if (retrato) {
    // As etapas na ordem do funil, não pelo número.
    linhas.sort((x, y) => x.ordem - y.ordem)
  } else {
    linhas = linhas.filter((x) => p.tipo === "tabela" || x.atual[chave] !== null)
    const ordem = p.ordem ?? (DEF_DE_FONTE[chave].maiorMelhor ? "desc" : "asc")
    linhas.sort((x, y) => {
      const vx = x.atual[chave] ?? null
      const vy = y.atual[chave] ?? null
      if (vx === null || vy === null) return vx === null ? (vy === null ? 0 : 1) : -1
      return ordem === "asc" ? vx - vy : vy - vx
    })
  }
  return { id: p.id, tipo: p.tipo, colunas, linhas: linhas.slice(0, p.limite ?? 10).map((x) => ({ id: x.id, nome: x.nome, status: x.status, atual: x.atual, anterior: x.anterior })), total: linhas.length }
}

/** Os dois números da linha de um predefinido de fonte na central (contrato 16). */
export async function numerosDeFonte(ms: MetricaDeFonte[], l: LeitorDeFontes, atual: Janela, anterior: Janela | null) {
  if (!ms.length) return []
  const f = familiaDa(ms[0])
  const [a, b] = await Promise.all([totalDe(l, f, ms, atual), anterior ? totalDe(l, f, ms, anterior) : null])
  return ms.map((m) => ({ metrica: m, rotulo: DEF_DE_FONTE[m].rotulo, unidade: DEF_DE_FONTE[m].unidade, maiorMelhor: DEF_DE_FONTE[m].maiorMelhor, atual: r4(DEF_DE_FONTE[m].valor(a)), anterior: b ? r4(DEF_DE_FONTE[m].valor(b)) : null }))
}
