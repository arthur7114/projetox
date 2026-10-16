import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context, Next } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import type { AppDaApi } from "../tipos.js"

// Conteúdo (PD-094): Formações, certificados e o "baixado" de Processos, com a sessão da pessoa. O catálogo é escrito
// pela equipe da The Growth (EQUIPE_DA_PLATAFORMA: ids de pessoa ou e-mails): a API confere quem é pela sessão e só
// então chama as funções `conteudo_*` com a chave secreta. O catálogo começa vazio.
//
//   GET    /api/formacoes                          catálogo publicado com o progresso (a equipe vê os rascunhos também)
//   GET    /api/formacoes/:slug                    a formação: módulos, aulas com o vídeo, progresso, anotações e certificado
//   PUT    /api/aulas/:id/posicao                  { segundos } onde a pessoa parou
//   POST   /api/aulas/:id/concluir                 conclui a aula; a última emite o certificado (sem nome no perfil: pedeNome)
//   POST   /api/formacoes/:id/certificado          { nome? } emite o certificado devido (todas as aulas concluídas)
//   PUT    /api/aulas/:id/anotacao                 { texto } anotação da pessoa (vazia apaga)
//   GET    /api/certificados                       os certificados de quem pede
//   GET    /api/certificados/:codigo               validação pública, sem login (nome, formação, carga, data, professor)
//   GET    /api/materiais/baixados                 o que a pessoa já baixou em Processos
//   POST   /api/materiais/:id/baixado              registra o download de um documento de Processos
//   GET    /api/eu/equipe-da-plataforma            { equipe } a pessoa edita o conteúdo?
//
// Equipe da plataforma (Formações › Editar catálogo, /learn/editar):
//   GET    /api/conteudo/formacoes                 todas, rascunhos também
//   POST   /api/conteudo/formacoes                 nova formação (rascunho)
//   GET    /api/conteudo/formacoes/:id             a formação com as aulas
//   PUT    /api/conteudo/formacoes/:id             edita
//   DELETE /api/conteudo/formacoes/:id             apaga (os certificados emitidos ficam)
//   POST   /api/conteudo/formacoes/:id/publicar    { publicada } publica (com aulas e vídeo em todas) ou volta a rascunho
//   PUT    /api/conteudo/formacoes/:id/ordem       { aulas } a ordem das aulas
//   POST   /api/conteudo/formacoes/:id/aulas       nova aula
//   PUT    /api/conteudo/aulas/:id                 edita a aula
//   DELETE /api/conteudo/aulas/:id                 apaga a aula

export const CATEGORIAS = ["Tráfego Pago", "Tráfego Orgânico", "Growth", "E-commerce", "Gestão de CRM"] as const
export const NIVEIS = ["Básico", "Intermediário", "Avançado"] as const

const Id = z.uuid()
const Slug = z.string().trim().toLowerCase().max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
const IdDoMaterial = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/)
const Codigo = z.string().trim().toUpperCase().regex(/^TG-[2-9A-HJ-NP-Z]{8}$/)

const Posicao = z.object({ segundos: z.number().int().min(0).max(86400) })
const Anotacao = z.object({ texto: z.string().max(10000) })
const NomeNoCertificado = z.object({ nome: z.string().trim().min(1).max(120).optional() })

const DadosDaFormacao = z.object({
  slug: Slug.optional(),
  titulo: z.string().trim().min(1).max(120),
  descricao: z.string().trim().max(2000).default(""),
  categoria: z.enum(CATEGORIAS),
  nivel: z.enum(NIVEIS).default("Básico"),
  professor: z.string().trim().min(1).max(80),
  resultados: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  destaque: z.boolean().default(false),
  ordem: z.number().int().min(0).max(100000).default(0),
})
const DadosDaAula = z.object({
  modulo: z.string().trim().min(1).max(120),
  slug: Slug.optional(),
  titulo: z.string().trim().min(1).max(160),
  resumo: z.string().trim().max(1000).default(""),
  segundos: z.number().int().min(0).max(86400),
  videoUrl: z.string().trim().max(500).nullish(),
  ordem: z.number().int().min(0).max(100000).optional(),
})
const Publicacao = z.object({ publicada: z.boolean() })
const Ordem = z.object({ aulas: z.array(Id).min(1).max(500) })

// ─── Vídeo ────────────────────────────────────────────────────────────────────────────────────────────────────

/** O vídeo da aula como o player usa: o provedor e o endereço de incorporar (ou do arquivo). */
export type Video = { provedor: "youtube" | "vimeo" | "panda" | "arquivo"; id: string | null; url: string }

/**
 * Reconhece a URL que a equipe colou: YouTube (watch, youtu.be, embed, shorts, live), Vimeo (inclusive não listado,
 * com o hash), Panda Video (o endereço de incorporar do painel) ou um arquivo .mp4/.webm. Outra coisa = nulo.
 */
export function lerVideo(endereco: string): Video | null {
  let u: URL
  try {
    u = new URL(endereco)
  } catch {
    return null
  }
  if (u.protocol !== "https:") return null
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "")
  const partes = u.pathname.split("/").filter(Boolean)

  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "youtu.be") {
    const id = host === "youtu.be" ? partes[0] : (u.searchParams.get("v") ?? (["embed", "shorts", "live", "v"].includes(partes[0] ?? "") ? partes[1] : undefined))
    if (!id || !/^[\w-]{11}$/.test(id)) return null
    return { provedor: "youtube", id, url: `https://www.youtube-nocookie.com/embed/${id}` }
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const i = partes.findIndex((p) => /^\d{1,20}$/.test(p))
    if (i < 0) return null
    const id = partes[i]!
    const seguinte = partes[i + 1]
    const hash = u.searchParams.get("h") ?? (seguinte && /^[0-9a-f]{6,40}$/i.test(seguinte) ? seguinte : null)
    if (hash && !/^[0-9a-f]{6,40}$/i.test(hash)) return null
    return { provedor: "vimeo", id, url: `https://player.vimeo.com/video/${id}${hash ? `?h=${hash}` : ""}` }
  }
  if (/\.tv\.pandavideo\.com(\.br)?$/.test(host)) {
    const id = u.searchParams.get("v")
    if (!id || !/^[\w-]{8,64}$/.test(id)) return null
    return { provedor: "panda", id, url: `https://${u.hostname.toLowerCase()}/embed/?v=${id}` }
  }
  if (/\.(mp4|webm)$/i.test(u.pathname)) return { provedor: "arquivo", id: null, url: u.toString() }
  return null
}

// ─── Formato da resposta ──────────────────────────────────────────────────────────────────────────────────────

type ResumoDaFormacao = {
  id: string
  slug: string
  titulo: string
  ordem: number
  publicada: boolean
  [campo: string]: unknown
}
type AulaDoBanco = { id: string; slug: string; modulo: string; videoUrl: string | null; [campo: string]: unknown }
type FormacaoDoBanco = ResumoDaFormacao & { aulas: AulaDoBanco[] }

/** As aulas em módulos (as seguidas com o mesmo nome de módulo), cada uma com o vídeo reconhecido. */
function emModulos(f: FormacaoDoBanco) {
  const modulos: { titulo: string; aulas: (AulaDoBanco & { video: Video | null })[] }[] = []
  for (const a of f.aulas) {
    const aula = { ...a, video: a.videoUrl ? lerVideo(a.videoUrl) : null }
    const ultimo = modulos.at(-1)
    if (ultimo && ultimo.titulo === a.modulo) ultimo.aulas.push(aula)
    else modulos.push({ titulo: a.modulo, aulas: [aula] })
  }
  const resto: Record<string, unknown> = { ...f }
  delete resto.aulas
  return { ...resto, modulos }
}

const porOrdem = (a: ResumoDaFormacao, b: ResumoDaFormacao) => a.ordem - b.ordem || a.titulo.localeCompare(b.titulo, "pt-BR")

/** Slug a partir do título: sem acento, minúsculo, palavras ligadas por hífen. */
export function slugDe(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "")
}

/** Endereços que as rotas de Formações já usam (/learn/editar): uma formação com esse slug ficaria escondida. */
export const SLUGS_RESERVADOS = new Set(["editar", "nova"])

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** A equipe da The Growth (EQUIPE_DA_PLATAFORMA, separados por vírgula): ids de pessoa (o do Supabase Auth) e e-mails. */
export function lerEquipe(valor: string | undefined): { ids: Set<string>; emails: Set<string> } {
  const itens = (valor ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)
  return { ids: new Set(itens.filter((i) => UUID.test(i))), emails: new Set(itens.filter((i) => i.includes("@"))) }
}

type Usuario = { id?: string; email?: string; email_confirmed_at?: string | null }

export function rotasDoConteudo(app: AppDaApi, mastra: Mastra, ambiente: Ambiente, env: NodeJS.ProcessEnv = process.env) {
  const autenticado = createAuthMiddleware({ mastra })
  const publico = createAuthMiddleware({ mastra, requiresAuth: false })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const chaveSecreta = ambiente.fontes?.chaveSecreta ?? (env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY)?.trim()
  const job = chaveSecreta ? bancoDoJob(ambiente, chaveSecreta) : null
  const equipe = lerEquipe(env.EQUIPE_DA_PLATAFORMA)

  const erro = (c: Context, e: Parameters<typeof erroDoBanco>[0]) => {
    const x = erroDoBanco(e)
    return c.json({ erro: x.erro }, x.status)
  }

  /** A pessoa logada (o middleware do Mastra conferiu o token no Supabase e pôs o usuário no contexto). */
  const usuario = (c: Context): Usuario | undefined => c.get("requestContext")?.get("user") as Usuario | undefined

  // O e-mail só identifica alguém quando o Supabase exige confirmar o e-mail no cadastro: sem isso, quem criasse a conta
  // primeiro com um e-mail da lista ganharia a edição do catálogo. A API pergunta ao Supabase (`/auth/v1/settings`) e
  // guarda a resposta por 10 min (1 min quando não conseguiu ler); sem a confirmação ligada, só os ids valem.
  let confirmacao: { ate: number; exige: Promise<boolean> } | null = null
  const exigeConfirmacao = (): Promise<boolean> => {
    const agora = Date.now()
    if (confirmacao && confirmacao.ate > agora) return confirmacao.exige
    const lida = { ate: agora + 10 * 60_000, exige: Promise.resolve(false) }
    lida.exige = fetch(`${ambiente.supabaseUrl}/auth/v1/settings`, { headers: { apikey: ambiente.supabaseChave }, signal: AbortSignal.timeout(5000) })
      .then(async (r) => (r.ok ? ((await r.json()) as { mailer_autoconfirm?: unknown }) : null))
      .then((s) => s?.mailer_autoconfirm === false)
      .catch(() => false)
      .then((exige) => {
        if (!exige) lida.ate = agora + 60_000
        return exige
      })
    confirmacao = lida
    return lida.exige
  }

  /** É da equipe da plataforma: o id na lista ou, com a confirmação de e-mail ligada, o e-mail confirmado na lista. */
  const eDaEquipe = async (c: Context): Promise<boolean> => {
    const u = usuario(c)
    if (!u?.id) return false
    if (equipe.ids.has(u.id.toLowerCase())) return true
    if (!u.email || !u.email_confirmed_at || !equipe.emails.has(u.email.toLowerCase())) return false
    return exigeConfirmacao()
  }

  /** Só a equipe passa, e só com a chave secreta configurada. */
  const daEquipe = async (c: Context, next: Next) => {
    if (!(await eDaEquipe(c))) return c.json({ erro: "sem_permissao" }, 403)
    if (!job) return c.json({ erro: "conteudo_sem_configuracao" }, 503)
    await next()
  }

  // ─── Formações (a pessoa) ───────────────────────────────────────────────────────────────────────────────────

  app.get("/api/formacoes", autenticado, async (c) => {
    const { data, error } = await banco(c).rpc("formacoes")
    if (error) return erro(c, error)
    let formacoes = (data ?? []) as ResumoDaFormacao[]
    // "Editar catálogo" só aparece quando a edição funciona: da equipe e com a chave secreta no deploy.
    const daPlataforma = !!job && (await eDaEquipe(c))
    if (daPlataforma && job) {
      const r = await job.rpc("conteudo_catalogo")
      if (r.error) return erro(c, r.error)
      const rascunhos = ((r.data ?? []) as ResumoDaFormacao[]).filter((f) => !f.publicada)
      formacoes = [...formacoes, ...rascunhos].sort(porOrdem)
    }
    return c.json({ formacoes, equipe: daPlataforma })
  })

  app.get("/api/formacoes/:slug", autenticado, async (c) => {
    const slug = Slug.safeParse(c.req.param("slug"))
    if (!slug.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("formacao", { p_slug: slug.data })
    if (error) return erro(c, error)
    let formacao = data as FormacaoDoBanco | null
    // A equipe abre o rascunho para conferir antes de publicar (sem progresso: aula de rascunho não grava).
    if (!formacao && job && (await eDaEquipe(c))) {
      const r = await job.rpc("conteudo_formacao", { p_id: null, p_slug: slug.data })
      if (r.error) return erro(c, r.error)
      formacao = r.data as FormacaoDoBanco | null
    }
    if (!formacao) return c.json({ erro: "nao_encontrado" }, 404)
    return c.json(emModulos(formacao))
  })

  app.put("/api/aulas/:aula/posicao", autenticado, async (c) => {
    const aula = Id.safeParse(c.req.param("aula"))
    if (!aula.success) return c.json({ erro: "nao_encontrado" }, 404)
    const p = Posicao.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("salvar_posicao", { p_aula: aula.data, p_segundos: p.data.segundos })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  app.post("/api/aulas/:aula/concluir", autenticado, async (c) => {
    const aula = Id.safeParse(c.req.param("aula"))
    if (!aula.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("concluir_aula", { p_aula: aula.data })
    if (error) return erro(c, error)
    return c.json(data)
  })

  // O certificado devido: a pessoa concluiu tudo sem nome no perfil, ou a equipe tirou a aula que faltava.
  app.post("/api/formacoes/:formacao/certificado", autenticado, async (c) => {
    const formacao = Id.safeParse(c.req.param("formacao"))
    if (!formacao.success) return c.json({ erro: "nao_encontrado" }, 404)
    const n = NomeNoCertificado.safeParse((await c.req.json().catch(() => null)) ?? {})
    if (!n.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("emitir_certificado", { p_formacao: formacao.data, p_nome: n.data.nome ?? null })
    if (error) return erro(c, error)
    return c.json(data)
  })

  app.put("/api/aulas/:aula/anotacao", autenticado, async (c) => {
    const aula = Id.safeParse(c.req.param("aula"))
    if (!aula.success) return c.json({ erro: "nao_encontrado" }, 404)
    const a = Anotacao.safeParse(await c.req.json().catch(() => null))
    if (!a.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("salvar_anotacao", { p_aula: aula.data, p_texto: a.data.texto })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  // ─── Certificados ───────────────────────────────────────────────────────────────────────────────────────────

  app.get("/api/certificados", autenticado, async (c) => {
    const { data, error } = await banco(c).rpc("meus_certificados")
    if (error) return erro(c, error)
    return c.json({ certificados: data ?? [] })
  })

  // Quem recebeu o link valida sem conta: o banco devolve só o que o certificado mostra.
  app.get("/api/certificados/:codigo", publico, async (c) => {
    const codigo = Codigo.safeParse(c.req.param("codigo"))
    if (!codigo.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await bancoDaPessoa(ambiente).rpc("validar_certificado", { p_codigo: codigo.data })
    if (error) return erro(c, error)
    if (!data) return c.json({ erro: "nao_encontrado" }, 404)
    return c.json(data)
  })

  // ─── Processos: o que a pessoa baixou ───────────────────────────────────────────────────────────────────────

  app.get("/api/materiais/baixados", autenticado, async (c) => {
    const { data, error } = await banco(c).rpc("materiais_baixados")
    if (error) return erro(c, error)
    return c.json({ baixados: data ?? [] })
  })

  app.post("/api/materiais/:material/baixado", autenticado, async (c) => {
    const material = IdDoMaterial.safeParse(c.req.param("material"))
    if (!material.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("registrar_download", { p_material: material.data })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  // ─── Equipe da plataforma ───────────────────────────────────────────────────────────────────────────────────

  app.get("/api/eu/equipe-da-plataforma", autenticado, async (c) => c.json({ equipe: !!job && (await eDaEquipe(c)) }))

  app.get("/api/conteudo/formacoes", autenticado, daEquipe, async (c) => {
    const { data, error } = await job!.rpc("conteudo_catalogo")
    if (error) return erro(c, error)
    return c.json({ formacoes: data ?? [] })
  })

  app.get("/api/conteudo/formacoes/:formacao", autenticado, daEquipe, async (c) => {
    const formacao = Id.safeParse(c.req.param("formacao"))
    if (!formacao.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await job!.rpc("conteudo_formacao", { p_id: formacao.data, p_slug: null })
    if (error) return erro(c, error)
    if (!data) return c.json({ erro: "nao_encontrado" }, 404)
    return c.json(emModulos(data as FormacaoDoBanco))
  })

  const salvarFormacao = async (c: Context, id: string | null) => {
    const d = DadosDaFormacao.safeParse(await c.req.json().catch(() => null))
    if (!d.success) return c.json({ erro: "dados_invalidos" }, 400)
    const slug = d.data.slug ?? slugDe(d.data.titulo)
    if (!slug) return c.json({ erro: "dados_invalidos" }, 400)
    // Também quando o slug sai do título ("Editar"): a tela mostra o campo do endereço para escolher outro.
    if (SLUGS_RESERVADOS.has(slug)) return c.json({ erro: "slug_reservado" }, 409)
    const { data, error } = await job!.rpc("conteudo_salvar_formacao", {
      p_id: id,
      p_slug: slug,
      p_titulo: d.data.titulo,
      p_descricao: d.data.descricao,
      p_categoria: d.data.categoria,
      p_nivel: d.data.nivel,
      p_professor: d.data.professor,
      p_resultados: d.data.resultados,
      p_destaque: d.data.destaque,
      p_ordem: d.data.ordem,
      p_por: usuario(c)?.id ?? null,
    })
    if (error) return erro(c, error)
    return c.json({ id: data as string, slug }, id ? 200 : 201)
  }

  app.post("/api/conteudo/formacoes", autenticado, daEquipe, (c) => salvarFormacao(c, null))

  app.put("/api/conteudo/formacoes/:formacao", autenticado, daEquipe, (c) => {
    const formacao = Id.safeParse(c.req.param("formacao"))
    if (!formacao.success) return c.json({ erro: "nao_encontrado" }, 404)
    return salvarFormacao(c, formacao.data)
  })

  app.delete("/api/conteudo/formacoes/:formacao", autenticado, daEquipe, async (c) => {
    const formacao = Id.safeParse(c.req.param("formacao"))
    if (!formacao.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await job!.rpc("conteudo_excluir_formacao", { p_formacao: formacao.data })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  app.post("/api/conteudo/formacoes/:formacao/publicar", autenticado, daEquipe, async (c) => {
    const formacao = Id.safeParse(c.req.param("formacao"))
    if (!formacao.success) return c.json({ erro: "nao_encontrado" }, 404)
    const p = Publicacao.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await job!.rpc("conteudo_publicar", { p_formacao: formacao.data, p_publicada: p.data.publicada, p_por: usuario(c)?.id ?? null })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  app.put("/api/conteudo/formacoes/:formacao/ordem", autenticado, daEquipe, async (c) => {
    const formacao = Id.safeParse(c.req.param("formacao"))
    if (!formacao.success) return c.json({ erro: "nao_encontrado" }, 404)
    const o = Ordem.safeParse(await c.req.json().catch(() => null))
    if (!o.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await job!.rpc("conteudo_ordenar_aulas", { p_formacao: formacao.data, p_aulas: o.data.aulas, p_por: usuario(c)?.id ?? null })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  const salvarAula = async (c: Context, formacao: string | null, id: string | null) => {
    const d = DadosDaAula.safeParse(await c.req.json().catch(() => null))
    if (!d.success) return c.json({ erro: "dados_invalidos" }, 400)
    const slug = d.data.slug ?? slugDe(d.data.titulo)
    if (!slug) return c.json({ erro: "dados_invalidos" }, 400)
    const videoUrl = d.data.videoUrl || null
    if (videoUrl && !lerVideo(videoUrl)) return c.json({ erro: "video_invalido" }, 400)
    const { data, error } = await job!.rpc("conteudo_salvar_aula", {
      p_id: id,
      p_formacao: formacao,
      p_modulo: d.data.modulo,
      p_slug: slug,
      p_titulo: d.data.titulo,
      p_resumo: d.data.resumo,
      p_segundos: d.data.segundos,
      p_video_url: videoUrl,
      p_ordem: d.data.ordem ?? null,
      p_por: usuario(c)?.id ?? null,
    })
    if (error) return erro(c, error)
    return c.json({ id: data as string, slug, video: videoUrl ? lerVideo(videoUrl) : null }, id ? 200 : 201)
  }

  app.post("/api/conteudo/formacoes/:formacao/aulas", autenticado, daEquipe, (c) => {
    const formacao = Id.safeParse(c.req.param("formacao"))
    if (!formacao.success) return c.json({ erro: "nao_encontrado" }, 404)
    return salvarAula(c, formacao.data, null)
  })

  app.put("/api/conteudo/aulas/:aula", autenticado, daEquipe, (c) => {
    const aula = Id.safeParse(c.req.param("aula"))
    if (!aula.success) return c.json({ erro: "nao_encontrado" }, 404)
    return salvarAula(c, null, aula.data)
  })

  app.delete("/api/conteudo/aulas/:aula", autenticado, daEquipe, async (c) => {
    const aula = Id.safeParse(c.req.param("aula"))
    if (!aula.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await job!.rpc("conteudo_excluir_aula", { p_aula: aula.data, p_por: usuario(c)?.id ?? null })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })
}
