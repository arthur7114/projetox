import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto"

// Token das fontes cifrado com AES-256-GCM (ADR-002 › fase 2). A chave (CHAVE_DOS_TOKENS, 32 bytes em base64) fica só
// no ambiente da API: quem lê o banco, até com a chave secreta do Supabase, vê só o texto cifrado.
// Formato: v1.<iv>.<tag>.<cifrado>, em base64url.

export type Cofre = {
  cifrar: (texto: string) => string
  decifrar: (guardado: string) => string
  /** HMAC para assinar o estado do login na fonte, com uma chave derivada (não é a de cifrar). */
  assinar: (dados: string) => string
  conferir: (dados: string, assinatura: string) => boolean
}

export function criarCofre(chaveBase64: string): Cofre {
  const chave = Buffer.from(chaveBase64, "base64")
  if (chave.length !== 32) throw new Error("CHAVE_DOS_TOKENS precisa ter 32 bytes em base64")
  const chaveDeAssinar = createHmac("sha256", chave).update("estado-do-login").digest()

  return {
    cifrar(texto) {
      const iv = randomBytes(12)
      const c = createCipheriv("aes-256-gcm", chave, iv)
      const cifrado = Buffer.concat([c.update(texto, "utf8"), c.final()])
      return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), cifrado.toString("base64url")].join(".")
    },
    decifrar(guardado) {
      const [versao, iv, tag, cifrado] = guardado.split(".")
      if (versao !== "v1" || !iv || !tag || !cifrado) throw new Error("token guardado em formato desconhecido")
      const d = createDecipheriv("aes-256-gcm", chave, Buffer.from(iv, "base64url"))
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

/** Estado do login na fonte: quem pediu, para qual empresa, de onde, até quando. Assinado; vale 10 minutos. */
export type EstadoDoLogin = { empresa: string; pessoa: string; origem: string; expira: number }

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
