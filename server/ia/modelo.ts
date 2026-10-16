import { createAnthropic } from "@ai-sdk/anthropic"
import type { SupabaseClient } from "@supabase/supabase-js"

import type { ConfigDaIA } from "../ambiente.js"

// Modelo da IA (PD-084 · Q85 A) e a medição do custo (Q49 A do ADR-002). Um modelo só em tudo: Perguntar à IA, leitura
// do achado e Insights. O esforço fica em `medium` (o padrão do Opus 5.5), escrito para não mudar sozinho.

export const MODELO = "claude-opus-5-5"
export const ESFORCO = { anthropic: { effort: "medium" } } as const

/** US$ por milhão de tokens do Claude Opus 5.5: entrada, saída, leitura de cache e escrita de cache (1,25× a entrada). */
const PRECO = { entrada: 4, saida: 20, cacheLeitura: 0.2, cacheEscrita: 5 }

export function criarModelo(ia: ConfigDaIA) {
  return createAnthropic({ apiKey: ia.chave, ...(ia.url ? { baseURL: ia.url } : {}) })(MODELO)
}

/** O system prompt com cache (o prefixo que não muda entre as chamadas de uma mesma resposta). */
export const comCache = (content: string) => ({ role: "system" as const, content, providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } } })

export type Uso = { chamadas: number; entrada: number; cacheLeitura: number; cacheEscrita: number; saida: number }
export const usoVazio = (): Uso => ({ chamadas: 0, entrada: 0, cacheLeitura: 0, cacheEscrita: 0, saida: 0 })

type UsoDoPasso = {
  inputTokens?: number
  outputTokens?: number
  cachedInputTokens?: number
  cacheCreationInputTokens?: number
  raw?: unknown
}

/**
 * Soma o uso de uma chamada ao modelo. O provedor manda os tokens de entrada separados (sem cache, leitura e escrita
 * de cache); sem o detalhe, a entrada total menos o que veio do cache.
 */
export function somarUso(total: Uso, passo: UsoDoPasso | undefined): void {
  if (!passo) return
  total.chamadas += 1
  const raw = passo.raw as { inputTokens?: { noCache?: number; cacheRead?: number; cacheWrite?: number }; outputTokens?: { total?: number } } | undefined
  const leitura = raw?.inputTokens?.cacheRead ?? passo.cachedInputTokens ?? 0
  const escrita = raw?.inputTokens?.cacheWrite ?? passo.cacheCreationInputTokens ?? 0
  total.cacheLeitura += leitura
  total.cacheEscrita += escrita
  total.entrada += raw?.inputTokens?.noCache ?? Math.max(0, (passo.inputTokens ?? 0) - leitura - escrita)
  total.saida += raw?.outputTokens?.total ?? passo.outputTokens ?? 0
}

export const custoEmUsd = (u: Uso) =>
  (u.entrada * PRECO.entrada + u.saida * PRECO.saida + u.cacheLeitura * PRECO.cacheLeitura + u.cacheEscrita * PRECO.cacheEscrita) / 1_000_000

/** Grava a execução na medição (`interno.uso_da_ia`), com a chave secreta. Falha aqui não derruba a resposta. */
export async function registrarUso(
  job: SupabaseClient,
  r: { empresa: string; pessoa: string | null; funcionalidade: "perguntar" | "leitura" | "insights"; uso: Uso; creditos: number },
): Promise<void> {
  if (r.uso.chamadas === 0) return
  const { error } = await job.rpc("ia_registrar_uso", {
    p_empresa: r.empresa,
    p_pessoa: r.pessoa,
    p_funcionalidade: r.funcionalidade,
    p_modelo: MODELO,
    p_chamadas: r.uso.chamadas,
    p_entrada: r.uso.entrada,
    p_cache_leitura: r.uso.cacheLeitura,
    p_cache_escrita: r.uso.cacheEscrita,
    p_saida: r.uso.saida,
    p_custo_usd: Number(custoEmUsd(r.uso).toFixed(6)),
    p_creditos: r.creditos,
  })
  if (error) console.error("ia: uso", error.message)
}
