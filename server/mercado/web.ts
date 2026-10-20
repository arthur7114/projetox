import { createHash } from "node:crypto"
import { lookup } from "node:dns/promises"
import { isIP } from "node:net"

// Leitura de páginas públicas para o Mercado (blog do concorrente, sites e perfis monitorados, o site para o dossiê).
// O endereço vem da pessoa, então a leitura se protege: só http(s), nada de rede interna (o nome é resolvido e
// conferido a cada salto), até 3 redirecionamentos conferidos, 10 s e 1,5 MB.

const AGENTE = "Mozilla/5.0 (compatible; TheGrowthBot/1.0; +https://os.thegrowthco.com.br)"

function ipInterno(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase()
    if (v.startsWith("::ffff:")) return ipInterno(v.slice(7))
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80")
  }
  const [a, b] = ip.split(".").map(Number)
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
}

async function enderecoPermitido(url: URL): Promise<boolean> {
  if (url.protocol !== "https:" && url.protocol !== "http:") return false
  if (url.username || url.password) return false
  const host = url.hostname.replace(/^\[|\]$/g, "")
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) return false
  if (isIP(host)) return !ipInterno(host)
  try {
    const ips = await lookup(host, { all: true })
    return ips.length > 0 && ips.every((x) => !ipInterno(x.address))
  } catch {
    return false
  }
}

export type Pagina = { url: string; tipo: string; corpo: string }

/** O conteúdo de uma página pública (texto), ou nulo se não deu (fora do ar, bloqueado, endereço interno). */
export async function buscarPagina(endereco: string): Promise<Pagina | null> {
  let url: URL
  try {
    url = new URL(endereco)
  } catch {
    return null
  }
  for (let salto = 0; salto < 4; salto++) {
    if (!(await enderecoPermitido(url))) return null
    let r: Response
    try {
      r = await fetch(url, { redirect: "manual", headers: { "User-Agent": AGENTE, Accept: "text/html,application/xhtml+xml,application/xml,application/rss+xml;q=0.9,*/*;q=0.5" }, signal: AbortSignal.timeout(10_000) })
    } catch {
      return null
    }
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      try {
        url = new URL(r.headers.get("location")!, url)
      } catch {
        return null
      }
      continue
    }
    if (!r.ok || !r.body) return null
    const leitor = r.body.getReader()
    const partes: Uint8Array[] = []
    let total = 0
    while (total < 1_500_000) {
      const { done, value } = await leitor.read()
      if (done) break
      partes.push(value)
      total += value.byteLength
    }
    void leitor.cancel().catch(() => undefined)
    const bytes = new Uint8Array(total)
    let i = 0
    for (const p of partes) {
      bytes.set(p.subarray(0, Math.min(p.byteLength, total - i)), i)
      i += p.byteLength
    }
    return { url: url.toString(), tipo: r.headers.get("content-type") ?? "", corpo: new TextDecoder("utf-8", { fatal: false }).decode(bytes) }
  }
  return null
}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }
export const semHtml = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
        return Number.isFinite(n) ? String.fromCodePoint(n) : m
      }
      return ENTIDADES[e.toLowerCase()] ?? m
    })
    .replace(/\s+/g, " ")
    .trim()

const meta = (html: string, nome: string) =>
  html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${nome}["'][^>]*content=["']([^"']*)["']`, "i"))?.[1] ??
  html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${nome}["']`, "i"))?.[1] ??
  null

/** Título, descrição, os títulos de seção e o texto da página (para o dossiê e para o site monitorado). */
export function lerPagina(p: Pagina) {
  const html = p.corpo
  const titulo = semHtml(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "") || null
  const descricao = semHtml(meta(html, "description") ?? meta(html, "og:description") ?? "") || null
  const secoes = [...html.matchAll(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => semHtml(m[2])).filter((t) => t.length > 2 && t.length < 200)
  const corpo = semHtml(html.match(/<body[\s\S]*<\/body>/i)?.[0] ?? html)
  return { titulo, descricao, secoes: [...new Set(secoes)].slice(0, 30), texto: corpo.slice(0, 8000) }
}

export const assinatura = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 32)

export type ItemDoFeed = { titulo: string; url: string; data: string | null }

/** Itens de um RSS ou Atom, os mais novos primeiro. */
export function lerFeed(xml: string): ItemDoFeed[] {
  const blocos = [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map((m) => m[0])
  return blocos
    .map((b) => {
      const titulo = semHtml(b.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "")
      const link = b.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i)?.[1] ?? semHtml(b.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] ?? "")
      const quando = semHtml(b.match(/<(pubDate|published|updated|dc:date)[^>]*>([\s\S]*?)<\/\1>/i)?.[2] ?? "")
      const d = quando ? new Date(quando) : null
      return { titulo, url: link, data: d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : null }
    })
    .filter((i) => i.titulo && /^https?:\/\//.test(i.url))
    .sort((a, b) => (b.data ?? "").localeCompare(a.data ?? ""))
}

/** Os temas mais novos do blog de um site: pelo feed (anunciado na página ou nos caminhos de costume) ou pelo sitemap. */
export async function ultimosDoBlog(endereco: string, quantos = 5): Promise<ItemDoFeed[] | null> {
  const pagina = await buscarPagina(endereco)
  const base = new URL(pagina?.url ?? endereco)
  const candidatos: string[] = []
  if (pagina) {
    if (/xml|rss|atom/i.test(pagina.tipo) || /^\s*<\?xml|<rss|<feed/i.test(pagina.corpo.slice(0, 500))) {
      const itens = lerFeed(pagina.corpo)
      if (itens.length) return itens.slice(0, quantos)
    }
    for (const m of pagina.corpo.matchAll(/<link[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/gi)) {
      const href = m[0].match(/href=["']([^"']+)["']/i)?.[1]
      if (href) candidatos.push(new URL(href, base).toString())
    }
  }
  const raiz = `${base.protocol}//${base.host}`
  const caminho = base.pathname.replace(/\/+$/, "")
  for (const c of [`${raiz}${caminho}/feed`, `${raiz}/feed`, `${raiz}/blog/feed`, `${raiz}/rss`, `${raiz}/rss.xml`, `${raiz}/feed.xml`, `${raiz}/atom.xml`, `${raiz}/blog/rss.xml`]) {
    if (!candidatos.includes(c)) candidatos.push(c)
  }
  for (const c of candidatos.slice(0, 8)) {
    const f = await buscarPagina(c)
    if (!f) continue
    const itens = lerFeed(f.corpo)
    if (itens.length) return itens.slice(0, quantos)
  }
  // Sem feed: o sitemap dos posts (WordPress e afins), pelo lastmod.
  for (const s of [`${raiz}/post-sitemap.xml`, `${raiz}/sitemap.xml`]) {
    const mapa = await buscarPagina(s)
    if (!mapa) continue
    const urls = [...mapa.corpo.matchAll(/<url>([\s\S]*?)<\/url>/gi)]
      .map((m) => ({ url: semHtml(m[1].match(/<loc>([\s\S]*?)<\/loc>/i)?.[1] ?? ""), data: semHtml(m[1].match(/<lastmod>([\s\S]*?)<\/lastmod>/i)?.[1] ?? "").slice(0, 10) || null }))
      .filter((u) => /\/(blog|artigos?|posts?|conteudos?|noticias?)\/./i.test(u.url) || s.includes("post-sitemap"))
      .sort((a, b) => (b.data ?? "").localeCompare(a.data ?? ""))
    if (urls.length) {
      return urls.slice(0, quantos).map((u) => {
        const slug = decodeURIComponent(u.url.replace(/\/+$/, "").split("/").pop() ?? "")
        const titulo = slug.replace(/[-_]+/g, " ").replace(/\.\w+$/, "")
        return { titulo: titulo.charAt(0).toUpperCase() + titulo.slice(1), url: u.url, data: u.data }
      })
    }
  }
  return pagina ? [] : null
}
