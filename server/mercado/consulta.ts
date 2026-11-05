import { createHash } from "node:crypto"

import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente } from "../ambiente.js"
import { bancoDoJob } from "../banco.js"
import { criarDataForSeo, ErroDaDataForSeo, type DataForSeo } from "../dataforseo/cliente.js"
import { EMPRESA_DA_DEMONSTRACAO, respostaDaDemonstracao } from "./demonstracao.js"
import { CUSTO_DA_BUSCA, criarSearchApi, ErroDaSearchApi, semResultado, type Parametros, type SearchApi } from "./searchapi.js"

// Toda consulta paga do Mercado passa por aqui (PD-115): o cache compartilhado entre espaços (`interno.mercado_cache`,
// chave = fornecedor · endpoint · parâmetros), o limite mensal do espaço e a medição de cada chamada
// (`interno.uso_do_mercado`, com o custo que o fornecedor devolve). A tela nunca vê custo: vê o dado, "Configuração
// pendente" ou "Limite do mês".
//
// Validade do cache (o plano de 20/10): posições e domínio, 7 dias; métricas de palavra-chave, 30; Google Trends e
// notícias, 1; busca de página que anuncia, 30.

export const VALIDADE = { posicoes: 7, palavra: 30, tendencias: 1, paginas: 30 } as const

/** Por que a consulta não aconteceu; a rota devolve o código e a tela escolhe o texto. */
export class ErroDoMercado extends Error {
  readonly codigo: "mercado_sem_configuracao" | "limite_do_mes" | "fornecedor_indisponivel" | "fornecedor_sem_saldo" | "fornecedor_nao_verificado" | "fornecedor_recusou"
  constructor(codigo: ErroDoMercado["codigo"]) {
    super(codigo)
    this.name = "ErroDoMercado"
    this.codigo = codigo
  }
}

export type Quem = { empresa: string | null; pessoa?: string | null; espaco?: string | null }

/** JSON com as chaves em ordem: os mesmos parâmetros dão a mesma chave de cache. */
function estavel(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(estavel).join(",")}]`
  if (v && typeof v === "object") {
    return `{${Object.keys(v)
      .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${estavel((v as Record<string, unknown>)[k])}`)
      .join(",")}}`
  }
  return JSON.stringify(v)
}

export const chaveDoCache = (fornecedor: string, endpoint: string, parametros: unknown) =>
  createHash("sha256").update(`${fornecedor}|${endpoint}|${estavel(parametros)}`).digest("hex")

export type Mercado = ReturnType<typeof criarMercado>

/**
 * As peças do Mercado para este ambiente. `job` é o banco com a chave secreta (cache, medição, coleta); sem ele, ou sem
 * o fornecedor, a consulta diz `mercado_sem_configuracao`.
 */
export function criarMercado(ambiente: Ambiente) {
  const job: SupabaseClient | null = ambiente.fontes ? bancoDoJob(ambiente, ambiente.fontes.chaveSecreta) : null
  const dataforseo: DataForSeo | null = ambiente.dataforseo ? criarDataForSeo(ambiente.dataforseo) : null
  const searchapi: SearchApi | null = ambiente.searchapi ? criarSearchApi(ambiente.searchapi) : null

  async function registrar(quem: Quem, fornecedor: string, endpoint: string, custo: number, doCache: boolean) {
    if (!job) return
    const { error } = await job.rpc("mercado_registrar_uso", {
      p_empresa: quem.empresa,
      p_fornecedor: fornecedor,
      p_endpoint: endpoint,
      p_custo: Number(custo.toFixed(6)),
      p_do_cache: doCache,
      p_pessoa: quem.pessoa ?? null,
      p_espaco: quem.espaco ?? null,
    })
    if (error) console.error("mercado: uso", error.message)
  }

  async function podeGastar(quem: Quem): Promise<boolean> {
    if (!job || !quem.empresa) return true
    const { data, error } = await job.rpc("mercado_pode_gastar", { p_empresa: quem.empresa })
    if (error) {
      console.error("mercado: limite", error.message)
      return false
    }
    return data === true
  }

  /** Lê do cache ou chama o fornecedor (dentro do limite), grava o cache e mede. */
  async function comCache<T>(fornecedor: "dataforseo" | "searchapi", endpoint: string, parametros: unknown, validadeDias: number, quem: Quem, chamar: () => Promise<{ dado: T; custo: number }>): Promise<T> {
    if (!job) throw new ErroDoMercado("mercado_sem_configuracao")
    const chave = chaveDoCache(fornecedor, endpoint, parametros)
    const { data: guardado } = await job.rpc("mercado_cache_ler", { p_chave: chave })
    if (guardado !== null && guardado !== undefined) {
      const g = guardado as { dado: T; custo?: number }
      await registrar(quem, fornecedor, endpoint, Number(g.custo ?? 0), true)
      return g.dado
    }
    if (!(await podeGastar(quem))) throw new ErroDoMercado("limite_do_mes")
    let r: { dado: T; custo: number }
    try {
      r = await chamar()
    } catch (e) {
      // O que é da conta da plataforma no fornecedor (saldo, verificação, senha): não adianta tentar de novo, e a tela diz qual.
      if (e instanceof ErroDaDataForSeo || e instanceof ErroDaSearchApi) {
        const codigo = e.semSaldo ? "fornecedor_sem_saldo" : e instanceof ErroDaDataForSeo && e.naoVerificada ? "fornecedor_nao_verificado" : e.recusado ? "fornecedor_recusou" : null
        if (codigo) {
          console.error(`mercado: ${fornecedor} recusou (${e instanceof ErroDaDataForSeo ? e.codigo : e.status})`, e.message)
          throw new ErroDoMercado(codigo)
        }
      }
      console.error(`mercado: ${fornecedor} ${endpoint}`, e instanceof Error ? e.message : e)
      throw new ErroDoMercado("fornecedor_indisponivel")
    }
    await registrar(quem, fornecedor, endpoint, r.custo, false)
    const { error } = await job.rpc("mercado_cache_gravar", {
      p_chave: chave,
      p_fornecedor: fornecedor,
      p_endpoint: endpoint,
      p_resposta: { dado: r.dado, custo: r.custo },
      p_custo: r.custo,
      p_validade: `${validadeDias} days`,
    })
    if (error) console.error("mercado: cache", error.message)
    return r.dado
  }

  return {
    job,
    configurado: { seo: Boolean(job && dataforseo), anuncios: Boolean(job && searchapi) },

    /** Uma tarefa live da DataForSEO; devolve o `result` da tarefa (lista). */
    async seo<T = Record<string, unknown>>(endpoint: string, tarefa: Record<string, unknown>, validadeDias: number, quem: Quem): Promise<T[]> {
      // A conta de demonstração (PD-231) não chama a DataForSEO: a resposta inventada sai no mesmo formato, sem custo.
      if (quem.empresa === EMPRESA_DA_DEMONSTRACAO) return respostaDaDemonstracao(endpoint, tarefa) as T[]
      if (!dataforseo) throw new ErroDoMercado("mercado_sem_configuracao")
      return comCache<T[]>("dataforseo", endpoint, tarefa, validadeDias, quem, async () => {
        const [t] = await dataforseo.postar<T>(endpoint, [tarefa])
        return { dado: t?.resultado ?? [], custo: t?.custo ?? 0 }
      })
    },

    /** DataForSEO sem cache (fila do On-Page: postar a tarefa e ler o andamento), medida do mesmo jeito. */
    async seoSemCache<T = Record<string, unknown>>(endpoint: string, corpo: Record<string, unknown>[] | null, quem: Quem): Promise<{ id: string; resultado: T[] }> {
      if (!dataforseo || !job) throw new ErroDoMercado("mercado_sem_configuracao")
      if (corpo && !(await podeGastar(quem))) throw new ErroDoMercado("limite_do_mes")
      try {
        const [t] = corpo ? await dataforseo.postar<T>(endpoint, corpo) : await dataforseo.ler<T>(endpoint)
        if (t && t.custo > 0) await registrar(quem, "dataforseo", endpoint.replace(/\/[0-9a-f-]{20,}$/i, "/:id"), t.custo, false)
        return { id: t?.id ?? "", resultado: t?.resultado ?? [] }
      } catch (e) {
        if (e instanceof ErroDaDataForSeo && (e.semSaldo || e.recusado)) throw new ErroDoMercado("fornecedor_sem_saldo")
        console.error(`mercado: dataforseo ${endpoint}`, e instanceof Error ? e.message : e)
        throw new ErroDoMercado("fornecedor_indisponivel")
      }
    },

    /** Uma busca na SearchAPI. `validadeDias` 0 = sem cache (a coleta diária quer o de hoje). */
    async anuncios<T = Record<string, unknown>>(engine: string, parametros: Parametros, validadeDias: number, quem: Quem): Promise<T> {
      if (!searchapi) throw new ErroDoMercado("mercado_sem_configuracao")
      const chamar = async () => {
        const dado = await searchapi.buscar<T>(engine, parametros)
        return { dado, custo: semResultado(dado) ? 0 : CUSTO_DA_BUSCA }
      }
      if (validadeDias > 0) return comCache<T>("searchapi", engine, parametros, validadeDias, quem, chamar)
      if (!(await podeGastar(quem))) throw new ErroDoMercado("limite_do_mes")
      try {
        const r = await chamar()
        await registrar(quem, "searchapi", engine, r.custo, false)
        return r.dado
      } catch (e) {
        if (e instanceof ErroDaSearchApi && (e.semSaldo || e.recusado)) throw new ErroDoMercado("fornecedor_sem_saldo")
        console.error(`mercado: searchapi ${engine}`, e instanceof Error ? e.message : e)
        throw new ErroDoMercado("fornecedor_indisponivel")
      }
    },

    /** O custo da IA do dossiê do concorrente entra na mesma medição (fornecedor openrouter). */
    registrarIa: (quem: Quem, custo: number) => registrar(quem, "openrouter", "dossie_concorrente", custo, false),

    /** Dólar → real pela PTAX de venda do Banco Central (o último dia útil), guardada 12 h. Nula se o BC não responder. */
    async cambio(): Promise<number | null> {
      if (!job) return null
      const chave = chaveDoCache("bcb", "ptax", {})
      const { data: guardado } = await job.rpc("mercado_cache_ler", { p_chave: chave })
      if (typeof (guardado as { dado?: unknown } | null)?.dado === "number") return (guardado as { dado: number }).dado
      try {
        const fmt = (d: Date) => `${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}-${d.getUTCFullYear()}`
        const ate = new Date()
        const de = new Date(ate.getTime() - 10 * 86_400_000)
        const url =
          "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao1/odata/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)" +
          `?@dataInicial='${fmt(de)}'&@dataFinalCotacao='${fmt(ate)}'&$format=json&$select=cotacaoVenda,dataHoraCotacao`
        const r = await fetch(url, { signal: AbortSignal.timeout(10_000) })
        const j = (await r.json()) as { value?: { cotacaoVenda: number; dataHoraCotacao: string }[] }
        const ultima = (j.value ?? []).sort((a, b) => a.dataHoraCotacao.localeCompare(b.dataHoraCotacao)).at(-1)?.cotacaoVenda
        if (!ultima || !Number.isFinite(ultima)) return null
        await job.rpc("mercado_cache_gravar", { p_chave: chave, p_fornecedor: "bcb", p_endpoint: "ptax", p_resposta: { dado: ultima, custo: 0 }, p_custo: 0, p_validade: "12 hours" })
        return ultima
      } catch (e) {
        console.error("mercado: câmbio", e instanceof Error ? e.message : e)
        return null
      }
    },
  }
}
