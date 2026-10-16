import { timingSafeEqual } from "node:crypto"

import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { SupabaseClient } from "@supabase/supabase-js"
import { waitUntil } from "@vercel/functions"
import type { Context } from "hono"
import type { ContentfulStatusCode } from "hono/utils/http-status"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { iaDaEmpresa } from "../ia/configuracao.js"
import type { IaPronta } from "../ia/modelo.js"
import { rodarAgenda } from "../relatorios/agenda.js"
import { executar, type Cobranca, type Motivo } from "../relatorios/executar.js"
import { SECOES, type ContextoDaExecucao } from "../relatorios/tipos.js"
import type { AppDaApi } from "../tipos.js"

// Relatórios e Resumos da IA da empresa real (PD-092 · PD-066 · contrato 08), com a sessão da pessoa:
//
//   GET    /api/empresas/:id/relatorios                    os relatórios e resumos, com a última execução
//   POST   /api/empresas/:id/relatorios                    cria (relatório ou resumo da IA)
//   PATCH  /api/empresas/:id/relatorios/:relatorio         edita os campos enviados; { ativo } pausa ou religa a agenda
//   DELETE /api/empresas/:id/relatorios/:relatorio         exclui (o histórico fica)
//   GET    /api/empresas/:id/relatorios/execucoes          o histórico, sem o corpo
//   GET    /api/relatorios/execucoes/:execucao             uma execução, com o retrato do corpo
//   POST   /api/relatorios/:relatorio/gerar                "Gerar agora": roda na hora e entrega a quem está na lista
//   POST   /api/relatorios/:relatorio/teste                o mesmo, por e-mail só para quem pediu
//   GET    /api/tarefas/relatorios                         a agenda (Supabase Cron, com o CRON_SECRET), a cada 15 minutos
//
// Rodar usa a chave secreta (`relatorio_iniciar` · `relatorio_concluir`), depois de a sessão dizer quem é a pessoa: o
// corpo sai do servidor, nunca do navegador. O resumo gasta 1 crédito quando a resposta com dado chega (PD-064).

const Id = z.uuid()
const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const Hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

const Periodo = z.union([
  z.object({ tipo: z.enum(["ontem", "7d", "mes_atual", "mes_anterior"]) }),
  z.object({ tipo: z.literal("personalizado"), de: Dia, ate: Dia }),
])
const Agenda = z
  .union([
    z.object({ freq: z.literal("diaria"), hora: Hora }),
    z.object({ freq: z.literal("semanal"), dia: z.number().int().min(1).max(7), hora: Hora }),
    z.object({ freq: z.literal("mensal"), dia: z.number().int().min(1).max(28), hora: Hora }),
  ])
  .nullable()
const Entidade = z.object({ nivel: z.literal("campanha"), id: z.string().min(1).max(40), nome: z.string().max(200).optional() }).nullable()

const Campos = z.object({
  nome: z.string().trim().min(1).max(120),
  escopo: z.enum(["empresa", "midia"]).nullable(),
  secoes: z.array(z.enum(SECOES)).max(SECOES.length),
  entidade: Entidade,
  periodo: Periodo,
  instrucao: z.string().trim().max(1000).nullable(),
  agenda: Agenda,
  emails: z.array(z.email().max(254)).max(10),
})
const Novo = Campos.partial({ escopo: true, secoes: true, entidade: true, instrucao: true, agenda: true, emails: true, periodo: true }).extend({
  tipo: z.enum(["relatorio", "resumo_ia"]),
})
const Mudanca = Campos.partial().extend({ ativo: z.boolean().optional() })

type Relatorio = z.infer<typeof Campos> & { id: string; empresa: string; tipo: "relatorio" | "resumo_ia"; ativo: boolean }
type ContextoDaPergunta = { saldo: number; conta: { estado: string; sincronizadaAte: string | null } | null }

/** O código de cada motivo de uma execução que não terminou bem (a tela escolhe o texto). */
const STATUS_DO_MOTIVO: Record<Motivo, ContentfulStatusCode> = {
  sem_dado: 409,
  sem_saldo: 402,
  ia_sem_configuracao: 503,
  ia_sem_resposta: 502,
  erro_interno: 500,
}

export function rotasDosRelatorios(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const job = ambiente.fontes ? bancoDoJob(ambiente, ambiente.fontes.chaveSecreta) : null
  const pessoa = (c: Context): string | undefined => (c.get("requestContext")?.get("user") as { id?: string } | undefined)?.id

  const erro = (c: Context, e: Parameters<typeof erroDoBanco>[0]) => {
    const x = erroDoBanco(e)
    return c.json({ erro: x.erro }, x.status)
  }

  const salvar = (db: SupabaseClient, empresa: string, relatorio: string | null, tipo: string, d: Partial<z.infer<typeof Campos>>) =>
    db.rpc("salvar_relatorio", {
      p_empresa: empresa,
      p_relatorio: relatorio,
      p_tipo: tipo,
      p_nome: d.nome,
      p_escopo: d.escopo ?? null,
      p_secoes: d.secoes ?? [],
      p_entidade: d.entidade ?? null,
      p_periodo: d.periodo ?? { tipo: "7d" },
      p_instrucao: d.instrucao ?? null,
      p_agenda: d.agenda ?? null,
      p_emails: d.emails ?? [],
    })

  app.get("/api/empresas/:empresa/relatorios", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("relatorios_da_empresa", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    // A tela diz antes se o e-mail sai e quanto custa o resumo (PD-057).
    return c.json({ relatorios: data ?? [], email: !!ambiente.email, custoDoResumo: 1 })
  })

  app.post("/api/empresas/:empresa/relatorios", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const novo = Novo.safeParse(await c.req.json().catch(() => null))
    if (!novo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { data: id, error } = await salvar(db, empresa.data, null, novo.data.tipo, novo.data)
    if (error) return erro(c, error)
    const { data } = await db.rpc("relatorio", { p_relatorio: id })
    return c.json({ relatorio: data }, 201)
  })

  app.patch("/api/empresas/:empresa/relatorios/:relatorio", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!empresa.success || !relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const mudanca = Mudanca.safeParse(await c.req.json().catch(() => null))
    if (!mudanca.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { ativo, ...campos } = mudanca.data
    const db = banco(c)
    if (Object.keys(campos).length) {
      const { data: atual, error } = await db.rpc("relatorio", { p_relatorio: relatorio.data })
      if (error) return erro(c, error)
      const r = atual as Relatorio | null
      if (!r || r.empresa !== empresa.data) return c.json({ erro: "nao_encontrado" }, 404)
      const { error: e2 } = await salvar(db, empresa.data, r.id, r.tipo, { ...r, ...campos })
      if (e2) return erro(c, e2)
    }
    if (ativo !== undefined) {
      const { error } = await db.rpc("pausar_relatorio", { p_empresa: empresa.data, p_relatorio: relatorio.data, p_ativo: ativo })
      if (error) return erro(c, error)
    }
    const { data } = await db.rpc("relatorio", { p_relatorio: relatorio.data })
    if (!data) return c.json({ erro: "nao_encontrado" }, 404)
    return c.json({ relatorio: data })
  })

  app.delete("/api/empresas/:empresa/relatorios/:relatorio", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!empresa.success || !relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("excluir_relatorio", { p_empresa: empresa.data, p_relatorio: relatorio.data })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  app.get("/api/empresas/:empresa/relatorios/execucoes", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const limite = z.coerce.number().int().min(1).max(200).catch(50).parse(c.req.query("limite") ?? 50)
    const { data, error } = await banco(c).rpc("execucoes_da_empresa", { p_empresa: empresa.data, p_limite: limite })
    if (error) return erro(c, error)
    return c.json({ execucoes: data ?? [] })
  })

  app.get("/api/relatorios/execucoes/:execucao", autenticado, async (c) => {
    const execucao = Id.safeParse(c.req.param("execucao"))
    if (!execucao.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("relatorio_execucao", { p_execucao: execucao.data })
    if (error) return erro(c, error)
    if (!data) return c.json({ erro: "nao_encontrado" }, 404)
    return c.json({ execucao: data })
  })

  /** "Gerar agora" e o envio de teste: confere pela sessão, abre a execução com a chave secreta e roda na hora. */
  const gerar = async (c: Context, teste: boolean) => {
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const quem = pessoa(c)
    if (!quem) return c.json({ erro: "sem_sessao" }, 401)
    if (!job) return c.json({ erro: "relatorios_sem_configuracao" }, 503)
    if (teste && !ambiente.email) return c.json({ erro: "email_sem_configuracao" }, 503)
    const db = banco(c)

    const { data: lido, error } = await db.rpc("relatorio", { p_relatorio: relatorio.data })
    if (error) return erro(c, error)
    const r = lido as Relatorio | null
    if (!r) return c.json({ erro: "nao_encontrado" }, 404)
    // Antes de abrir a execução, o que a tela consegue resolver: sem dado, sem saldo, sem IA.
    const { data: cx, error: e2 } = await db.rpc("contexto_da_pergunta", { p_empresa: r.empresa })
    if (e2) return erro(c, e2)
    const contexto = cx as ContextoDaPergunta
    if (!contexto.conta?.sincronizadaAte || contexto.conta.estado === "primeira_sincronizacao") return c.json({ erro: "sem_dado" }, 409)
    let ia: IaPronta | null | undefined
    if (r.tipo === "resumo_ia") {
      if (contexto.saldo < 1) return c.json({ erro: "sem_saldo" }, 402)
      ia = await iaDaEmpresa(ambiente, job, r.empresa)
      if (!ia) return c.json({ erro: "ia_sem_configuracao" }, 503)
    }

    const { data: aberto, error: e3 } = await job.rpc("relatorio_iniciar", { p_relatorio: r.id, p_pessoa: quem, p_teste: teste })
    if (e3) return erro(c, e3)
    const ctx = aberto as ContextoDaExecucao
    const cobrar: Cobranca = async (titulo) => {
      const { error: e } = await db.rpc("cobrar", { p_empresa: r.empresa, p_funcionalidade: "resumos", p_quantidade: ctx.custo, p_titulo: titulo })
      if (!e) return "ok"
      if (e.message === "sem_saldo") return "sem_saldo"
      console.error("relatorios: cobrar", e.message)
      return "erro"
    }
    const resultado = await executar(ambiente, job, ctx, { leitor: db, cobrar, prazo: Date.now() + 240_000, ia })
    const { data: execucao } = await db.rpc("relatorio_execucao", { p_execucao: resultado.execucao })
    if (resultado.estado === "ok") return c.json({ execucao })
    const motivo = resultado.motivo ?? "erro_interno"
    return c.json({ erro: motivo, execucao }, STATUS_DO_MOTIVO[motivo])
  }

  app.post("/api/relatorios/:relatorio/gerar", autenticado, (c) => gerar(c, false))
  app.post("/api/relatorios/:relatorio/teste", autenticado, (c) => gerar(c, true))

  // A agenda (PD-092): o Supabase Cron chama com `Authorization: Bearer <CRON_SECRET>` a cada 15 minutos. Responde na
  // hora e roda depois (o pg_net não espera); `?esperar=1` devolve o resumo da rodada (teste e chamada manual).
  app.get("/api/tarefas/relatorios", async (c) => {
    const segredo = ambiente.fontes?.segredoDoJob
    if (!segredo || !job) return c.json({ erro: "relatorios_sem_configuracao" }, 503)
    const recebido = Buffer.from(tokenDaRequisicao(c.req.header("Authorization")) ?? "")
    const esperado = Buffer.from(segredo)
    if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) return c.json({ erro: "sem_sessao" }, 401)
    const rodada = () => rodarAgenda(ambiente, job, Date.now() + 290_000)
    if (c.req.query("esperar") === "1") return c.json(await rodada())
    waitUntil(rodada().catch((e) => console.error("relatorios: agenda", e)))
    return c.json({ iniciado: true }, 202)
  })
}
