/// <reference types="node" />
import type { ConfigDaDataForSeo } from "./dataforseo/cliente.js"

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

/** OAuth de um app de terceiro (Google, Nuvemshop, HubSpot · PD-123 a PD-125): o id do cliente e o segredo. */
export type ConfigDoApp = { id: string; segredo: string }

/**
 * IA (PD-088 · PD-130 · PD-131 · ADR-003). A chave é a do espaço (Anthropic, OpenAI ou OpenRouter, cifradas no banco, sem
 * variável) ou, sem ela, a reserva da plataforma, com limite por espaço no mês
 * (`chavePadrao`, OPENROUTER_API_KEY). `url` e `urlDeLogin` só mudam no teste de ponta a ponta (o OpenRouter de mentira).
 */
export type ConfigDaIA = { chavePadrao?: string; url: string; urlDeLogin: string; modeloPadrao: string }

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
  fontes?: {
    chaveSecreta: string
    chaveDosTokens: string
    segredoDoJob?: string
    meta?: ConfigDaMeta
    /** GA4 e Search Console, um cliente OAuth para os dois (GOOGLE_CLIENT_ID · GOOGLE_CLIENT_SECRET). */
    google?: ConfigDoApp
    /** App de parceiro da Nuvemshop (NUVEMSHOP_APP_ID · NUVEMSHOP_CLIENT_SECRET). */
    nuvemshop?: ConfigDoApp
    /** App público do HubSpot (HUBSPOT_CLIENT_ID · HUBSPOT_CLIENT_SECRET). O RD Station CRM entra pelo token da conta, sem variável. */
    hubspot?: ConfigDoApp
  }
  /** Sempre presente: a IA liga quando o espaço tem chave ou quando a plataforma tem (`chavePadrao`). */
  ia: ConfigDaIA
  /**
   * CHAVE_DOS_TOKENS sozinha (32 bytes em base64): cifra a chave do OpenRouter do espaço. Não depende da chave secreta do
   * banco, então a IA liga antes de a Meta Ads estar configurada (PD-088).
   */
  chaveDosTokens?: string
  /** Para onde vai o aviso de pedido de créditos (Q87 A); sem ele, o pedido fica só no banco. */
  emailDosPedidos?: string
  /**
   * DataForSEO (Mercado e Monitor de GEO · PD-111): SEO, Google Trends e as respostas das IAs. Sem login e senha, as
   * áreas dizem "Configuração pendente".
   */
  dataforseo?: ConfigDaDataForSeo
  /** SearchAPI (PD-111): as bibliotecas de anúncios da Meta, do Google e do LinkedIn. Sem a chave, "Configuração pendente". */
  searchapi?: ConfigDaSearchApi
}

export type ConfigDaSearchApi = { chave: string; url: string }

/** `ambiente` só vem quando nada falta. */
export type LeituraDoAmbiente = { ambiente?: Ambiente; faltam: string[] }

/** O endereço oficial do The Growth OS (PD-103): o link público, os e-mails e os retornos saem com ele em produção. */
export const ENDERECO_OFICIAL = "https://os.thegrowthco.com.br"

/**
 * APP_URL ou, na Vercel, o endereço oficial em produção e o da branch no preview. Nunca o `Host` da requisição fora de
 * localhost (um cabeçalho forjado mandaria o link do convite para outro domínio), nem o domínio velho
 * (projetox-phi.vercel.app): o link público saía com ele quando o pedido vinha de lá (reunião de 19/10).
 */
export function enderecoDoApp(env: NodeJS.ProcessEnv): string | undefined {
  if (env.APP_URL?.trim()) return env.APP_URL.trim().replace(/\/+$/, "")
  if (env.VERCEL_ENV === "production") return ENDERECO_OFICIAL
  const host = env.VERCEL_BRANCH_URL ?? env.VERCEL_URL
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
  const ia: ConfigDaIA = {
    chavePadrao: env.OPENROUTER_API_KEY?.trim() || undefined,
    url: (env.OPENROUTER_BASE_URL?.trim() || "https://openrouter.ai/api/v1").replace(/\/+$/, ""),
    urlDeLogin: env.OPENROUTER_AUTH_URL?.trim() || "https://openrouter.ai/auth",
    modeloPadrao: env.IA_MODELO_PADRAO?.trim() || "openai/gpt-6.1-sol",
  }
  return {
    ambiente: {
      supabaseUrl,
      supabaseChave,
      appUrl: enderecoDoApp(env),
      email,
      fontes,
      ia,
      chaveDosTokens: env.CHAVE_DOS_TOKENS?.trim() || undefined,
      emailDosPedidos: env.EMAIL_DOS_PEDIDOS?.trim() || undefined,
      dataforseo: lerDataForSeo(env),
      searchapi: env.SEARCHAPI_API_KEY?.trim() ? { chave: env.SEARCHAPI_API_KEY.trim(), url: env.SEARCHAPI_URL?.trim() || "https://www.searchapi.io/api/v1/search" } : undefined,
    },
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
  return {
    chaveSecreta,
    chaveDosTokens,
    segredoDoJob: env.CRON_SECRET?.trim() || undefined,
    meta,
    google: app(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET),
    nuvemshop: app(env.NUVEMSHOP_APP_ID, env.NUVEMSHOP_CLIENT_SECRET),
    hubspot: app(env.HUBSPOT_CLIENT_ID, env.HUBSPOT_CLIENT_SECRET),
  }
}

/** O app só liga com as duas variáveis; com uma só, a fonte fica "Em breve" como sem nenhuma. */
function app(id: string | undefined, segredo: string | undefined): ConfigDoApp | undefined {
  const i = id?.trim()
  const s = segredo?.trim()
  return i && s ? { id: i, segredo: s } : undefined
}

function lerDataForSeo(env: NodeJS.ProcessEnv): ConfigDaDataForSeo | undefined {
  const login = env.DATAFORSEO_LOGIN?.trim()
  const senha = env.DATAFORSEO_PASSWORD?.trim()
  if (!login || !senha) return undefined
  return { login, senha, url: (env.DATAFORSEO_URL?.trim() || "https://api.dataforseo.com").replace(/\/+$/, "") }
}
