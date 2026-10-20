import { createHash } from "node:crypto"

import type { SupabaseClient } from "@supabase/supabase-js"

import { VALIDADE, type Mercado, type Quem } from "./consulta.js"

// Anúncios dos concorrentes (PD-112), pelas três bibliotecas na SearchAPI, com o Brasil como região:
//   resolver   a busca das páginas que podem anunciar por um concorrente (a pessoa confirma: a marca pode anunciar pela
//              página do fundador, como o VK Metrics pela do Marcelo Távora)
//   coletar    a coleta de um anunciante confirmado: os ativos mais novos primeiro, até 3 páginas da biblioteca
//   criativos  a imagem (ou o quadro do vídeo) copiada para o Storage, porque o endereço da fonte expira
// O que cada biblioteca mostra para o Brasil: Meta, criativo, texto e início (sem gasto nem alcance); Google, formato e
// primeira e última exibição; LinkedIn, o criativo, sem datas (anúncios/pesquisa de 20/10).

export type Plataforma = "meta" | "google" | "linkedin"
export const BUCKET = "mercado-criativos"

type Obj = Record<string, unknown>
const obj = (x: unknown): Obj => (x && typeof x === "object" ? (x as Obj) : {})
const lista = (x: unknown): Obj[] => (Array.isArray(x) ? (x as Obj[]) : [])
const texto = (x: unknown): string | null => (typeof x === "string" && x.trim() ? x.trim() : null)
const num = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) ? x : null)

// ─── Resolver as páginas de um concorrente ──────────────────────────────────────────────────────────────────

export type PaginaCandidata = { plataforma: Plataforma; idExterno: string; nome: string; detalhe: string | null; imagem: string | null; extra: Obj }

/** As páginas que podem ser do concorrente nas três bibliotecas, pelo nome e pelo domínio. */
export async function resolverPaginas(m: Mercado, quem: Quem, nome: string, dominio: string): Promise<{ candidatas: PaginaCandidata[]; falhas: Plataforma[] }> {
  const raiz = dominio.split(".")[0]
  const falhas: Plataforma[] = []
  const tentar = async <T>(p: Plataforma, f: () => Promise<T[]>): Promise<T[]> => {
    try {
      return await f()
    } catch (e) {
      falhas.push(p)
      console.error(`mercado: resolver ${p}`, e instanceof Error ? e.message : e)
      return []
    }
  }

  const meta = tentar("meta", async () => {
    // Nome e raiz do domínio ("vkmetrics" e "VK Metrics"): a busca da Meta acha por nome da página.
    const buscas = [...new Set([nome, raiz].map((x) => x.trim()).filter(Boolean))]
    const respostas = await Promise.all(buscas.map((q) => m.anuncios("meta_ad_library_page_search", { q, country: "BR" }, VALIDADE.paginas, quem)))
    const vistas = new Set<string>()
    return respostas
      .flatMap((r) => lista(obj(r).page_results))
      .filter((p) => texto(p.page_id) && !vistas.has(String(p.page_id)) && vistas.add(String(p.page_id)))
      .slice(0, 8)
      .map((p): PaginaCandidata => {
        const ig = texto(p.ig_username)
        const curtidas = num(p.likes)
        return {
          plataforma: "meta",
          idExterno: String(p.page_id),
          nome: texto(p.name) ?? String(p.page_id),
          detalhe: [texto(p.category), curtidas !== null ? `${curtidas.toLocaleString("pt-BR")} curtidas` : null, ig ? `@${ig}` : null].filter(Boolean).join(" · ") || null,
          imagem: texto(p.image_uri),
          extra: { categoria: texto(p.category), curtidas, instagram: ig, seguidoresInstagram: num(p.ig_followers), verificada: p.verification === "BLUE_VERIFIED" || p.verification === "VERIFIED" },
        }
      })
  })

  const google = tentar("google", async () => {
    const r = await m.anuncios("google_ads_transparency_center_advertiser_search", { q: dominio, region: "BR", num_advertisers: 10, num_domains: 0 }, VALIDADE.paginas, quem)
    return lista(obj(r).advertisers)
      .filter((a) => texto(a.id))
      .slice(0, 6)
      .map((a): PaginaCandidata => {
        const n = obj(a.ads_count)
        const qtd = num(n.upper) ?? num(n.lower)
        return {
          plataforma: "google",
          idExterno: String(a.id),
          nome: texto(a.name) ?? String(a.id),
          detalhe: [texto(a.region), qtd !== null ? `até ${qtd.toLocaleString("pt-BR")} anúncios` : null, a.is_verified ? "verificado" : null].filter(Boolean).join(" · ") || null,
          imagem: null,
          extra: { regiao: texto(a.region), anuncios: qtd, verificado: a.is_verified === true },
        }
      })
  })

  const linkedin = tentar("linkedin", async () => {
    // A biblioteca do LinkedIn não tem busca de empresa: o anunciante é o nome que aparece nos anúncios.
    const r = await m.anuncios("linkedin_ad_library", { advertiser: nome, country: "BR", time_period: "last_year" }, VALIDADE.paginas, quem)
    const porNome = new Map<string, { n: number; foto: string | null }>()
    for (const a of lista(obj(r).ads)) {
      const anunciante = texto(obj(a.advertiser).name)
      if (!anunciante) continue
      const atual = porNome.get(anunciante) ?? { n: 0, foto: texto(obj(a.advertiser).thumbnail) }
      porNome.set(anunciante, { ...atual, n: atual.n + 1 })
    }
    return [...porNome.entries()]
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 5)
      .map(([n, v]): PaginaCandidata => ({ plataforma: "linkedin", idExterno: n, nome: n, detalhe: `${v.n} anúncio${v.n === 1 ? "" : "s"} no último ano`, imagem: v.foto, extra: {} }))
  })

  const candidatas = (await Promise.all([meta, google, linkedin])).flat()
  return { candidatas, falhas }
}

// ─── Coleta de um anunciante ────────────────────────────────────────────────────────────────────────────────

export type AnuncioColetado = {
  idExterno: string
  formato: "imagem" | "video" | "carrossel" | "texto" | "outro"
  ativo: boolean
  plataformas: string[]
  titulo: string | null
  texto: string | null
  chamada: string | null
  link: string | null
  midiaUrl: string | null
  inicio: string | null
  fim: string | null
  bruto: Obj
}

const dia = (x: unknown) => texto(x)?.slice(0, 10) ?? null
const PLATAFORMAS_DA_META: Record<string, string> = { FACEBOOK: "facebook", INSTAGRAM: "instagram", MESSENGER: "messenger", AUDIENCE_NETWORK: "audience_network", THREADS: "threads" }

function daMeta(a: Obj): AnuncioColetado | null {
  const id = texto(a.ad_archive_id)
  if (!id) return null
  const s = obj(a.snapshot)
  const cartoes = lista(s.cards)
  const imagens = lista(s.images)
  const videos = lista(s.videos)
  const formatoDaMeta = String(s.display_format ?? "").toUpperCase()
  const formato: AnuncioColetado["formato"] =
    formatoDaMeta === "VIDEO" || videos.length || texto(obj(cartoes[0]).video_preview_image_url)
      ? "video"
      : formatoDaMeta === "CAROUSEL" || formatoDaMeta === "DCO" || formatoDaMeta === "DPA" || cartoes.length > 1
        ? "carrossel"
        : formatoDaMeta === "IMAGE" || imagens.length || cartoes.length
          ? "imagem"
          : formatoDaMeta === "TEXT"
            ? "texto"
            : "outro"
  const c0 = obj(cartoes[0])
  const midiaUrl =
    texto(obj(videos[0]).video_preview_image_url) ??
    texto(obj(imagens[0]).resized_image_url) ??
    texto(obj(imagens[0]).original_image_url) ??
    texto(c0.video_preview_image_url) ??
    texto(c0.resized_image_url) ??
    texto(c0.original_image_url)
  return {
    idExterno: id,
    formato,
    ativo: a.is_active !== false,
    plataformas: lista(a.publisher_platform)
      .map((p) => PLATAFORMAS_DA_META[String(p)] ?? String(p).toLowerCase())
      .filter(Boolean),
    titulo: texto(s.title) ?? texto(c0.title),
    texto: texto(obj(s.body).text) ?? texto(c0.body),
    chamada: texto(s.cta_text) ?? texto(c0.cta_text),
    link: texto(s.link_url) ?? texto(c0.link_url),
    midiaUrl,
    inicio: dia(a.start_date),
    fim: a.is_active === false ? dia(a.end_date) : null,
    bruto: { pagina: texto(a.page_name), variacoes: num(a.collation_count), formato: formatoDaMeta || null },
  }
}

function doGoogle(a: Obj): AnuncioColetado | null {
  const id = texto(a.id)
  if (!id) return null
  const ultima = texto(a.last_shown_datetime)
  // A Central de Transparência não diz "ativo": vale ter aparecido nos últimos 3 dias.
  const ativo = ultima ? Date.now() - new Date(ultima).getTime() < 3 * 86_400_000 : true
  const f = String(a.format ?? "")
  return {
    idExterno: id,
    formato: f === "video" ? "video" : f === "image" ? "imagem" : f === "text" ? "texto" : "outro",
    ativo,
    plataformas: ["google"],
    titulo: null,
    texto: null,
    chamada: null,
    link: texto(a.target_domain) ? `https://${texto(a.target_domain)}` : null,
    midiaUrl: texto(obj(a.image).link),
    inicio: dia(a.first_shown_datetime),
    fim: dia(a.last_shown_datetime),
    bruto: { diasNoAr: num(a.total_days_shown), detalhes: texto(a.details_link) },
  }
}

function doLinkedin(a: Obj): AnuncioColetado | null {
  const id = texto(a.id)
  if (!id) return null
  const c = obj(a.content)
  const t = String(a.ad_type ?? "")
  const itens = lista(c.items)
  return {
    idExterno: id,
    formato: t === "video" ? "video" : t === "carousel" || t === "multi_image" || t === "document" ? "carrossel" : t === "image" ? "imagem" : t === "text" ? "texto" : "outro",
    ativo: true,
    plataformas: ["linkedin"],
    titulo: texto(c.headline) ?? texto(c.title),
    texto: texto(c.description),
    chamada: texto(c.cta) ?? texto(obj(itens[0]).cta),
    link: texto(a.link),
    midiaUrl: texto(c.image) ?? texto(obj(itens[0]).image) ?? texto(lista(c.pages)[0]),
    inicio: null,
    fim: null,
    bruto: { tipo: t || null },
  }
}

/**
 * Os anúncios de um anunciante agora. `completa` diz se a coleta leu a lista inteira (sem próxima página): só assim o
 * ativo que não veio sai da lista.
 */
export async function coletar(m: Mercado, quem: Quem, a: { plataforma: Plataforma; idExterno: string }, paginas = 3): Promise<{ anuncios: AnuncioColetado[]; completa: boolean }> {
  const anuncios: AnuncioColetado[] = []
  let token: string | undefined
  for (let i = 0; i < paginas; i++) {
    let r: Obj
    if (a.plataforma === "meta") {
      r = obj(await m.anuncios("meta_ad_library", { page_id: a.idExterno, country: "BR", active_status: "active", sort_by: "most_recent", next_page_token: token }, 0, quem))
      anuncios.push(...lista(r.ads).map(daMeta).filter((x): x is AnuncioColetado => !!x))
    } else if (a.plataforma === "google") {
      r = obj(await m.anuncios("google_ads_transparency_center", { advertiser_id: a.idExterno, region: "BR", time_period: "last_30_days", num: 100, next_page_token: token }, 0, quem))
      anuncios.push(...lista(r.ad_creatives).map(doGoogle).filter((x): x is AnuncioColetado => !!x))
    } else {
      r = obj(await m.anuncios("linkedin_ad_library", { advertiser: a.idExterno, country: "BR", time_period: "last_30_days", next_page_token: token }, 0, quem))
      // O LinkedIn casa o nome solto: só fica o anúncio do anunciante confirmado.
      anuncios.push(
        ...lista(r.ads)
          .filter((x) => texto(obj(x.advertiser).name) === a.idExterno)
          .map(doLinkedin)
          .filter((x): x is AnuncioColetado => !!x),
      )
    }
    token = texto(obj(r.pagination).next_page_token) ?? undefined
    if (!token) return { anuncios, completa: true }
  }
  return { anuncios, completa: false }
}

// ─── Criativos no Storage ───────────────────────────────────────────────────────────────────────────────────

const TIPOS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }

/** Copia a mídia de cada anúncio para o Storage (até `limite` por vez) e grava o caminho. Devolve quantos copiou. */
export async function copiarCriativos(job: SupabaseClient, plataforma: Plataforma, anunciante: string, faltam: { id: string; midiaUrl: string }[], limite = 30): Promise<number> {
  let copiados = 0
  for (const f of faltam.slice(0, limite)) {
    try {
      const r = await fetch(f.midiaUrl, { signal: AbortSignal.timeout(15_000) })
      const tipo = (r.headers.get("content-type") ?? "").split(";")[0].trim()
      const ext = TIPOS[tipo]
      if (!r.ok || !ext) continue
      const bytes = new Uint8Array(await r.arrayBuffer())
      if (bytes.byteLength > 5 * 1024 * 1024) continue
      const caminho = `${plataforma}/${createHash("sha1").update(anunciante).digest("hex").slice(0, 16)}/${f.id}.${ext}`
      const { error } = await job.storage.from(BUCKET).upload(caminho, bytes, { contentType: tipo, upsert: true, cacheControl: "31536000" })
      if (error) {
        console.error("mercado: criativo", error.message)
        continue
      }
      await job.rpc("mercado_midia_copiada", { p_anuncio: f.id, p_caminho: caminho })
      copiados++
    } catch (e) {
      console.error("mercado: criativo", e instanceof Error ? e.message : e)
    }
  }
  return copiados
}

/** O endereço público do criativo copiado. */
export const urlDoCriativo = (supabaseUrl: string, caminho: string) => `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${BUCKET}/${caminho}`

/** Coleta um anunciante, grava e copia os criativos novos. */
export async function coletarEGravar(m: Mercado, quem: Quem, a: { id: string; plataforma: Plataforma; idExterno: string }): Promise<{ anuncios: number; criativos: number }> {
  const job = m.job!
  let coleta: Awaited<ReturnType<typeof coletar>>
  try {
    coleta = await coletar(m, quem, a)
  } catch (e) {
    await job.rpc("mercado_gravar_anuncios", { p_anunciante: a.id, p_anuncios: [], p_completa: false, p_falha: e instanceof Error ? e.message : "falha" })
    throw e
  }
  const { data, error } = await job.rpc("mercado_gravar_anuncios", { p_anunciante: a.id, p_anuncios: coleta.anuncios, p_completa: coleta.completa, p_falha: null })
  if (error) throw new Error(error.message)
  const criativos = await copiarCriativos(job, a.plataforma, a.idExterno, (data ?? []) as { id: string; midiaUrl: string }[])
  return { anuncios: coleta.anuncios.length, criativos }
}
