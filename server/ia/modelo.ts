import { createOpenRouter } from "@openrouter/ai-sdk-provider"
import type { SupabaseClient } from "@supabase/supabase-js"

// Modelo da IA pelo OpenRouter (PD-088 · ADR-003). Um provedor só para todos os modelos: o espaço escolhe o modelo numa
// lista curta (Configuração em Integrações), e a chave é a do espaço (conectada pelo login no OpenRouter ou colada) ou,
// sem ela, a da plataforma (OPENROUTER_API_KEY). O custo de cada chamada é o que o OpenRouter devolve (`usage.cost`); a
// tabela de preços abaixo só estima quando a resposta não traz o custo.

export type ModeloDaIa = {
  id: string
  nome: string
  fornecedor: string
  /** Lê imagem anexada (print do Gerenciador de Anúncios). */
  imagem: boolean
  /** US$ por milhão de tokens (entrada · saída), do catálogo do OpenRouter em 2026-10-16. */
  preco: { entrada: number; saida: number }
  nota: string
}

export const MODELOS: ModeloDaIa[] = [
  { id: "openai/gpt-6.1-sol", nome: "GPT-6.1 Sol", fornecedor: "OpenAI", imagem: true, preco: { entrada: 2, saida: 10 }, nota: "Equilíbrio entre qualidade e custo" },
  { id: "anthropic/claude-opus-5.5", nome: "Claude Opus 5.5", fornecedor: "Anthropic", imagem: true, preco: { entrada: 4, saida: 20 }, nota: "O mais cuidadoso nas análises, o dobro do custo" },
  { id: "anthropic/claude-sonnet-5.5", nome: "Claude Sonnet 5.5", fornecedor: "Anthropic", imagem: true, preco: { entrada: 2, saida: 10 }, nota: "Rápido e bom em texto de anúncio" },
  { id: "google/gemini-3.8-flash", nome: "Gemini 3.8 Flash", fornecedor: "Google", imagem: true, preco: { entrada: 0.825, saida: 4.125 }, nota: "Mais barato, bom em ler imagem" },
  { id: "anthropic/claude-haiku-5.5", nome: "Claude Haiku 5.5", fornecedor: "Anthropic", imagem: true, preco: { entrada: 0.1, saida: 0.5 }, nota: "O mais barato, para perguntas simples" },
]

// A mesma lista está em `public.escolher_modelo_da_ia` (supabase/migrations/20261016210000_revisao.sql): mudou aqui, muda
// lá, numa migration nova.

/** Modelo padrão da plataforma (IA_MODELO_PADRAO muda sem deploy de código). */
export const MODELO_PADRAO = "openai/gpt-6.1-sol"

export const modeloDoCatalogo = (id: string): ModeloDaIa | undefined => MODELOS.find((m) => m.id === id)

/** Por que o OpenRouter recusou a chamada, quando a causa está na conta (não é falha passageira). */
export type MotivoDoOpenRouter = "ia_chave_recusada" | "ia_sem_saldo_openrouter" | "ia_modelo_indisponivel"

/** O que dizer em cada motivo: quem gerencia o espaço resolve em Integrações › Inteligência artificial. */
export const TEXTO_DO_OPENROUTER: Record<MotivoDoOpenRouter, string> = {
  ia_chave_recusada: "O OpenRouter recusou a chave da IA. Quem gerencia o espaço conecta de novo em Integrações › Inteligência artificial.",
  ia_sem_saldo_openrouter: "A conta do OpenRouter está sem crédito. Quem gerencia o espaço põe saldo no OpenRouter ou troca a chave em Integrações › Inteligência artificial.",
  ia_modelo_indisponivel: "O modelo escolhido não está disponível no OpenRouter agora. Quem gerencia o espaço troca o modelo em Integrações › Inteligência artificial.",
}

/** Onde resolver: o grupo Inteligência artificial de Integrações (contrato 14.1). */
export const ONDE_RESOLVER_A_IA = "/integrations?categoria=ia"

/**
 * O motivo de um erro do OpenRouter, pelo código HTTP: do erro lançado (`APICallError.statusCode`, ou o da causa) ou do
 * chunk `error` do stream, que traz o erro em texto (JSON). 401 é a chave (revogada, inválida); 402, a conta sem saldo;
 * 404, ou 400 sobre o modelo, o modelo fora do ar no OpenRouter. Nulo para o resto (rede, 403 da moderação, 429, 5xx):
 * segue o "tente de novo".
 */
export function motivoDoOpenRouter(e: unknown): MotivoDoOpenRouter | null {
  let erro: unknown = e
  const texto = (e as { errorText?: unknown } | null)?.errorText
  if (typeof texto === "string") {
    try {
      erro = JSON.parse(texto)
    } catch {
      return null
    }
  }
  const x = (erro && typeof erro === "object" ? erro : {}) as { statusCode?: unknown; message?: unknown; cause?: { statusCode?: unknown } | null }
  const status = Number(x.statusCode ?? x.cause?.statusCode)
  if (status === 401) return "ia_chave_recusada"
  if (status === 402) return "ia_sem_saldo_openrouter"
  if (status === 404 || (status === 400 && /not a valid model|model\b.*\b(not found|does not exist|unavailable)/i.test(String(x.message ?? "")))) return "ia_modelo_indisponivel"
  return null
}

/** A IA que vai responder: chave, modelo e de onde veio a chave. */
export type IaPronta = {
  chave: string
  modelo: string
  origem: "espaco" | "plataforma"
  /** Só no teste de ponta a ponta (o OpenRouter de mentira). */
  url?: string
  /** Endereço do app: o OpenRouter mostra a The Growth como origem das chamadas. */
  appUrl?: string
}

export function criarModelo(ia: IaPronta) {
  const openrouter = createOpenRouter({
    apiKey: ia.chave,
    ...(ia.url ? { baseURL: ia.url } : {}),
    headers: { ...(ia.appUrl ? { "HTTP-Referer": ia.appUrl } : {}), "X-Title": "The Growth" },
  })
  // `usage.include` faz o OpenRouter devolver o custo real de cada chamada.
  return openrouter(ia.modelo, { usage: { include: true } })
}

/**
 * O system prompt com cache. Nos modelos da Anthropic o cache é pedido; nos outros (OpenAI, Google) é automático e a
 * opção é ignorada.
 */
export const comCache = (content: string) => ({ role: "system" as const, content, providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } } })

/** Opções por chamada. Vazias por enquanto: o raciocínio fica no padrão de cada modelo. */
export const OPCOES = {} as const

export type Uso = { chamadas: number; entrada: number; cacheLeitura: number; cacheEscrita: number; saida: number; custoUsd: number }
export const usoVazio = (): Uso => ({ chamadas: 0, entrada: 0, cacheLeitura: 0, cacheEscrita: 0, saida: 0, custoUsd: 0 })

/** O passo como o Mastra e o AI SDK entregam: uso normalizado e, do OpenRouter, o custo real. */
export type PassoDoModelo = {
  usage?: {
    inputTokens?: number
    outputTokens?: number
    cachedInputTokens?: number
    inputTokenDetails?: { cacheReadTokens?: number; cacheWriteTokens?: number; noCacheTokens?: number }
    raw?: unknown
  }
  providerMetadata?: { openrouter?: { usage?: { cost?: number } } } & Record<string, unknown>
}

/** Soma o uso e o custo de uma chamada ao modelo. */
export function somarUso(total: Uso, passo: PassoDoModelo | undefined): void {
  const u = passo?.usage
  if (!u) return
  total.chamadas += 1
  const raw = u.raw as { inputTokens?: { noCache?: number; cacheRead?: number; cacheWrite?: number }; outputTokens?: { total?: number } } | undefined
  const leitura = u.inputTokenDetails?.cacheReadTokens ?? raw?.inputTokens?.cacheRead ?? u.cachedInputTokens ?? 0
  const escrita = u.inputTokenDetails?.cacheWriteTokens ?? raw?.inputTokens?.cacheWrite ?? 0
  total.cacheLeitura += leitura
  total.cacheEscrita += escrita
  total.entrada += u.inputTokenDetails?.noCacheTokens ?? raw?.inputTokens?.noCache ?? Math.max(0, (u.inputTokens ?? 0) - leitura - escrita)
  total.saida += raw?.outputTokens?.total ?? u.outputTokens ?? 0
  const custo = Number(passo?.providerMetadata?.openrouter?.usage?.cost)
  if (Number.isFinite(custo) && custo > 0) total.custoUsd += custo
}

/** Custo da execução: o real do OpenRouter; sem ele, a estimativa pela tabela do modelo (cache lido a 10% da entrada). */
export function custoEmUsd(u: Uso, modelo: string): number {
  if (u.custoUsd > 0) return u.custoUsd
  const p = modeloDoCatalogo(modelo)?.preco ?? { entrada: 4, saida: 20 }
  return ((u.entrada + u.cacheEscrita) * p.entrada + u.cacheLeitura * p.entrada * 0.1 + u.saida * p.saida) / 1_000_000
}

export type Funcionalidade = "perguntar" | "leitura" | "insights" | "marketing-os" | "dashboards" | "resumos" | "relatorios"

/** Grava a execução na medição (`interno.uso_da_ia`), com a chave secreta. Falha aqui não derruba a resposta. */
export async function registrarUso(
  job: SupabaseClient | null,
  r: { empresa: string; pessoa: string | null; funcionalidade: Funcionalidade; modelo: string; uso: Uso; creditos: number },
): Promise<void> {
  if (!job || r.uso.chamadas === 0) return
  const { error } = await job.rpc("ia_registrar_uso", {
    p_empresa: r.empresa,
    p_pessoa: r.pessoa,
    p_funcionalidade: r.funcionalidade,
    p_modelo: r.modelo,
    p_chamadas: r.uso.chamadas,
    p_entrada: r.uso.entrada,
    p_cache_leitura: r.uso.cacheLeitura,
    p_cache_escrita: r.uso.cacheEscrita,
    p_saida: r.uso.saida,
    p_custo_usd: Number(custoEmUsd(r.uso, r.modelo).toFixed(6)),
    p_creditos: r.creditos,
  })
  if (error) console.error("ia: uso", error.message)
}
