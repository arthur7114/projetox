/// <reference types="node" />
// (A referência acima vale para o type-check da Vercel, que lê o tsconfig.json da raiz e não o tsconfig.api.json.)

// Variáveis da API (ADR-002). Sem elas a API não sobe aberta: toda rota responde 503 e /api/saude diz o nome do
// que falta. A chave é a publicável do Supabase (a antiga "anon" também serve); o que cada pessoa lê é a RLS que
// decide, com o token da própria sessão.

export type Ambiente = {
  supabaseUrl: string
  supabaseChave: string
}

/** `ambiente` só vem quando nada falta. */
export type LeituraDoAmbiente = { ambiente?: Ambiente; faltam: string[] }

export function lerAmbiente(env: NodeJS.ProcessEnv = process.env): LeituraDoAmbiente {
  const supabaseUrl = env.SUPABASE_URL?.trim()
  const supabaseChave = (env.SUPABASE_PUBLISHABLE_KEY ?? env.SUPABASE_ANON_KEY)?.trim()
  if (supabaseUrl && supabaseChave) return { ambiente: { supabaseUrl, supabaseChave }, faltam: [] }

  const faltam: string[] = []
  if (!supabaseUrl) faltam.push("SUPABASE_URL")
  if (!supabaseChave) faltam.push("SUPABASE_PUBLISHABLE_KEY")
  return { faltam }
}
