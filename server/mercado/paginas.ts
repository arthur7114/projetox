import { VALIDADE, ErroDoMercado, type Mercado, type Quem } from "./consulta.js"
import { buscarPagina } from "./web.js"

// As contas que anunciam por um concorrente (PD-190 · PD-191): a busca ranqueia e a pessoa sempre confirma. Na Meta, a
// marca pode anunciar por uma página com outro nome (a do fundador, a do produto), e a busca por nome devolve páginas do
// mundo todo: o sinal que decide é o anúncio ativo no Brasil cujo link vai para o domínio do concorrente, depois a página
// que o próprio site linka e o Instagram do site. Nada confirma sozinho: a provável vem marcada no topo, com a evidência.
//
// Fontes da Meta, em paralelo (parâmetros conferidos em searchapi.io/docs em 21/10):
//   meta_ad_library              q = domínio (frase exata), country BR, active_status active: os anúncios que citam o
//                                domínio, agrupados por page_id, contando os que levam a ele (link_url, caption, cartões)
//   meta_ad_library_page_search  q = nome do concorrente (ou o termo digitado), country BR
//   o site do concorrente        os links de Facebook e Instagram (web.ts), e o @ dos acompanhamentos de perfil
//   meta_ad_library por page_id  para até 5 candidatas que vieram só pelo nome: os anúncios ativos no Brasil
// Cache: a evidência de anúncio vale 1 dia; a busca por nome, 30.

export type Nivel = "provavel" | "pode_ser" | "fraca"
export type PlataformaDaBusca = "meta" | "google" | "linkedin"

export type Candidata = {
  plataforma: PlataformaDaBusca
  idExterno: string
  nome: string
  imagem: string | null
  /** Categoria em português (ou nada), curtidas e @ do Instagram. */
  detalhe: string | null
  nivel: Nivel
  pontos: number
  /** A primeira é a que decide. */
  evidencias: string[]
  /** Anúncios ativos no Brasil; nulo = não conferido. */
  anunciosNoBrasil: number | null
  extra: Record<string, unknown>
}

export type ResultadoDaBusca = { plataforma: PlataformaDaBusca; estado: "ok" | "falha"; erro: string | null; termo: string; candidatas: Candidata[] }

type Obj = Record<string, unknown>
const obj = (x: unknown): Obj => (x && typeof x === "object" ? (x as Obj) : {})
const lista = (x: unknown): Obj[] => (Array.isArray(x) ? (x as Obj[]) : [])
const texto = (x: unknown): string | null => (typeof x === "string" && x.trim() ? x.trim() : null)
const num = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) ? x : typeof x === "string" && /^\d+$/.test(x) ? Number(x) : null)
const NUM = new Intl.NumberFormat("pt-BR")
const plural = (n: number, um: string, varios: string) => `${NUM.format(n)} ${n === 1 ? um : varios}`

// ─── Leitor de link ─────────────────────────────────────────────────────────────────────────────────────────

export type LinkLido =
  | { tipo: "id"; id: string }
  | { tipo: "facebook"; alias: string }
  | { tipo: "instagram"; usuario: string }
  | { tipo: "invalido"; motivo: "anuncio" | "nao_e_pagina" }

const RESERVADOS_DO_FACEBOOK = new Set([
  "ads", "groups", "events", "watch", "marketplace", "share", "sharer", "sharer.php", "login", "login.php", "help", "policies", "privacy",
  "gaming", "reel", "reels", "stories", "story.php", "photo", "photo.php", "photos", "permalink.php", "hashtag", "search", "messages",
  "notifications", "settings", "home.php", "dialog", "plugins", "tr", "l.php", "business", "legal", "terms", "about", "fundraisers",
])
const RESERVADOS_DO_INSTAGRAM = new Set(["p", "reel", "reels", "stories", "explore", "accounts", "tv", "direct", "about", "legal", "developer", "web"])

/**
 * O que um link colado aponta: o ID da página (`view_all_page_id`, `profile.php?id=`, `/pages/x/ID`, o ID puro), o
 * endereço da página no Facebook (`facebook.com/<alias>`) ou o perfil do Instagram. Link de um anúncio só (`?id=` da
 * Biblioteca) ou de outra coisa não serve.
 */
export function lerLinkDaPagina(entrada: string): LinkLido {
  const v = entrada.trim()
  if (/^\d{5,20}$/.test(v)) return { tipo: "id", id: v }
  if (/^@[A-Za-z0-9._]{1,30}$/.test(v)) return { tipo: "instagram", usuario: v.slice(1).toLowerCase() }
  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : `https://${v}`)
  } catch {
    return { tipo: "invalido", motivo: "nao_e_pagina" }
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|web|mbasic|touch|pt-br|business)\./, "")
  const partes = url.pathname.split("/").filter(Boolean).map((p) => decodeURIComponent(p))
  if (host === "facebook.com" || host === "fb.com" || host === "fb.me") {
    const p0 = (partes[0] ?? "").toLowerCase()
    if (p0 === "ads" && partes[1]?.toLowerCase() === "library") {
      const pagina = url.searchParams.get("view_all_page_id")
      if (pagina && /^\d{5,20}$/.test(pagina)) return { tipo: "id", id: pagina }
      if (url.searchParams.get("id")) return { tipo: "invalido", motivo: "anuncio" }
      return { tipo: "invalido", motivo: "nao_e_pagina" }
    }
    if (p0 === "profile.php") {
      const id = url.searchParams.get("id")
      return id && /^\d{5,20}$/.test(id) ? { tipo: "id", id } : { tipo: "invalido", motivo: "nao_e_pagina" }
    }
    if ((p0 === "pages" || p0 === "people") && partes.length >= 3 && /^\d{5,20}$/.test(partes[2])) return { tipo: "id", id: partes[2] }
    if (p0 === "pg" && partes[1]) return { tipo: "facebook", alias: partes[1].toLowerCase() }
    if (!p0 || RESERVADOS_DO_FACEBOOK.has(p0)) return { tipo: "invalido", motivo: "nao_e_pagina" }
    if (/^\d{5,20}$/.test(p0)) return { tipo: "id", id: p0 }
    // O endereço antigo "Nome-da-Pagina-123456789012345".
    const antigo = partes[0].match(/-(\d{10,20})$/)
    if (antigo) return { tipo: "id", id: antigo[1] }
    if (/^[A-Za-z0-9.\-_]{2,80}$/.test(partes[0])) return { tipo: "facebook", alias: partes[0].toLowerCase() }
    return { tipo: "invalido", motivo: "nao_e_pagina" }
  }
  if (host === "instagram.com" || host === "instagr.am") {
    const p0 = partes[0] ?? ""
    if (!p0 || RESERVADOS_DO_INSTAGRAM.has(p0.toLowerCase()) || !/^[A-Za-z0-9._]{1,30}$/.test(p0)) return { tipo: "invalido", motivo: "nao_e_pagina" }
    return { tipo: "instagram", usuario: p0.toLowerCase() }
  }
  return { tipo: "invalido", motivo: "nao_e_pagina" }
}

/** Os links de Facebook e Instagram de uma página (o rodapé do site, com as redes da marca). */
export function redesDoHtml(html: string): { facebook: string[]; instagram: string[]; ids: string[] } {
  const facebook = new Set<string>()
  const instagram = new Set<string>()
  const ids = new Set<string>()
  for (const m of html.matchAll(/https?:\/\/(?:[a-z-]+\.)?(?:facebook\.com|fb\.com|instagram\.com)\/[^"'\s<>)]*/gi)) {
    const l = lerLinkDaPagina(m[0].replace(/&amp;/g, "&"))
    if (l.tipo === "facebook") facebook.add(l.alias)
    else if (l.tipo === "instagram") instagram.add(l.usuario)
    else if (l.tipo === "id") ids.add(l.id)
  }
  return { facebook: [...facebook].slice(0, 5), instagram: [...instagram].slice(0, 5), ids: [...ids].slice(0, 5) }
}

// ─── Pontuação ──────────────────────────────────────────────────────────────────────────────────────────────

/** Minúsculas, sem acento e sem o que não é letra ou número ("Wonder-ful Brasil" → "wonderfulbrasil"). */
export const nomeNormal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")

const CRIADOR_OU_MIDIA = /creator|blogger|influencer|artist|musician|band|media|news|entertainment|tv |tv$|radio|movie|film|video|gaming|public figure|personal|visual arts|comedian|actor|writer|podcast|magazine|publisher/i

export type Sinais = {
  nome: string
  categoria: string | null
  /** Anúncios ativos no Brasil cujo link vai para o domínio. */
  anunciosComLink: number
  /** Anúncios ativos no Brasil; nulo = não conferido. */
  anunciosNoBrasil: number | null
  linkadaNoSite: boolean
  /** O @ do Instagram da página quando é o mesmo do site (ou do perfil acompanhado). */
  instagramDoSite: string | null
}

export const PESOS = { anuncioComLink: 60, linkadaNoSite: 40, instagramDoSite: 35, nomeIgual: 15, nomeContem: 5, algumAnuncio: 10, criadorOuMidia: -15 } as const
export const PONTOS_DA_PROVAVEL = 50

/** Pontos, nível e as evidências (a que decide primeiro) de uma página da Meta. */
export function pontuar(s: Sinais, ctx: { nomes: string[]; dominio: string }): { pontos: number; nivel: Nivel; evidencias: string[] } {
  const n = nomeNormal(s.nome)
  const alvos = ctx.nomes.map(nomeNormal).filter((x) => x.length >= 2)
  const igual = alvos.some((a) => a === n)
  const contem = !igual && n.length >= 2 && alvos.some((a) => n.includes(a) || a.includes(n))
  const criador = !!s.categoria && CRIADOR_OU_MIDIA.test(s.categoria)
  const noBrasil = Math.max(s.anunciosNoBrasil ?? 0, s.anunciosComLink)
  let pontos = 0
  const evidencias: string[] = []
  if (s.anunciosComLink > 0) {
    pontos += PESOS.anuncioComLink
    evidencias.push(`${plural(s.anunciosComLink, "anúncio ativo", "anúncios ativos")} no Brasil, o link vai para ${ctx.dominio}`)
  }
  if (s.linkadaNoSite) {
    pontos += PESOS.linkadaNoSite
    evidencias.push(`O site ${ctx.dominio} leva a esta página`)
  }
  if (s.instagramDoSite) {
    pontos += PESOS.instagramDoSite
    evidencias.push(`@${s.instagramDoSite} é o Instagram do site`)
  }
  if (igual) pontos += PESOS.nomeIgual
  else if (contem) pontos += PESOS.nomeContem
  if (noBrasil > 0) {
    pontos += PESOS.algumAnuncio
    if (!s.anunciosComLink) evidencias.push(`${plural(noBrasil, "anúncio ativo", "anúncios ativos")} no Brasil`)
  } else {
    evidencias.push(s.anunciosNoBrasil === 0 ? "Nenhum anúncio ativo no Brasil" : "Anúncios no Brasil não conferidos")
  }
  if (igual || contem) evidencias.push(igual ? "Mesmo nome" : "Nome parecido")
  if (criador) {
    pontos += PESOS.criadorOuMidia
    evidencias.push("Perfil de criador ou de mídia")
  }
  const nivel: Nivel = noBrasil === 0 ? "fraca" : pontos >= PONTOS_DA_PROVAVEL ? "provavel" : "pode_ser"
  return { pontos, nivel, evidencias }
}

const ORDEM: Record<Nivel, number> = { provavel: 0, pode_ser: 1, fraca: 2 }
/** A provável primeiro; dentro do nível, mais pontos; as curtidas só desempatam. */
export const ordenar = <T extends { nivel: Nivel; pontos: number; extra: Record<string, unknown> }>(xs: T[]) =>
  [...xs].sort((a, b) => ORDEM[a.nivel] - ORDEM[b.nivel] || b.pontos - a.pontos || (num(b.extra.curtidas) ?? 0) - (num(a.extra.curtidas) ?? 0))

// ─── Categorias em português (PD-023) ───────────────────────────────────────────────────────────────────────

const CATEGORIAS: Record<string, string> = {
  "digital creator": "Criador digital",
  "product/service": "Produto ou serviço",
  brand: "Marca",
  "shopping & retail": "Compras e varejo",
  "clothing (brand)": "Marca de roupa",
  "clothing store": "Loja de roupas",
  "health/beauty": "Saúde e beleza",
  "beauty, cosmetic & personal care": "Beleza e cuidados pessoais",
  "cosmetics store": "Loja de cosméticos",
  "e-commerce website": "Loja on-line",
  "shopping website": "Loja on-line",
  website: "Site",
  company: "Empresa",
  "internet company": "Empresa de internet",
  "software company": "Empresa de software",
  software: "Software",
  "app page": "Aplicativo",
  education: "Educação",
  "education website": "Site de educação",
  "media/news company": "Empresa de mídia",
  "news & media website": "Site de notícias",
  "entertainment website": "Site de entretenimento",
  "visual arts": "Artes visuais",
  artist: "Artista",
  "public figure": "Figura pública",
  "personal blog": "Blog pessoal",
  "video creator": "Criador de vídeo",
  "gaming video creator": "Criador de vídeo de jogos",
  movie: "Filme",
  "tv show": "Programa de TV",
  musician: "Músico",
  "musician/band": "Músico ou banda",
  "health & wellness website": "Site de saúde e bem-estar",
  "advertising/marketing": "Publicidade e marketing",
  "marketing agency": "Agência de marketing",
  "local business": "Negócio local",
  restaurant: "Restaurante",
  "food & beverage": "Alimentos e bebidas",
  "kitchen/cooking": "Culinária",
  "home decor": "Decoração",
  "furniture store": "Loja de móveis",
  "jewelry/watches": "Joias e relógios",
  "sportswear store": "Loja de artigos esportivos",
  "sports & recreation": "Esporte e lazer",
  "medical & health": "Medicina e saúde",
  "personal coach": "Coach",
  "non-profit organization": "Organização sem fins lucrativos",
  "community": "Comunidade",
  "party entertainment service": "Entretenimento para festas",
  "water treatment service": "Tratamento de água",
}
/** A categoria da Meta em português; a que não está na lista some (melhor nada que inglês na tela). */
export const categoriaEmPortugues = (c: string | null) => (c ? (CATEGORIAS[c.trim().toLowerCase()] ?? null) : null)

function detalheDaMeta(categoria: string | null, curtidas: number | null, instagram: string | null) {
  return [categoriaEmPortugues(categoria), curtidas !== null ? plural(curtidas, "curtida", "curtidas") : null, instagram ? `@${instagram}` : null].filter(Boolean).join(" · ") || null
}

// ─── Meta ───────────────────────────────────────────────────────────────────────────────────────────────────

/** O endereço aponta para o domínio (ou um subdomínio dele)? Vale o "WONDERFUL.COM.BR" da legenda também. */
export function levaAoDominio(endereco: string | null, dominio: string): boolean {
  if (!endereco) return false
  const v = endereco.trim().toLowerCase()
  let host: string
  try {
    host = new URL(/^[a-z]+:\/\//.test(v) ? v : `https://${v}`).hostname
  } catch {
    return false
  }
  host = host.replace(/^www\./, "")
  return host === dominio || host.endsWith(`.${dominio}`)
}

type PaginaDaMeta = {
  id: string
  nome: string
  imagem: string | null
  categoria: string | null
  curtidas: number | null
  instagram: string | null
  alias: string | null
  verificada: boolean
  anunciosComLink: number
  anunciosNoBrasil: number | null
  porDominio: boolean
}

const aliasDoEndereco = (u: string | null) => {
  if (!u) return null
  const l = lerLinkDaPagina(u)
  return l.tipo === "facebook" ? l.alias : null
}

/** Os anúncios que citam o domínio, agrupados por página, com quantos levam a ele. */
export function paginasDosAnuncios(resposta: unknown, dominio: string): PaginaDaMeta[] {
  const porId = new Map<string, PaginaDaMeta>()
  for (const a of lista(obj(resposta).ads)) {
    const s = obj(a.snapshot)
    const id = texto(a.page_id) ?? texto(s.page_id) ?? (num(a.page_id) !== null ? String(a.page_id) : null)
    if (!id) continue
    const links = [texto(s.link_url), texto(s.caption), ...lista(s.cards).flatMap((c) => [texto(c.link_url), texto(c.caption)])]
    const leva = links.some((l) => levaAoDominio(l, dominio))
    const atual = porId.get(id) ?? {
      id,
      nome: texto(s.page_name) ?? texto(a.page_name) ?? id,
      imagem: texto(s.page_profile_picture_url),
      categoria: texto(lista(s.page_categories)[0]),
      curtidas: num(s.page_like_count),
      instagram: null,
      alias: aliasDoEndereco(texto(s.page_profile_uri)),
      verificada: false,
      anunciosComLink: 0,
      anunciosNoBrasil: null,
      porDominio: true,
    }
    if (leva) atual.anunciosComLink++
    porId.set(id, atual)
  }
  return [...porId.values()].filter((p) => p.anunciosComLink > 0)
}

/** As páginas da busca por nome da Meta. */
export function paginasDaBusca(resposta: unknown): PaginaDaMeta[] {
  return lista(obj(resposta).page_results)
    .filter((p) => texto(p.page_id) || num(p.page_id) !== null)
    .map((p) => ({
      id: String(p.page_id),
      nome: texto(p.name) ?? String(p.page_id),
      imagem: texto(p.image_uri),
      categoria: texto(p.category),
      curtidas: num(p.likes),
      instagram: texto(p.ig_username)?.toLowerCase() ?? null,
      alias: texto(p.page_alias)?.toLowerCase() ?? null,
      verificada: p.verification === "BLUE_VERIFIED" || p.verification === "VERIFIED",
      anunciosComLink: 0,
      anunciosNoBrasil: null,
      porDominio: false,
    }))
}

/** O que a busca da Biblioteca por page_id diz da página: quantos anúncios ativos no Brasil e os dados dela. */
export function infoDaPagina(resposta: unknown): { total: number; nome: string | null; imagem: string | null; categoria: string | null; curtidas: number | null; instagram: string | null; alias: string | null } {
  const r = obj(resposta)
  const busca = obj(r.search_information)
  const info = { ...obj(busca.ad_library_page_info), ...obj(obj(r.ad_library_page_info).page_info), ...obj(obj(busca.ad_library_page_info).page_info) }
  const ads = lista(r.ads)
  const s = obj(ads[0]?.snapshot)
  return {
    total: num(busca.total_results) ?? ads.length,
    nome: texto(info.page_name) ?? texto(s.page_name) ?? texto(ads[0]?.page_name),
    imagem: texto(info.profile_photo) ?? texto(s.page_profile_picture_url),
    categoria: texto(info.page_category) ?? texto(lista(s.page_categories)[0]),
    curtidas: num(info.likes) ?? num(s.page_like_count),
    instagram: texto(info.ig_username)?.toLowerCase() ?? null,
    alias: texto(info.page_alias)?.toLowerCase() ?? aliasDoEndereco(texto(info.page_profile_uri) ?? texto(s.page_profile_uri)),
  }
}

const codigo = (e: unknown) => (e instanceof ErroDoMercado ? e.codigo : "fornecedor_indisponivel")

/** Os anúncios ativos no Brasil de uma página (a evidência dura 1 dia). */
const contarNoBrasil = (m: Mercado, quem: Quem, id: string) => m.anuncios("meta_ad_library", { page_id: id, country: "BR", active_status: "active", ad_type: "all" }, 1, quem)

function candidataDaMeta(p: PaginaDaMeta, sinais: Omit<Sinais, "nome" | "categoria" | "anunciosComLink" | "anunciosNoBrasil">, ctx: { nomes: string[]; dominio: string }): Candidata {
  const r = pontuar({ nome: p.nome, categoria: p.categoria, anunciosComLink: p.anunciosComLink, anunciosNoBrasil: p.anunciosNoBrasil, ...sinais }, ctx)
  return {
    plataforma: "meta",
    idExterno: p.id,
    nome: p.nome,
    imagem: p.imagem,
    detalhe: detalheDaMeta(p.categoria, p.curtidas, p.instagram),
    ...r,
    anunciosNoBrasil: p.anunciosNoBrasil === null && p.anunciosComLink === 0 ? null : Math.max(p.anunciosNoBrasil ?? 0, p.anunciosComLink),
    extra: { categoria: p.categoria, curtidas: p.curtidas, instagram: p.instagram, alias: p.alias, verificada: p.verificada },
  }
}

/** As redes do site do concorrente (a página inicial). Sem site, nada. */
async function redesDoSite(dominio: string) {
  const pagina = await buscarPagina(`https://${dominio}`).catch(() => null)
  return pagina ? redesDoHtml(pagina.corpo) : { facebook: [], instagram: [], ids: [] }
}

export async function buscarNaMeta(
  m: Mercado,
  quem: Quem,
  c: { nome: string; dominio: string; termo?: string | null; perfis?: string[] },
): Promise<ResultadoDaBusca> {
  const termo = c.termo?.trim() || c.nome
  const raiz = c.dominio.split(".")[0]
  const buscas = [termo]
  if (!c.termo && nomeNormal(raiz) !== nomeNormal(c.nome)) buscas.push(raiz)
  const falhas: unknown[] = []
  const guardar = <T>(p: Promise<T>, vazio: T) =>
    p.catch((e) => {
      falhas.push(e)
      console.error("mercado: contas da meta", e instanceof Error ? e.message : e)
      return vazio
    })

  const [porDominio, porNome, site] = await Promise.all([
    guardar(
      m.anuncios("meta_ad_library", { q: c.dominio, search_type: "keyword_exact_phrase", country: "BR", active_status: "active", ad_type: "all" }, 1, quem).then((r) => paginasDosAnuncios(r, c.dominio)),
      [] as PaginaDaMeta[],
    ),
    Promise.all(buscas.map((q) => guardar(m.anuncios("meta_ad_library_page_search", { q, country: "BR" }, VALIDADE.paginas, quem).then(paginasDaBusca), [] as PaginaDaMeta[]))).then((x) => x.flat()),
    redesDoSite(c.dominio),
  ])
  // As duas fontes falharam: a busca não aconteceu (a tela diz o porquê e oferece Tentar de novo).
  if (falhas.length >= 1 + buscas.length) return { plataforma: "meta", estado: "falha", erro: codigo(falhas[0]), termo, candidatas: [] }

  const paginas = new Map<string, PaginaDaMeta>()
  for (const p of [...porDominio, ...porNome]) {
    const ja = paginas.get(p.id)
    paginas.set(
      p.id,
      ja
        ? {
            ...ja,
            imagem: ja.imagem ?? p.imagem,
            categoria: ja.categoria ?? p.categoria,
            curtidas: ja.curtidas ?? p.curtidas,
            instagram: ja.instagram ?? p.instagram,
            alias: ja.alias ?? p.alias,
            verificada: ja.verificada || p.verificada,
            anunciosComLink: Math.max(ja.anunciosComLink, p.anunciosComLink),
            porDominio: ja.porDominio || p.porDominio,
          }
        : p,
    )
  }

  const instagramsDoSite = new Set([...site.instagram, ...(c.perfis ?? [])].map((x) => x.toLowerCase()))
  const linkada = (p: PaginaDaMeta) => site.ids.includes(p.id) || (!!p.alias && site.facebook.includes(p.alias))
  const igDoSite = (p: PaginaDaMeta) => (p.instagram && instagramsDoSite.has(p.instagram) ? p.instagram : null)

  // A página que o site linka e a busca não trouxe: uma busca pelo endereço dela (ou pelo @), só quando falta.
  const faltaAlias = site.facebook.find((a) => ![...paginas.values()].some((p) => p.alias === a))
  const faltaIg = [...instagramsDoSite].find((u) => ![...paginas.values()].some((p) => p.instagram === u))
  const extra = faltaAlias ?? faltaIg
  if (extra) {
    const achadas = await guardar(m.anuncios("meta_ad_library_page_search", { q: extra, country: "BR" }, VALIDADE.paginas, quem).then(paginasDaBusca), [] as PaginaDaMeta[])
    for (const p of achadas) if (!paginas.has(p.id) && ((p.alias && site.facebook.includes(p.alias)) || (p.instagram && instagramsDoSite.has(p.instagram)))) paginas.set(p.id, p)
  }
  for (const id of site.ids) if (!paginas.has(id)) paginas.set(id, { id, nome: id, imagem: null, categoria: null, curtidas: null, instagram: null, alias: null, verificada: false, anunciosComLink: 0, anunciosNoBrasil: null, porDominio: false })

  const ctx = { nomes: [c.nome, ...(c.termo ? [c.termo] : [])], dominio: c.dominio }
  // As que vieram sem anúncio que leva ao domínio: as 5 mais fortes (pelo resto dos sinais) ganham a contagem no Brasil.
  const semLink = [...paginas.values()].filter((p) => p.anunciosComLink === 0)
  const aConferir = ordenar(semLink.map((p) => ({ p, ...candidataDaMeta(p, { linkadaNoSite: linkada(p), instagramDoSite: igDoSite(p) }, ctx), nivel: "pode_ser" as Nivel }))).slice(0, 5)
  await Promise.all(
    aConferir.map(async ({ p }) => {
      try {
        const info = infoDaPagina(await contarNoBrasil(m, quem, p.id))
        paginas.set(p.id, {
          ...p,
          anunciosNoBrasil: info.total,
          nome: p.nome === p.id ? (info.nome ?? p.nome) : p.nome,
          imagem: p.imagem ?? info.imagem,
          categoria: p.categoria ?? info.categoria,
          curtidas: p.curtidas ?? info.curtidas,
          instagram: p.instagram ?? info.instagram,
          alias: p.alias ?? info.alias,
        })
      } catch (e) {
        console.error("mercado: anúncios da página", e instanceof Error ? e.message : e)
      }
    }),
  )

  const candidatas = ordenar([...paginas.values()].map((p) => candidataDaMeta(p, { linkadaNoSite: linkada(p), instagramDoSite: igDoSite(p) }, ctx))).slice(0, 14)
  return { plataforma: "meta", estado: "ok", erro: null, termo, candidatas }
}

// ─── Colar o link ───────────────────────────────────────────────────────────────────────────────────────────

export class ErroDoLink extends Error {
  readonly codigo: "link_de_anuncio" | "link_nao_e_pagina" | "pagina_nao_encontrada"
  constructor(codigo: ErroDoLink["codigo"]) {
    super(codigo)
    this.codigo = codigo
  }
}

/** A página de um link colado, com os anúncios ativos no Brasil, para a prévia antes de confirmar. */
export async function resolverLink(m: Mercado, quem: Quem, link: string, c: { nome: string; dominio: string }): Promise<Candidata> {
  const lido = lerLinkDaPagina(link)
  if (lido.tipo === "invalido") throw new ErroDoLink(lido.motivo === "anuncio" ? "link_de_anuncio" : "link_nao_e_pagina")
  let id: string
  let daBusca: PaginaDaMeta | null = null
  if (lido.tipo === "id") id = lido.id
  else {
    // Pelo endereço (ou pelo @): a busca de páginas acha, e só vale a que tem exatamente esse endereço ou esse @.
    const q = lido.tipo === "facebook" ? lido.alias : lido.usuario
    const achadas = paginasDaBusca(await m.anuncios("meta_ad_library_page_search", { q, country: "BR" }, VALIDADE.paginas, quem))
    daBusca = achadas.find((p) => (lido.tipo === "facebook" ? p.alias === q : p.instagram === q)) ?? null
    if (!daBusca) throw new ErroDoLink("pagina_nao_encontrada")
    id = daBusca.id
  }
  let info = infoDaPagina(await contarNoBrasil(m, quem, id))
  if (!info.nome && !daBusca) {
    // Página sem anúncio no Brasil: o nome e a foto pela página da Biblioteca.
    const p = infoDaPagina(await m.anuncios("meta_ad_library_page_info", { page_id: id }, VALIDADE.paginas, quem))
    info = { ...p, total: info.total }
  }
  const nome = daBusca?.nome ?? info.nome
  if (!nome) throw new ErroDoLink("pagina_nao_encontrada")
  const pagina: PaginaDaMeta = {
    id,
    nome,
    imagem: daBusca?.imagem ?? info.imagem,
    categoria: daBusca?.categoria ?? info.categoria,
    curtidas: daBusca?.curtidas ?? info.curtidas,
    instagram: daBusca?.instagram ?? info.instagram,
    alias: daBusca?.alias ?? info.alias,
    verificada: daBusca?.verificada ?? false,
    anunciosComLink: 0,
    anunciosNoBrasil: info.total,
    porDominio: false,
  }
  return candidataDaMeta(pagina, { linkadaNoSite: false, instagramDoSite: null }, { nomes: [c.nome], dominio: c.dominio })
}

// ─── Google e LinkedIn ──────────────────────────────────────────────────────────────────────────────────────

/** A Central de Transparência pelo domínio; sem anunciante pelo domínio, pelo nome. */
export async function buscarNoGoogle(m: Mercado, quem: Quem, c: { nome: string; dominio: string; termo?: string | null }): Promise<ResultadoDaBusca> {
  const ler = async (q: string) =>
    lista(obj(await m.anuncios("google_ads_transparency_center_advertiser_search", { q, region: "BR", num_advertisers: 10, num_domains: 0 }, VALIDADE.paginas, quem)).advertisers).filter((a) => texto(a.id))
  const termo = c.termo?.trim() || c.dominio
  try {
    let achados = await ler(termo)
    let usado = termo
    if (!achados.length && !c.termo) {
      achados = await ler(c.nome)
      usado = c.nome
    }
    const candidatas = achados.slice(0, 6).map((a): Candidata => {
      const n = obj(a.ads_count)
      const qtd = num(n.upper) ?? num(n.lower)
      const regiao = texto(a.region)
      return {
        plataforma: "google",
        idExterno: String(a.id),
        nome: texto(a.name) ?? String(a.id),
        imagem: null,
        detalhe: [a.is_verified ? "Anunciante verificado" : null, regiao && regiao !== "BR" ? `Região ${regiao}` : null].filter(Boolean).join(" · ") || null,
        nivel: qtd ? "pode_ser" : "fraca",
        pontos: 0,
        evidencias: [qtd ? `Até ${plural(qtd, "anúncio", "anúncios")} na Central de Transparência` : "Nenhum anúncio na Central de Transparência"],
        anunciosNoBrasil: qtd,
        extra: { regiao, anuncios: qtd, verificado: a.is_verified === true },
      }
    })
    return { plataforma: "google", estado: "ok", erro: null, termo: usado, candidatas }
  } catch (e) {
    console.error("mercado: contas do google", e instanceof Error ? e.message : e)
    return { plataforma: "google", estado: "falha", erro: codigo(e), termo, candidatas: [] }
  }
}

/** A biblioteca do LinkedIn não tem busca de empresa: o anunciante é o nome que aparece nos anúncios. */
export async function buscarNoLinkedin(m: Mercado, quem: Quem, c: { nome: string; termo?: string | null }): Promise<ResultadoDaBusca> {
  const termo = c.termo?.trim() || c.nome
  try {
    const r = await m.anuncios("linkedin_ad_library", { advertiser: termo, country: "BR", time_period: "last_year" }, VALIDADE.paginas, quem)
    const porNome = new Map<string, { n: number; foto: string | null }>()
    for (const a of lista(obj(r).ads)) {
      const anunciante = texto(obj(a.advertiser).name)
      if (!anunciante) continue
      const atual = porNome.get(anunciante) ?? { n: 0, foto: texto(obj(a.advertiser).thumbnail) }
      porNome.set(anunciante, { ...atual, n: atual.n + 1 })
    }
    const candidatas = [...porNome.entries()]
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 5)
      .map(([n, v]): Candidata => ({
        plataforma: "linkedin",
        idExterno: n,
        nome: n,
        imagem: v.foto,
        detalhe: null,
        nivel: "pode_ser",
        pontos: 0,
        evidencias: [`${plural(v.n, "anúncio", "anúncios")} no último ano`],
        anunciosNoBrasil: v.n,
        extra: {},
      }))
    return { plataforma: "linkedin", estado: "ok", erro: null, termo, candidatas }
  } catch (e) {
    console.error("mercado: contas do linkedin", e instanceof Error ? e.message : e)
    return { plataforma: "linkedin", estado: "falha", erro: codigo(e), termo, candidatas: [] }
  }
}
