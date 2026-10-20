import type { SupabaseClient } from "@supabase/supabase-js"

import { avaliarCriativos, avaliarPorCampanha, nomesDoResultado, type Avaliacao } from "../../shared/criativos/selo.js"
import { somarDias } from "../fontes/meta.js"
import type { Vocabulario } from "../ia/textos.js"

// Leituras dos criativos (PD-152 a PD-154) com a sessão de quem pede: a vigência e os últimos 7 dias de cada anúncio
// (`criativos_vigencia`) e o selo, que sai das regras de shared/criativos/selo.ts. Sem a função no banco (a migration
// ainda não aplicada) ou com falha na leitura, volta vazio: os cartões ficam sem minilinha e o selo sem a regra de tempo.

export type DiaDoCriativo = { dia: string; investimento: number; resultado: number }
export type Vigencia = { inicio: string | null; ultimo: string | null; campanha: string | null; conjunto: string | null; dias: DiaDoCriativo[] }

export async function vigenciaDe(banco: SupabaseClient, empresa: string, anuncios: string[], ate: string): Promise<Record<string, Vigencia>> {
  const ids = [...new Set(anuncios.filter(Boolean))].slice(0, 50)
  if (!ids.length) return {}
  const { data, error } = await banco.rpc("criativos_vigencia", { p_empresa: empresa, p_anuncios: ids, p_ate: ate })
  if (error) {
    if (error.code !== "PGRST202") console.error("criativos: vigência", error.message)
    return {}
  }
  const out: Record<string, Vigencia> = {}
  for (const [id, v] of Object.entries((data ?? {}) as Record<string, Partial<Vigencia> & { dias?: { dia: string; investimento: number | string; resultado: number | string }[] }>)) {
    out[id] = {
      inicio: v.inicio ?? null,
      ultimo: v.ultimo ?? null,
      campanha: v.campanha ?? null,
      conjunto: v.conjunto ?? null,
      dias: (v.dias ?? []).map((d) => ({ dia: d.dia, investimento: Number(d.investimento) || 0, resultado: Number(d.resultado) || 0 })),
    }
  }
  return out
}

/** Os `n` dias até `ate`, um por dia, com zero no dia sem dado (o anúncio não rodou). */
export function ultimosDias(dias: DiaDoCriativo[], ate: string, n = 7): DiaDoCriativo[] {
  const porDia = new Map(dias.map((d) => [d.dia, d]))
  return Array.from({ length: n }, (_, i) => {
    const dia = somarDias(ate, i - (n - 1))
    return porDia.get(dia) ?? { dia, investimento: 0, resultado: 0 }
  })
}

type ParaOSelo = { id: string; investimento: number; resultado: number }

/**
 * O selo de cada anúncio. Com `porCampanha`, a lista mistura campanhas e cada uma se compara por dentro (a campanha vem
 * da vigência); sem, a lista é toda de uma campanha.
 */
export function selos(anuncios: ParaOSelo[], vigencia: Record<string, Vigencia>, ate: string, vocabulario: Vocabulario, porCampanha = false): Map<string, Avaliacao> {
  const nomes = nomesDoResultado(vocabulario)
  const lista = anuncios.map((a) => ({ id: a.id, investimento: a.investimento, resultado: a.resultado, inicio: vigencia[a.id]?.inicio ?? null, campanha: vigencia[a.id]?.campanha ?? null }))
  return porCampanha ? avaliarPorCampanha(lista, ate, nomes) : avaliarCriativos(lista, ate, nomes)
}
