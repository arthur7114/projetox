import { timingSafeEqual } from "node:crypto"

import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import { waitUntil } from "@vercel/functions"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { estadoDaIaDaEmpresa } from "../ia/configuracao.js"
import { coletarEGravar, urlDoCriativo, type Plataforma } from "../mercado/anuncios.js"
import { buscarNaMeta, buscarNoGoogle, buscarNoLinkedin, ErroDoLink, lerLinkDaPagina, resolverLink } from "../mercado/paginas.js"
import { comecarAuditoria } from "../mercado/auditoria.js"
import { criarMercado, ErroDoMercado, type Quem } from "../mercado/consulta.js"
import { EMPRESA_DA_DEMONSTRACAO } from "../mercado/demonstracao.js"
import { escreverDossie } from "../mercado/dossie.js"
import {
  backlinksDoDominio,
  dominioLimpo,
  ideiasDeConteudo,
  ideiasDePalavras,
  oportunidadesDeBacklink,
  paginasDoDominio,
  palavrasDoDominio,
  relacionados,
  sitesSemelhantes,
  tendencia,
  visaoDaPalavra,
  visaoDoDominio,
  type Periodo,
} from "../mercado/seo.js"
import { conferirAuditorias, conferirPosicoes, rodarMercado, verificarAcompanhamento } from "../mercado/tarefa.js"
import type { AppDaApi } from "../tipos.js"

// Mercado (Concorrentes e Tendências · PD-110 a PD-116). A tela lê e muda pela sessão da pessoa (o banco confere que
// ela é da empresa); a consulta paga (DataForSEO, SearchAPI) passa por `server/mercado/consulta.ts`, com o cache entre
// espaços, o limite do mês e a medição. Sem o fornecedor, `mercado_sem_configuracao` (a tela diz "Configuração
// pendente"); no limite, `limite_do_mes`.
//
//   GET    /api/empresas/:id/mercado                            projeto, concorrentes, o que está configurado
//   PUT    /api/empresas/:id/mercado/projeto                    { dominio?, etapa? }
//   PATCH  /api/empresas/:id/mercado/andamento                  { etapas?, segmentacao?, avaliacoes? } (PD-159)
//   GET    /api/empresas/:id/mercado/sugestoes                  concorrentes sugeridos pelo site (etapa 2)
//   POST   /api/empresas/:id/mercado/concorrentes               { dominios[], origem, nomes? }
//   GET    /api/mercado/concorrentes/:id                        dossiê, páginas, acompanhamentos, indicadores
//   PATCH  /api/mercado/concorrentes/:id                        { nome }
//   DELETE /api/mercado/concorrentes/:id
//   POST   /api/mercado/concorrentes/:id/dossie                 a IA escreve o dossiê
//   GET    /api/mercado/concorrentes/:id/paginas/sugestoes      ?plataforma=meta|google|linkedin&q: contas que podem anunciar
//                                                               por ele, ranqueadas com a evidência (PD-190 · PD-191)
//   POST   /api/mercado/concorrentes/:id/paginas/resolver       { link } a prévia da página colada (PD-192)
//   POST   /api/mercado/concorrentes/:id/paginas                { plataforma, idExterno, nome, extra? } confirma e coleta
//   DELETE /api/mercado/paginas/:id
//   GET    /api/empresas/:id/mercado/anuncios                   biblioteca (?concorrente&plataforma&formato&todos&antes)
//   GET    /api/empresas/:id/mercado/seo/dominio                ?dominio&parte=visao|palavras|paginas|semelhantes[&url]
//   GET    /api/empresas/:id/mercado/seo/palavra                ?termo&parte=visao|sugestoes|relacionadas|perguntas|preposicoes|comparacoes|conteudo
//   GET    /api/empresas/:id/mercado/seo/backlinks              ?dominio&parte=visao|oportunidades
//   GET    /api/empresas/:id/mercado/palavras                   acompanhamento de posição
//   POST   /api/empresas/:id/mercado/palavras                   { palavras[] }
//   GET    /api/empresas/:id/mercado/palavras/sugestoes         palavras sugeridas (etapa 4)
//   POST   /api/empresas/:id/mercado/palavras/conferir          confere as posições agora (uma vez a cada 20 h)
//   DELETE /api/mercado/palavras/:id
//   GET    /api/empresas/:id/mercado/auditoria                  a última (e confere se a da fila terminou)
//   POST   /api/empresas/:id/mercado/auditoria                  começa outra (uma por dia)
//   POST   /api/empresas/:id/mercado/acompanhamentos            { tipo, alvo, concorrente?, rotulo? } e lê na hora
//   POST   /api/mercado/acompanhamentos/:id/verificar           lê de novo agora
//   DELETE /api/mercado/acompanhamentos/:id
//   GET    /api/empresas/:id/tendencias                         termos e monitorados
//   POST   /api/empresas/:id/tendencias/termos                  { termo }
//   DELETE /api/tendencias/termos/:id
//   GET    /api/empresas/:id/tendencias/explorar                ?termos=a,b&periodo=30d|90d|12m|5a
//   GET    /api/empresas/:id/tendencias/relacionados            ?termo&periodo
//   GET    /api/tarefas/mercado                                 job diário (Supabase Cron, com o CRON_SECRET)

const Id = z.uuid()
const Plataformas = z.enum(["meta", "google", "linkedin"])
const Formatos = z.enum(["imagem", "video", "carrossel", "texto", "outro"])
const Projeto = z.object({ dominio: z.string().trim().min(3).max(300).optional(), etapa: z.number().int().min(1).max(5).optional() })
const NovosConcorrentes = z.object({
  dominios: z.array(z.string().trim().max(300)).min(1).max(200),
  origem: z.enum(["sugerido", "manual", "csv"]),
  nomes: z.array(z.string().trim().max(120).nullable()).max(200).optional(),
})
const Nome = z.object({ nome: z.string().trim().min(1).max(120) })
// O andamento do projeto (PD-159): o que veio se junta ao que está; nulo tira a chave. O banco confere chaves e valores.
const Andamento = z.object({
  etapas: z.partialRecord(z.enum(["resumo", "concorrentes", "prompts", "palavras"]), z.enum(["feita", "pulada"]).nullable()).optional(),
  segmentacao: z.object({ para: z.enum(["marca", "clientes"]).nullable().optional(), foco: z.enum(["anuncios", "google", "ias"]).nullable().optional() }).optional(),
  avaliacoes: z.partialRecord(z.enum(["sobre", "produtos", "topicos", "vantagem", "clientesAlvo"]), z.enum(["util", "nao_util"]).nullable()).optional(),
})
const SEM_ANDAMENTO = { etapas: {}, segmentacao: {}, avaliacoes: {} }
const NovaPagina = z.object({
  plataforma: Plataformas,
  idExterno: z.string().trim().min(1).max(100),
  nome: z.string().trim().min(1).max(200),
  extra: z.record(z.string(), z.unknown()).optional(),
})
const Palavras = z.object({ palavras: z.array(z.string().trim().min(1).max(120)).min(1).max(200) })
const Termo = z.object({ termo: z.string().trim().min(1).max(100) })
const Acompanhamento = z.object({
  tipo: z.enum(["blog", "site", "perfil", "noticia"]),
  alvo: z.string().trim().min(2).max(500),
  concorrente: z.uuid().optional(),
  rotulo: z.string().trim().max(120).optional(),
})
const PeriodoDaTendencia = z.enum(["30d", "90d", "12m", "5a"]).default("12m")
const TermoDeBusca = z.string().trim().toLowerCase().min(1).max(80)

const STATUS_DO_MERCADO = { mercado_sem_configuracao: 503, limite_do_mes: 429, fornecedor_indisponivel: 502, fornecedor_sem_saldo: 503, fornecedor_nao_verificado: 503, fornecedor_recusou: 503 } as const

type Contexto = { espaco: string; dominio: string | null; concorrentes: { id: string; dominio: string; nome: string }[] }

export function rotasDoMercado(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const corpo = async (c: Context) => c.req.json().catch(() => null)
  const m = criarMercado(ambiente)
  const pessoa = (c: Context): string | null => (c.get("requestContext")?.get("user") as { id?: string } | undefined)?.id ?? null

  const falha = (c: Context, e: unknown) => {
    if (e instanceof ErroDoMercado) return c.json({ erro: e.codigo }, STATUS_DO_MERCADO[e.codigo])
    console.error("mercado:", e)
    return c.json({ erro: "erro_interno" }, 500)
  }

  /** RPC com a sessão: o dado ou a resposta de erro. */
  const rpc = async (c: Context, funcao: string, args: Record<string, unknown>): Promise<{ dados: unknown } | Response> => {
    const { data, error } = await banco(c).rpc(funcao, args)
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return { dados: data }
  }
  const responder = async (c: Context, funcao: string, args: Record<string, unknown>, status: 200 | 201 = 200) => {
    const r = await rpc(c, funcao, args)
    return r instanceof Response ? r : c.json(r.dados ?? { ok: true }, status)
  }

  /** A empresa do caminho, conferida pela sessão (a pessoa é dela), com o site do projeto e os concorrentes. */
  const acesso = async (c: Context): Promise<{ empresa: string; ctx: Contexto; quem: Quem } | Response> => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const r = await rpc(c, "mercado_acesso", { p_empresa: empresa.data })
    if (r instanceof Response) return r
    const ctx = r.dados as Contexto
    return { empresa: empresa.data, ctx, quem: { empresa: empresa.data, pessoa: pessoa(c), espaco: ctx.espaco } }
  }

  /** O concorrente do caminho, lido pela sessão (a RLS diz se a pessoa é da empresa dele). */
  const doConcorrente = async (c: Context) => {
    const id = Id.safeParse(c.req.param("concorrente"))
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    const r = await rpc(c, "concorrente_do_mercado", { p_concorrente: id.data })
    if (r instanceof Response) return r
    const d = r.dados as { id: string; empresa: string; dominio: string; nome: string; empresaNome: string; segmento: string | null }
    return { ...d, quem: { empresa: d.empresa, pessoa: pessoa(c) } as Quem }
  }

  // ─── Projeto e concorrentes ───────────────────────────────────────────────────────────────────────────────

  app.get("/api/empresas/:empresa/mercado", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const [r, andamento] = await Promise.all([rpc(c, "mercado_da_empresa", { p_empresa: empresa.data }), banco(c).rpc("andamento_do_projeto", { p_empresa: empresa.data })])
    if (r instanceof Response) return r
    const dados = r.dados as { projeto: Record<string, unknown> | null }
    // Sem a migration do andamento (deploy antes do banco), o projeto segue com o andamento vazio.
    const projeto = dados.projeto ? { ...dados.projeto, ...SEM_ANDAMENTO, ...((andamento.error ? null : andamento.data) ?? {}) } : null
    // A demonstração (PD-231) responde o Mercado sem fornecedor: sempre configurada.
    const configurado = empresa.data === EMPRESA_DA_DEMONSTRACAO ? { seo: true, anuncios: true } : m.configurado
    return c.json({ configurado, ...dados, projeto })
  })

  app.patch("/api/empresas/:empresa/mercado/andamento", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const a = Andamento.safeParse(await corpo(c))
    if (!empresa.success || !a.success) return c.json({ erro: "dados_invalidos" }, 400)
    return responder(c, "salvar_andamento_do_projeto", { p_empresa: empresa.data, p_etapas: a.data.etapas ?? null, p_segmentacao: a.data.segmentacao ?? null, p_avaliacoes: a.data.avaliacoes ?? null })
  })

  app.put("/api/empresas/:empresa/mercado/projeto", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const p = Projeto.safeParse(await corpo(c))
    if (!empresa.success || !p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const dominio = p.data.dominio === undefined ? null : dominioLimpo(p.data.dominio)
    if (p.data.dominio !== undefined && !dominio) return c.json({ erro: "dominio_invalido" }, 400)
    return responder(c, "salvar_projeto_de_mercado", { p_empresa: empresa.data, p_dominio: dominio, p_etapa: p.data.etapa ?? null })
  })

  app.get("/api/empresas/:empresa/mercado/sugestoes", autenticado, async (c) => {
    const a = await acesso(c)
    if (a instanceof Response) return a
    if (!a.ctx.dominio) return c.json({ erro: "sem_projeto" }, 409)
    try {
      const ja = new Set(a.ctx.concorrentes.map((x) => x.dominio))
      const sites = await sitesSemelhantes(m, a.quem, a.ctx.dominio, 20)
      return c.json({ sugestoes: sites.map((s) => ({ ...s, adicionado: ja.has(s.dominio) })) })
    } catch (e) {
      return falha(c, e)
    }
  })

  app.post("/api/empresas/:empresa/mercado/concorrentes", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const n = NovosConcorrentes.safeParse(await corpo(c))
    if (!empresa.success || !n.success) return c.json({ erro: "dados_invalidos" }, 400)
    const dominios = n.data.dominios.map((d) => dominioLimpo(d) ?? d)
    return responder(c, "adicionar_concorrentes", { p_empresa: empresa.data, p_dominios: dominios, p_origem: n.data.origem, p_nomes: n.data.nomes ?? null }, 201)
  })

  app.get("/api/mercado/concorrentes/:concorrente", autenticado, async (c) => {
    const id = Id.safeParse(c.req.param("concorrente"))
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    return responder(c, "concorrente", { p_concorrente: id.data })
  })

  app.patch("/api/mercado/concorrentes/:concorrente", autenticado, async (c) => {
    const id = Id.safeParse(c.req.param("concorrente"))
    const n = Nome.safeParse(await corpo(c))
    if (!id.success || !n.success) return c.json({ erro: "dados_invalidos" }, 400)
    return responder(c, "renomear_concorrente", { p_concorrente: id.data, p_nome: n.data.nome })
  })

  app.delete("/api/mercado/concorrentes/:concorrente", autenticado, async (c) => {
    const id = Id.safeParse(c.req.param("concorrente"))
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    return responder(c, "remover_concorrente", { p_concorrente: id.data })
  })

  // O dossiê pela IA do espaço (PD-088 · PD-130); sem chave nenhuma, `ia_sem_configuracao` (ou `ia_limite_da_reserva`, a
  // reserva da plataforma acabou · PD-131) e a tela leva a Integrações.
  app.post("/api/mercado/concorrentes/:concorrente/dossie", autenticado, async (c) => {
    const k = await doConcorrente(c)
    if (k instanceof Response) return k
    if (!m.job) return c.json({ erro: "mercado_sem_configuracao" }, 503)
    const { ia, motivo: semIa } = await estadoDaIaDaEmpresa(ambiente, banco(c), k.empresa)
    if (!ia) return c.json({ erro: semIa ?? "ia_sem_configuracao" }, semIa === "ia_limite_da_reserva" ? 429 : 503)
    try {
      const dossie = await escreverDossie(m, ia, k.quem, k, { nome: k.empresaNome, segmento: k.segmento })
      if (!dossie) return c.json({ erro: "sem_material" }, 422)
      await m.job.rpc("mercado_gravar_dossie", { p_concorrente: k.id, p_dossie: dossie })
      return c.json({ dossie })
    } catch (e) {
      return falha(c, e)
    }
  })

  // ─── Páginas que anunciam e anúncios ──────────────────────────────────────────────────────────────────────

  app.get("/api/mercado/concorrentes/:concorrente/paginas/sugestoes", autenticado, async (c) => {
    const k = await doConcorrente(c)
    if (k instanceof Response) return k
    if (!m.configurado.anuncios) return c.json({ erro: "mercado_sem_configuracao" }, 503)
    const plataforma = Plataformas.safeParse(c.req.query("plataforma") ?? "meta")
    if (!plataforma.success) return c.json({ erro: "dados_invalidos" }, 400)
    // Busca com outro nome (o do fundador, a marca do produto): `?q=`.
    const q = z.string().trim().min(2).max(80).optional().safeParse(c.req.query("q") || undefined)
    const termo = q.success ? (q.data ?? null) : null
    if (plataforma.data === "google") return c.json(await buscarNoGoogle(m, k.quem, { nome: k.nome, dominio: k.dominio, termo }))
    if (plataforma.data === "linkedin") return c.json(await buscarNoLinkedin(m, k.quem, { nome: k.nome, termo }))
    // O @ dos perfis acompanhados deste concorrente também é sinal (o do site é lido na busca).
    const completo = await rpc(c, "concorrente", { p_concorrente: k.id })
    const perfis =
      completo instanceof Response
        ? []
        : ((completo.dados as { acompanhamentos?: { tipo: string; alvo: string }[] } | null)?.acompanhamentos ?? [])
            .filter((a) => a.tipo === "perfil")
            .map((a) => lerLinkDaPagina(a.alvo))
            .flatMap((l) => (l.tipo === "instagram" ? [l.usuario] : []))
    return c.json(await buscarNaMeta(m, k.quem, { nome: k.nome, dominio: k.dominio, termo, perfis }))
  })

  // Colar o link (PD-192): a página da Biblioteca de Anúncios, do Facebook ou do Instagram, ou o ID, com a prévia (nome,
  // foto, ID e anúncios ativos no Brasil). Confirmar usa o POST /paginas de sempre.
  app.post("/api/mercado/concorrentes/:concorrente/paginas/resolver", autenticado, async (c) => {
    const k = await doConcorrente(c)
    if (k instanceof Response) return k
    const b = z.object({ link: z.string().trim().min(1).max(500) }).safeParse(await corpo(c))
    if (!b.success) return c.json({ erro: "dados_invalidos" }, 400)
    if (!m.configurado.anuncios) return c.json({ erro: "mercado_sem_configuracao" }, 503)
    try {
      return c.json({ candidata: await resolverLink(m, k.quem, b.data.link, { nome: k.nome, dominio: k.dominio }) })
    } catch (e) {
      if (e instanceof ErroDoLink) return c.json({ erro: e.codigo }, e.codigo === "pagina_nao_encontrada" ? 404 : 400)
      return falha(c, e)
    }
  })

  app.post("/api/mercado/concorrentes/:concorrente/paginas", autenticado, async (c) => {
    const id = Id.safeParse(c.req.param("concorrente"))
    const p = NovaPagina.safeParse(await corpo(c))
    if (!id.success || !p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const r = await rpc(c, "confirmar_pagina", { p_concorrente: id.data, p_plataforma: p.data.plataforma, p_id_externo: p.data.idExterno, p_nome: p.data.nome, p_extra: p.data.extra ?? {} })
    if (r instanceof Response) return r
    const feito = r.dados as { id: string; anunciante: string; novo: boolean; coletadoEm: string | null }
    // Página nunca coletada: a primeira coleta anda depois da resposta (a pessoa vê os anúncios chegando).
    if (!feito.coletadoEm && m.configurado.anuncios) {
      const k = await doConcorrente(c)
      if (!(k instanceof Response)) {
        waitUntil(coletarEGravar(m, k.quem, { id: feito.anunciante, plataforma: p.data.plataforma as Plataforma, idExterno: p.data.idExterno }).catch((e) => console.error("mercado: primeira coleta", e)))
      }
    }
    return c.json(feito, 201)
  })

  app.delete("/api/mercado/paginas/:pagina", autenticado, async (c) => {
    const id = Id.safeParse(c.req.param("pagina"))
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    return responder(c, "remover_pagina", { p_pagina: id.data })
  })

  app.get("/api/empresas/:empresa/mercado/anuncios", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const q = c.req.query()
    const concorrente = q.concorrente ? Id.safeParse(q.concorrente) : null
    const plataforma = q.plataforma ? Plataformas.safeParse(q.plataforma) : null
    const formato = q.formato ? Formatos.safeParse(q.formato) : null
    const antes = q.antes ? z.iso.datetime({ offset: true }).safeParse(q.antes) : null
    if ((concorrente && !concorrente.success) || (plataforma && !plataforma.success) || (formato && !formato.success) || (antes && !antes.success)) {
      return c.json({ erro: "dados_invalidos" }, 400)
    }
    const r = await rpc(c, "anuncios_dos_concorrentes", {
      p_empresa: empresa.data,
      p_concorrente: concorrente?.data ?? null,
      p_plataforma: plataforma?.data ?? null,
      p_formato: formato?.data ?? null,
      p_so_ativos: q.todos !== "1",
      p_limite: 60,
      p_antes: antes?.data ?? null,
    })
    if (r instanceof Response) return r
    const anuncios = ((r.dados ?? []) as (Record<string, unknown> & { midiaCaminho: string | null; midiaUrl: string | null })[]).map(({ midiaCaminho, midiaUrl, ...a }) => ({
      ...a,
      // O criativo copiado no Storage; antes da cópia, o endereço da fonte (que pode expirar).
      midia: midiaCaminho ? urlDoCriativo(ambiente.supabaseUrl, midiaCaminho) : midiaUrl,
    }))
    return c.json({ anuncios })
  })

  // ─── SEO (as telas do Ubersuggest) ────────────────────────────────────────────────────────────────────────

  app.get("/api/empresas/:empresa/mercado/seo/dominio", autenticado, async (c) => {
    const a = await acesso(c)
    if (a instanceof Response) return a
    const dominio = dominioLimpo(c.req.query("dominio") ?? a.ctx.dominio ?? "")
    if (!dominio) return c.json({ erro: "dominio_invalido" }, 400)
    const url = c.req.query("url")
    if (url && (!/^https?:\/\//.test(url) || url.length > 1000)) return c.json({ erro: "dados_invalidos" }, 400)
    try {
      switch (c.req.query("parte") ?? "visao") {
        case "visao":
          return c.json(await visaoDoDominio(m, a.quem, dominio))
        case "palavras":
          return c.json(await palavrasDoDominio(m, a.quem, url ?? dominio, url ? 50 : 300))
        case "paginas":
          return c.json({ paginas: await paginasDoDominio(m, a.quem, dominio) })
        case "semelhantes":
          return c.json({ sites: await sitesSemelhantes(m, a.quem, dominio, 30) })
        default:
          return c.json({ erro: "dados_invalidos" }, 400)
      }
    } catch (e) {
      return falha(c, e)
    }
  })

  app.get("/api/empresas/:empresa/mercado/seo/palavra", autenticado, async (c) => {
    const a = await acesso(c)
    if (a instanceof Response) return a
    const termo = TermoDeBusca.safeParse(c.req.query("termo"))
    if (!termo.success) return c.json({ erro: "dados_invalidos" }, 400)
    try {
      const parte = c.req.query("parte") ?? "visao"
      if (parte === "visao") {
        const v = await visaoDaPalavra(m, a.quem, termo.data)
        return v ? c.json(v) : c.json({ erro: "sem_dado" }, 404)
      }
      if (parte === "conteudo") return c.json({ ideias: await ideiasDeConteudo(m, a.quem, termo.data) })
      if (parte === "sugestoes" || parte === "relacionadas" || parte === "perguntas" || parte === "preposicoes" || parte === "comparacoes") {
        return c.json({ palavras: await ideiasDePalavras(m, a.quem, termo.data, parte) })
      }
      return c.json({ erro: "dados_invalidos" }, 400)
    } catch (e) {
      return falha(c, e)
    }
  })

  app.get("/api/empresas/:empresa/mercado/seo/backlinks", autenticado, async (c) => {
    const a = await acesso(c)
    if (a instanceof Response) return a
    const dominio = dominioLimpo(c.req.query("dominio") ?? a.ctx.dominio ?? "")
    if (!dominio) return c.json({ erro: "dominio_invalido" }, 400)
    try {
      if ((c.req.query("parte") ?? "visao") === "oportunidades") {
        const outros = (c.req.query("concorrentes") ?? "")
          .split(",")
          .map((d) => dominioLimpo(d))
          .filter((d): d is string => !!d)
        const lista = outros.length ? outros : a.ctx.concorrentes.map((x) => x.dominio)
        if (!lista.length) return c.json({ oportunidades: [], concorrentes: [] })
        return c.json({ oportunidades: await oportunidadesDeBacklink(m, a.quem, dominio, lista), concorrentes: lista.slice(0, 5) })
      }
      return c.json(await backlinksDoDominio(m, a.quem, dominio))
    } catch (e) {
      return falha(c, e)
    }
  })

  // ─── Palavras do projeto (acompanhamento de posição) ──────────────────────────────────────────────────────

  app.get("/api/empresas/:empresa/mercado/palavras", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const r = await rpc(c, "palavras_do_mercado", { p_empresa: empresa.data })
    return r instanceof Response ? r : c.json({ palavras: r.dados ?? [] })
  })

  app.post("/api/empresas/:empresa/mercado/palavras", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const p = Palavras.safeParse(await corpo(c))
    if (!empresa.success || !p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const r = await rpc(c, "salvar_palavras", { p_empresa: empresa.data, p_palavras: p.data.palavras })
    if (r instanceof Response) return r
    // As novas ganham posição na hora, depois da resposta.
    if (m.configurado.seo && Number(r.dados) > 0) waitUntil(conferirPosicoes(m, Date.now() + 120_000, empresa.data).catch((e) => console.error("mercado: posições", e)))
    return c.json({ adicionadas: r.dados }, 201)
  })

  app.get("/api/empresas/:empresa/mercado/palavras/sugestoes", autenticado, async (c) => {
    const a = await acesso(c)
    if (a instanceof Response) return a
    if (!a.ctx.dominio) return c.json({ erro: "sem_projeto" }, 409)
    try {
      // As palavras do próprio site e as que mais trazem visita aos concorrentes (até 3), sem repetir.
      const [proprio, ...deles] = await Promise.all([
        palavrasDoDominio(m, a.quem, a.ctx.dominio, 30),
        ...a.ctx.concorrentes.slice(0, 3).map((x) => palavrasDoDominio(m, a.quem, x.dominio, 15).catch(() => ({ total: 0, palavras: [] }))),
      ])
      const vistas = new Map<string, { palavra: string; volume: number | null; posicao: number | null; origem: string }>()
      for (const p of proprio.palavras) vistas.set(p.palavra, { palavra: p.palavra, volume: p.volume, posicao: p.posicao, origem: "seu site" })
      deles.forEach((d, i) => {
        for (const p of d.palavras) if (!vistas.has(p.palavra)) vistas.set(p.palavra, { palavra: p.palavra, volume: p.volume, posicao: null, origem: a.ctx.concorrentes[i].nome })
      })
      return c.json({ sugestoes: [...vistas.values()].sort((x, y) => (y.volume ?? 0) - (x.volume ?? 0)).slice(0, 40) })
    } catch (e) {
      return falha(c, e)
    }
  })

  app.post("/api/empresas/:empresa/mercado/palavras/conferir", autenticado, async (c) => {
    const a = await acesso(c)
    if (a instanceof Response) return a
    if (!m.configurado.seo) return c.json({ erro: "mercado_sem_configuracao" }, 503)
    waitUntil(conferirPosicoes(m, Date.now() + 240_000, a.empresa).catch((e) => console.error("mercado: posições", e)))
    return c.json({ iniciado: true }, 202)
  })

  app.delete("/api/mercado/palavras/:palavra", autenticado, async (c) => {
    const id = Id.safeParse(c.req.param("palavra"))
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    return responder(c, "remover_palavra", { p_palavra: id.data })
  })

  // ─── Auditoria do site ────────────────────────────────────────────────────────────────────────────────────

  app.get("/api/empresas/:empresa/mercado/auditoria", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    let r = await rpc(c, "auditoria_do_mercado", { p_empresa: empresa.data })
    if (r instanceof Response) return r
    // Ler o andamento da fila é de graça: a tela que espera vê a auditoria terminar.
    if ((r.dados as { estado?: string } | null)?.estado === "rodando" && m.configurado.seo) {
      if ((await conferirAuditorias(m, empresa.data).catch(() => 0)) > 0) {
        r = await rpc(c, "auditoria_do_mercado", { p_empresa: empresa.data })
        if (r instanceof Response) return r
      }
    }
    return c.json({ auditoria: r.dados ?? null })
  })

  app.post("/api/empresas/:empresa/mercado/auditoria", autenticado, async (c) => {
    const a = await acesso(c)
    if (a instanceof Response) return a
    if (!a.ctx.dominio) return c.json({ erro: "sem_projeto" }, 409)
    if (!m.configurado.seo) return c.json({ erro: "mercado_sem_configuracao" }, 503)
    // Antes de pagar: uma rodando ou uma hoje já basta (o banco confere de novo ao gravar).
    const atual = await rpc(c, "auditoria_do_mercado", { p_empresa: a.empresa })
    if (atual instanceof Response) return atual
    const ultima = atual.dados as { estado: string; iniciadaEm: string } | null
    if (ultima?.estado === "rodando") return c.json({ erro: "ja_aberto" }, 409)
    if (ultima && ultima.estado !== "erro" && Date.now() - new Date(ultima.iniciadaEm).getTime() < 20 * 3_600_000) return c.json({ erro: "limite_de_envios" }, 429)
    try {
      const tarefa = await comecarAuditoria(m, a.quem, a.ctx.dominio)
      const { error } = await m.job!.rpc("mercado_auditoria_comecar", { p_empresa: a.empresa, p_dominio: a.ctx.dominio, p_tarefa: tarefa, p_pessoa: a.quem.pessoa })
      if (error) {
        const e = erroDoBanco(error)
        return c.json({ erro: e.erro }, e.status)
      }
      return c.json({ iniciado: true }, 202)
    } catch (e) {
      return falha(c, e)
    }
  })

  // ─── Acompanhamentos (blog do concorrente; sites, perfis e notícias de Tendências) ───────────────────────

  app.post("/api/empresas/:empresa/mercado/acompanhamentos", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const n = Acompanhamento.safeParse(await corpo(c))
    if (!empresa.success || !n.success) return c.json({ erro: "dados_invalidos" }, 400)
    const r = await rpc(c, "salvar_acompanhamento", { p_empresa: empresa.data, p_tipo: n.data.tipo, p_alvo: n.data.alvo, p_concorrente: n.data.concorrente ?? null, p_rotulo: n.data.rotulo ?? null })
    if (r instanceof Response) return r
    const novo = r.dados as { id: string; tipo: "blog" | "site" | "perfil" | "noticia"; alvo: string }
    if (m.job && (novo.tipo !== "noticia" || m.configurado.seo)) {
      waitUntil(verificarAcompanhamento(m, { empresa: empresa.data, pessoa: pessoa(c) }, { ...novo, empresa: empresa.data, assinatura: null }).catch((e) => console.error("mercado: acompanhamento", e)))
    }
    return c.json(novo, 201)
  })

  app.post("/api/mercado/acompanhamentos/:acompanhamento/verificar", autenticado, async (c) => {
    const id = Id.safeParse(c.req.param("acompanhamento"))
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    const r = await rpc(c, "acompanhamento_do_mercado", { p_acompanhamento: id.data })
    if (r instanceof Response) return r
    const a = r.dados as { id: string; empresa: string; tipo: "blog" | "site" | "perfil" | "noticia"; alvo: string; assinatura: string | null; verificadoEm: string | null }
    if (!m.job) return c.json({ erro: "mercado_sem_configuracao" }, 503)
    if (a.verificadoEm && Date.now() - new Date(a.verificadoEm).getTime() < 10 * 60_000) return c.json({ erro: "limite_de_envios" }, 429)
    await verificarAcompanhamento(m, { empresa: a.empresa, pessoa: pessoa(c) }, { id: a.id, empresa: a.empresa, tipo: a.tipo, alvo: a.alvo, assinatura: a.assinatura })
    return c.json({ ok: true })
  })

  app.delete("/api/mercado/acompanhamentos/:acompanhamento", autenticado, async (c) => {
    const id = Id.safeParse(c.req.param("acompanhamento"))
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    return responder(c, "remover_acompanhamento", { p_acompanhamento: id.data })
  })

  // ─── Tendências ───────────────────────────────────────────────────────────────────────────────────────────

  app.get("/api/empresas/:empresa/tendencias", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const r = await rpc(c, "tendencias_da_empresa", { p_empresa: empresa.data })
    if (r instanceof Response) return r
    return c.json({ configurado: empresa.data === EMPRESA_DA_DEMONSTRACAO || m.configurado.seo, ...(r.dados as object) })
  })

  app.post("/api/empresas/:empresa/tendencias/termos", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const t = Termo.safeParse(await corpo(c))
    if (!empresa.success || !t.success) return c.json({ erro: "dados_invalidos" }, 400)
    return responder(c, "salvar_termo", { p_empresa: empresa.data, p_termo: t.data.termo }, 201)
  })

  app.delete("/api/tendencias/termos/:termo", autenticado, async (c) => {
    const id = Id.safeParse(c.req.param("termo"))
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    return responder(c, "remover_termo", { p_termo: id.data })
  })

  app.get("/api/empresas/:empresa/tendencias/explorar", autenticado, async (c) => {
    const a = await acesso(c)
    if (a instanceof Response) return a
    const termos = [...new Set((c.req.query("termos") ?? "").split(",").map((t) => t.trim().toLowerCase()).filter((t) => t && t.length <= 100 && !/[<>|"+=~!:*()[\]{}]/.test(t)))].slice(0, 5)
    const periodo = PeriodoDaTendencia.safeParse(c.req.query("periodo") ?? undefined)
    if (!termos.length || !periodo.success) return c.json({ erro: "dados_invalidos" }, 400)
    try {
      return c.json(await tendencia(m, a.quem, termos, periodo.data as Periodo))
    } catch (e) {
      return falha(c, e)
    }
  })

  app.get("/api/empresas/:empresa/tendencias/relacionados", autenticado, async (c) => {
    const a = await acesso(c)
    if (a instanceof Response) return a
    const termo = TermoDeBusca.safeParse(c.req.query("termo"))
    const periodo = PeriodoDaTendencia.safeParse(c.req.query("periodo") ?? undefined)
    if (!termo.success || !periodo.success || /[<>|"+=~!:*()[\]{}]/.test(termo.data)) return c.json({ erro: "dados_invalidos" }, 400)
    try {
      return c.json(await relacionados(m, a.quem, termo.data, periodo.data as Periodo))
    } catch (e) {
      return falha(c, e)
    }
  })

  // ─── Job diário ───────────────────────────────────────────────────────────────────────────────────────────

  // O Supabase Cron chama às 02:30 de Brasília com `Authorization: Bearer <CRON_SECRET>`. Responde na hora e coleta
  // depois; `?esperar=1` devolve o resumo (teste e chamada manual).
  app.get("/api/tarefas/mercado", async (c) => {
    const segredo = ambiente.fontes?.segredoDoJob
    if (!segredo || !m.job) return c.json({ erro: "mercado_sem_configuracao" }, 503)
    const recebido = Buffer.from(tokenDaRequisicao(c.req.header("Authorization")) ?? "")
    const esperado = Buffer.from(segredo)
    if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) return c.json({ erro: "sem_sessao" }, 401)
    const rodada = () => rodarMercado(m, Date.now() + 270_000)
    if (c.req.query("esperar") === "1") return c.json(await rodada())
    waitUntil(rodada().catch((e) => console.error("mercado: job", e)))
    return c.json({ iniciado: true }, 202)
  })
}
