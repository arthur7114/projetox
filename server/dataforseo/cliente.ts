// Cliente da DataForSEO (v3), compartilhado pelo Mercado e pelo Monitor de GEO (PD-111). Basic auth com o login e a
// senha da API; o corpo é uma lista de tarefas e a resposta, um envelope `{ status_code, tasks[] }`. Erro de tarefa não
// derruba o HTTP: o envelope vem 20000 com `tasks[i].status_code` de erro, então cada tarefa é conferida. O custo de
// cada tarefa (`cost`, em US$) volta junto, para a medição.

export type ConfigDaDataForSeo = { login: string; senha: string; url: string }

export class ErroDaDataForSeo extends Error {
  readonly codigo: number | null
  constructor(message: string, codigo: number | null) {
    super(message)
    this.name = "ErroDaDataForSeo"
    this.codigo = codigo
  }

  /** Sem saldo ou sem pagamento na conta da DataForSEO: não adianta tentar de novo. */
  get semSaldo() {
    return this.codigo === 40200 || this.codigo === 40210
  }
  /** Login ou senha recusados. */
  get recusado() {
    return this.codigo === 40100 || this.codigo === 401
  }
  /** A conta da DataForSEO ainda não foi verificada (e-mail e telefone no painel dela): toda tarefa volta recusada. */
  get naoVerificada() {
    return this.codigo === 40104
  }
  /**
   * A conta recusou (401xx: login, conta não verificada · 402xx: saldo, pagamento): é falha da plataforma, não da
   * empresa, e nenhuma outra tarefa passa até o time resolver (PD-221).
   */
  get contaParada() {
    return this.codigo !== null && this.codigo >= 40100 && this.codigo <= 40299
  }
  /** A busca não achou nada (domínio sem dado, palavra sem volume): resultado vazio, não falha. */
  get semResultado() {
    return this.codigo === 40102
  }
}

export type TarefaDaDataForSeo<T> = { id: string; custo: number; resultado: T[] }

type Envelope = {
  status_code?: number
  status_message?: string
  cost?: number
  tasks?: { id?: string; status_code?: number; status_message?: string; cost?: number; result?: unknown[] | null }[]
}

const OK = new Set([20000, 20100])

export function criarDataForSeo(config: ConfigDaDataForSeo, buscar: typeof fetch = fetch) {
  const base = `${config.url.replace(/\/+$/, "")}/v3/`
  const autorizacao = `Basic ${Buffer.from(`${config.login}:${config.senha}`).toString("base64")}`

  async function chamar<T>(caminho: string, init: { method: "GET" | "POST"; corpo?: unknown }): Promise<TarefaDaDataForSeo<T>[]> {
    const r = await buscar(base + caminho.replace(/^\/+/, ""), {
      method: init.method,
      headers: { Authorization: autorizacao, ...(init.corpo !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init.corpo === undefined ? undefined : JSON.stringify(init.corpo),
      signal: AbortSignal.timeout(120_000),
    })
    const env = (await r.json().catch(() => null)) as Envelope | null
    if (!r.ok || !env) throw new ErroDaDataForSeo(env?.status_message ?? `HTTP ${r.status}`, env?.status_code ?? r.status)
    if (env.status_code && !OK.has(env.status_code)) throw new ErroDaDataForSeo(env.status_message ?? "falha", env.status_code)
    return (env.tasks ?? []).map((t) => {
      if (t.status_code && !OK.has(t.status_code)) {
        const e = new ErroDaDataForSeo(t.status_message ?? "falha", t.status_code)
        // Sem resultado é resposta vazia (e cobrada pelo custo que vier).
        if (!e.semResultado) throw e
        return { id: t.id ?? "", custo: Number(t.cost ?? 0), resultado: [] }
      }
      return { id: t.id ?? "", custo: Number(t.cost ?? 0), resultado: (t.result ?? []) as T[] }
    })
  }

  return {
    /** POST de tarefas (live devolve o resultado; task_post devolve o id da tarefa). */
    postar: <T = unknown>(caminho: string, tarefas: unknown[]) => chamar<T>(caminho, { method: "POST", corpo: tarefas }),
    /** GET (resultado de tarefa da fila, resumo do On-Page). */
    ler: <T = unknown>(caminho: string) => chamar<T>(caminho, { method: "GET" }),
  }
}

export type DataForSeo = ReturnType<typeof criarDataForSeo>
