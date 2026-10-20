import { formatar } from "@/lib/conta/metricas"

// Contas e textos pequenos dos criativos (PD-154), comuns aos cartões, à lista e ao detalhe.

const dia = (s: string) => Date.parse(`${s}T00:00:00Z`)

/**
 * Quantos dias o anúncio esteve no ar dentro do período: do maior entre o começo do período e o primeiro dia com
 * investimento ao fim do período. Sem a vigência (antes da migration), o período inteiro.
 */
export function diasNoAr(a: { inicio?: string | null }, periodo: { de: string; ate: string }): number {
  const de = a.inicio && a.inicio > periodo.de ? a.inicio : periodo.de
  const n = Math.round((dia(periodo.ate) - dia(de)) / 86_400_000) + 1
  return Math.max(1, n)
}

/** Investimento por dia, já formatado ("R$ 32,10"). */
export const porDia = (valor: number, dias: number, moeda: string) => formatar("brl", dias > 0 ? valor / dias : null, moeda)

/** O detalhe do criativo abre na página da campanha, por `?criativo=<id>` (o voltar do navegador fecha). */
export const linkDoCriativo = (campanha: string, anuncio: string) => `/performance/campaigns/${encodeURIComponent(campanha)}?criativo=${encodeURIComponent(anuncio)}`

/** Há quantos dias, contando o dia de hoje do período ("há 8 dias"). */
export function haQuantos(inicio: string, ate: string): string {
  const n = Math.round((dia(ate) - dia(inicio)) / 86_400_000) + 1
  return n <= 1 ? "desde o último dia do período" : `${n} dias`
}
