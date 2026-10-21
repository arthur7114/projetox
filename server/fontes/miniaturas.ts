import type { SupabaseClient } from "@supabase/supabase-js"

// As miniaturas dos criativos (PD-107) para quem lê: os cartões de Desempenho, a grade de criativos dos widgets, os
// dashboards (também o link público) e as ferramentas da IA. A cópia no Storage é da sincronização
// (fontes/sincronizar.ts › copiarMiniaturas); aqui só a leitura, com a sessão de quem pede (o banco confere se a pessoa é
// da empresa) ou com o token do link.

export type Formato = "imagem" | "video" | "carrossel"
/** `url` nulo: o anúncio sem miniatura, de formato conhecido (o quadro neutro diz qual é · PD-160). */
export type Miniatura = { url: string | null; formato: Formato | null }

const formatoDe = (f: unknown): Formato | null => (f === "imagem" || f === "video" || f === "carrossel" ? f : null)

function lerMapa(data: unknown): Record<string, Miniatura> {
  const out: Record<string, Miniatura> = {}
  for (const [id, m] of Object.entries((data ?? {}) as Record<string, { url?: string | null; formato?: string | null } | null>)) {
    const url = m?.url && /^https:\/\//.test(m.url) ? m.url : null
    const formato = formatoDe(m?.formato)
    if (url || formato) out[id] = { url, formato }
  }
  return out
}

const ids = (anuncios: string[]) => [...new Set(anuncios.filter(Boolean))].slice(0, 200)

/**
 * As miniaturas dos anúncios pedidos, pelo id, com o formato também do anúncio sem miniatura. Num banco sem a leitura
 * nova (a migration de 20/10 ainda não aplicada), a de antes; com falha, vazio: o cartão mostra o quadro neutro e nada
 * mais quebra.
 */
export async function miniaturasDe(banco: SupabaseClient, empresa: string, anuncios: string[]): Promise<Record<string, Miniatura>> {
  const lista = ids(anuncios)
  if (!lista.length) return {}
  const nova = await banco.rpc("miniaturas_dos_anuncios", { p_empresa: empresa, p_anuncios: lista })
  if (!nova.error) return lerMapa(nova.data)
  if (nova.error.code !== "PGRST202") {
    console.error("miniaturas:", nova.error.message)
    return {}
  }
  const { data, error } = await banco.rpc("miniaturas_da_empresa", { p_empresa: empresa, p_anuncios: lista })
  if (error) {
    if (error.code !== "PGRST202") console.error("miniaturas:", error.message)
    return {}
  }
  return lerMapa(data)
}

/** As miniaturas para quem tem o link do dashboard (sem login): o banco confere o token e se o dashboard lê anúncios. */
export async function miniaturasDoLink(banco: SupabaseClient, tokenHash: string, anuncios: string[]): Promise<Record<string, Miniatura>> {
  const lista = ids(anuncios)
  if (!lista.length) return {}
  const { data, error } = await banco.rpc("dashboard_publico_miniaturas", { p_token_hash: tokenHash, p_anuncios: lista })
  if (error) {
    if (error.code !== "PGRST202") console.error("miniaturas do link:", error.message)
    return {}
  }
  return lerMapa(data)
}
