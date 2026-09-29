import { createClient, type PostgrestError, type SupabaseClient } from "@supabase/supabase-js"
import type { ContentfulStatusCode } from "hono/utils/http-status"

import type { Ambiente } from "./ambiente.js"

/**
 * Cliente do banco com a sessão de quem chamou: o PostgREST roda como essa pessoa e a RLS vale (sem o token, roda
 * como anônimo). A API nunca usa a chave secreta para ler dado de empresa.
 */
export function bancoDaPessoa(ambiente: Ambiente, token?: string): SupabaseClient {
  return createClient(ambiente.supabaseUrl, ambiente.supabaseChave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  })
}

export function tokenDaRequisicao(authorization: string | undefined): string | undefined {
  const m = authorization?.match(/^Bearer\s+(\S+)$/i)
  return m?.[1]
}

/**
 * Códigos que as funções do banco levantam (supabase/migrations/*_fundacao.sql). A API devolve o código e a tela
 * escolhe o texto; mensagem de banco que não está aqui não sai para o navegador.
 */
const STATUS_DO_ERRO: Record<string, ContentfulStatusCode> = {
  sem_sessao: 401,
  sem_permissao: 403,
  outro_email: 403,
  nome_obrigatorio: 400,
  email_invalido: 400,
  ja_tem_espaco: 409,
  limite_empresas: 409,
  limite_pessoas: 409,
  ja_convidado: 409,
  ja_e_membro: 409,
  convite_invalido: 404,
  nao_e_membro: 404,
  convite_encerrado: 410,
  convite_vencido: 410,
  reenvio_recente: 429,
}

export type ErroDaApi = { status: ContentfulStatusCode; erro: string }

export function erroDoBanco(error: PostgrestError): ErroDaApi {
  const status = STATUS_DO_ERRO[error.message]
  if (status) return { status, erro: error.message }
  console.error("banco:", error.code, error.message)
  return { status: 500, erro: "erro_interno" }
}
