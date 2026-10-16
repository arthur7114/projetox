import { createHash, randomBytes } from "node:crypto"

// O link público do dashboard (PD-091 · contrato 16.3): um token aleatório de 32 bytes no endereço; o banco guarda só o
// sha256 dele (`links_de_dashboard.token_hash`), então o link só aparece uma vez, na resposta de Compartilhar.

export const PERIODOS_DO_LINK = ["7d", "30d", "mes", "mes_anterior"] as const
export type PeriodoDoLink = (typeof PERIODOS_DO_LINK)[number]

export const ROTULO_DO_PERIODO: Record<PeriodoDoLink, string> = { "7d": "Últimos 7 dias", "30d": "Últimos 30 dias", mes: "Este mês", mes_anterior: "Mês passado" }

/** 32 bytes em base64url: 43 caracteres. */
export const FORMATO_DO_TOKEN = /^[A-Za-z0-9_-]{43}$/

export const novoToken = () => randomBytes(32).toString("base64url")

/** O hash como o PostgREST manda um bytea: "\x" + hexadecimal. */
export const hashDoToken = (token: string) => `\\x${createHash("sha256").update(token, "utf8").digest("hex")}`

/**
 * Limite simples por chave (IP) em memória: até `maximo` pedidos por janela. Na Vercel cada instância conta o seu; serve
 * para segurar quem varre links, não como cota.
 */
export function limitador(maximo: number, janelaMs: number) {
  const contas = new Map<string, { n: number; ate: number }>()
  return (chave: string): boolean => {
    const agora = Date.now()
    if (contas.size > 5000) for (const [k, v] of contas) if (v.ate <= agora) contas.delete(k)
    const c = contas.get(chave)
    if (!c || c.ate <= agora) {
      contas.set(chave, { n: 1, ate: agora + janelaMs })
      return true
    }
    c.n += 1
    return c.n <= maximo
  }
}
