import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, tokenDaRequisicao } from "../banco.js"
import { lerDossie } from "../ia/dossie.js"
import { ferramentasDeLeitura } from "../ia/ferramentas.js"
import { hojeEmBrasilia, type Vocabulario } from "../ia/textos.js"
import type { AppDaApi } from "../tipos.js"

// Conector MCP da The Growth (PD-132): a pessoa liga a The Growth OS no Claude ou no ChatGPT/Codex dela e pergunta por
// lá, com a assinatura dela. Servidor MCP remoto (HTTP streamable, sem sessão) com ferramentas só de leitura.
//
//   POST /api/mcp                                         o servidor MCP (JSON-RPC); sem token válido, 401 com o
//                                                         endereço dos metadados no WWW-Authenticate
//   GET  /.well-known/oauth-protected-resource[/api/mcp]  metadados do recurso (RFC 9728): o servidor de autorização
//                                                         é o Supabase Auth do projeto
//   GET  /.well-known/oauth-authorization-server          os metadados do Supabase Auth (RFC 8414), para cliente antigo
//
// O login é o OAuth 2.1 do próprio Supabase Auth (servidor OAuth ligado no projeto: PKCE, registro dinâmico de cliente e
// a tela de consentimento em /autorizar-ia). O token que o Claude ou o ChatGPT recebe é uma sessão da pessoa: as
// ferramentas leem o banco com ele, e a RLS decide o que ela vê, como nas telas. As rotas da API recusam esse token
// (server/app.ts): com ele, só o MCP.

const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("AAAA-MM-DD")
const Comparar = z.enum(["anterior", "ano", "nenhum"]).default("anterior").describe("anterior: o período do mesmo tamanho logo antes · ano: as mesmas datas um ano antes")
const Empresa = z.string().max(80).optional().describe("Id ou nome da empresa (de listar_empresas). Pode omitir quando a pessoa tem uma empresa só.")

type EmpresaDaPessoa = { id: string; nome: string; segmento: string | null; vocabulario: Vocabulario; perfil: string; espaco: string }

const SO_LEITURA = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const

const INSTRUCOES = [
  "The Growth OS: dados de marketing da empresa da pessoa (mídia paga da Meta Ads, metas, achados e o dossiê do negócio).",
  "Comece por listar_empresas quando não souber a empresa. Datas em AAAA-MM-DD, no horário de Brasília; dinheiro em reais.",
  "Use o nome do resultado que cada empresa usa (conversões, leads ou conversas) e o custo dele (CPA, CPL ou custo por conversa).",
].join(" ")

/** O endereço público do app (APP_URL); em localhost, a origem da requisição. */
function baseDoApp(ambiente: Ambiente, c: Context): string | null {
  if (ambiente.appUrl) return ambiente.appUrl
  const url = new URL(c.req.url)
  return url.hostname === "localhost" || url.hostname === "127.0.0.1" ? url.origin : null
}

const servidorDeAutorizacao = (ambiente: Ambiente) => `${ambiente.supabaseUrl.replace(/\/+$/, "")}/auth/v1`

async function empresasDaPessoa(db: SupabaseClient): Promise<EmpresaDaPessoa[]> {
  const { data, error } = await db.rpc("eu")
  if (error) throw new Error(error.message)
  const eu = data as { espacos: { id: string; empresas: Omit<EmpresaDaPessoa, "espaco">[] }[] } | null
  return (eu?.espacos ?? []).flatMap((s) => s.empresas.map((e) => ({ ...e, espaco: s.id })))
}

const json = (x: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(x, null, 1) }] })
const erro = (texto: string) => ({ content: [{ type: "text" as const, text: texto }], isError: true })

/** As ferramentas, com o banco na sessão de quem conectou. Cada uma confere a empresa antes de ler. */
export function criarServidor(db: SupabaseClient): McpServer {
  const servidor = new McpServer({ name: "the-growth-os", title: "The Growth OS", version: "1.0.0" }, { instructions: INSTRUCOES })
  let empresas: Promise<EmpresaDaPessoa[]> | null = null
  const lista = () => (empresas ??= empresasDaPessoa(db))

  /** A empresa pedida (id ou nome, sem diferenciar maiúscula), ou a única que a pessoa tem. */
  const achar = async (pedido?: string): Promise<EmpresaDaPessoa | string> => {
    const todas = await lista()
    if (!todas.length) return "Esta conta ainda não tem empresa na The Growth OS."
    if (!pedido) return todas.length === 1 ? todas[0] : `Diga a empresa: ${todas.map((e) => e.nome).join(", ")}.`
    const t = pedido.trim().toLowerCase()
    return todas.find((e) => e.id === t) ?? todas.find((e) => e.nome.toLowerCase() === t) ?? `Empresa não encontrada. As da conta: ${todas.map((e) => e.nome).join(", ")}.`
  }

  /** Roda uma ferramenta de leitura da IA (as mesmas do Perguntar à IA) para a empresa. */
  const ler = async (pedido: string | undefined, nome: "consultar_midia" | "detalhar_midia" | "anuncios" | "buscar_metas" | "buscar_achados", entrada: Record<string, unknown>) => {
    const e = await achar(pedido)
    if (typeof e === "string") return erro(e)
    const ferramentas = ferramentasDeLeitura(db, { empresa: e.id, vocabulario: e.vocabulario }, new Set())
    try {
      const saida = (await (ferramentas[nome].execute as (x: unknown, ctx: unknown) => Promise<unknown>)(entrada, {})) as Record<string, unknown> | null
      if (saida && typeof saida === "object" && "erro" in saida) return erro(String(saida.erro))
      // O `resumo` é o que a tela da The Growth mostra da consulta; ao app da IA vai o dado inteiro.
      const dados = { ...((saida ?? {}) as Record<string, unknown>) }
      delete dados.resumo
      return json({ empresa: e.nome, ...dados })
    } catch (x) {
      console.error(`mcp: ${nome}`, x)
      return erro("Não foi possível ler agora. Tente de novo em instantes.")
    }
  }

  servidor.registerTool(
    "listar_empresas",
    { title: "Empresas", description: "As empresas que a pessoa vê na The Growth OS, com o segmento, o nome do resultado (venda, lead ou conversa) e o perfil dela.", inputSchema: {}, annotations: SO_LEITURA },
    async () => json({ hoje: hojeEmBrasilia(), empresas: (await lista()).map(({ id, nome, segmento, vocabulario, perfil }) => ({ id, nome, segmento, resultado: vocabulario, perfil })) }),
  )

  servidor.registerTool(
    "dossie_da_empresa",
    { title: "Dossiê da empresa", description: "O que a empresa é: marca, site, tipo de negócio, sobre, produtos, tópicos, vantagem, clientes-alvo e objetivos.", inputSchema: { empresa: Empresa }, annotations: SO_LEITURA },
    async ({ empresa }) => {
      const e = await achar(empresa)
      if (typeof e === "string") return erro(e)
      const d = await lerDossie(db, e.id)
      if (!d) return erro("Não foi possível ler o dossiê agora.")
      const dossie: Partial<typeof d> = { ...d }
      delete dossie.administrador
      return json(dossie)
    },
  )

  servidor.registerTool(
    "resumo_do_periodo",
    {
      title: "Resumo do período",
      description: "Totais da Meta Ads num período (investimento, resultado e custo dele, CTR, CPM, CPC, receita e ROAS para quem vende), com a comparação e a série por dia. Uma campanha só com `campanha` (o id).",
      inputSchema: { empresa: Empresa, de: Dia, ate: Dia, comparar: Comparar, campanha: z.string().max(40).optional() },
      annotations: SO_LEITURA,
    },
    async ({ empresa, ...entrada }) => ler(empresa, "consultar_midia", entrada),
  )

  servidor.registerTool(
    "campanhas",
    {
      title: "Campanhas, conjuntos e anúncios",
      description: "A Meta Ads por campanha, conjunto ou anúncio num período, com a comparação. `pai` filtra os conjuntos de uma campanha ou os anúncios de um conjunto (o id).",
      inputSchema: { empresa: Empresa, nivel: z.enum(["campanha", "conjunto", "anuncio"]).default("campanha"), de: Dia, ate: Dia, comparar: Comparar, pai: z.string().max(40).optional() },
      annotations: SO_LEITURA,
    },
    async ({ empresa, ...entrada }) => ler(empresa, "detalhar_midia", entrada),
  )

  servidor.registerTool(
    "criativos",
    {
      title: "Criativos",
      description: "Os anúncios do período com o texto do criativo (título, texto e chamada) e os números, do maior investimento para o menor (até 20).",
      inputSchema: { empresa: Empresa, de: Dia, ate: Dia, campanha: z.string().max(40).optional() },
      annotations: SO_LEITURA,
    },
    async ({ empresa, ...entrada }) => ler(empresa, "anuncios", entrada),
  )

  servidor.registerTool(
    "achados",
    { title: "Achados", description: "Os achados abertos: variações e alertas que as regras da The Growth encontraram na mídia, com a evidência.", inputSchema: { empresa: Empresa }, annotations: SO_LEITURA },
    async ({ empresa }) => ler(empresa, "buscar_achados", {}),
  )

  servidor.registerTool(
    "metas",
    { title: "Metas", description: "As metas do mês da empresa e o realizado até agora.", inputSchema: { empresa: Empresa }, annotations: SO_LEITURA },
    async ({ empresa }) => ler(empresa, "buscar_metas", {}),
  )

  return servidor
}

/** O cabeçalho que diz ao cliente onde achar o servidor de autorização (RFC 9728 › 5.1). */
const desafio = (base: string) => `Bearer resource_metadata="${base}/.well-known/oauth-protected-resource/api/mcp"`

export function rotasDoMcp(app: AppDaApi, ambiente: Ambiente) {
  const metadadosDoRecurso = (c: Context) => {
    const base = baseDoApp(ambiente, c)
    if (!base) return c.json({ erro: "mcp_sem_configuracao" }, 503)
    c.header("Access-Control-Allow-Origin", "*")
    return c.json({
      resource: `${base}/api/mcp`,
      authorization_servers: [servidorDeAutorizacao(ambiente)],
      bearer_methods_supported: ["header"],
      resource_name: "The Growth OS",
      resource_documentation: `${base}/conectar-ia`,
    })
  }
  app.get("/.well-known/oauth-protected-resource", metadadosDoRecurso)
  app.get("/.well-known/oauth-protected-resource/api/mcp", metadadosDoRecurso)

  // Cliente que ainda procura o servidor de autorização na origem do recurso (MCP 2025-03-26): os metadados do Supabase.
  app.get("/.well-known/oauth-authorization-server", async (c) => {
    try {
      const r = await fetch(`${ambiente.supabaseUrl.replace(/\/+$/, "")}/.well-known/oauth-authorization-server/auth/v1`, { signal: AbortSignal.timeout(5000) })
      if (!r.ok) return c.json({ erro: "mcp_sem_configuracao" }, 503)
      c.header("Access-Control-Allow-Origin", "*")
      c.header("Cache-Control", "public, max-age=3600")
      return c.json(await r.json())
    } catch {
      return c.json({ erro: "mcp_sem_configuracao" }, 503)
    }
  })

  app.all("/api/mcp", async (c) => {
    const base = baseDoApp(ambiente, c)
    if (!base) return c.json({ erro: "mcp_sem_configuracao" }, 503)
    const token = tokenDaRequisicao(c.req.header("Authorization"))
    const db = token ? bancoDaPessoa(ambiente, token) : null
    const { data } = db && token ? await db.auth.getUser(token) : { data: null }
    if (!db || !data?.user) {
      c.header("WWW-Authenticate", desafio(base))
      return c.json({ erro: "sem_sessao" }, 401)
    }
    // Sem sessão no servidor: cada requisição traz o token e cria o servidor (a Vercel não guarda estado entre chamadas).
    const transporte = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
    const servidor = criarServidor(db)
    await servidor.connect(transporte)
    try {
      return await transporte.handleRequest(c.req.raw)
    } finally {
      void servidor.close()
    }
  })
}

/**
 * O token é de um cliente OAuth (o conector MCP)? O Supabase Auth põe `client_id` na sessão criada pelo servidor OAuth.
 * Só lê o payload: quem confere a assinatura é o Supabase, em cada chamada ao banco.
 */
export function tokenDeConector(authorization: string | undefined): boolean {
  const token = tokenDaRequisicao(authorization)
  const payload = token?.split(".")[1]
  if (!payload) return false
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { client_id?: unknown }
    return typeof claims.client_id === "string" && claims.client_id.length > 0
  } catch {
    return false
  }
}
