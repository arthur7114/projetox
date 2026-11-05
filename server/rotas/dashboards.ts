import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js"
import { waitUntil } from "@vercel/functions"
import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { calcularPecas, leitorDaPessoa, leitorDoLink, totais, type DadosDaPeca } from "../dashboards/dados.js"
import { dashboardEmTexto, leituraDoDashboard } from "../dashboards/leitura.js"
import { FORMATO_DO_TOKEN, hashDoToken, limitador, novoToken, PERIODOS_DO_LINK, ROTULO_DO_PERIODO, type PeriodoDoLink } from "../dashboards/links.js"
import { responderNoLink, TAMANHO_DA_PERGUNTA } from "../ia/link-publico.js"
import { proporTaxonomia, type CampanhaParaTaxonomia } from "../ia/taxonomia.js"
import { faixa } from "../ia/textos.js"
import { ehPecaDeFonte, higienizar, leiturasDe, lerSpec, metricas, Peca, pecasDoLink, TIPOS_DE_CAMPANHA, valorDe, type Metrica } from "../dashboards/pecas.js"
import { ehMetricaDeFonte, familiaDa, leitorDeFontes, numerosDeFonte, type Familia, type MetricaDeFonte } from "../dashboards/fontes.js"
import { CAMINHO_DA_FONTE, CONEXOES_DA_FONTE, ID_DE_PREDEFINIDO, NOME_DA_FONTE, predefinidoPorId, predefinidos, type Fonte, type Predefinido } from "../dashboards/predefinidos.js"
import { comAnexos, temAnexo } from "../ia/anexos.js"
import { estadoDaIaDaEmpresa } from "../ia/configuracao.js"
import { comporDashboard, historicoDaConversa, mensagemDoPedido, TAMANHO_DO_PEDIDO, textoDaMensagem, ultimaPrevia, type DashboardGerado } from "../ia/dashboards.js"
import { motivoDoOpenRouter, ONDE_RESOLVER_A_IA, registrarUso, TEXTO_DO_OPENROUTER, usoVazio, type MotivoDoOpenRouter } from "../ia/modelo.js"
import { hojeEmBrasilia, type Vocabulario } from "../ia/textos.js"
import type { AppDaApi } from "../tipos.js"
import { somarDias } from "../fontes/meta.js"
import { formulaPorExtenso, type MetricaPersonalizada } from "../metas/recorte.js"
import { diasEntre, periodoDeComparacao } from "./midia.js"

// Dashboards reais (PD-091 · PD-070 · contratos 16, 16.1, 16.2 e 16.3), com a sessão da pessoa:
//
//   GET    /api/empresas/:id/dashboards[?de&ate&comparar]   predefinidos (com o que falta e dois números) + personalizados
//   GET    /api/empresas/:id/dashboards/:dash                um dashboard: predefinido (pelo id) ou personalizado (uuid)
//   POST   /api/empresas/:id/dashboards                      salvar o que a IA montou (ou a nova versão: `substitui`)
//   PATCH  /api/empresas/:id/dashboards/:uuid                renomear
//   DELETE /api/empresas/:id/dashboards/:uuid                excluir (os links dele param de abrir)
//   POST   /api/empresas/:id/dashboards/dados                o dado das peças num período, com a comparação
//   POST   /api/empresas/:id/dashboards/compor               criar ou mudar por prompt: stream de UIMessage (16.2)
//   POST   /api/empresas/:id/dashboards/:dash/link           compartilhar: { periodo, comIa?, limite? } → { url } (o token
//                                                            só aparece aqui; com acesso à IA, o limite de perguntas)
//   DELETE /api/empresas/:id/dashboards/:dash/link[?link]    parar de compartilhar (um link ou todos do dashboard)
//
// E sem login, para quem tem o link (16.3):
//
//   GET    /api/empresas/:id/campanhas/taxonomia             as campanhas com o objetivo, o tipo e o nome normalizado, e se
//                                                            há padrão de nomes (o aviso do Início · PD-213)
//   POST   /api/empresas/:id/campanhas/taxonomia/sugerir     a IA propõe o nome e o tipo de cada uma (não grava · PD-151)
//   PUT    /api/empresas/:id/campanhas/taxonomia             { itens: [{ id, nome, tipo }] }: grava o que a pessoa aceitou
//   GET    /api/empresas/:id/campanhas/padrao                o padrão de nomes (PD-213), ou nulo
//   PUT    /api/empresas/:id/campanhas/padrao                { separador, posicao, termos } (só o Administrador)
//   DELETE /api/empresas/:id/campanhas/padrao                tirar o padrão: o tipo volta à tag e ao objetivo
//   GET    /api/empresas/:id/campanhas/padroes-do-espaco     os padrões das outras empresas do espaço, para copiar
//
//   GET    /api/compartilhado/:token                         o dashboard vivo, no período móvel do link, com a leitura
//                                                            curta do período e se o link tem IA (PD-146)
//   POST   /api/compartilhado/:token/perguntar               { pergunta, historico? } → { resposta, restantes }: a IA do
//                                                            dono do link responde sobre o dashboard, até o limite
//
// A IA monta a prévia pela chave do espaço (PD-130). Os créditos saíram do produto (PD-131): nada é debitado, e o uso
// fica na medição.

const Id = z.uuid()
const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const Comparar = z.enum(["anterior", "ano", "nenhum"]).default("anterior")
const ConsultaDaCentral = z.object({ de: Dia.optional(), ate: Dia.optional(), comparar: Comparar })
const PedidoDeDados = z.object({ pecas: z.array(z.unknown()).min(1).max(12), de: Dia, ate: Dia, comparar: Comparar })
const Salvar = z.object({
  titulo: z.string().trim().min(1).max(80),
  descricao: z.string().trim().max(300).optional(),
  pedido: z.string().trim().max(2000).optional(),
  pecas: z.array(z.unknown()).min(1).max(8),
  substitui: z.uuid().optional(),
})
const Renomear = z.object({ titulo: z.string().trim().min(1).max(80) })
const NovoLink = z.object({
  periodo: z.enum(PERIODOS_DO_LINK).default("30d"),
  /** "Compartilhar com acesso à IA" (PD-146): o chat de quem recebe usa a IA do espaço, até `limite` perguntas no link. */
  comIa: z.boolean().default(false),
  limite: z.number().int().min(1).max(200).default(20),
})
const Taxonomia = z.object({
  itens: z.array(z.object({ id: z.string().min(1).max(40), nome: z.string().trim().max(120).nullable(), tipo: z.enum(TIPOS_DE_CAMPANHA).nullable() })).min(1).max(200),
})
/** O padrão de nomes (PD-213): o pedaço `posicao` do nome, cortado pelo `separador`, procurado nos `termos`. */
const PadraoDeNomes = z.object({
  separador: z.string().min(1).max(3),
  posicao: z.number().int().min(1).max(8),
  termos: z.record(z.string().trim().min(1).max(40), z.enum(TIPOS_DE_CAMPANHA)).refine((t) => Object.keys(t).length <= 100),
})
const Pergunta = z.object({
  pergunta: z.string().trim().min(2).max(TAMANHO_DA_PERGUNTA),
  historico: z.array(z.object({ role: z.enum(["user", "assistant"]), texto: z.string().max(4000) })).max(12).default([]),
})
const Mensagem = z.object({ id: z.string().max(80), role: z.enum(["user", "assistant", "system"]), parts: z.array(z.any()).max(60), metadata: z.any().optional() }).passthrough()
/** A tela manda só as últimas trocas (e a última prévia); acima disso, a conversa ficou longa demais. */
const MAXIMO_DE_MENSAGENS = 60
/**
 * `atual`: o dashboard que a pessoa edita, com o que ela já mudou à mão (PD-210); `selecionadas`: as peças (e o número
 * dentro delas) que ela apontou para a conversa.
 */
const Compor = z.object({
  id: z.string().max(80).optional(),
  messages: z.array(Mensagem).min(1),
  de: z.string().max(40).optional(),
  atual: z.object({ titulo: z.string().max(80), descricao: z.string().max(300).optional(), pecas: z.array(z.unknown()).max(12) }).optional(),
  selecionadas: z.array(z.object({ id: z.string().max(40), metrica: z.string().max(40).optional() })).max(8).default([]),
})

type Meta = { estado: string; contaNome?: string | null; moeda: string | null; sincronizadaAte: string | null; atualizadaEm: string | null }
type Salvo = { id: string; titulo: string; descricao: string | null; pedido: string | null; pecas: number; criadoEm: string; atualizadoEm: string; autor: string | null; links: number; spec?: unknown }
type Encontrado =
  | { ok: false; error: PostgrestError | null }
  | ({ ok: true; cx: Central; pecas: Peca[] } & ({ salvo: Salvo; predefinido?: undefined } | { salvo?: undefined; predefinido: Predefinido }))
type Central = { empresa: { nome: string; vocabulario: Vocabulario }; meta: Meta | null; dashboards: Salvo[]; linksDosPredefinidos: Record<string, number> }

type MensagemDoCompositor = UIMessage<
  { at?: string; creditos?: number },
  { preview: { spec: DashboardGerado; de: string | null }; notice: { texto: string; to?: string; rotulo?: string }; suggestions: { items: string[] } }
>

/** A Meta Ads tem número para mostrar (como `temDado` das telas): na primeira sincronização, ainda não (PD-043). */
function estadoDaMeta(meta: Meta | null): "pronto" | "sincronizando" | "ausente" {
  if (!meta) return "ausente"
  if (meta.estado === "primeira_sincronizacao") return "sincronizando"
  if (meta.sincronizadaAte && ["ativa", "erro", "autorizacao_expirada", "desconectada"].includes(meta.estado)) return "pronto"
  return "ausente"
}

const fonte = (f: Fonte) => ({ id: f, nome: NOME_DA_FONTE[f], caminho: CAMINHO_DA_FONTE[f] })

/** As conexões da empresa como os dashboards precisam: o estado e até onde vai o dado (PD-127). */
type ConexaoDaEmpresa = { fonte: string; estado: string; sincronizadaAte: string | null }

/** Cada fonte de dashboard: tem número, está importando ou falta (a loja e o CRM valem por qualquer conexão deles). */
function estadoDaFonte(f: Fonte, meta: Meta | null, conexoes: ConexaoDaEmpresa[]): "pronto" | "sincronizando" | "ausente" {
  if (f === "meta_ads") return estadoDaMeta(meta)
  const delas = conexoes.filter((c) => CONEXOES_DA_FONTE[f].includes(c.fonte))
  if (delas.some((c) => c.sincronizadaAte && ["ativa", "erro", "autorizacao_expirada", "desconectada"].includes(c.estado))) return "pronto"
  if (delas.some((c) => c.estado === "primeira_sincronizacao")) return "sincronizando"
  return "ausente"
}

/** Abre com número, está importando ou precisa de um conector (e de qual). Google Ads não tem conector (PD-095). */
function disponibilidade(exige: Fonte[], meta: Meta | null, conexoes: ConexaoDaEmpresa[]) {
  const estados = exige.map((f) => estadoDaFonte(f, meta, conexoes))
  const falta = exige.filter((_, i) => estados[i] === "ausente")
  const estado: "pronto" | "sincronizando" | "precisa" = falta.length ? "precisa" : estados.includes("sincronizando") ? "sincronizando" : "pronto"
  return { estado, falta: falta.map(fonte) }
}

/** A família de cada peça de fonte → a fonte de dashboard que ela exige. */
const FONTE_DA_FAMILIA: Record<Familia, Fonte> = { site: "ga4", busca: "search_console", loja: "loja", crm: "crm", anuncios_google: "google_ads" }

/** O dashboard pronto de cada fonte que o criar por prompt ainda não lê (o pedido que depende dela vai para ele). */
const PRONTO_DA_FONTE: Partial<Record<Fonte, { id: string; titulo: string }>> = {
  ga4: { id: "pago-organico", titulo: "Pago vs orgânico" },
  search_console: { id: "busca-organica", titulo: "Busca orgânica" },
  loja: { id: "ecommerce", titulo: "E-commerce" },
  crm: { id: "vendas", titulo: "Vendas" },
}

/** As fontes que as peças leem (personalizado ou pedido de dados): a Meta Ads e as das peças de fonte. */
function fontesDasPecas(pecas: Peca[]): Fonte[] {
  const out = new Set<Fonte>()
  for (const p of pecas) out.add(ehPecaDeFonte(p) ? FONTE_DA_FAMILIA[familiaDa(p.metricas[0] as MetricaDeFonte)] : "meta_ads")
  return out.size ? [...out] : ["meta_ads"]
}

const dadoAte = (meta: Meta | null) => (meta?.sincronizadaAte ? { dia: meta.sincronizadaAte, em: meta.atualizadaEm } : null)
const fonteDaEmpresa = (meta: Meta | null) => ({ estado: estadoDaMeta(meta), meta })

function cabecalho(p: Predefinido, meta: Meta | null, conexoes: ConexaoDaEmpresa[]) {
  return {
    id: p.id,
    titulo: p.titulo,
    descricao: p.descricao,
    paraQuem: p.paraQuem,
    tema: p.tema,
    perguntas: p.perguntas,
    fontes: p.fontes.map(fonte),
    ...disponibilidade(p.exige, meta, conexoes),
    ...(p.mostra ? { mostra: p.mostra } : {}),
  }
}

/** As peças recebidas da tela: todas válidas, higienizadas para a empresa; `null` se alguma não vale. */
function pecasDoPedido(brutas: unknown[], v: Vocabulario): Peca[] | null {
  const lidas = brutas.map((p) => Peca.safeParse(p))
  if (lidas.some((r) => !r.success)) return null
  const pecas = higienizar(
    lidas.map((r) => r.data as Peca),
    v,
  )
  return pecas.length ? pecas : null
}

/** O corpo em JSON; `undefined` quando não é JSON. */
function lerJson(corpo: string): unknown {
  try {
    return JSON.parse(corpo || "null")
  } catch {
    return undefined
  }
}

/** IP de quem chama, para o limite do link público (o primeiro do X-Forwarded-For, que a Vercel preenche). */
const ipDe = (c: Context) => c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || c.req.header("x-real-ip") || "local"

export function rotasDosDashboards(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const publico = createAuthMiddleware({ mastra, requiresAuth: false })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const job = ambiente.fontes ? bancoDoJob(ambiente, ambiente.fontes.chaveSecreta) : null
  const porIp = limitador(60, 60_000)

  const erro = (c: Context, e: PostgrestError) => {
    const x = erroDoBanco(e)
    return c.json({ erro: x.erro }, x.status)
  }

  const central = async (db: SupabaseClient, empresa: string, dashboard?: string) => {
    const { data, error } = await db.rpc("dashboards_da_empresa", { p_empresa: empresa, p_dashboard: dashboard ?? null })
    return { central: data as Central | null, error }
  }

  /** As conexões da empresa (a RLS decide: quem não é da empresa recebe a lista vazia). Falhou a leitura: nenhuma. */
  const conexoesDe = async (db: SupabaseClient, empresa: string): Promise<ConexaoDaEmpresa[]> => {
    const { data, error } = await db.rpc("conexoes_da_empresa", { p_empresa: empresa })
    if (error) console.error("dashboards: conexões", error.message)
    return ((data ?? []) as ConexaoDaEmpresa[]).filter((c) => c.fonte !== "meta_ads")
  }

  /** O dashboard pelo id da URL: o predefinido do catálogo ou o personalizado do banco (com as peças). */
  const dashboardDe = async (db: SupabaseClient, empresa: string, dash: string): Promise<Encontrado> => {
    const salvo = Id.safeParse(dash).success
    const { central: cx, error } = await central(db, empresa, salvo ? dash : undefined)
    if (error || !cx) return { ok: false, error }
    if (salvo) {
      const s = cx.dashboards[0]
      return s ? { ok: true, cx, salvo: s, pecas: lerSpec(s.spec, cx.empresa.vocabulario) } : { ok: false, error: null }
    }
    const p = predefinidoPorId(dash, cx.empresa.vocabulario)
    return p ? { ok: true, cx, predefinido: p, pecas: p.pecas } : { ok: false, error: null }
  }
  const naoAchou = (c: Context, d: Extract<Encontrado, { ok: false }>) => (d.error ? erro(c, d.error) : c.json({ erro: "nao_encontrado" }, 404))

  // ─── Central ────────────────────────────────────────────────────────────────────────────────────────────────

  app.get("/api/empresas/:empresa/dashboards", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const q = ConsultaDaCentral.safeParse(c.req.query())
    if (!empresa.success || !q.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const [{ central: cx, error }, conexoes] = await Promise.all([central(db, empresa.data), conexoesDe(db, empresa.data)])
    if (error) return erro(c, error)
    if (!cx) return c.json({ erro: "nao_encontrado" }, 404)
    const v = cx.empresa.vocabulario
    const lista = predefinidos(v)
    const fontes = leitorDeFontes(db, empresa.data)

    // Os dois números de cada predefinido (contrato 16), quando a tela manda o período e a Meta tem dado.
    const { de, ate, comparar } = q.data
    const soma =
      de && ate && de <= ate && diasEntre(de, ate) <= 400 && estadoDaMeta(cx.meta) === "pronto"
        ? await totais(leitorDaPessoa(db, empresa.data), { de, ate }, periodoDeComparacao(de, ate, comparar)).catch((e: unknown) => {
            console.error("dashboards: totais", e)
            return null
          })
        : null
    const defs = metricas(v)
    const periodoValido = !!de && !!ate && de <= ate && diasEntre(de, ate) <= 400
    const predefinidosComNumeros = await Promise.all(
      lista.map(async (p) => {
        const cab = cabecalho(p, cx.meta, conexoes)
        const daMidia = !p.numeros.length || !ehMetricaDeFonte(p.numeros[0])
        let numeros: unknown[] = []
        if (cab.estado === "pronto" && daMidia && soma)
          numeros = (p.numeros as Metrica[]).map((m) => ({ metrica: m, rotulo: defs[m].rotulo, unidade: defs[m].unidade, maiorMelhor: defs[m].maiorMelhor, atual: valorDe(m, soma.atual), anterior: soma.anterior ? valorDe(m, soma.anterior) : null }))
        else if (cab.estado === "pronto" && !daMidia && periodoValido)
          numeros = await numerosDeFonte(p.numeros as MetricaDeFonte[], fontes, { de: de!, ate: ate! }, periodoDeComparacao(de!, ate!, comparar)).catch((e: unknown) => {
            console.error("dashboards: números de fonte", p.id, e)
            return []
          })
        return { ...cab, links: cx.linksDosPredefinidos[p.id] ?? 0, numeros }
      }),
    )
    return c.json({
      empresa: cx.empresa,
      fonte: fonteDaEmpresa(cx.meta),
      dadoAte: dadoAte(cx.meta),
      predefinidos: predefinidosComNumeros,
      salvos: cx.dashboards,
    })
  })

  app.get("/api/empresas/:empresa/dashboards/:dash", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const dash = c.req.param("dash")
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const db = banco(c)
    const [d, conexoes] = await Promise.all([dashboardDe(db, empresa.data, dash), conexoesDe(db, empresa.data)])
    if (!d.ok) return naoAchou(c, d)
    // Os links com o estado da IA (PD-146); num banco sem a função nova, os de antes, sem IA.
    const args = { p_empresa: empresa.data, p_dashboard: d.salvo ? dash : null, p_predefinido: d.salvo ? null : dash }
    let { data: links, error } = await db.rpc("links_ativos_do_dashboard", args)
    if (error?.code === "PGRST202") ({ data: links, error } = await db.rpc("links_do_dashboard", args))
    if (error) return erro(c, error)
    const dashboard = d.salvo
      ? {
          id: d.salvo.id,
          tipo: "personalizado" as const,
          titulo: d.salvo.titulo,
          descricao: d.salvo.descricao,
          pedido: d.salvo.pedido,
          autor: d.salvo.autor,
          criadoEm: d.salvo.criadoEm,
          atualizadoEm: d.salvo.atualizadoEm,
          fontes: fontesDasPecas(d.pecas).map(fonte),
          ...disponibilidade(fontesDasPecas(d.pecas), d.cx.meta, conexoes),
          pecas: d.pecas,
        }
      : { ...cabecalho(d.predefinido, d.cx.meta, conexoes), tipo: "predefinido" as const, pecas: d.pecas }
    return c.json({ dashboard, empresa: d.cx.empresa, fonte: fonteDaEmpresa(d.cx.meta), dadoAte: dadoAte(d.cx.meta), links: links ?? [] })
  })

  // ─── Salvar, renomear, excluir ──────────────────────────────────────────────────────────────────────────────

  app.post("/api/empresas/:empresa/dashboards", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const s = Salvar.safeParse(await c.req.json().catch(() => null))
    if (!s.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { central: cx, error } = await central(db, empresa.data)
    if (error) return erro(c, error)
    if (!cx) return c.json({ erro: "nao_encontrado" }, 404)
    const pecas = pecasDoPedido(s.data.pecas, cx.empresa.vocabulario)
    if (!pecas) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error: e2 } = await db.rpc("salvar_dashboard", {
      p_empresa: empresa.data,
      p_titulo: s.data.titulo,
      p_descricao: s.data.descricao ?? null,
      p_pedido: s.data.pedido ?? null,
      p_spec: { versao: 1, pecas },
      // O que o link deste dashboard pode ler da mídia (as leituras das peças · PD-091).
      p_leituras: leiturasDe(pecas),
      p_dashboard: s.data.substitui ?? null,
    })
    if (e2) return erro(c, e2)
    return c.json({ id: data as string }, s.data.substitui ? 200 : 201)
  })

  // As versões guardadas de um personalizado (PD-210): as 10 últimas, e restaurar uma.
  app.get("/api/empresas/:empresa/dashboards/:dash/versoes", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const dash = Id.safeParse(c.req.param("dash"))
    if (!empresa.success || !dash.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("versoes_do_dashboard", { p_empresa: empresa.data, p_dashboard: dash.data })
    if (error) return erro(c, error)
    return c.json({ versoes: data ?? [] })
  })

  app.post("/api/empresas/:empresa/dashboards/:dash/versoes/:versao/restaurar", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const dash = Id.safeParse(c.req.param("dash"))
    const versao = Id.safeParse(c.req.param("versao"))
    if (!empresa.success || !dash.success || !versao.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("restaurar_versao_do_dashboard", { p_empresa: empresa.data, p_versao: versao.data })
    if (error) return erro(c, error)
    if (data !== dash.data) return c.json({ erro: "nao_encontrado" }, 404)
    return c.json({ id: data as string })
  })

  app.patch("/api/empresas/:empresa/dashboards/:dash", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const dash = Id.safeParse(c.req.param("dash"))
    if (!empresa.success || !dash.success) return c.json({ erro: "nao_encontrado" }, 404)
    const r = Renomear.safeParse(await c.req.json().catch(() => null))
    if (!r.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    // O dashboard é da empresa da URL (o banco confere a pessoa; aqui, que a URL não mistura empresas).
    const { central: cx, error } = await central(db, empresa.data, dash.data)
    if (error) return erro(c, error)
    if (!cx?.dashboards.length) return c.json({ erro: "nao_encontrado" }, 404)
    const { error: e2 } = await db.rpc("renomear_dashboard", { p_dashboard: dash.data, p_titulo: r.data.titulo })
    if (e2) return erro(c, e2)
    return c.json({ ok: true })
  })

  app.delete("/api/empresas/:empresa/dashboards/:dash", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const dash = Id.safeParse(c.req.param("dash"))
    if (!empresa.success || !dash.success) return c.json({ erro: "nao_encontrado" }, 404)
    const db = banco(c)
    const { central: cx, error } = await central(db, empresa.data, dash.data)
    if (error) return erro(c, error)
    if (!cx?.dashboards.length) return c.json({ erro: "nao_encontrado" }, 404)
    const { error: e2 } = await db.rpc("excluir_dashboard", { p_dashboard: dash.data })
    if (e2) return erro(c, e2)
    return c.json({ ok: true })
  })

  // ─── Dado das peças ─────────────────────────────────────────────────────────────────────────────────────────

  app.post("/api/empresas/:empresa/dashboards/dados", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = await c.req.text()
    if (corpo.length > 100_000) return c.json({ erro: "dados_invalidos" }, 413)
    const json = lerJson(corpo)
    if (json === undefined) return c.json({ erro: "dados_invalidos" }, 400)
    const p = PedidoDeDados.safeParse(json)
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { de, ate, comparar } = p.data
    if (de > ate || diasEntre(de, ate) > 400 || ate > hojeEmBrasilia()) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const [{ central: cx, error }, conexoes] = await Promise.all([central(db, empresa.data), conexoesDe(db, empresa.data)])
    if (error) return erro(c, error)
    if (!cx) return c.json({ erro: "nao_encontrado" }, 404)
    const pecas = pecasDoPedido(p.data.pecas, cx.empresa.vocabulario)
    if (!pecas) return c.json({ erro: "dados_invalidos" }, 400)
    // Cada fonte que as peças leem precisa ter número (a Meta Ads, o GA4, a loja…).
    if (disponibilidade(fontesDasPecas(pecas), cx.meta, conexoes).estado !== "pronto") return c.json({ erro: "sem_dado" }, 409)
    const comp = periodoDeComparacao(de, ate, comparar)
    const dados = await calcularPecas(pecas, leitorDaPessoa(db, empresa.data), cx.empresa.vocabulario, { de, ate }, comp, leitorDeFontes(db, empresa.data))
    return c.json({ periodo: { de, ate }, comparacao: comp, dadoAte: dadoAte(cx.meta), moeda: cx.meta?.moeda ?? "BRL", pecas: dados })
  })

  // ─── Compartilhar ───────────────────────────────────────────────────────────────────────────────────────────

  app.post("/api/empresas/:empresa/dashboards/:dash/link", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const dash = c.req.param("dash")
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = NovoLink.safeParse(await c.req.json().catch(() => ({})))
    if (!corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const d = await dashboardDe(db, empresa.data, dash)
    if (!d.ok) return naoAchou(c, d)
    // Predefinido sem peça (precisa de conector) não tem o que mostrar no link.
    if (!d.pecas.length) return c.json({ erro: "sem_dado" }, 409)
    // O link público lê só a mídia (o banco limita as leituras dele à Meta Ads): dashboard com GA4, loja ou CRM ainda não
    // abre por link (PD-127).
    if (d.pecas.some(ehPecaDeFonte)) return c.json({ erro: "link_sem_fonte" }, 409)
    const token = novoToken()
    const { data: id, error } = await db.rpc("criar_link", {
      p_empresa: empresa.data,
      p_dashboard: d.salvo ? dash : null,
      p_predefinido: d.salvo ? null : dash,
      p_periodo: corpo.data.periodo,
      p_token_hash: hashDoToken(token),
      // O predefinido mora no código: o link guarda as leituras das peças dele (o personalizado usa as do dashboard).
      p_leituras: d.salvo ? null : leiturasDe(d.pecas),
    })
    if (error) return erro(c, error)
    // Com acesso à IA (PD-146): o link nasce e a IA dele é ligada, com o limite de perguntas.
    if (corpo.data.comIa) {
      const { error: e2 } = await db.rpc("link_com_ia", { p_empresa: empresa.data, p_link: id, p_limite: corpo.data.limite })
      if (e2) return erro(c, e2)
    }
    const caminho = `/compartilhado/${token}`
    return c.json(
      {
        id: id as string,
        url: ambiente.appUrl ? `${ambiente.appUrl}${caminho}` : caminho,
        caminho,
        periodo: corpo.data.periodo,
        rotulo: ROTULO_DO_PERIODO[corpo.data.periodo],
        comIa: corpo.data.comIa,
        limite: corpo.data.comIa ? corpo.data.limite : 0,
      },
      201,
    )
  })

  app.delete("/api/empresas/:empresa/dashboards/:dash/link", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const dash = c.req.param("dash")
    const link = c.req.query("link")
    if (!empresa.success || (link !== undefined && !Id.safeParse(link).success)) return c.json({ erro: "nao_encontrado" }, 404)
    const salvo = Id.safeParse(dash).success
    if (!salvo && !ID_DE_PREDEFINIDO.test(dash)) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("revogar_link", {
      p_empresa: empresa.data,
      p_dashboard: salvo ? dash : null,
      p_predefinido: salvo ? null : dash,
      p_link: link ?? null,
    })
    if (error) return erro(c, error)
    return c.json({ revogados: Number(data ?? 0) })
  })

  type Publico = {
    empresa: { nome: string; vocabulario: Vocabulario }
    predefinido: string | null
    dashboard: { id: string; titulo: string; descricao: string | null; spec: unknown } | null
    leituras: unknown
    periodo: { id: PeriodoDoLink; de: string; ate: string }
    comparacao: { de: string; ate: string }
    compartilhadoPor: string | null
    em: string
    meta: Meta | null
  }

  /**
   * O dashboard do link, como quem recebe vê: o vivo, no período móvel, com o dado das peças. Sem sessão: o banco roda
   * como anônimo e só as funções do link respondem (o hash do token vai em cada leitura).
   */
  const abrirLink = async (db: SupabaseClient, hash: string): Promise<{ ok: false; error: PostgrestError | null } | { ok: true; l: Publico; pre: Predefinido | undefined; pecas: Peca[]; dados: DadosDaPeca[] }> => {
    const { data, error } = await db.rpc("dashboard_publico", { p_token_hash: hash })
    if (error) return { ok: false, error }
    const l = data as Publico
    const v = l.empresa.vocabulario
    const pre = l.predefinido ? predefinidoPorId(l.predefinido, v) : undefined
    if (l.predefinido && !pre?.pecas.length) return { ok: false, error: null }
    const todas = pre ? pre.pecas : lerSpec(l.dashboard?.spec, v)
    // Só as peças das leituras do link: no predefinido que mudou no código, a peça nova fica de fora (predefinidos.ts).
    const pecas = pecasDoLink(todas, l.leituras)
    if (pecas.length < todas.length) console.warn("dashboards: link com leituras antigas", l.predefinido ?? l.dashboard?.id)
    // Hoje parcial: o "este mês" vai até hoje, mas a Meta só tem o dia até a última sincronização.
    const ate = l.periodo.ate > hojeEmBrasilia() ? hojeEmBrasilia() : l.periodo.ate
    let dados: DadosDaPeca[] = []
    if (estadoDaMeta(l.meta) === "pronto" && pecas.length) dados = await calcularPecas(pecas, leitorDoLink(db, hash), v, { de: l.periodo.de, ate }, l.comparacao)
    return { ok: true, l, pre, pecas, dados }
  }

  const cabecalhosDoLink = (c: Context) => {
    c.header("X-Robots-Tag", "noindex, nofollow")
    c.header("Referrer-Policy", "no-referrer")
    c.header("Cache-Control", "no-store")
  }

  app.get("/api/compartilhado/:token", publico, async (c) => {
    cabecalhosDoLink(c)
    if (!porIp(ipDe(c))) return c.json({ erro: "muitos_pedidos" }, 429)
    const token = c.req.param("token")
    if (!FORMATO_DO_TOKEN.test(token)) return c.json({ erro: "nao_encontrado" }, 404)
    const hash = hashDoToken(token)
    const db = bancoDaPessoa(ambiente)
    const [aberto, ia] = await Promise.all([abrirLink(db, hash), db.rpc("dashboard_publico_ia", { p_token_hash: hash })])
    if (!aberto.ok) return aberto.error ? erro(c, aberto.error) : c.json({ erro: "nao_encontrado" }, 404)
    const { l, pre, pecas, dados } = aberto
    const moeda = l.meta?.moeda ?? "BRL"
    // A IA do link (PD-146): num banco sem a função, o link abre sem chat.
    if (ia.error && ia.error.code !== "PGRST202") console.error("dashboards: ia do link", ia.error.message)
    const comIa = (ia.data as { comIa?: boolean; restantes?: number } | null) ?? null
    // Sem cache (no-store, acima): revogar vale na hora, também para quem já abriu.
    return c.json({
      titulo: pre?.titulo ?? l.dashboard?.titulo ?? "",
      descricao: pre?.descricao ?? l.dashboard?.descricao ?? null,
      ...(pre ? { paraQuem: pre.paraQuem } : {}),
      empresa: l.empresa.nome,
      vocabulario: l.empresa.vocabulario,
      periodo: { ...l.periodo, rotulo: ROTULO_DO_PERIODO[l.periodo.id] },
      comparacao: l.comparacao,
      dadoAte: dadoAte(l.meta),
      moeda,
      fonte: { estado: estadoDaMeta(l.meta) },
      compartilhadoPor: l.compartilhadoPor,
      em: l.em,
      pecas,
      dados,
      // A análise curta do período (PD-146), montada do mesmo dado das peças, sem IA.
      leitura: leituraDoDashboard(pecas, dados, moeda),
      ia: { ligada: comIa?.comIa === true, restantes: comIa?.restantes ?? 0 },
    })
  })

  // O chat de quem recebe (PD-146): cada pergunta é contada no banco antes de a IA do dono do link responder, e a IA
  // recebe só o dado do dashboard no período do link. Até 10 perguntas por minuto por IP, além do limite do link.
  const perguntasPorIp = limitador(10, 60_000)
  app.post("/api/compartilhado/:token/perguntar", publico, async (c) => {
    cabecalhosDoLink(c)
    if (!perguntasPorIp(ipDe(c))) return c.json({ erro: "muitos_pedidos" }, 429)
    const token = c.req.param("token")
    if (!FORMATO_DO_TOKEN.test(token)) return c.json({ erro: "nao_encontrado" }, 404)
    const p = Pergunta.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    if (!job) return c.json({ erro: "ia_sem_configuracao" }, 503)
    const hash = hashDoToken(token)
    const db = bancoDaPessoa(ambiente)
    const aberto = await abrirLink(db, hash)
    if (!aberto.ok) return aberto.error ? erro(c, aberto.error) : c.json({ erro: "nao_encontrado" }, 404)
    const { l, pre, pecas, dados } = aberto
    const { data: conta, error } = await db.rpc("dashboard_publico_perguntar", { p_token_hash: hash })
    if (error) return erro(c, error)
    const { empresa, restantes } = conta as { empresa: string; restantes: number }
    // A pergunta foi contada antes de a IA responder; quando a IA não responde, ela volta ao saldo do link. Quem cancelou
    // a pergunta no meio não recebe de volta (senão perguntar e cancelar seria de graça).
    const devolver = async (): Promise<number> => {
      const { data: d, error: e } = await job.rpc("ia_devolver_pergunta_do_link", { p_token_hash: hash })
      if (e) console.error("dashboards: devolver a pergunta do link", e.message)
      return typeof d === "number" ? d : restantes
    }
    // A IA do espaço da empresa do link, lida com a chave secreta (quem pergunta não tem sessão).
    const { ia, motivo } = await estadoDaIaDaEmpresa(ambiente, job, empresa)
    if (!ia) return c.json({ erro: motivo ?? "ia_sem_configuracao", restantes: await devolver() }, motivo === "ia_limite_da_reserva" ? 429 : 503)
    const moeda = l.meta?.moeda ?? "BRL"
    const leitura = leituraDoDashboard(pecas, dados, moeda)
    const uso = usoVazio()
    try {
      const resposta = await responderNoLink(
        ia,
        {
          empresa: l.empresa.nome,
          titulo: pre?.titulo ?? l.dashboard?.titulo ?? "Dashboard",
          periodo: `${ROTULO_DO_PERIODO[l.periodo.id].toLowerCase()} (${faixa(l.periodo.de, l.periodo.ate)})`,
          comparacao: `o período anterior (${faixa(l.comparacao.de, l.comparacao.ate)})`,
          vocabulario: l.empresa.vocabulario,
          dado: dashboardEmTexto(pecas, dados, moeda),
          leitura: leitura?.texto ?? null,
        },
        p.data.historico.map((t) => ({ role: t.role, content: t.texto })),
        p.data.pergunta,
        uso,
        c.req.raw.signal,
      )
      if (!resposta) {
        console.error("dashboards: pergunta do link sem resposta", ia.modelo, uso.saida)
        return c.json({ erro: "ia_sem_resposta", restantes: await devolver() }, 502)
      }
      return c.json({ resposta: resposta.length > 2500 ? `${resposta.slice(0, 2500)}…` : resposta, restantes })
    } catch (e) {
      if (c.req.raw.signal.aborted) return c.json({ erro: "ia_sem_resposta", restantes }, 502)
      console.error("dashboards: pergunta do link", e)
      const m = motivoDoOpenRouter(e)
      return c.json({ erro: m ?? "ia_sem_resposta", restantes: await devolver() }, 502)
    } finally {
      waitUntil(registrarUso(job, { empresa, pessoa: null, funcionalidade: "link-publico", modelo: ia.modelo, uso, origem: ia.origem }))
    }
  })

  // ─── Taxonomia das campanhas (PD-151) ───────────────────────────────────────────────────────────────────────

  app.get("/api/empresas/:empresa/campanhas/taxonomia", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const db = banco(c)
    const [{ data, error }, { data: padrao, error: e2 }] = await Promise.all([db.rpc("taxonomia_das_campanhas", { p_empresa: empresa.data }), db.rpc("padrao_de_nomes", { p_empresa: empresa.data })])
    if (error || e2) return erro(c, (error ?? e2)!)
    return c.json({ campanhas: data ?? [], comPadrao: padrao !== null })
  })

  app.put("/api/empresas/:empresa/campanhas/taxonomia", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const t = Taxonomia.safeParse(await c.req.json().catch(() => null))
    if (!t.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("salvar_taxonomia", { p_empresa: empresa.data, p_itens: t.data.itens })
    if (error) return erro(c, error)
    return c.json({ gravados: Number(data ?? 0) })
  })

  app.get("/api/empresas/:empresa/campanhas/padrao", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("padrao_de_nomes", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    return c.json({ padrao: data ?? null })
  })

  app.put("/api/empresas/:empresa/campanhas/padrao", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const p = PadraoDeNomes.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("salvar_padrao_de_nomes", { p_empresa: empresa.data, p_dados: p.data })
    if (error) return erro(c, error)
    return c.json({ padrao: data })
  })

  app.get("/api/empresas/:empresa/campanhas/padroes-do-espaco", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("padroes_do_espaco", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    return c.json({ padroes: data ?? [] })
  })

  app.delete("/api/empresas/:empresa/campanhas/padrao", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("salvar_padrao_de_nomes", { p_empresa: empresa.data, p_dados: null })
    if (error) return erro(c, error)
    return c.json({ padrao: null })
  })

  app.post("/api/empresas/:empresa/campanhas/taxonomia/sugerir", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const db = banco(c)
    const [{ data: lista, error }, { data: cx, error: e2 }] = await Promise.all([db.rpc("taxonomia_das_campanhas", { p_empresa: empresa.data }), db.rpc("contexto_da_pergunta", { p_empresa: empresa.data })])
    if (error || e2) return erro(c, (error ?? e2)!)
    const campanhas = (lista ?? []) as CampanhaParaTaxonomia[]
    if (!campanhas.length) return c.json({ erro: "sem_dado" }, 409)
    const { ia, motivo } = await estadoDaIaDaEmpresa(ambiente, db, empresa.data)
    if (!ia) return c.json({ erro: motivo ?? "ia_sem_configuracao" }, motivo === "ia_limite_da_reserva" ? 429 : 503)
    const ctx = cx as { pessoa: { id: string } | null; empresa: { nome: string } }
    const uso = usoVazio()
    try {
      const itens = await proporTaxonomia(ia, ctx.empresa.nome, campanhas, uso, c.req.raw.signal)
      if (!itens) return c.json({ erro: "ia_sem_resposta" }, 502)
      return c.json({ itens })
    } catch (e) {
      if (!c.req.raw.signal.aborted) console.error("dashboards: taxonomia", e)
      return c.json({ erro: motivoDoOpenRouter(e) ?? "ia_sem_resposta" }, 502)
    } finally {
      waitUntil(registrarUso(job, { empresa: empresa.data, pessoa: ctx.pessoa?.id ?? null, funcionalidade: "taxonomia", modelo: ia.modelo, uso, origem: ia.origem }))
    }
  })

  // ─── Criar por prompt ───────────────────────────────────────────────────────────────────────────────────────

  app.post("/api/empresas/:empresa/dashboards/compor", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    // A tela manda as últimas trocas e a última prévia (dezenas de KB); acima disso, não é a conversa da tela.
    const corpo = await c.req.text()
    if (corpo.length > 100_000) return c.json({ erro: "conversa_longa" }, 413)
    const json = lerJson(corpo)
    if (json === undefined) return c.json({ erro: "dados_invalidos" }, 400)
    const pedido = Compor.safeParse(json)
    if (!pedido.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { messages, de, selecionadas } = pedido.data
    if (messages.length > MAXIMO_DE_MENSAGENS) return c.json({ erro: "conversa_longa" }, 413)
    const ultima = messages[messages.length - 1]
    const comImagem = temAnexo(ultima.parts)
    const texto = textoDaMensagem(ultima) || (comImagem ? "Monte um dashboard como o da imagem anexada." : "")
    if (ultima.role !== "user" || !texto || texto.length > TAMANHO_DO_PEDIDO) return c.json({ erro: "dados_invalidos" }, 400)

    const db = banco(c)
    const { data, error } = await db.rpc("contexto_da_pergunta", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    const ctx = data as {
      pessoa: { id: string; nome: string } | null
      empresa: { nome: string; segmento: string | null; vocabulario: Vocabulario }
      conta: { nome: string | null; moeda: string | null; estado: string; sincronizadaAte: string | null; atualizadaEm: string | null } | null
      saldo: number
    }
    if (!ctx.conta || ctx.conta.estado === "primeira_sincronizacao" || !ctx.conta.sincronizadaAte) return c.json({ erro: "sem_dado" }, 409)
    // Créditos saíram do produto (PD-131): a geração não olha saldo. Sem IA (sem chave, ou a reserva acabou), não roda.
    const { ia, motivo: semIa } = await estadoDaIaDaEmpresa(ambiente, banco(c), empresa.data)
    if (!ia) return c.json({ erro: semIa ?? "ia_sem_configuracao" }, semIa === "ia_limite_da_reserva" ? 429 : 503)

    // O dashboard de partida: o que a pessoa edita (com o que ela mudou à mão · PD-210), a última prévia da conversa ou,
    // vindo de "Pedir mudança", o de origem.
    let atual: DashboardGerado | null = null
    if (pedido.data.atual) {
      const pecas = pecasDoPedido(pedido.data.atual.pecas, ctx.empresa.vocabulario)
      if (pecas) atual = { titulo: pedido.data.atual.titulo, descricao: pedido.data.atual.descricao ?? "", pecas }
    }
    atual ??= ultimaPrevia(messages, ctx.empresa.vocabulario)
    let origem: string | null = null
    if (de) {
      const d = await dashboardDe(db, empresa.data, de)
      if (!d.ok) return naoAchou(c, d)
      if (d.salvo) origem = d.salvo.id
      const base = d.salvo ? { titulo: d.salvo.titulo, descricao: d.salvo.descricao ?? "" } : d.predefinido ? { titulo: d.predefinido.titulo, descricao: d.predefinido.descricao } : null
      if (!atual && base && d.pecas.length) atual = { ...base, pecas: d.pecas }
    }

    // As campanhas dos últimos 30 dias, para o filtro por nome.
    const ontem = somarDias(hojeEmBrasilia(), -1)
    const { data: camps } = await db.rpc("midia_por_entidade", { p_empresa: empresa.data, p_de: somarDias(ontem, -29), p_ate: ontem, p_nivel: "campanha", p_pai: null, p_id: null })
    const campanhas = ((camps ?? []) as { nome: string | null; id: string; status: string | null }[]).map((x) => ({ nome: x.nome ?? x.id, status: x.status }))

    // As métricas suas (PD-213): a IA põe uma numa peça pelo id, e a fórmula vai junto no spec.
    const { data: suas } = await db.rpc("metricas_da_empresa", { p_empresa: empresa.data })
    const metricasSuas = ((suas ?? []) as MetricaPersonalizada[]).map((m) => ({
      id: m.id,
      nome: m.nome,
      a: m.a,
      operacao: m.operacao,
      b: m.b,
      unidade: m.unidade,
      maiorMelhor: m.maiorMelhor,
      filtroTipo: m.filtroTipo,
      filtroNome: m.filtroNome,
      texto: formulaPorExtenso(m, ctx.empresa.vocabulario),
    }))
    const contexto = { nome: ctx.empresa.nome, segmento: ctx.empresa.segmento, vocabulario: ctx.empresa.vocabulario, conta: ctx.conta, campanhas, metricasSuas }
    const conteudo = await comAnexos(db, mensagemDoPedido(contexto, atual, texto, selecionadas), ultima.parts)
    const historico = historicoDaConversa(messages.slice(0, -1), ctx.empresa.vocabulario)

    const at = new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })
    // Os créditos saíram do produto (PD-131): a prévia não cobra nem é bloqueada por saldo. O uso soma a cada chamada ao modelo e é registrado sempre, também quando a geração falha no meio ou a pessoa para
    // (PD-084 · como em server/rotas/ia.ts).
    const uso = usoVazio()
    const ui = createUIMessageStream<MensagemDoCompositor>({
      originalMessages: messages as unknown as MensagemDoCompositor[],
      execute: async ({ writer }) => {
        try {
          writer.write({ type: "start", messageMetadata: { at } })
          const escrever = (t: string) => {
            const id = `t-${Date.now().toString(36)}`
            writer.write({ type: "text-start", id })
            writer.write({ type: "text-delta", id, delta: t })
            writer.write({ type: "text-end", id })
          }
          let r: Awaited<ReturnType<typeof comporDashboard>> | null = null
          // A conta do OpenRouter recusou (chave, saldo, modelo): o aviso diz o que fazer em vez de "tente de novo".
          let motivo: MotivoDoOpenRouter | null = null
          try {
            r = await comporDashboard(ia, contexto, historico, conteudo, uso, c.req.raw.signal, { atual, selecionadas: selecionadas.map((s) => s.id) })
          } catch (e) {
            if (!c.req.raw.signal.aborted) console.error("dashboards: compor", e)
            motivo = motivoDoOpenRouter(e)
          }
          if (c.req.raw.signal.aborted) return
          const e = r?.entrega
          if (e?.tipo === "montou") {
            // A prévia saiu (os créditos saíram do produto · PD-131: nada é debitado).
            escrever(e.resumo)
            writer.write({ type: "data-preview", data: { spec: e.dashboard, de: origem } })
            if (e.sugestoes.length) writer.write({ type: "data-suggestions", data: { items: e.sugestoes } })
          } else if (e?.tipo === "pergunta") {
            escrever(e.texto)
            if (e.sugestoes.length) writer.write({ type: "data-suggestions", data: { items: e.sugestoes } })
          } else if (e?.tipo === "falta_fonte") {
            // GA4, loja e CRM têm dashboard pronto (PD-127): a lacuna leva a ele; o Google Ads segue sem conector (PD-095).
            const pronto = PRONTO_DA_FONTE[e.fonte]
            writer.write({
              type: "data-notice",
              data: pronto
                ? { texto: `${e.texto} Por pedido, o dashboard ainda lê só a Meta Ads; o pronto "${pronto.titulo}" mostra ${NOME_DA_FONTE[e.fonte]}.`, to: `/dashboards/${pronto.id}`, rotulo: `Abrir ${pronto.titulo}` }
                : { texto: `${e.texto} O conector de ${NOME_DA_FONTE[e.fonte]} chega em breve.`, to: CAMINHO_DA_FONTE[e.fonte], rotulo: "Ver em Integrações" },
            })
          } else if (r?.texto) {
            // O modelo respondeu em texto, sem chamar ferramenta: vai como pergunta (não gasta).
            escrever(r.texto.length > 1500 ? `${r.texto.slice(0, 1500)}…` : r.texto)
          } else if (motivo) {
            writer.write({ type: "data-notice", data: { texto: TEXTO_DO_OPENROUTER[motivo], to: ONDE_RESOLVER_A_IA, rotulo: "Abrir Integrações" } })
          } else {
            writer.write({ type: "data-notice", data: { texto: "Não consegui montar agora. Tente de novo em instantes." } })
          }
          writer.write({ type: "finish", finishReason: "stop", messageMetadata: { at } })
        } finally {
          waitUntil(registrarUso(job, { empresa: empresa.data, pessoa: ctx.pessoa?.id ?? null, funcionalidade: "dashboards", modelo: ia.modelo, uso, origem: ia.origem }))
        }
      },
    })
    return createUIMessageStreamResponse({ stream: ui })
  })
}
