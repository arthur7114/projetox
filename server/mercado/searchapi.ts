import type { ConfigDaSearchApi } from "../ambiente.js"

// Cliente da SearchAPI (PD-111): as bibliotecas de anúncios da Meta, do Google (Central de Transparência) e do
// LinkedIn, todas com o Brasil como região. Só a busca com resposta 200 é cobrada; o preço de entrada é US$ 40 por
// 10 mil buscas, e é ele que entra na medição (`CUSTO_DA_BUSCA`). A chave vai no cabeçalho, nunca no endereço (não
// aparece em log).

/** US$ por busca no plano de entrada (US$ 40 / 10 mil). */
export const CUSTO_DA_BUSCA = 0.004

export class ErroDaSearchApi extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = "ErroDaSearchApi"
    this.status = status
  }
  get recusado() {
    return this.status === 401 || this.status === 403
  }
  get semSaldo() {
    return this.status === 402 || this.status === 429
  }
}

export type Parametros = Record<string, string | number | undefined>

export function criarSearchApi(config: ConfigDaSearchApi, buscar: typeof fetch = fetch) {
  return {
    async buscar<T = Record<string, unknown>>(engine: string, parametros: Parametros): Promise<T> {
      const q = new URLSearchParams({ engine })
      for (const [k, v] of Object.entries(parametros)) if (v !== undefined && v !== "") q.set(k, String(v))
      const r = await buscar(`${config.url}?${q}`, {
        headers: { Authorization: `Bearer ${config.chave}` },
        signal: AbortSignal.timeout(60_000),
      })
      const json = (await r.json().catch(() => null)) as (T & { error?: string }) | null
      if (!r.ok || !json || json.error) throw new ErroDaSearchApi(json?.error ?? `HTTP ${r.status}`, r.status)
      return json
    },
  }
}

export type SearchApi = ReturnType<typeof criarSearchApi>
