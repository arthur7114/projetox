/// <reference types="node" />
// (A referência acima vale para o type-check da Vercel, que lê o tsconfig.json da raiz e não o tsconfig.api.json.)

// Variáveis da API (ADR-002). Sem as do banco a API não sobe aberta: toda rota responde 503 e /api/saude diz o nome
// do que falta. A chave é a publicável do Supabase (a antiga "anon" também serve); o que cada pessoa lê é a RLS que
// decide, com o token da própria sessão. O e-mail (Resend · Q74 A) é opcional: sem ele, o convite não é criado.

export type ConfigDaMeta = {
  appId: string
  appSecret: string
  /** Configuração do Login da Meta para Empresas; sem ela, o login pede o escopo `ads_read`. */
  configId?: string
  versao: string
  graphUrl: string
  dialogUrl: string
}

/** IA de verdade (fase 4 · PD-084): a chave da Anthropic; `url` só no teste de ponta a ponta (a Anthropic de mentira). */
export type ConfigDaIA = { chave: string; url?: string }

export type Ambiente = {
  supabaseUrl: string
  supabaseChave: string
  /** Endereço do app nos links do e-mail e no retorno do login da fonte; sem ele, só em localhost vale a origem. */
  appUrl?: string
  email?: { chave: string; remetente: string; url: string }
  /**
   * Fontes de dado (fase 2). A chave secreta do Supabase só entra no token da fonte e no job, depois de conferir a
   * pessoa pela sessão dela; `chaveDosTokens` cifra o token; `segredoDoJob` é o CRON_SECRET, que o Supabase Cron manda ao chamar o job (PD-082).
   */
  fontes?: { chaveSecreta: string; chaveDosTokens: string; segredoDoJob?: string; meta?: ConfigDaMeta }
  /** Liga com a chave da Anthropic e a chave secreta do Supabase (o uso da IA e o job gravam com ela). */
  ia?: ConfigDaIA
  /** Para onde vai o aviso de pedido de créditos (Q87 A); sem ele, o pedido fica só no banco. */
  emailDosPedidos?: string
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
  const fontes = lerFontes(env)
  const chaveDaIa = env.ANTHROPIC_API_KEY?.trim()
  const ia = chaveDaIa && fontes ? { chave: chaveDaIa, url: env.ANTHROPIC_BASE_URL?.trim() || undefined } : undefined
  return {
    ambiente: { supabaseUrl, supabaseChave, appUrl: enderecoDoApp(env), email, fontes, ia, emailDosPedidos: env.EMAIL_DOS_PEDIDOS?.trim() || undefined },
    faltam: [],
  }
}

function lerFontes(env: NodeJS.ProcessEnv): Ambiente["fontes"] {
  const chaveSecreta = (env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY)?.trim()
  const chaveDosTokens = env.CHAVE_DOS_TOKENS?.trim()
  if (!chaveSecreta || !chaveDosTokens) return undefined
  const appId = env.META_APP_ID?.trim()
  const appSecret = env.META_APP_SECRET?.trim()
  const meta = appId && appSecret
    ? {
        appId,
        appSecret,
        configId: env.META_CONFIG_ID?.trim() || undefined,
        versao: env.META_API_VERSION?.trim() || "v26.0",
        graphUrl: (env.META_GRAPH_URL?.trim() || "https://graph.facebook.com").replace(/\/+$/, ""),
        dialogUrl: (env.META_DIALOG_URL?.trim() || "https://www.facebook.com").replace(/\/+$/, ""),
      }
    : undefined
  return { chaveSecreta, chaveDosTokens, segredoDoJob: env.CRON_SECRET?.trim() || undefined, meta }
}
