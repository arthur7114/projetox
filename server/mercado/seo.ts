import { VALIDADE, type Mercado, type Quem } from "./consulta.js"

// As telas do Ubersuggest (PD-113), cada uma lida da DataForSEO e devolvida pronta para a tela, em português e com o
// CPC em real. Brasil e português sempre (location 2076, language "pt"). Os nomes seguem o Ubersuggest: tráfego,
// palavras-chave (tráfego), páginas mais visitadas, sites semelhantes, visão geral e ideias de palavras-chave, ideias
// de conteúdo, backlinks e oportunidades de backlink. Os endpoints e os campos estão em
// docs/reunioes/2026-10-19/pesquisas/ubersuggest.md e na doc da DataForSEO.

const LOCAL = { location_code: 2076, language_code: "pt" } as const

type Obj = Record<string, unknown>
const obj = (x: unknown): Obj => (x && typeof x === "object" ? (x as Obj) : {})
const lista = (x: unknown): Obj[] => (Array.isArray(x) ? (x as Obj[]) : [])
const num = (x: unknown): number | null => {
  const v = typeof x === "string" ? Number(x) : x
  return typeof v === "number" && Number.isFinite(v) ? v : null
}
const texto = (x: unknown): string | null => (typeof x === "string" && x.trim() ? x.trim() : null)
const inteiro = (x: unknown) => {
  const v = num(x)
  return v === null ? null : Math.round(v)
}

/** "https://www.Exemplo.com.br/x" → "exemplo.com.br". */
export function dominioLimpo(entrada: string): string | null {
  const v = entrada
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#:]/)[0]
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(v) && v.length <= 253 ? v : null
}

// ─── Peças comuns ───────────────────────────────────────────────────────────────────────────────────────────

export type Intencao = "informacional" | "navegacional" | "comercial" | "transacional"
const INTENCAO: Record<string, Intencao> = { informational: "informacional", navigational: "navegacional", commercial: "comercial", transactional: "transacional" }

export type Posicoes = { p1_3: number; p4_10: number; p11_50: number; p51_100: number }

/** As faixas do Ubersuggest (1–3 · 4–10 · 11–50 · 51–100) a partir do bloco de métricas da DataForSEO. */
function faixas(m: Obj): Posicoes {
  const v = (k: string) => num(m[k]) ?? 0
  return {
    p1_3: v("pos_1") + v("pos_2_3"),
    p4_10: v("pos_4_10"),
    p11_50: v("pos_11_20") + v("pos_21_30") + v("pos_31_40") + v("pos_41_50"),
    p51_100: v("pos_51_60") + v("pos_61_70") + v("pos_71_80") + v("pos_81_90") + v("pos_91_100"),
  }
}

/** CTR orgânico médio por posição (curva pública do mercado, 2025): visitas estimadas = volume × CTR. */
const CTR = [0.28, 0.15, 0.1, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018]
export const visitasEstimadas = (volume: number | null, posicao: number | null) =>
  volume && posicao && posicao >= 1 ? Math.round(volume * (CTR[posicao - 1] ?? (posicao <= 20 ? 0.01 : 0.002))) : 0

export type Palavra = {
  palavra: string
  volume: number | null
  /** CPC em real (PTAX do dia); nulo sem câmbio. */
  cpc: number | null
  cpcUsd: number | null
  /** Dificuldade paga (0–100, pela concorrência no Google Ads) e de SEO (0–100). */
  dificuldadePaga: number | null
  dificuldade: number | null
  intencao: Intencao[]
  /** Buscas dos últimos 12 meses, do mais antigo ao mais novo. */
  tendencia: { mes: string; volume: number }[]
}

function palavraDe(dado: Obj, cambio: number | null): Palavra {
  const info = obj(dado.keyword_info)
  const props = obj(dado.keyword_properties)
  const int = obj(dado.search_intent_info)
  const cpcUsd = num(info.cpc)
  const intencao = [texto(int.main_intent), ...lista(int.foreign_intent).map((x) => texto(x))]
    .map((x) => (x ? INTENCAO[x] : undefined))
    .filter((x, i, a): x is Intencao => Boolean(x) && a.indexOf(x) === i)
  const mensal = lista(info.monthly_searches)
    .map((m) => ({ mes: `${m.year}-${String(m.month).padStart(2, "0")}`, volume: num(m.search_volume) ?? 0 }))
    .sort((a, b) => a.mes.localeCompare(b.mes))
    .slice(-12)
  const comp = num(info.competition)
  return {
    palavra: texto(dado.keyword) ?? "",
    volume: inteiro(info.search_volume),
    cpc: cpcUsd !== null && cambio ? Math.round(cpcUsd * cambio * 100) / 100 : null,
    cpcUsd,
    dificuldadePaga: comp === null ? null : Math.round(comp * 100),
    dificuldade: inteiro(props.keyword_difficulty),
    intencao,
    tendencia: mensal,
  }
}

// ─── Tráfego (visão geral do domínio) ───────────────────────────────────────────────────────────────────────

export type VisaoDoDominio = {
  dominio: string
  trafegoOrganico: number
  trafegoPago: number
  palavrasOrganicas: number
  palavrasPagas: number
  palavrasNovas: number
  /** Autoridade do domínio, 0–100 (rank dos backlinks na escala de 100). */
  autoridade: number | null
  backlinks: number | null
  backlinksNovos: number | null
  dominiosReferentes: number | null
  /** Quanto o tráfego orgânico custaria em anúncio, por mês (R$; nulo sem câmbio). */
  valorDoTrafego: number | null
  posicoes: Posicoes
  historico: { mes: string; organico: number; pago: number; palavras: number; posicoes: Posicoes }[]
  historicoBacklinks: { mes: string; backlinks: number; autoridade: number | null; dominios: number }[]
  principaisPaginas: { url: string; visitas: number; palavras: number }[]
  principaisPalavras: { palavra: string; url: string | null; volume: number | null; posicao: number | null; visitas: number }[]
}

const mesesAtras = (n: number) => {
  const d = new Date()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() - n)
  return d.toISOString().slice(0, 10)
}

export async function visaoDoDominio(m: Mercado, quem: Quem, dominio: string): Promise<VisaoDoDominio> {
  const v = VALIDADE.posicoes
  const [rank, hist, resumo, histLinks, paginas, palavras, cambio] = await Promise.all([
    m.seo("dataforseo_labs/google/domain_rank_overview/live", { target: dominio, ...LOCAL }, v, quem),
    m.seo("dataforseo_labs/google/historical_rank_overview/live", { target: dominio, ...LOCAL, date_from: mesesAtras(12) }, v, quem),
    m.seo("backlinks/summary/live", { target: dominio, include_subdomains: true, backlinks_status_type: "live", rank_scale: "one_hundred" }, v, quem),
    m.seo("backlinks/history/live", { target: dominio, date_from: mesesAtras(12), rank_scale: "one_hundred" }, v, quem),
    m.seo("dataforseo_labs/google/relevant_pages/live", { target: dominio, ...LOCAL, limit: 5, order_by: ["metrics.organic.etv,desc"] }, v, quem),
    m.seo("dataforseo_labs/google/ranked_keywords/live", { target: dominio, ...LOCAL, limit: 5, item_types: ["organic"], order_by: ["ranked_serp_element.serp_item.etv,desc"] }, v, quem),
    m.cambio(),
  ])
  const item = obj(lista(obj(rank[0]).items)[0])
  const org = obj(obj(item.metrics).organic)
  const pago = obj(obj(item.metrics).paid)
  const s = obj(resumo[0])
  const historicoBacklinks = lista(obj(histLinks[0]).items).map((i) => ({
    mes: String(i.date ?? "").slice(0, 7),
    backlinks: num(i.backlinks) ?? 0,
    autoridade: inteiro(i.rank),
    dominios: num(i.referring_domains) ?? 0,
    novos: num(i.new_backlinks) ?? 0,
  }))
  const valorUsd = num(org.estimated_paid_traffic_cost)
  return {
    dominio,
    trafegoOrganico: Math.round(num(org.etv) ?? 0),
    trafegoPago: Math.round(num(pago.etv) ?? 0),
    palavrasOrganicas: num(org.count) ?? 0,
    palavrasPagas: num(pago.count) ?? 0,
    palavrasNovas: num(org.is_new) ?? 0,
    autoridade: inteiro(s.rank),
    backlinks: num(s.backlinks),
    backlinksNovos: historicoBacklinks.at(-1)?.novos ?? null,
    dominiosReferentes: num(s.referring_domains),
    valorDoTrafego: valorUsd !== null && cambio ? Math.round(valorUsd * cambio) : null,
    posicoes: faixas(org),
    historico: lista(obj(hist[0]).items)
      .map((i) => {
        const o = obj(obj(i.metrics).organic)
        return {
          mes: `${i.year}-${String(i.month).padStart(2, "0")}`,
          organico: Math.round(num(o.etv) ?? 0),
          pago: Math.round(num(obj(obj(i.metrics).paid).etv) ?? 0),
          palavras: num(o.count) ?? 0,
          posicoes: faixas(o),
        }
      })
      .sort((a, b) => a.mes.localeCompare(b.mes)),
    historicoBacklinks: historicoBacklinks.map(({ mes, backlinks, autoridade, dominios }) => ({ mes, backlinks, autoridade, dominios })).sort((a, b) => a.mes.localeCompare(b.mes)),
    principaisPaginas: lista(obj(paginas[0]).items).map((p) => {
      const o = obj(obj(p.metrics).organic)
      return { url: String(p.page_address ?? ""), visitas: Math.round(num(o.etv) ?? 0), palavras: num(o.count) ?? 0 }
    }),
    principaisPalavras: lista(obj(palavras[0]).items).map((k) => {
      const kd = obj(k.keyword_data)
      const serp = obj(obj(k.ranked_serp_element).serp_item)
      return {
        palavra: String(kd.keyword ?? ""),
        url: texto(serp.url),
        volume: inteiro(obj(kd.keyword_info).search_volume),
        posicao: inteiro(serp.rank_group),
        visitas: Math.round(num(serp.etv) ?? 0),
      }
    }),
  }
}

// ─── Palavras-chave (tráfego) ───────────────────────────────────────────────────────────────────────────────

export type PalavraDoDominio = Palavra & { url: string | null; posicao: number | null; posicaoAnterior: number | null; nova: boolean; visitas: number }

/** As palavras pelas quais um domínio (ou uma página) aparece, das que mais trazem visita. Até 300. */
export async function palavrasDoDominio(m: Mercado, quem: Quem, alvo: string, limite = 100): Promise<{ total: number; palavras: PalavraDoDominio[] }> {
  const [r, cambio] = await Promise.all([
    m.seo(
      "dataforseo_labs/google/ranked_keywords/live",
      { target: alvo, ...LOCAL, limit: Math.min(Math.max(limite, 1), 300), item_types: ["organic"], order_by: ["ranked_serp_element.serp_item.etv,desc"] },
      VALIDADE.posicoes,
      quem,
    ),
    m.cambio(),
  ])
  const res = obj(r[0])
  return {
    total: num(res.total_count) ?? 0,
    palavras: lista(res.items).map((k) => {
      const kd = obj(k.keyword_data)
      const serp = obj(obj(k.ranked_serp_element).serp_item)
      const muda = obj(serp.rank_changes)
      return {
        ...palavraDe(kd, cambio),
        url: texto(serp.url),
        posicao: inteiro(serp.rank_group),
        posicaoAnterior: inteiro(muda.previous_rank_absolute),
        nova: muda.is_new === true,
        visitas: Math.round(num(serp.etv) ?? 0),
      }
    }),
  }
}

// ─── Páginas mais visitadas ─────────────────────────────────────────────────────────────────────────────────

export type PaginaDoDominio = { url: string; visitas: number; palavras: number; backlinks: number | null; posicoes: Posicoes }

export async function paginasDoDominio(m: Mercado, quem: Quem, dominio: string): Promise<PaginaDoDominio[]> {
  const r = await m.seo("dataforseo_labs/google/relevant_pages/live", { target: dominio, ...LOCAL, limit: 50, order_by: ["metrics.organic.etv,desc"] }, VALIDADE.posicoes, quem)
  const paginas = lista(obj(r[0]).items).map((p) => {
    const o = obj(obj(p.metrics).organic)
    return { url: String(p.page_address ?? ""), visitas: Math.round(num(o.etv) ?? 0), palavras: num(o.count) ?? 0, posicoes: faixas(o) }
  })
  if (!paginas.length) return []
  // Os backlinks de cada página, numa chamada só (até 1.000 endereços).
  const links = await m
    .seo("backlinks/bulk_backlinks/live", { targets: paginas.map((p) => p.url) }, VALIDADE.posicoes, quem)
    .catch(() => [] as Obj[])
  const porUrl = new Map(lista(obj(links[0]).items).map((i) => [String(i.target ?? ""), num(i.backlinks)]))
  return paginas.map((p) => ({ ...p, backlinks: porUrl.get(p.url) ?? null }))
}

// ─── Sites semelhantes (e os concorrentes sugeridos da etapa 2) ─────────────────────────────────────────────

export type SiteSemelhante = { dominio: string; palavrasEmComum: number; trafego: number; palavras: number; posicaoMedia: number | null }

export async function sitesSemelhantes(m: Mercado, quem: Quem, dominio: string, limite = 20): Promise<SiteSemelhante[]> {
  const r = await m.seo(
    "dataforseo_labs/google/competitors_domain/live",
    { target: dominio, ...LOCAL, exclude_top_domains: true, limit: Math.min(limite + 1, 50), item_types: ["organic"] },
    VALIDADE.posicoes,
    quem,
  )
  return lista(obj(r[0]).items)
    .map((c) => {
      const cheio = obj(obj(c.full_domain_metrics).organic)
      return {
        dominio: String(c.domain ?? ""),
        palavrasEmComum: num(c.intersections) ?? 0,
        trafego: Math.round(num(cheio.etv) ?? 0),
        palavras: num(cheio.count) ?? 0,
        posicaoMedia: num(c.avg_position) === null ? null : Math.round(num(c.avg_position)! * 10) / 10,
      }
    })
    .filter((c) => c.dominio && c.dominio !== dominio)
    .slice(0, limite)
}

// ─── Visão geral da palavra-chave ───────────────────────────────────────────────────────────────────────────

export type ResultadoDaBusca = { posicao: number; url: string; dominio: string; titulo: string | null; visitas: number; autoridade: number | null }
export type VisaoDaPalavra = Palavra & { serp: ResultadoDaBusca[]; ideias: Palavra[] }

export async function visaoDaPalavra(m: Mercado, quem: Quem, termo: string): Promise<VisaoDaPalavra | null> {
  const [visao, serp, ideias, cambio] = await Promise.all([
    m.seo("dataforseo_labs/google/keyword_overview/live", { keywords: [termo], ...LOCAL }, VALIDADE.palavra, quem),
    m.seo("serp/google/organic/live/advanced", { keyword: termo, ...LOCAL, device: "desktop", depth: 10, se_domain: "google.com.br" }, VALIDADE.posicoes, quem),
    m.seo("dataforseo_labs/google/keyword_suggestions/live", { keyword: termo, ...LOCAL, limit: 10, order_by: ["keyword_info.search_volume,desc"] }, VALIDADE.palavra, quem),
    m.cambio(),
  ])
  const item = lista(obj(visao[0]).items)[0]
  if (!item) return null
  const base = palavraDe(item, cambio)
  const organicos = lista(obj(serp[0]).items).filter((i) => i.type === "organic").slice(0, 10)
  const ranks = organicos.length
    ? await m.seo("backlinks/bulk_ranks/live", { targets: [...new Set(organicos.map((i) => String(i.domain ?? "")))], rank_scale: "one_hundred" }, VALIDADE.posicoes, quem).catch(() => [] as Obj[])
    : []
  const rankPorDominio = new Map(lista(obj(ranks[0]).items).map((i) => [String(i.target ?? ""), inteiro(i.rank)]))
  return {
    ...base,
    serp: organicos.map((i) => {
      const posicao = inteiro(i.rank_group) ?? 0
      const dominio = String(i.domain ?? "")
      return { posicao, url: String(i.url ?? ""), dominio, titulo: texto(i.title), visitas: visitasEstimadas(base.volume, posicao), autoridade: rankPorDominio.get(dominio) ?? null }
    }),
    ideias: lista(obj(ideias.find((x) => Array.isArray(obj(x).items)) ?? ideias[0]).items).map((k) => palavraDe(k, cambio)),
  }
}

// ─── Ideias de palavras-chave ───────────────────────────────────────────────────────────────────────────────

export type TipoDeIdeia = "sugestoes" | "relacionadas" | "perguntas" | "preposicoes" | "comparacoes"

// As abas do Ubersuggest em português (a pesquisa de 20/10): perguntas, preposições e comparações filtram as sugestões.
const FILTRO: Partial<Record<TipoDeIdeia, string>> = {
  perguntas: "(^|\\s)(como|o que|oque|qual|quais|quando|onde|por que|porque|quanto|quantos|quem|vale a pena)(\\s|$)",
  preposicoes: "(^|\\s)(para|pra|com|sem|perto de|de|em|no|na)(\\s|$)",
  comparacoes: "(^|\\s)(vs|versus|ou|x|melhor que|comparação|comparacao)(\\s|$)",
}

export async function ideiasDePalavras(m: Mercado, quem: Quem, termo: string, tipo: TipoDeIdeia): Promise<Palavra[]> {
  const cambio = m.cambio()
  if (tipo === "relacionadas") {
    const r = await m.seo(
      "dataforseo_labs/google/related_keywords/live",
      { keyword: termo, ...LOCAL, depth: 2, limit: 200, order_by: ["keyword_data.keyword_info.search_volume,desc"] },
      VALIDADE.palavra,
      quem,
    )
    const c = await cambio
    return lista(obj(r[0]).items).map((i) => palavraDe(obj(i.keyword_data), c)).filter((p) => p.palavra && p.palavra !== termo)
  }
  const filtro = FILTRO[tipo]
  const r = await m.seo(
    "dataforseo_labs/google/keyword_suggestions/live",
    { keyword: termo, ...LOCAL, limit: 200, order_by: ["keyword_info.search_volume,desc"], ...(filtro ? { filters: [["keyword", "regex", filtro]] } : {}) },
    VALIDADE.palavra,
    quem,
  )
  const c = await cambio
  // O resultado pode vir em dois objetos (a semente e a lista): vale o que tem `items`.
  const res = obj(r.find((x) => Array.isArray(obj(x).items)) ?? r[0])
  return lista(res.items).map((k) => palavraDe(k, c)).filter((p) => p.palavra)
}

// ─── Ideias de conteúdo ─────────────────────────────────────────────────────────────────────────────────────

export type IdeiaDeConteudo = { titulo: string; url: string; dominio: string; data: string | null; autoridade: number | null; curtidas: number | null }

export async function ideiasDeConteudo(m: Mercado, quem: Quem, termo: string): Promise<IdeiaDeConteudo[]> {
  const r = await m.seo(
    "content_analysis/search/live",
    { keyword: termo, page_type: ["blogs", "news", "ecommerce", "organization"], search_mode: "as_is", limit: 50, filters: [["language", "=", "pt"]], order_by: ["domain_rank,desc"], rank_scale: "one_hundred" },
    VALIDADE.palavra,
    quem,
  )
  return lista(obj(r[0]).items)
    .map((i) => {
      const ci = obj(i.content_info)
      const curtidas = lista(i.social_metrics).reduce((s, x) => s + (num(x.like_count) ?? 0), 0)
      return {
        titulo: texto(ci.main_title) ?? texto(ci.title) ?? String(i.url ?? ""),
        url: String(i.url ?? ""),
        dominio: String(i.main_domain ?? i.domain ?? ""),
        data: texto(ci.date_published)?.slice(0, 10) ?? null,
        autoridade: inteiro(i.domain_rank),
        curtidas: curtidas || null,
      }
    })
    .filter((i) => i.url)
}

// ─── Backlinks ──────────────────────────────────────────────────────────────────────────────────────────────

export type Backlink = { origem: string; titulo: string | null; destino: string; ancora: string | null; seguido: boolean; autoridadeDominio: number | null; autoridadePagina: number | null; vistoEm: string | null }
export type VisaoDeBacklinks = {
  dominio: string
  autoridade: number | null
  backlinks: number
  dominiosReferentes: number
  seguidos: number | null
  historico: { mes: string; backlinks: number; novos: number; perdidos: number; dominios: number }[]
  lista: Backlink[]
}

export async function backlinksDoDominio(m: Mercado, quem: Quem, alvo: string): Promise<VisaoDeBacklinks> {
  const v = VALIDADE.posicoes
  const [resumo, hist, links] = await Promise.all([
    m.seo("backlinks/summary/live", { target: alvo, include_subdomains: true, backlinks_status_type: "live", rank_scale: "one_hundred" }, v, quem),
    m.seo("backlinks/history/live", { target: alvo, date_from: mesesAtras(12), rank_scale: "one_hundred" }, v, quem),
    m.seo("backlinks/backlinks/live", { target: alvo, mode: "one_per_domain", limit: 100, order_by: ["domain_from_rank,desc"], backlinks_status_type: "live", rank_scale: "one_hundred" }, v, quem),
  ])
  const s = obj(resumo[0])
  const nofollow = num(obj(s.referring_links_attributes).nofollow)
  const total = num(s.backlinks) ?? 0
  return {
    dominio: alvo,
    autoridade: inteiro(s.rank),
    backlinks: total,
    dominiosReferentes: num(s.referring_domains) ?? 0,
    seguidos: nofollow === null ? null : Math.max(0, total - nofollow),
    historico: lista(obj(hist[0]).items)
      .map((i) => ({
        mes: String(i.date ?? "").slice(0, 7),
        backlinks: num(i.backlinks) ?? 0,
        novos: num(i.new_backlinks) ?? 0,
        perdidos: num(i.lost_backlinks) ?? 0,
        dominios: num(i.referring_domains) ?? 0,
      }))
      .sort((a, b) => a.mes.localeCompare(b.mes)),
    lista: lista(obj(links[0]).items).map((b) => ({
      origem: String(b.url_from ?? ""),
      titulo: texto(b.page_from_title),
      destino: String(b.url_to ?? ""),
      ancora: texto(b.anchor),
      seguido: b.dofollow === true,
      autoridadeDominio: inteiro(b.domain_from_rank),
      autoridadePagina: inteiro(b.page_from_rank),
      vistoEm: texto(b.first_seen)?.slice(0, 10) ?? null,
    })),
  }
}

export type Oportunidade = { dominio: string; autoridade: number | null; linkaPara: string[] }

/** Domínios que ligam para os concorrentes e não para o site da empresa (até 5 concorrentes). */
export async function oportunidadesDeBacklink(m: Mercado, quem: Quem, proprio: string, concorrentes: string[]): Promise<Oportunidade[]> {
  const alvos = concorrentes.filter((c) => c !== proprio).slice(0, 5)
  if (!alvos.length) return []
  const targets = Object.fromEntries(alvos.map((d, i) => [String(i + 1), d]))
  const r = await m.seo(
    "backlinks/domain_intersection/live",
    { targets, exclude_targets: [proprio], intersection_mode: "partial", limit: 100, order_by: ["1.rank,desc"], rank_scale: "one_hundred" },
    VALIDADE.posicoes,
    quem,
  )
  return lista(obj(r[0]).items)
    .map((i) => {
      const por = obj(i.domain_intersection)
      const entradas = Object.entries(por).filter(([, v]) => v && typeof v === "object")
      const dominio = entradas.map(([, v]) => texto(obj(v).target)).find(Boolean) ?? ""
      const autoridade = entradas.map(([, v]) => inteiro(obj(v).rank)).find((x) => x !== null) ?? null
      return { dominio, autoridade, linkaPara: entradas.map(([k]) => targets[k]).filter(Boolean) }
    })
    .filter((o) => o.dominio)
}

// ─── Posição de uma palavra (acompanhamento de posição) ─────────────────────────────────────────────────────

/** Onde o domínio aparece nos 100 primeiros do Google para a palavra (computador, Brasil). Nula = fora. */
export async function posicaoNoGoogle(m: Mercado, quem: Quem, palavra: string, dominio: string): Promise<{ posicao: number | null; url: string | null }> {
  const r = await m.seo("serp/google/organic/live/advanced", { keyword: palavra, ...LOCAL, device: "desktop", depth: 100, se_domain: "google.com.br" }, VALIDADE.posicoes, quem)
  const achado = lista(obj(r[0]).items).find((i) => {
    const d = String(i.domain ?? "").replace(/^www\./, "")
    return i.type === "organic" && (d === dominio || d.endsWith(`.${dominio}`))
  })
  return achado ? { posicao: inteiro(achado.rank_group), url: texto(achado.url) } : { posicao: null, url: null }
}

/** Volume de várias palavras de uma vez (até 700), para o acompanhamento de posição. */
export async function volumes(m: Mercado, quem: Quem, palavras: string[]): Promise<Map<string, Palavra>> {
  if (!palavras.length) return new Map()
  const [r, cambio] = await Promise.all([
    m.seo("dataforseo_labs/google/keyword_overview/live", { keywords: palavras.slice(0, 700), ...LOCAL }, VALIDADE.palavra, quem),
    m.cambio(),
  ])
  return new Map(lista(obj(r[0]).items).map((i) => [String(i.keyword ?? ""), palavraDe(i, cambio)]))
}

// ─── Tendências (Google Trends) e notícias ──────────────────────────────────────────────────────────────────

export type Periodo = "30d" | "90d" | "12m" | "5a"
const INTERVALO: Record<Periodo, string> = { "30d": "past_30_days", "90d": "past_90_days", "12m": "past_12_months", "5a": "past_5_years" }

export type Tendencia = { termos: string[]; pontos: { data: string; valores: (number | null)[] }[]; medias: (number | null)[] }

/** O interesse no Google ao longo do tempo (0–100, relativo), até 5 termos juntos. */
export async function tendencia(m: Mercado, quem: Quem, termos: string[], periodo: Periodo): Promise<Tendencia> {
  const ts = termos.slice(0, 5)
  const r = await m.seo(
    "keywords_data/google_trends/explore/live",
    { keywords: ts, ...LOCAL, type: "web", time_range: INTERVALO[periodo], item_types: ["google_trends_graph"] },
    VALIDADE.tendencias,
    quem,
  )
  const g = lista(obj(r[0]).items).find((i) => i.type === "google_trends_graph")
  // A semana (ou o dia) em curso vem com `missing_data`: parcial, fica fora do gráfico e da média (R-08). A média é a dos
  // pontos fechados, porque a DataForSEO devolve `averages` vazio (conferido em 23/10, L-030).
  const pontos = lista(obj(g).data)
    .filter((d) => d.missing_data !== true)
    .map((d) => ({ data: String(d.date_from ?? ""), valores: lista(d.values).map((v) => num(v)) }))
  const medias = ts.map((_, i) => {
    const vs = pontos.map((p) => p.valores[i]).filter((v): v is number => v !== null && v !== undefined)
    return vs.length ? Math.round(vs.reduce((s, v) => s + v, 0) / vs.length) : null
  })
  return { termos: ts, pontos, medias }
}

export type Relacionados = { buscas: { principais: { termo: string; valor: number }[]; emAlta: { termo: string; valor: number }[] }; assuntos: { principais: { termo: string; tipo: string | null; valor: number }[]; emAlta: { termo: string; tipo: string | null; valor: number }[] } }

/** "Quem pesquisa isso também pesquisa…": buscas e assuntos relacionados de um termo (principais e em alta). */
export async function relacionados(m: Mercado, quem: Quem, termo: string, periodo: Periodo): Promise<Relacionados> {
  const base = { keywords: [termo], ...LOCAL, type: "web", time_range: INTERVALO[periodo] }
  const [q, t] = await Promise.all([
    m.seo("keywords_data/google_trends/explore/live", { ...base, item_types: ["google_trends_queries_list"] }, VALIDADE.tendencias, quem),
    m.seo("keywords_data/google_trends/explore/live", { ...base, item_types: ["google_trends_topics_list"] }, VALIDADE.tendencias, quem),
  ])
  const dados = (r: Obj[], tipo: string) => obj(obj(lista(obj(r[0]).items).find((i) => i.type === tipo)).data)
  const qs = dados(q, "google_trends_queries_list")
  const tp = dados(t, "google_trends_topics_list")
  const busca = (x: Obj) => ({ termo: String(x.query ?? ""), valor: num(x.value) ?? 0 })
  const assunto = (x: Obj) => ({ termo: String(x.topic_title ?? ""), tipo: texto(x.topic_type), valor: num(x.value) ?? 0 })
  return {
    buscas: { principais: lista(qs.top).map(busca).slice(0, 25), emAlta: lista(qs.rising).map(busca).slice(0, 25) },
    assuntos: { principais: lista(tp.top).map(assunto).slice(0, 25), emAlta: lista(tp.rising).map(assunto).slice(0, 25) },
  }
}

export type Noticia = { titulo: string; url: string; fonte: string; data: string | null; trecho: string | null }

export async function noticias(m: Mercado, quem: Quem, termo: string): Promise<Noticia[]> {
  const r = await m.seo("serp/google/news/live/advanced", { keyword: termo, ...LOCAL, depth: 20, se_domain: "google.com.br" }, VALIDADE.tendencias, quem)
  const itens = lista(obj(r[0]).items)
  const soltos = itens.filter((i) => i.type === "news_search").map((i) => ({ titulo: String(i.title ?? ""), url: String(i.url ?? ""), fonte: String(i.domain ?? ""), data: texto(i.timestamp)?.slice(0, 10) ?? null, trecho: texto(i.snippet) }))
  const destaques = itens
    .filter((i) => i.type === "top_stories")
    .flatMap((i) => lista(i.items))
    .map((i) => ({ titulo: String(i.title ?? ""), url: String(i.url ?? ""), fonte: texto(i.source) ?? String(i.domain ?? ""), data: texto(i.timestamp)?.slice(0, 10) ?? null, trecho: null }))
  const vistos = new Set<string>()
  return [...destaques, ...soltos].filter((n) => n.url && n.titulo && !vistos.has(n.url) && vistos.add(n.url)).slice(0, 20)
}
