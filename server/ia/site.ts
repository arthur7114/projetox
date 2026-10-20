import { lookup } from "node:dns/promises"
import { isIP } from "node:net"

// Ler o site da empresa para a IA gerar o dossiê (PD-129). O endereço vem da pessoa, então a API só busca na internet
// pública: http ou https nas portas de sempre, nada que resolva para rede interna (localhost, 10/8, 192.168/16, metadados
// da nuvem...), no máximo 3 redirecionamentos conferidos um a um, 8 s e 1,5 MB por página. Volta só texto.

const LIMITE_DE_BYTES = 1_500_000
const TEMPO = 8_000

export type PaginaLida = { url: string; titulo: string; descricao: string; texto: string; links: string[] }

/** "escale.com.br" → "https://escale.com.br/". Nulo se não for um endereço aceitável. */
export function normalizarSite(entrada: string): URL | null {
  const t = entrada.trim()
  if (!t || t.length > 300) return null
  try {
    const url = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`)
    if (url.protocol !== "https:" && url.protocol !== "http:") return null
    if (url.username || url.password) return null
    if (url.port && url.port !== "80" && url.port !== "443") return null
    if (!url.hostname.includes(".") || isIP(url.hostname)) return null
    url.hash = ""
    return url
  } catch {
    return null
  }
}

function ipPrivado(ip: string): boolean {
  const v = ip.toLowerCase().replace(/^::ffff:/, "")
  if (isIP(v) === 4) {
    const [a, b] = v.split(".").map(Number)
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224
  }
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("ff")
}

async function hostPublico(host: string): Promise<boolean> {
  try {
    const enderecos = await lookup(host, { all: true, verbatim: true })
    return enderecos.length > 0 && enderecos.every((e) => !ipPrivado(e.address))
  } catch {
    return false
  }
}

async function lerCorpo(r: Response): Promise<string> {
  const leitor = r.body?.getReader()
  if (!leitor) return ""
  const partes: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await leitor.read()
    if (done || !value) break
    total += value.byteLength
    if (total > LIMITE_DE_BYTES) {
      await leitor.cancel()
      break
    }
    partes.push(value)
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(partes))
}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }
const decodificar = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTIDADES[n.toLowerCase()] ?? m)

const meta = (html: string, nome: string) =>
  decodificar(
    html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${nome}["'][^>]*content=["']([^"']*)["']`, "i"))?.[1] ??
      html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${nome}["']`, "i"))?.[1] ??
      "",
  ).trim()

/** Texto visível da página, sem script, estilo nem navegação repetida, até `max` caracteres. */
export function extrairTexto(html: string, base: URL, max = 7000): Omit<PaginaLida, "url"> {
  const titulo = decodificar(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim()
  const descricao = meta(html, "description") || meta(html, "og:description")
  const links = [...html.matchAll(/<a[^>]+href=["']([^"'#]+)["']/gi)]
    .map((m) => {
      try {
        return new URL(decodificar(m[1]), base)
      } catch {
        return null
      }
    })
    .filter((u): u is URL => !!u && u.hostname === base.hostname && (u.protocol === "https:" || u.protocol === "http:"))
    .map((u) => `${u.origin}${u.pathname}`)
  const texto = decodificar(
    html
      .replace(/<(script|style|noscript|svg|template|iframe)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/section|\/article)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l, i, todas) => l.length > 1 && todas.indexOf(l) === i)
    .join("\n")
    .slice(0, max)
  return { titulo, descricao, texto, links: [...new Set(links)] }
}

/** Busca uma página pública. Nulo quando não deu (fora do ar, bloqueado, não é HTML, rede interna). */
export async function lerPagina(endereco: URL): Promise<PaginaLida | null> {
  let url = endereco
  for (let saltos = 0; saltos <= 3; saltos++) {
    if (!(await hostPublico(url.hostname))) return null
    let r: Response
    try {
      r = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(TEMPO),
        headers: { "User-Agent": "Mozilla/5.0 (compatible; TheGrowthOS/1.0; +https://os.thegrowthco.com.br)", Accept: "text/html,application/xhtml+xml" },
      })
    } catch {
      return null
    }
    if (r.status >= 300 && r.status < 400) {
      const proximo = r.headers.get("location")
      const seguinte = proximo ? normalizarSite(new URL(proximo, url).toString()) : null
      if (!seguinte) return null
      url = seguinte
      continue
    }
    if (!r.ok || !/html/i.test(r.headers.get("content-type") ?? "")) return null
    return { url: url.toString(), ...extrairTexto(await lerCorpo(r), url) }
  }
  return null
}

const PAGINAS_DO_NEGOCIO = /(sobre|about|quem-somos|empresa|institucional|produtos|servicos|serviços|solucoes|soluções|planos|precos|preços)/i

/** A página inicial e até duas internas que contam o negócio (sobre, produtos, serviços, planos). */
export async function lerSite(endereco: URL): Promise<PaginaLida[]> {
  const inicial = await lerPagina(endereco)
  if (!inicial) return []
  const extras = inicial.links.filter((l) => PAGINAS_DO_NEGOCIO.test(new URL(l).pathname)).slice(0, 2)
  const lidas = await Promise.all(extras.map((l) => lerPagina(new URL(l))))
  return [inicial, ...lidas.filter((p): p is PaginaLida => !!p)]
}
