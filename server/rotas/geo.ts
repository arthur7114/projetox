import { timingSafeEqual } from "node:crypto"

import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { PostgrestError } from "@supabase/supabase-js"
import { waitUntil } from "@vercel/functions"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { aoRetornar, coletaPronta, conferir, enviar, GEO, rodarGeo } from "../geo/coleta.js"
import { montarPainel, type MarcaDoMonitor, type PerguntaDoMonitor, type RodadaGuardada } from "../geo/metricas.js"
import { MOTORES } from "../geo/motores.js"
import { sugerirPerguntas, textoDoSite } from "../geo/sugestoes.js"
import { estadoDaIaDaEmpresa, iaDaEmpresa } from "../ia/configuracao.js"
import { motivoDoOpenRouter, registrarUso } from "../ia/modelo.js"
import type { AppDaApi } from "../tipos.js"

// Monitor de GEO/AEO (PD-117 a PD-121 · contratos 17G e 17G.1), com a sessão da pessoa (qualquer membro da empresa):
//
//   GET    /api/empresas/:id/geo?rodada=         configuração, perguntas, marcas, rodadas, ações e o painel da última coleta
//                                                (ou da escolhida no seletor, comparada com a anterior a ela)
//   PATCH  /api/geo/acoes/:id                    { estado } a fazer · em andamento · feita · descartada (PD-224)
//   POST   /api/empresas/:id/geo/sugestoes       { tema? } temas com 5 perguntas pela IA (dossiê + site); não salva
//   POST   /api/empresas/:id/geo/perguntas       { itens: [{ texto, tema?, origem }] } (sugeridas, próprias ou do CSV)
//   PATCH  /api/geo/perguntas/:id                { ativa, tema }
//   DELETE /api/geo/perguntas/:id
//   PATCH  /api/geo/temas/:id                    { nome }
//   DELETE /api/geo/temas/:id                    exclui o tema e as perguntas dele
//   POST   /api/empresas/:id/geo/marcas          { nome, apelidos, dominios } → concorrente
//   PATCH  /api/empresas/:id/geo/marcas/:marca   os mesmos campos (a marca da empresa também)
//   DELETE /api/geo/marcas/:id                   tira um concorrente
//   PUT    /api/empresas/:id/geo/monitor         { ativo, motores } agenda semanal e IAs
//   POST   /api/empresas/:id/geo/rodar           "Rodar agora" (uma vez a cada 24 horas)
//   GET    /api/geo/respostas/:id                uma resposta com o texto
//   GET    /api/geo/retorno?r=&s=                o pingback da DataForSEO (sem login, com a assinatura)
//   GET    /api/tarefas/geo                      o job de hora em hora (Supabase Cron, com o CRON_SECRET)
//
// A etapa 3 do projeto do Mercado (prompts) usa as mesmas rotas de sugestões e perguntas.

const Id = z.uuid()
const Motor = z.enum(MOTORES)
const Itens = z.object({
  itens: z
    .array(z.object({ texto: z.string().trim().min(5).max(300), tema: z.string().trim().max(80).nullable().optional(), origem: z.enum(["sugerida", "propria", "csv"]) }))
    .min(1)
    .max(200),
})
const Pergunta = z.object({ ativa: z.boolean(), tema: Id.nullable() })
const Tema = z.object({ nome: z.string().trim().min(1).max(80) })
const Marca = z.object({
  nome: z.string().trim().min(1).max(80),
  apelidos: z.array(z.string().trim().max(80)).max(10).default([]),
  dominios: z.array(z.string().trim().max(255)).max(5).default([]),
})
const Monitor = z.object({ ativo: z.boolean(), motores: z.array(Motor).min(1).max(4) })
const EstadoDaAcao = z.object({ estado: z.enum(["a_fazer", "andamento", "feita", "descartada"]) })
const Pedido = z.object({ tema: z.string().trim().min(1).max(80).optional() }).default({})

type Config = {
  monitor: { ativo: boolean; motores: string[]; proximaEm: string | null }
  limite: { usadas: number; limite: number }
  podeRodarEm: string | null
  /** A DataForSEO parada do nosso lado (PD-221). */
  fonteParada: { desde: string; motivo: string } | null
  marcas: MarcaDoMonitor[]
  temas: { id: string; nome: string }[]
  perguntas: (PerguntaDoMonitor & { origem: string; criadaEm: string })[]
  rodadas: { id: string; estado: string }[]
}

export function rotasDoGeo(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const coleta = coletaPronta(ambiente)

  const erro = (c: Context, e: PostgrestError) => {
    const x = erroDoBanco(e)
    return c.json({ erro: x.erro }, x.status)
  }
  const empresaDe = (c: Context) => Id.safeParse(c.req.param("empresa"))
  const idDe = (c: Context) => Id.safeParse(c.req.param("id"))

  app.get("/api/empresas/:empresa/geo", autenticado, async (c) => {
    const empresa = empresaDe(c)
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const db = banco(c)
    const { data: config, error } = await db.rpc("geo_da_empresa", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    const [{ data: rodadas, error: e2 }, { data: acoes, error: e3 }] = await Promise.all([
      db.rpc("geo_resultados", { p_empresa: empresa.data, p_rodadas: 12 }),
      db.rpc("geo_acoes_da_empresa", { p_empresa: empresa.data }),
    ])
    if (e2) return erro(c, e2)
    if (e3) return erro(c, e3)
    const rodada = Id.safeParse(c.req.query("rodada"))
    const cfg = config as Config
    // O painel usa o tema de agora (o nome) para a pergunta que ainda existe.
    const temas = new Map(cfg.temas.map((t) => [t.id, t.nome]))
    const perguntas = cfg.perguntas.map((q) => ({ ...q, tema: q.tema ? (temas.get(q.tema) ?? null) : null }))
    const ia = await iaDaEmpresa(ambiente, db, empresa.data)
    return c.json({
      ...cfg,
      coleta: !coleta ? "pendente" : cfg.fonteParada ? "parada" : "pronta",
      ia: !!ia,
      painel: montarPainel((rodadas ?? []) as RodadaGuardada[], cfg.marcas, perguntas, rodada.success ? rodada.data : null),
      acoes: acoes ?? [],
    })
  })

  app.post("/api/empresas/:empresa/geo/sugestoes", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const pedido = Pedido.safeParse(await c.req.json().catch(() => ({})))
    if (!empresa.success || !pedido.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { data: config, error } = await db.rpc("geo_da_empresa", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    const cfg = config as Config
    const { ia, motivo: semIa } = await estadoDaIaDaEmpresa(ambiente, db, empresa.data)
    if (!ia) return c.json({ erro: semIa ?? "ia_sem_configuracao" }, semIa === "ia_limite_da_reserva" ? 429 : 503)

    // O dossiê da empresa (contrato da frente IA, Configurações e MCP); sem a rota, o Contexto da empresa.
    let contexto: Record<string, unknown> | null = null
    const dossie = await Promise.resolve(app.request(`/api/empresas/${empresa.data}/dossie`, { headers: { Authorization: c.req.header("Authorization") ?? "" } })).catch(() => null)
    if (dossie?.ok) contexto = (await dossie.json().catch(() => null)) as Record<string, unknown> | null
    if (!contexto) {
      const { data } = await db.rpc("contexto_da_empresa", { p_empresa: empresa.data })
      contexto = (data as Record<string, unknown> | null) ?? {}
    }
    const { administrador: _a, ...semAdmin } = contexto as { administrador?: unknown }
    void _a
    const propria = cfg.marcas.find((m) => m.tipo === "propria")
    const site = (typeof contexto.dominio === "string" && contexto.dominio) || (typeof contexto.site === "string" && contexto.site) || propria?.dominios[0] || null
    try {
      const { temas, uso } = await sugerirPerguntas(ia, {
        empresa: propria?.nome ?? String(contexto.marca ?? contexto.nome ?? ""),
        contexto: semAdmin,
        site: await textoDoSite(site),
        concorrentes: cfg.marcas.filter((m) => m.tipo === "concorrente").map((m) => m.nome),
        tema: pedido.data.tema,
        evitar: cfg.perguntas.map((q) => q.texto),
      })
      const quem = (c.get("requestContext")?.get("user") as { id?: string } | undefined)?.id ?? null
      await registrarUso(coleta?.job ?? null, { empresa: empresa.data, pessoa: quem, funcionalidade: GEO.sugestoes, modelo: ia.modelo, uso, origem: ia.origem })
      return c.json({ temas })
    } catch (e) {
      const motivo = motivoDoOpenRouter(e)
      console.error("geo: sugestões", e)
      return c.json({ erro: motivo ?? "ia_sem_resposta" }, 502)
    }
  })

  app.post("/api/empresas/:empresa/geo/perguntas", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const corpo = Itens.safeParse(await c.req.json().catch(() => null))
    if (!empresa.success || !corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("geo_adicionar_perguntas", { p_empresa: empresa.data, p_itens: corpo.data.itens })
    if (error) return erro(c, error)
    return c.json(data)
  })

  app.patch("/api/geo/perguntas/:id", autenticado, async (c) => {
    const id = idDe(c)
    const corpo = Pergunta.safeParse(await c.req.json().catch(() => null))
    if (!id.success || !corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("geo_mudar_pergunta", { p_pergunta: id.data, p_ativa: corpo.data.ativa, p_tema: corpo.data.tema })
    return error ? erro(c, error) : c.json({ ok: true })
  })

  app.delete("/api/geo/perguntas/:id", autenticado, async (c) => {
    const id = idDe(c)
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("geo_excluir_pergunta", { p_pergunta: id.data })
    return error ? erro(c, error) : c.json({ ok: true })
  })

  app.patch("/api/geo/temas/:id", autenticado, async (c) => {
    const id = idDe(c)
    const corpo = Tema.safeParse(await c.req.json().catch(() => null))
    if (!id.success || !corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("geo_mudar_tema", { p_tema: id.data, p_nome: corpo.data.nome })
    return error ? erro(c, error) : c.json({ ok: true })
  })

  app.delete("/api/geo/temas/:id", autenticado, async (c) => {
    const id = idDe(c)
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("geo_mudar_tema", { p_tema: id.data, p_nome: null })
    return error ? erro(c, error) : c.json({ ok: true })
  })

  const salvarMarca = async (c: Context, marca: string | null) => {
    const empresa = empresaDe(c)
    const corpo = Marca.safeParse(await c.req.json().catch(() => null))
    if (!empresa.success || !corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("geo_salvar_marca", {
      p_empresa: empresa.data,
      p_marca: marca,
      p_nome: corpo.data.nome,
      p_apelidos: corpo.data.apelidos.filter(Boolean),
      p_dominios: corpo.data.dominios.filter(Boolean),
    })
    return error ? erro(c, error) : c.json({ id: data })
  }
  app.post("/api/empresas/:empresa/geo/marcas", autenticado, (c) => salvarMarca(c, null))
  app.patch("/api/empresas/:empresa/geo/marcas/:marca", autenticado, async (c) => {
    const marca = Id.safeParse(c.req.param("marca"))
    if (!marca.success) return c.json({ erro: "nao_encontrado" }, 404)
    return salvarMarca(c, marca.data)
  })

  app.delete("/api/geo/marcas/:id", autenticado, async (c) => {
    const id = idDe(c)
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("geo_excluir_marca", { p_marca: id.data })
    return error ? erro(c, error) : c.json({ ok: true })
  })

  app.put("/api/empresas/:empresa/geo/monitor", autenticado, async (c) => {
    const empresa = empresaDe(c)
    const corpo = Monitor.safeParse(await c.req.json().catch(() => null))
    if (!empresa.success || !corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("geo_configurar", { p_empresa: empresa.data, p_ativo: corpo.data.ativo, p_motores: corpo.data.motores })
    return error ? erro(c, error) : c.json({ ok: true })
  })

  // "Rodar agora": sem a DataForSEO configurada, nem abre a rodada. As tarefas vão à fila depois de responder.
  app.post("/api/empresas/:empresa/geo/rodar", autenticado, async (c) => {
    const empresa = empresaDe(c)
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    if (!coleta) return c.json({ erro: "geo_sem_configuracao" }, 503)
    const { data, error } = await banco(c).rpc("geo_pedir_rodada", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    waitUntil(enviar(ambiente, coleta, Date.now() + 240_000).catch((e) => console.error("geo: rodar agora", e)))
    return c.json({ rodada: data }, 202)
  })

  app.patch("/api/geo/acoes/:id", autenticado, async (c) => {
    const id = idDe(c)
    const corpo = EstadoDaAcao.safeParse(await c.req.json().catch(() => null))
    if (!id.success || !corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("geo_mudar_acao", { p_acao: id.data, p_estado: corpo.data.estado })
    return error ? erro(c, error) : c.json({ ok: true })
  })

  app.get("/api/geo/respostas/:id", autenticado, async (c) => {
    const id = idDe(c)
    if (!id.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("geo_resposta", { p_resposta: id.data })
    return error ? erro(c, error) : c.json(data)
  })

  // Pingback da DataForSEO quando a tarefa termina (GET, sem login). A assinatura prova que o endereço saiu daqui; o
  // resultado vem da própria DataForSEO, pela tarefa guardada, nunca do corpo da chamada. Responde na hora (a DataForSEO
  // espera até 10 segundos) e busca depois.
  app.get("/api/geo/retorno", async (c) => {
    const resposta = Id.safeParse(c.req.query("r"))
    if (!coleta) return c.json({ erro: "geo_sem_configuracao" }, 503)
    if (!resposta.success || !conferir(coleta.segredo, resposta.data, c.req.query("s"))) return c.json({ erro: "nao_encontrado" }, 404)
    waitUntil(aoRetornar(ambiente, coleta, resposta.data, Date.now() + 120_000).catch((e) => console.error("geo: retorno", e)))
    return c.json({ ok: true })
  })

  // Job de hora em hora: abre as coletas da semana, manda à fila, busca o que atrasou, extrai e recomenda. `?esperar=1`
  // devolve o resumo (teste e chamada manual).
  app.get("/api/tarefas/geo", async (c) => {
    const segredo = ambiente.fontes?.segredoDoJob
    if (!segredo || !coleta) return c.json({ erro: "geo_sem_configuracao" }, 503)
    const recebido = Buffer.from(tokenDaRequisicao(c.req.header("Authorization")) ?? "")
    const esperado = Buffer.from(segredo)
    if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) return c.json({ erro: "sem_sessao" }, 401)
    const rodada = () => rodarGeo(ambiente, Date.now() + 280_000)
    if (c.req.query("esperar") === "1") return c.json(await rodada())
    waitUntil(rodada().catch((e) => console.error("geo: job", e)))
    return c.json({ iniciado: true }, 202)
  })
}
