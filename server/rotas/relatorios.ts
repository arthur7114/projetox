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
import { estadoDaIaDaEmpresa } from "../ia/configuracao.js"
import { comAnexos } from "../ia/anexos.js"
import { registrarUso, usoVazio, type IaPronta } from "../ia/modelo.js"
import { conversarSobreRelatorio } from "../ia/relatorios.js"
import type { Vocabulario } from "../ia/textos.js"
import { rodarAgenda } from "../relatorios/agenda.js"
import { lerBlocos, MAXIMO_DE_BLOCOS, type BlocoDoDocumento } from "../relatorios/blocos.js"
import { montarPrevia } from "../relatorios/previa.js"
import { FORMATO_DO_TOKEN, hashDoToken, limitador, novoToken } from "../dashboards/links.js"
import { comporDocumento, mensagemDoDocumento } from "../ia/documento.js"
import { somarDias } from "../fontes/meta.js"
import { faixa, hojeEmBrasilia } from "../ia/textos.js"
import { executar, type Motivo } from "../relatorios/executar.js"
import { caminhoDeSaida, conferirTokenDeSaida, paginaDeSaida } from "../relatorios/sair.js"
import { SECOES, type ContextoDaExecucao } from "../relatorios/tipos.js"
import type { AppDaApi } from "../tipos.js"
import { historicoEmTexto, PedidoDeConversa, respostaEmStream, TAMANHO_DO_PEDIDO, textoDe } from "./conversa.js"

// Relatórios e Resumos da IA da empresa real (PD-092 · PD-066 · contrato 08), com a sessão da pessoa:
//
//   GET    /api/empresas/:id/relatorios                    os relatórios e resumos, com a última execução
//   POST   /api/empresas/:id/relatorios                    cria (relatório ou resumo da IA)
//   PATCH  /api/empresas/:id/relatorios/:relatorio         edita os campos enviados; { ativo } pausa ou religa a agenda
//   DELETE /api/empresas/:id/relatorios/:relatorio         exclui (o histórico fica)
//   PUT    /api/empresas/:id/relatorios/:relatorio/leitor  para quem é: { publico, objetivo?, foco? } (PD-147)
//   GET    /api/empresas/:id/relatorios/:relatorio/blocos  o documento em blocos (PD-211), ou nulo (segue pelas seções)
//   PUT    /api/empresas/:id/relatorios/:relatorio/blocos  { blocos } (nulo volta às seções); quem pode mudar o relatório
//   POST   /api/empresas/:id/relatorios/:relatorio/previa  { blocos }: o corpo com o dado do período, sem gravar (08.5)
//   POST   /api/empresas/:id/relatorios/:relatorio/compor  o editor conversando: stream com o documento (data-documento)
//                                                          ou a pergunta; { atual, selecionados } vão com as mensagens
//   GET    /api/empresas/:id/relatorios/:relatorio/links   os links públicos ativos (PD-211)
//   POST   /api/empresas/:id/relatorios/:relatorio/link    compartilhar: → { url } (o token só aparece aqui)
//   DELETE /api/empresas/:id/relatorios/:relatorio/link    parar de compartilhar (todos os links do relatório)
//   GET    /api/relatorio-compartilhado/:token             sem login: o nome, a empresa e a última versão gerada
//   POST   /api/empresas/:id/relatorios/conversar          criar conversando: stream de UIMessage com a pergunta da IA
//                                                          ou o rascunho (data-rascunho), que a pessoa cria (PD-147)
//   GET    /api/empresas/:id/relatorios/execucoes          o histórico, sem o corpo
//   GET    /api/relatorios/execucoes/:execucao             uma execução, com o retrato do corpo
//   POST   /api/relatorios/:relatorio/gerar                "Gerar agora": roda na hora e entrega no aplicativo;
//                                                          { enviar: true } ("Enviar agora") manda também para a lista
//   POST   /api/relatorios/:relatorio/teste                o mesmo, por e-mail só para quem pediu
//   GET    /api/tarefas/relatorios                         a agenda (Supabase Cron, com o CRON_SECRET), a cada 15 minutos
//   GET    /api/relatorios/sair?r=&e=&t=                   "Sair da lista" do e-mail (sem login, com o token do link):
//   POST   /api/relatorios/sair?r=&e=&t=                   a página pede a confirmação; o POST tira o endereço
//
// Rodar usa a chave secreta (`relatorio_iniciar` · `relatorio_concluir`), depois de a sessão dizer quem é a pessoa: o
// corpo sai do servidor, nunca do navegador. O resumo reserva 1 crédito ao abrir e só o gasta quando a resposta com
// dado chega (PD-064); qualquer outro fim o devolve. "Enviar agora" é de quem pode mudar o relatório (quem criou ou um
// Administrador). Cada envio de e-mail grava evento com os destinatários e conta no limite diário do espaço
// (`interno.limite_de_envios`, com uma parte reservada à agenda).

const Id = z.uuid()
/** O período do relatório na frase da IA do editor. */
const ROTULO_DO_PERIODO_DO_RELATORIO: Record<string, string> = { ontem: "ontem", "7d": "os últimos 7 dias", mes_atual: "o mês atual", mes_anterior: "o mês passado" }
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
  // A regra do `z.email()` é a mesma do navegador (src/lib/conta/relatorios.ts › EMAIL) e do banco (`interno.email_valido`).
  emails: z.array(z.string().trim().toLowerCase().max(254).pipe(z.email())).max(10),
})
const Novo = Campos.partial({ escopo: true, secoes: true, entidade: true, instrucao: true, agenda: true, emails: true, periodo: true }).extend({
  tipo: z.enum(["relatorio", "resumo_ia"]),
})
const Mudanca = Campos.partial().extend({ ativo: z.boolean().optional() })
const Leitor = z.object({
  publico: z.string().trim().max(80),
  objetivo: z.string().trim().max(400).nullable().optional(),
  foco: z.enum(["geral", "diretoria", "midia", "criativos"]).default("geral"),
})

type Relatorio = z.infer<typeof Campos> & { id: string; empresa: string; tipo: "relatorio" | "resumo_ia"; ativo: boolean; podeMudar: boolean }
type ContextoDaPergunta = { saldo: number; conta: { estado: string; sincronizadaAte: string | null } | null }

/** Corpo que não passou na validação: o e-mail inválido tem código próprio, para a tela marcar o campo. */
function invalido(c: Context, e: z.ZodError) {
  const doEmail = e.issues.some((i) => i.path[0] === "emails" && i.path.length === 2)
  return c.json({ erro: doEmail ? "email_invalido" : "dados_invalidos" }, 400)
}

/** O código de cada motivo de uma execução que não terminou bem (a tela escolhe o texto). */
const STATUS_DO_MOTIVO: Record<Motivo, ContentfulStatusCode> = {
  sem_dado: 409,
  sem_dado_no_periodo: 409,
  sem_saldo: 402,
  ia_sem_configuracao: 503,
  ia_sem_resposta: 502,
  ia_chave_recusada: 502,
  ia_sem_saldo_openrouter: 502,
  ia_modelo_indisponivel: 502,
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
    const db = banco(c)
    const [{ data, error }, leitores, documentos] = await Promise.all([
      db.rpc("relatorios_da_empresa", { p_empresa: empresa.data }),
      db.rpc("leitores_dos_relatorios", { p_empresa: empresa.data }),
      db.rpc("blocos_dos_relatorios", { p_empresa: empresa.data }),
    ])
    if (error) return erro(c, error)
    if (leitores.error && leitores.error.code !== "PGRST202") console.error("relatorios: leitores", leitores.error.message)
    // Quantos blocos tem cada relatório em blocos (PD-211): a linha diz "N blocos" no lugar das seções.
    if (documentos.error && documentos.error.code !== "PGRST202") console.error("relatorios: blocos", documentos.error.message)
    const blocos = (documentos.data as Record<string, number> | null) ?? {}
    // A tela diz antes se o e-mail sai; para quem é cada relatório vem pelo id (PD-147).
    return c.json({ relatorios: data ?? [], email: !!ambiente.email, leitores: (leitores.data as Record<string, unknown> | null) ?? {}, blocos })
  })

  app.post("/api/empresas/:empresa/relatorios", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const novo = Novo.safeParse(await c.req.json().catch(() => null))
    if (!novo.success) return invalido(c, novo.error)
    const db = banco(c)
    const { data: id, error } = await salvar(db, empresa.data, null, novo.data.tipo, novo.data)
    if (error) return erro(c, error)
    // A tela recebe o relatório como ficou gravado; sem ele, um código de erro (nunca `relatorio: null`).
    const { data, error: e2 } = await db.rpc("relatorio", { p_relatorio: id })
    if (e2) return erro(c, e2)
    if (!data) return c.json({ erro: "nao_encontrado" }, 404)
    return c.json({ relatorio: data }, 201)
  })

  app.patch("/api/empresas/:empresa/relatorios/:relatorio", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!empresa.success || !relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const mudanca = Mudanca.safeParse(await c.req.json().catch(() => null))
    if (!mudanca.success) return invalido(c, mudanca.error)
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
    const { data, error } = await db.rpc("relatorio", { p_relatorio: relatorio.data })
    if (error) return erro(c, error)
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

  app.put("/api/empresas/:empresa/relatorios/:relatorio/leitor", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!empresa.success || !relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const l = Leitor.safeParse(await c.req.json().catch(() => null))
    if (!l.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { data: atual, error } = await db.rpc("relatorio", { p_relatorio: relatorio.data })
    if (error) return erro(c, error)
    if (!atual || (atual as Relatorio).empresa !== empresa.data) return c.json({ erro: "nao_encontrado" }, 404)
    const { error: e2 } = await db.rpc("salvar_leitor_do_relatorio", { p_relatorio: relatorio.data, p_publico: l.data.publico, p_objetivo: l.data.objetivo ?? null, p_foco: l.data.foco })
    if (e2) return erro(c, e2)
    return c.json({ ok: true })
  })

  // O documento em blocos (PD-211): a API valida e higieniza (a peça como nos dashboards) antes de o banco gravar.
  const vocabularioDe = async (db: SupabaseClient, empresa: string): Promise<Vocabulario | null> => {
    const { data } = await db.rpc("contexto_da_pergunta", { p_empresa: empresa })
    return (data as { empresa?: { vocabulario?: Vocabulario } } | null)?.empresa?.vocabulario ?? null
  }

  app.get("/api/empresas/:empresa/relatorios/:relatorio/blocos", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!empresa.success || !relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const db = banco(c)
    const [{ data, error }, v] = await Promise.all([db.rpc("blocos_do_relatorio", { p_relatorio: relatorio.data }), vocabularioDe(db, empresa.data)])
    if (error) return erro(c, error)
    return c.json({ blocos: v ? lerBlocos(data, v) : null })
  })

  app.put("/api/empresas/:empresa/relatorios/:relatorio/blocos", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!empresa.success || !relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = z.object({ blocos: z.array(z.unknown()).max(MAXIMO_DE_BLOCOS).nullable() }).safeParse(await c.req.json().catch(() => null))
    if (!corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { data: atual, error } = await db.rpc("relatorio", { p_relatorio: relatorio.data })
    if (error) return erro(c, error)
    if (!atual || (atual as Relatorio).empresa !== empresa.data) return c.json({ erro: "nao_encontrado" }, 404)
    const v = await vocabularioDe(db, empresa.data)
    const blocos = corpo.data.blocos && v ? lerBlocos(corpo.data.blocos, v) : null
    if (corpo.data.blocos && !blocos) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error: e2 } = await db.rpc("salvar_blocos_do_relatorio", { p_relatorio: relatorio.data, p_blocos: blocos })
    if (e2) return erro(c, e2)
    return c.json({ blocos: data ?? null })
  })

  /** O relatório para o editor (08.5): da empresa e do tipo relatório. */
  const relatorioDoEditor = async (db: SupabaseClient, empresa: string, relatorio: string) => {
    const { data, error } = await db.rpc("relatorio", { p_relatorio: relatorio })
    if (error) return { error, r: null }
    const r = data as (Relatorio & { nome: string; periodo: { tipo: string; de?: string; ate?: string } }) | null
    return { error: null, r: r && r.empresa === empresa && r.tipo === "relatorio" ? r : null }
  }

  app.post("/api/empresas/:empresa/relatorios/:relatorio/previa", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!empresa.success || !relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = z.object({ blocos: z.array(z.unknown()).min(1).max(MAXIMO_DE_BLOCOS) }).safeParse(await c.req.json().catch(() => null))
    if (!corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const [lido, cx] = await Promise.all([relatorioDoEditor(db, empresa.data, relatorio.data), db.rpc("contexto_da_pergunta", { p_empresa: empresa.data })])
    if (lido.error) return erro(c, lido.error)
    if (cx.error) return erro(c, cx.error)
    if (!lido.r) return c.json({ erro: "nao_encontrado" }, 404)
    const ctx = cx.data as Parameters<typeof montarPrevia>[3] & { conta: { sincronizadaAte: string | null; estado: string } | null }
    if (!ctx.conta?.sincronizadaAte || ctx.conta.estado === "primeira_sincronizacao") return c.json({ erro: "sem_dado" }, 409)
    const blocos = lerBlocos(corpo.data.blocos, ctx.empresa.vocabulario)
    if (!blocos) return c.json({ erro: "dados_invalidos" }, 400)
    try {
      return c.json({ corpo: await montarPrevia(db, empresa.data, lido.r as unknown as Parameters<typeof montarPrevia>[2], ctx, blocos), blocos })
    } catch (e) {
      console.error("relatorios: prévia", e instanceof Error ? e.message : e)
      return c.json({ erro: "sem_dado" }, 502)
    }
  })

  app.post("/api/empresas/:empresa/relatorios/:relatorio/compor", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!empresa.success || !relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const bruto = await c.req.text()
    if (bruto.length > 120_000) return c.json({ erro: "conversa_longa" }, 413)
    let json: unknown
    try {
      json = JSON.parse(bruto || "null")
    } catch {
      return c.json({ erro: "dados_invalidos" }, 400)
    }
    const pedido = PedidoDeConversa.safeParse(json)
    const extra = z.object({ atual: z.array(z.unknown()).max(MAXIMO_DE_BLOCOS).nullish(), selecionados: z.array(z.string().max(40)).max(MAXIMO_DE_BLOCOS).default([]) }).safeParse(json)
    if (!pedido.success || !extra.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { messages } = pedido.data
    const ultima = messages[messages.length - 1]
    const texto = textoDe(ultima)
    if (ultima.role !== "user" || !texto || texto.length > TAMANHO_DO_PEDIDO) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const [lido, cx] = await Promise.all([relatorioDoEditor(db, empresa.data, relatorio.data), db.rpc("contexto_da_pergunta", { p_empresa: empresa.data })])
    if (lido.error) return erro(c, lido.error)
    if (cx.error) return erro(c, cx.error)
    if (!lido.r) return c.json({ erro: "nao_encontrado" }, 404)
    const ctx = cx.data as { pessoa: { id: string } | null; empresa: { nome: string; segmento: string | null; vocabulario: Vocabulario } }
    const { ia, motivo } = await estadoDaIaDaEmpresa(ambiente, db, empresa.data)
    if (!ia) return c.json({ erro: motivo ?? "ia_sem_configuracao" }, motivo === "ia_limite_da_reserva" ? 429 : 503)
    const atual = extra.data.atual ? lerBlocos(extra.data.atual, ctx.empresa.vocabulario) : null
    const ontem = somarDias(hojeEmBrasilia(), -1)
    const { data: camps } = await db.rpc("midia_por_entidade", { p_empresa: empresa.data, p_de: somarDias(ontem, -29), p_ate: ontem, p_nivel: "campanha", p_pai: null, p_id: null })
    const campanhas = ((camps ?? []) as { nome: string | null; id: string; status: string | null }[]).map((x) => ({ nome: x.nome ?? x.id, status: x.status }))
    const p = lido.r.periodo
    const periodo = p.tipo === "personalizado" && p.de && p.ate ? faixa(p.de, p.ate) : (ROTULO_DO_PERIODO_DO_RELATORIO[p.tipo] ?? "o período do relatório")
    const contexto = { nome: ctx.empresa.nome, segmento: ctx.empresa.segmento, vocabulario: ctx.empresa.vocabulario, relatorio: { nome: lido.r.nome, periodo }, campanhas }
    const historico = historicoEmTexto(messages.slice(0, -1), (x) => {
      const b = (x.data as { blocos?: BlocoDoDocumento[] } | undefined)?.blocos
      return x.type === "data-documento" && b ? `Documento entregue com ${b.length} blocos: ${b.map((y) => y.tipo).join(", ")}.` : null
    })
    const uso = usoVazio()
    return respostaEmStream(
      messages,
      c.req.raw.signal,
      async () => {
        const conteudo = await comAnexos(db, mensagemDoDocumento(contexto, atual, texto, extra.data.selecionados), ultima.parts ?? [])
        const r = await comporDocumento(ia, contexto, historico, conteudo, uso, c.req.raw.signal, { atual, selecionados: extra.data.selecionados })
        const e = r.entrega
        if (e?.tipo === "montou") return { texto: e.resumo, partes: [{ tipo: "documento", dado: { blocos: e.blocos } }, ...(e.sugestoes.length ? [{ tipo: "suggestions", dado: { items: e.sugestoes } }] : [])] }
        if (e?.tipo === "pergunta") return { texto: e.texto, partes: e.sugestoes.length ? [{ tipo: "suggestions", dado: { items: e.sugestoes } }] : [] }
        return r.texto ? { texto: r.texto } : null
      },
      () => waitUntil(registrarUso(job, { empresa: empresa.data, pessoa: ctx.pessoa?.id ?? null, funcionalidade: "relatorios", modelo: ia.modelo, uso, origem: ia.origem })),
    )
  })

  // ─── O link público (PD-211): a última versão gerada, sem login e sem recalcular ─────────────────────────────

  const publico = createAuthMiddleware({ mastra, requiresAuth: false })
  const porIp = limitador(60, 60_000)
  const ipDe = (c: Context) => c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || c.req.header("x-real-ip") || "local"

  app.get("/api/empresas/:empresa/relatorios/:relatorio/links", autenticado, async (c) => {
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("links_do_relatorio", { p_relatorio: relatorio.data })
    if (error) return erro(c, error)
    return c.json({ links: data ?? [] })
  })

  app.post("/api/empresas/:empresa/relatorios/:relatorio/link", autenticado, async (c) => {
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const token = novoToken()
    const { error } = await banco(c).rpc("criar_link_do_relatorio", { p_relatorio: relatorio.data, p_token_hash: hashDoToken(token) })
    if (error) return erro(c, error)
    const caminho = `/relatorio/${token}`
    return c.json({ url: ambiente.appUrl ? `${ambiente.appUrl}${caminho}` : caminho }, 201)
  })

  app.delete("/api/empresas/:empresa/relatorios/:relatorio/link", autenticado, async (c) => {
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("parar_links_do_relatorio", { p_relatorio: relatorio.data })
    if (error) return erro(c, error)
    return c.json({ revogados: Number(data ?? 0) })
  })

  app.get("/api/relatorio-compartilhado/:token", publico, async (c) => {
    c.header("X-Robots-Tag", "noindex, nofollow")
    c.header("Referrer-Policy", "no-referrer")
    c.header("Cache-Control", "no-store")
    if (!porIp(ipDe(c))) return c.json({ erro: "muitos_pedidos" }, 429)
    const token = c.req.param("token")
    if (!FORMATO_DO_TOKEN.test(token)) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await bancoDaPessoa(ambiente).rpc("relatorio_publico", { p_token_hash: hashDoToken(token) })
    if (error) return erro(c, error)
    return c.json(data)
  })

  // Criar relatório conversando (PD-147): a IA do espaço pergunta para quem é, a frequência, as informações-chave e o
  // que transmitir, e entrega o rascunho; a pessoa cria pelo botão do rascunho (a IA nunca grava).
  app.post("/api/empresas/:empresa/relatorios/conversar", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = await c.req.text()
    if (corpo.length > 60_000) return c.json({ erro: "conversa_longa" }, 413)
    let json: unknown
    try {
      json = JSON.parse(corpo || "null")
    } catch {
      return c.json({ erro: "dados_invalidos" }, 400)
    }
    const pedido = PedidoDeConversa.safeParse(json)
    if (!pedido.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { messages } = pedido.data
    const ultima = messages[messages.length - 1]
    const texto = textoDe(ultima)
    if (ultima.role !== "user" || !texto || texto.length > TAMANHO_DO_PEDIDO) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { data, error } = await db.rpc("contexto_da_pergunta", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    const ctx = data as { pessoa: { id: string } | null; empresa: { nome: string; segmento: string | null; vocabulario: Vocabulario } }
    const { ia, motivo } = await estadoDaIaDaEmpresa(ambiente, db, empresa.data)
    if (!ia) return c.json({ erro: motivo ?? "ia_sem_configuracao" }, motivo === "ia_limite_da_reserva" ? 429 : 503)
    const historico = historicoEmTexto(messages.slice(0, -1), (p) => {
      const r = (p.data as { rascunho?: { nome?: string; publico?: string; secoes?: string[] } } | undefined)?.rascunho
      return p.type === "data-rascunho" && r ? `Rascunho entregue: "${r.nome}" para ${r.publico}, seções ${(r.secoes ?? []).join(", ")}.` : null
    })
    const uso = usoVazio()
    return respostaEmStream(
      messages,
      c.req.raw.signal,
      async () => {
        // Com print anexado (o relatório de hoje, um modelo), a imagem vai junto (PD-209).
        const r = await conversarSobreRelatorio(ia, ctx.empresa, historico, await comAnexos(db, texto, ultima.parts ?? []), uso, c.req.raw.signal)
        const e = r.entrega
        if (e?.tipo === "rascunho") return { texto: e.resumo, partes: [{ tipo: "rascunho", dado: { rascunho: e.rascunho } }] }
        if (e?.tipo === "pergunta") return { texto: e.texto, partes: e.sugestoes.length ? [{ tipo: "suggestions", dado: { items: e.sugestoes } }] : [] }
        return r.texto ? { texto: r.texto } : null
      },
      () => waitUntil(registrarUso(job, { empresa: empresa.data, pessoa: ctx.pessoa?.id ?? null, funcionalidade: "relatorios", modelo: ia.modelo, uso, origem: ia.origem })),
    )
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

  /**
   * "Gerar agora", "Enviar agora" e o envio de teste: confere pela sessão, abre a execução com a chave secreta e roda
   * na hora. "Gerar agora" entrega no aplicativo; o e-mail para a lista só sai com `{ enviar: true }`, que a tela pede
   * depois de confirmar os destinatários (gerar para ver não manda nada ao cliente), e só para quem pode mudar o
   * relatório.
   */
  const gerar = async (c: Context, teste: boolean) => {
    const relatorio = Id.safeParse(c.req.param("relatorio"))
    if (!relatorio.success) return c.json({ erro: "nao_encontrado" }, 404)
    const quem = pessoa(c)
    if (!quem) return c.json({ erro: "sem_sessao" }, 401)
    if (!job) return c.json({ erro: "relatorios_sem_configuracao" }, 503)
    const enviar = !teste && ((await c.req.json().catch(() => null)) as { enviar?: unknown } | null)?.enviar === true
    if ((teste || enviar) && !ambiente.email) return c.json({ erro: "email_sem_configuracao" }, 503)
    const db = banco(c)

    const { data: lido, error } = await db.rpc("relatorio", { p_relatorio: relatorio.data })
    if (error) return erro(c, error)
    const r = lido as Relatorio | null
    if (!r) return c.json({ erro: "nao_encontrado" }, 404)
    // Mandar para a lista do cliente é de quem muda o relatório (o banco confere de novo em `relatorio_iniciar`).
    if (enviar && !r.podeMudar) return c.json({ erro: "sem_permissao" }, 403)
    if (enviar && !r.emails.length) return c.json({ erro: "sem_destinatarios" }, 409)
    // Antes de abrir a execução, o que a tela consegue resolver: sem dado, sem saldo, sem IA.
    const { data: cx, error: e2 } = await db.rpc("contexto_da_pergunta", { p_empresa: r.empresa })
    if (e2) return erro(c, e2)
    const contexto = cx as ContextoDaPergunta
    if (!contexto.conta?.sincronizadaAte || contexto.conta.estado === "primeira_sincronizacao") return c.json({ erro: "sem_dado" }, 409)
    let ia: IaPronta | null | undefined
    if (r.tipo === "resumo_ia") {
      // Os créditos saíram do produto (PD-131): sem olhar saldo. Sem IA (sem chave, ou a reserva acabou), não roda.
      const estado = await estadoDaIaDaEmpresa(ambiente, job, r.empresa)
      ia = estado.ia
      if (!ia) return c.json({ erro: estado.motivo ?? "ia_sem_configuracao" }, estado.motivo === "ia_limite_da_reserva" ? 429 : 503)
    }

    // `relatorio_abrir`: as mesmas conferências do `relatorio_iniciar`, sem reservar crédito (PD-131).
    const { data: aberto, error: e3 } = await job.rpc("relatorio_abrir", { p_relatorio: r.id, p_pessoa: quem, p_teste: teste, p_enviar: enviar })
    if (e3) return erro(c, e3)
    const ctx = aberto as ContextoDaExecucao
    const resultado = await executar(ambiente, job, ctx, { leitor: db, prazo: Date.now() + 240_000, ia })
    // A execução gravada (nula só se a leitura falhar; a tela recarrega o Histórico).
    const { data: execucao } = await db.rpc("relatorio_execucao", { p_execucao: resultado.execucao })
    if (resultado.estado === "ok") return c.json({ execucao: execucao ?? null })
    const motivo = resultado.motivo ?? "erro_interno"
    return c.json({ erro: motivo, execucao: execucao ?? null }, STATUS_DO_MOTIVO[motivo])
  }

  app.post("/api/relatorios/:relatorio/gerar", autenticado, (c) => gerar(c, false))
  app.post("/api/relatorios/:relatorio/teste", autenticado, (c) => gerar(c, true))

  // "Sair da lista" (sem login: quem recebe o e-mail não tem conta). O token do link diz que o endereço é o dele.
  const Saida = z.object({ r: Id, e: z.string().trim().toLowerCase().max(254).pipe(z.email()), t: z.string().min(20).max(100) })
  const lerSaida = (c: Context) => {
    const q = Saida.safeParse(c.req.query())
    const chave = ambiente.chaveDosTokens
    if (!q.success || !chave || !conferirTokenDeSaida(chave, q.data.r, q.data.e, q.data.t)) return null
    return q.data
  }
  const pagina = (c: Context, status: ContentfulStatusCode, p: Parameters<typeof paginaDeSaida>[0]) => {
    c.header("Cache-Control", "no-store")
    c.header("Referrer-Policy", "no-referrer")
    c.header("X-Robots-Tag", "noindex")
    c.header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'")
    return c.html(paginaDeSaida(p), status)
  }
  const LINK_INVALIDO = { titulo: "Link inválido", texto: "Este link de saída não vale. Peça a quem configurou o relatório para tirar o seu endereço da lista." }

  app.get("/api/relatorios/sair", (c) => {
    const s = lerSaida(c)
    if (!s) return pagina(c, 400, LINK_INVALIDO)
    return pagina(c, 200, { titulo: "Sair da lista", texto: `Parar de receber este relatório por e-mail em ${s.e}?`, acao: caminhoDeSaida(ambiente, s.r, s.e) ?? "" })
  })

  app.post("/api/relatorios/sair", async (c) => {
    const s = lerSaida(c)
    if (!s || !job) return pagina(c, 400, LINK_INVALIDO)
    const { data, error } = await job.rpc("relatorio_sair", { p_relatorio: s.r, p_email: s.e })
    if (error) {
      console.error("relatorios: sair", error.message)
      return pagina(c, 500, { titulo: "Não deu agora", texto: "Não deu para tirar o endereço da lista. Tente de novo em instantes." })
    }
    const x = data as { nome: string; empresa: string; saiu: boolean } | null
    if (!x) return pagina(c, 200, { titulo: "Pronto", texto: "Este relatório não existe mais: nenhum e-mail dele vai chegar." })
    return pagina(c, 200, {
      titulo: x.saiu ? "Você saiu da lista" : "Pronto",
      texto: x.saiu
        ? `${s.e} não recebe mais “${x.nome}”, da ${x.empresa}. Quem configurou o envio foi avisado.`
        : `${s.e} já não estava na lista de “${x.nome}”, da ${x.empresa}.`,
    })
  })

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
