import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto"

// Token das fontes cifrado com AES-256-GCM (ADR-002 › fase 2). A chave (CHAVE_DOS_TOKENS, 32 bytes em base64) fica só
// no ambiente da API: quem lê o banco, até com a chave secreta do Supabase, vê só o texto cifrado.
// Formato: v1.<iv>.<tag>.<cifrado>, em base64url.
//
// Com `contexto` (a chave da IA, presa ao espaço: `ia:<espaço>`), o contexto entra como dado autenticado (AAD) e o
// formato é v2: o texto cifrado só abre com o mesmo contexto. Quem copia o cifrado de um espaço para outro (o banco
// entrega o cifrado a quem é da empresa) não consegue usá-lo lá. Sem contexto, só v1; com contexto, só v2.

export type Cofre = {
  cifrar: (texto: string, contexto?: string) => string
  decifrar: (guardado: string, contexto?: string) => string
  /** HMAC para assinar o estado do login na fonte, com uma chave derivada (não é a de cifrar). */
  assinar: (dados: string) => string
  conferir: (dados: string, assinatura: string) => boolean
}

export function criarCofre(chaveBase64: string): Cofre {
  const chave = Buffer.from(chaveBase64, "base64")
  if (chave.length !== 32) throw new Error("CHAVE_DOS_TOKENS precisa ter 32 bytes em base64")
  const chaveDeAssinar = createHmac("sha256", chave).update("estado-do-login").digest()

  return {
    cifrar(texto, contexto) {
      const iv = randomBytes(12)
      const c = createCipheriv("aes-256-gcm", chave, iv)
      if (contexto !== undefined) c.setAAD(Buffer.from(contexto, "utf8"))
      const cifrado = Buffer.concat([c.update(texto, "utf8"), c.final()])
      const versao = contexto === undefined ? "v1" : "v2"
      return [versao, iv.toString("base64url"), c.getAuthTag().toString("base64url"), cifrado.toString("base64url")].join(".")
    },
    decifrar(guardado, contexto) {
      const [versao, iv, tag, cifrado] = guardado.split(".")
      if (versao !== (contexto === undefined ? "v1" : "v2") || !iv || !tag || !cifrado) throw new Error("token guardado em formato desconhecido")
      const d = createDecipheriv("aes-256-gcm", chave, Buffer.from(iv, "base64url"))
      if (contexto !== undefined) d.setAAD(Buffer.from(contexto, "utf8"))
      d.setAuthTag(Buffer.from(tag, "base64url"))
      return Buffer.concat([d.update(Buffer.from(cifrado, "base64url")), d.final()]).toString("utf8")
    },
    assinar(dados) {
      return createHmac("sha256", chaveDeAssinar).update(dados).digest("base64url")
    },
    conferir(dados, assinatura) {
      const esperado = createHmac("sha256", chaveDeAssinar).update(dados).digest()
      const recebido = Buffer.from(assinatura, "base64url")
      return esperado.length === recebido.length && timingSafeEqual(esperado, recebido)
    },
  }
}

/**
 * Estado do login na fonte: quem pediu, para qual empresa, de onde, até quando. Assinado; vale 10 minutos. `fonte`: o
 * GA4 e o Search Console voltam pelo mesmo retorno do Google, e o estado diz qual das duas pediu.
 */
export type EstadoDoLogin = { empresa: string; pessoa: string; origem: string; expira: number; fonte?: string }

export function criarEstado(cofre: Cofre, e: Omit<EstadoDoLogin, "expira">): string {
  const dados = Buffer.from(JSON.stringify({ ...e, expira: Date.now() + 10 * 60_000, n: randomBytes(8).toString("hex") })).toString("base64url")
  return `${dados}.${cofre.assinar(dados)}`
}

export function lerEstado(cofre: Cofre, estado: string | undefined): EstadoDoLogin | null {
  const [dados, assinatura] = (estado ?? "").split(".")
  if (!dados || !assinatura || !cofre.conferir(dados, assinatura)) return null
  try {
    const e = JSON.parse(Buffer.from(dados, "base64url").toString("utf8")) as EstadoDoLogin
    return typeof e.empresa === "string" && typeof e.pessoa === "string" && typeof e.origem === "string" && e.expira > Date.now() ? e : null
  } catch {
    return null
  }
}
