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

/**
 * Cliente com a chave secreta (papel `service_role`). Só para as funções do banco que o job e o token das fontes
 * usam (`fonte_*`), e sempre depois de conferir a pessoa pela sessão dela quando há uma.
 */
export function bancoDoJob(ambiente: Ambiente, chaveSecreta: string): SupabaseClient {
  return createClient(ambiente.supabaseUrl, chaveSecreta, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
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
  sem_autorizacao: 409,
  conta_em_uso: 409,
  nao_conectada: 409,
  dados_invalidos: 400,
  nao_encontrado: 404,
  ja_aberto: 409,
  sem_saldo: 402,
  pedido_pendente: 409,
  slug_em_uso: 409,
  formacao_sem_aulas: 409,
  aula_sem_video: 409,
  aulas_pendentes: 409,
  limite_dashboards: 409,
  limite_links: 409,
  link_encerrado: 410,
  limite_de_envios: 429,
  limite_de_anexos: 429,
  conversa_longa: 409,
  ja_registrada: 409,
  limite_concorrentes: 409,
  limite_paginas: 409,
  limite_palavras: 409,
  limite_termos: 409,
  limite_acompanhamentos: 409,
  // Monitor de GEO/AEO (PD-118 · PD-119)
  limite_perguntas: 409,
  limite_temas: 409,
  sem_perguntas: 409,
  rodada_recente: 429,
  // Inteligência: o link do dashboard com IA chegou ao limite de perguntas (PD-146)
  limite_do_link: 429,
  // Métricas personalizadas (PD-213)
  limite_metricas: 409,
  // Sua conta e as empresas (PD-099 · PD-102)
  ultimo_administrador: 409,
  ultima_empresa: 409,
  prazo_encerrado: 410,
  email_diferente: 400,
  espaco_com_pessoas: 409,
}

export type ErroDaApi = { status: ContentfulStatusCode; erro: string }

export function erroDoBanco(error: PostgrestError): ErroDaApi {
  const status = STATUS_DO_ERRO[error.message]
  if (status) return { status, erro: error.message }
  console.error("banco:", error.code, error.message)
  return { status: 500, erro: "erro_interno" }
}
