import type { SupabaseClient } from "@supabase/supabase-js"

// As miniaturas dos criativos (PD-107) para quem lê: os cartões de Desempenho, a grade de criativos dos widgets e as
// ferramentas da IA. A cópia no Storage é da sincronização (fontes/sincronizar.ts › copiarMiniaturas); aqui só a
// leitura, com a sessão de quem pede (o banco confere se a pessoa é da empresa).

export type Miniatura = { url: string; formato: "imagem" | "video" | "carrossel" | null }

/**
 * As miniaturas dos anúncios pedidos, pelo id. Sem a função no banco (a migration ainda não aplicada) ou com falha na
 * leitura, volta vazio: o cartão mostra o quadro neutro e nada mais quebra.
 */
export async function miniaturasDe(banco: SupabaseClient, empresa: string, anuncios: string[]): Promise<Record<string, Miniatura>> {
  const ids = [...new Set(anuncios.filter(Boolean))].slice(0, 200)
  if (!ids.length) return {}
  const { data, error } = await banco.rpc("miniaturas_da_empresa", { p_empresa: empresa, p_anuncios: ids })
  if (error) {
    if (error.code !== "PGRST202") console.error("miniaturas:", error.message)
    return {}
  }
  const out: Record<string, Miniatura> = {}
  for (const [id, m] of Object.entries((data ?? {}) as Record<string, { url?: string | null; formato?: string | null }>)) {
    if (m?.url && /^https:\/\//.test(m.url)) out[id] = { url: m.url, formato: m.formato === "imagem" || m.formato === "video" || m.formato === "carrossel" ? m.formato : null }
  }
  return out
}
