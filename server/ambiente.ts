/// <reference types="node" />
// (A referência acima vale para o type-check da Vercel, que lê o tsconfig.json da raiz e não o tsconfig.api.json.)

// Variáveis da API (ADR-002). Sem as do banco a API não sobe aberta: toda rota responde 503 e /api/saude diz o nome
// do que falta. A chave é a publicável do Supabase (a antiga "anon" também serve); o que cada pessoa lê é a RLS que
// decide, com o token da própria sessão. O e-mail (Resend · Q74 A) é opcional: sem ele, o convite não é criado.

export type Ambiente = {
  supabaseUrl: string
  supabaseChave: string
  /** Endereço do app nos links do e-mail; sem ele, só em localhost vale a origem da requisição. */
  appUrl?: string
  email?: { chave: string; remetente: string; url: string }
}

/** `ambiente` só vem quando nada falta. */
export type LeituraDoAmbiente = { ambiente?: Ambiente; faltam: string[] }

/**
 * APP_URL ou, na Vercel, o endereço do deploy (o de produção em produção; o da branch no preview). Nunca o `Host` da
 * requisição fora de localhost: um cabeçalho forjado mandaria o link do convite para outro domínio.
 */
function enderecoDoApp(env: NodeJS.ProcessEnv): string | undefined {
  if (env.APP_URL) return env.APP_URL.replace(/\/+$/, "")
  const host = env.VERCEL_ENV === "production" ? (env.VERCEL_PROJECT_PRODUCTION_URL ?? env.VERCEL_URL) : (env.VERCEL_BRANCH_URL ?? env.VERCEL_URL)
  return host ? `https://${host}` : undefined
}

export function lerAmbiente(env: NodeJS.ProcessEnv = process.env): LeituraDoAmbiente {
  const supabaseUrl = env.SUPABASE_URL?.trim()
  const supabaseChave = (env.SUPABASE_PUBLISHABLE_KEY ?? env.SUPABASE_ANON_KEY)?.trim()
  if (!supabaseUrl || !supabaseChave) {
    const faltam: string[] = []
    if (!supabaseUrl) faltam.push("SUPABASE_URL")
    if (!supabaseChave) faltam.push("SUPABASE_PUBLISHABLE_KEY")
    return { faltam }
  }
  const chave = env.RESEND_API_KEY?.trim()
  const remetente = env.EMAIL_REMETENTE?.trim()
  const email = chave && remetente ? { chave, remetente, url: env.RESEND_API_URL?.trim() || "https://api.resend.com/emails" } : undefined
  return { ambiente: { supabaseUrl, supabaseChave, appUrl: enderecoDoApp(env), email }, faltam: [] }
}
