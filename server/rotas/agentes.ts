import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import { toAISdkStream } from "@mastra/ai-sdk"
import { waitUntil } from "@vercel/functions"
import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage, type UIMessageStreamWriter } from "ai"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { AGENTES, agenteDoCatalogo, comVocabulario, FONTES_DE, ONDE_CONECTAR, type AgenteDoCatalogo } from "../ia/agentes/catalogo.js"
import { criarAgente, FERRAMENTAS_DE_CONTROLE } from "../ia/agentes/agente.js"
import { entregaEmTexto, normalizarEntrega, sugestoesDaEntrega, type Entrega } from "../ia/agentes/entrega.js"
import type { Momento } from "../ia/agentes/instrucoes.js"
import { anexosDe, comAnexos } from "../ia/anexos.js"
import { iaDaEmpresa } from "../ia/configuracao.js"
import { Resposta, type RespostaDoCopiloto } from "../ia/copiloto.js"
import { TITULOS, type PropostaDeVerba } from "../ia/ferramentas.js"
import { escrever } from "../ia/leituras.js"
import { OPCOES, registrarUso, somarUso, usoVazio, type IaPronta, type PassoDoModelo, type Uso } from "../ia/modelo.js"
import { nomes, VOZ, type Vocabulario } from "../ia/textos.js"
import type { AppDaApi } from "../tipos.js"

// O Marketing OS de verdade (PD-085 · PD-090 · contratos 06 e 06.1), com a sessão da pessoa:
//
//   GET    /api/agentes[?empresa=]                          o catálogo (sem as instruções) e, com a empresa, o que roda nela
//   POST   /api/empresas/:id/agentes/:agente/conversar      a conversa com o agente: stream de UIMessage do AI SDK
//                                                           (corpo: id, messages, gerar?, ajuste?, contexto {campanha, achado, material})
//   GET    /api/empresas/:id/agentes/conversas[?busca=]     a barra lateral de conversas (as fixadas primeiro)
//   PUT    /api/empresas/:id/agentes/conversas/:conversa    grava o que a tela mudou sem o modelo (Salvar, Útil, proposta)
//   POST   /api/empresas/:id/agentes/propostas              confirma a proposta de verba: decisão no achado, ou na conversa
//   POST   /api/empresas/:id/agentes/achados/:achado/entrega  anexa a entrega ao histórico do achado de onde a conversa veio
//   PATCH  /api/conversas/:conversa                         renomear ou fixar (só a dona)
//   DELETE /api/conversas/:conversa                         excluir (só a dona)
//
// Créditos (PD-061 · PD-063 · PD-085), sempre no servidor: pedir e a pergunta do agente não gastam; a entrega custa o do
// agente (catálogo do servidor), cobrada quando chega e só depois do gesto com o preço (`gerar`); depois dela, só a
// resposta com dado custa 1. Agente sem a fonte de que depende, ou sem a Meta Ads sincronizada, responde sem o modelo e
// não cobra. Cada mensagem grava o uso do modelo na medição como "marketing-os".

const Id = z.uuid()
const IdDaConversa = z.string().min(8).max(64).regex(/^[\w-]+$/)
const Mensagem = z.object({ id: z.string().max(80), role: z.enum(["user", "assistant", "system"]), parts: z.array(z.any()).max(120), metadata: z.any().optional() }).passthrough()
const Mensagens = z.array(Mensagem).max(180)
const ContextoFixado = z.object({
  campanha: z.object({ id: z.string().max(40), nome: z.string().max(200).optional() }).optional(),
  achado: z.object({ id: z.uuid(), titulo: z.string().max(200).optional() }).optional(),
  // Material de Processos ("Aplicar com o agente"): o agente segue o método do material.
  material: z.object({ id: z.string().max(80).regex(/^[\w-]+$/), titulo: z.string().max(200).optional() }).optional(),
})
const PedidoDeConversa = z.object({
  id: IdDaConversa,
  messages: Mensagens.min(1),
  gerar: z.boolean().optional(),
  ajuste: z.string().max(400).optional(),
  contexto: ContextoFixado.optional(),
})
const Gravacao = z.object({ agente: z.string().max(40), mensagens: Mensagens, salva: z.boolean().optional() })
const EntregaNoAchado = z.object({ agente: z.string().max(40), titulo: z.string().min(1).max(200), resumo: z.string().max(400).default("") })
const Mudanca = z.object({ titulo: z.string().max(200).optional(), fixada: z.boolean().optional() }).refine((m) => m.titulo !== undefined || m.fixada !== undefined)
const Confirmacao = z.object({
  agente: z.string().max(40),
  achado: z.uuid().optional(),
  proposta: z.object({
    de: z.object({ nome: z.string().min(1).max(200) }),
    para: z.object({ nome: z.string().min(1).max(200) }),
    valorPorDia: z.number().positive().max(10_000_000),
    motivo: z.string().max(400).default(""),
  }),
})

// ─── O que a tela recebe ─────────────────────────────────────────────────────────────────────────────────────────

/** Sugestão na conversa (PD-061): `pedir` monta o pedido (não gasta) · `perguntar` custa 1 com dado · `gerar` custa o do agente. */
export type SugestaoDoAgente = { text: string; acao: "pedir" | "perguntar" | "gerar"; ajuste?: string }

/** A resposta no padrão de evidência (`src/lib/ia/resposta.ts › Answer`), a mesma do Perguntar à IA. */
type Answer = {
  note?: string
  evidence: { dado?: string; interpretacao?: string; hipotese?: string; recomendacao?: string }
  kpis?: { label: string; value: string; delta?: string }[]
  table?: { columns: string[]; rows: string[][] }
  sources: string
  semDado?: true
}

/** Para onde vai a proposta confirmada: o achado de origem ou o de orçamento aberto; sem nenhum, fica na conversa. */
export type DestinoDaProposta = { tipo: "achado"; id: string; titulo: string } | { tipo: "conversa" }
export type PropostaNaTela = Omit<PropostaDeVerba, "de" | "para"> & {
  id: string
  de: { id: string; nome: string }
  para: { id: string; nome: string }
  destino: DestinoDaProposta
  /** A tela grava a resposta da pessoa no próprio cartão (PD-058 · crítica 25/40); a API sempre manda pendente. */
  estado: "pendente" | "registrada" | "recusada"
}

export type PartesDoAgente = {
  /** A entrega (Artifact na conversa), com o custo cobrado. */
  deliverable: { agente: string; custo: number; entrega: Entrega }
  /** O botão que gasta (PD-061): "Gerar plano · 8 créditos" ou "Gerar de novo com o ajuste · 8 créditos". */
  gerar: { rotulo: string; custo: number; resumo: string; ajuste?: string }
  /** Aviso na conversa: fonte que falta, Meta Ads sem dado, saldo. */
  notice: { texto: string; to?: string; rotulo?: string; icone?: "fonte" | "saldo" }
  /** Resposta com dado depois da entrega (1 crédito; com `semDado`, não gasta). */
  answer: Answer
  suggestions: { items: SugestaoDoAgente[] }
  proposta: PropostaNaTela
  /** O título gerado para a conversa nova (transiente: a barra lateral troca o provisório por ele). */
  titulo: { titulo: string }
}
export type MetadadosDoAgente = { at?: string; creditos?: number; gerar?: boolean; ajuste?: string; feedback?: string }
type MensagemDoAgente = UIMessage<MetadadosDoAgente, PartesDoAgente>
type Escritor = UIMessageStreamWriter<MensagemDoAgente>

// ─── Contexto do banco ───────────────────────────────────────────────────────────────────────────────────────────

type ContextoDoMarketingOs = {
  pessoa: { id: string; nome: string } | null
  espaco: string
  empresa: { nome: string; segmento: string | null; vocabulario: Vocabulario }
  conta: { nome: string | null; moeda: string | null; estado: string; sincronizadaAte: string | null; atualizadaEm: string | null } | null
  fontes: { fonte: string; estado: string }[]
  saldo: number
  conversa: { estado: "nova" | "minha" | "outra"; agente?: string | null; titulo?: string }
}

const temMidiaEm = (ctx: Pick<ContextoDoMarketingOs, "conta">) => !!ctx.conta && ctx.conta.estado !== "primeira_sincronizacao" && !!ctx.conta.sincronizadaAte
const temFonte = (ctx: Pick<ContextoDoMarketingOs, "fontes">, requer: keyof typeof FONTES_DE) => ctx.fontes.some((f) => FONTES_DE[requer].includes(f.fonte) && f.estado === "ativa")

/** O que falta para o agente rodar nesta empresa: a fonte de que depende (GA4, loja) ou a Meta Ads com dado. CRM não bloqueia. */
function faltaPara(a: AgenteDoCatalogo, ctx: Pick<ContextoDoMarketingOs, "conta" | "fontes">): "ga4" | "loja" | "midia" | null {
  if ((a.requer === "ga4" || a.requer === "loja") && !temFonte(ctx, a.requer)) return a.requer
  if (a.precisaDeMidia && !temMidiaEm(ctx)) return "midia"
  return null
}

/** O catálogo como a tela recebe: sem o papel (as instruções ficam no servidor). */
function paraTela(a: AgenteDoCatalogo, v: Vocabulario | null, ctx?: Pick<ContextoDoMarketingOs, "conta" | "fontes">) {
  const t = (s: string) => comVocabulario(s, v)
  const falta = ctx ? faltaPara(a, ctx) : null
  return {
    id: a.id,
    nome: a.nome,
    nomeCurto: a.nomeCurto,
    tipo: a.tipo,
    categoria: a.categoria,
    area: a.area,
    rotulo: a.rotulo,
    icone: a.icone,
    resolve: t(a.resolve),
    resumo: t(a.resumo),
    descricao: t(a.descricao),
    paraQuem: t(a.paraQuem),
    oQuePedir: a.oQuePedir.map(t),
    leSozinho: t(a.leSozinho),
    processo: t(a.processo),
    saida: a.saida.map(t),
    starters: a.starters.map(t),
    custo: a.custo,
    rotuloGerar: a.rotuloGerar,
    requer: a.requer,
    precisaDeMidia: a.precisaDeMidia,
    ...(ctx
      ? {
          disponivel: !falta,
          precisa: falta,
          // Sem CRM conectado, o Gestor de CRM entrega o modelo sem número (PD-085).
          semNumero: a.requer === "crm" && !temFonte(ctx, "crm"),
        }
      : {}),
  }
}

// ─── Mensagens ───────────────────────────────────────────────────────────────────────────────────────────────────

type Parte = { type?: string; text?: string; data?: unknown; url?: string }
type MensagemDoPedido = z.infer<typeof Mensagem>

const partesDe = (m: MensagemDoPedido) => (m.parts ?? []) as Parte[]
const textoDe = (m: MensagemDoPedido) =>
  partesDe(m)
    .map((p) => (p.type === "text" ? (p.text ?? "") : ""))
    .join(" ")
    .trim()

/** As entregas que a conversa já tem, na ordem. */
const entregasDe = (ms: MensagemDoPedido[]) =>
  ms.flatMap((m) => (m.role === "assistant" ? partesDe(m).filter((p) => p.type === "data-deliverable").map((p) => (p.data as PartesDoAgente["deliverable"]).entrega) : [])).filter((e): e is Entrega => !!e?.titulo)

function respostaEmTexto(a: Answer): string {
  return [a.note, a.evidence?.dado && `Dado: ${a.evidence.dado}`, a.evidence?.interpretacao && `Interpretação: ${a.evidence.interpretacao}`, a.evidence?.hipotese && `Hipótese: ${a.evidence.hipotese}`, a.evidence?.recomendacao && `Recomendação: ${a.evidence.recomendacao}`]
    .filter(Boolean)
    .join("\n")
}

/**
 * O histórico em texto para o modelo (as imagens antigas viram uma nota; o raciocínio de outra chamada não vai). A última
 * entrega vai inteira, para a pergunta sobre ela ser respondida pelo que está nela; as anteriores, só título e resumo.
 */
function historico(ms: MensagemDoPedido[], ultimaEntrega: Entrega | undefined): { role: "user" | "assistant"; content: string }[] {
  const turnos: { role: "user" | "assistant"; content: string }[] = []
  const janela = ms.slice(-40)
  // Conversa longa: a última entrega vai mesmo que tenha ficado antes da janela (a pergunta pode ser sobre ela).
  if (ultimaEntrega && !entregasDe(janela).includes(ultimaEntrega)) turnos.push({ role: "assistant", content: entregaEmTexto(ultimaEntrega, true) })
  for (const m of janela) {
    let conteudo = ""
    if (m.role === "user") {
      const imagens = anexosDe(m.parts).length
      const meta = (m.metadata ?? {}) as MetadadosDoAgente
      conteudo = [meta.gerar ? `[Tocou no botão para gerar${meta.ajuste ? `, com o ajuste "${meta.ajuste}"` : ""}.]` : "", textoDe(m), imagens ? `[Anexou ${imagens === 1 ? "uma imagem" : `${imagens} imagens`}.]` : ""].filter(Boolean).join(" ")
    } else if (m.role === "assistant") {
      conteudo = partesDe(m)
        .map((p) => {
          if (p.type === "text") return p.text ?? ""
          if (p.type === "data-deliverable") {
            const e = (p.data as PartesDoAgente["deliverable"])?.entrega
            return e?.titulo ? entregaEmTexto(e, e === ultimaEntrega) : ""
          }
          if (p.type === "data-answer") return respostaEmTexto(p.data as Answer)
          if (p.type === "data-gerar") return `[Mostrou o botão para gerar: ${(p.data as PartesDoAgente["gerar"]).resumo}]`
          if (p.type === "data-proposta") {
            const x = p.data as PropostaNaTela
            const estado = x.estado === "registrada" ? "a pessoa confirmou" : x.estado === "recusada" ? "a pessoa recusou" : "sem resposta"
            return `[Propôs mover R$ ${x.valorPorDia} por dia de ${x.de?.nome} para ${x.para?.nome}: ${estado}.]`
          }
          if (p.type === "data-notice") return `[Aviso: ${(p.data as PartesDoAgente["notice"]).texto}]`
          return ""
        })
        .filter(Boolean)
        .join("\n")
    }
    if (!conteudo.trim()) continue
    const anterior = turnos[turnos.length - 1]
    // Duas mensagens seguidas do mesmo lado viram uma (alguns modelos exigem a alternância).
    if (anterior?.role === m.role) anterior.content += `\n\n${conteudo}`
    else turnos.push({ role: m.role as "user" | "assistant", content: conteudo })
  }
  // A conversa vai ao modelo começando pela pessoa (alguns modelos recusam começar pelo assistente).
  if (turnos[0]?.role === "assistant") turnos.unshift({ role: "user", content: "[Retomando a conversa.]" })
  return turnos
}

function paraResposta(r: RespostaDoCopiloto, fontes: string): Answer {
  return {
    ...(r.nota ? { note: r.nota } : {}),
    evidence: { dado: r.dado, ...(r.interpretacao ? { interpretacao: r.interpretacao } : {}), ...(r.hipotese ? { hipotese: r.hipotese } : {}), ...(r.recomendacao ? { recomendacao: r.recomendacao } : {}) },
    ...(r.kpis?.length ? { kpis: r.kpis.map((k) => ({ label: k.rotulo, value: k.valor, ...(k.variacao ? { delta: k.variacao } : {}) })) } : {}),
    ...(r.tabela?.linhas.length ? { table: { columns: r.tabela.colunas, rows: r.tabela.linhas } } : {}),
    sources: fontes,
    ...(r.semDado ? { semDado: true as const } : {}),
  }
}

const brl = (n: number) => `R$ ${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`
const creditosEm = (n: number) => `${n} ${n === 1 ? "crédito" : "créditos"}`
const curto = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)
const primeiraMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Título provisório da conversa: a primeira mensagem resumida (o modelo dá o definitivo). */
function tituloProvisorio(texto: string, a: AgenteDoCatalogo): string {
  const t = texto.replace(/\s+/g, " ").trim().replace(/[?!.]+$/, "")
  return t ? curto(primeiraMaiuscula(t), 60) : `Conversa com o ${a.nome.charAt(0).toLowerCase()}${a.nome.slice(1)}`
}

/** O título da conversa, de 4 a 6 palavras, gerado uma vez a partir do primeiro pedido (não gasta crédito; entra na medição). */
async function gerarTitulo(ia: IaPronta, a: AgenteDoCatalogo, pedido: string): Promise<{ titulo: string | null; uso: Uso }> {
  const r = await escrever(
    ia,
    "dar_titulo",
    "Dá o título da conversa.",
    z.object({ titulo: z.string().describe("De 4 a 6 palavras, sem ponto final.") }),
    ["Você dá títulos curtos a conversas de marketing na barra lateral da The Growth.", "De 4 a 6 palavras, sem ponto final, sem aspas, sem o nome do agente; diga o assunto, não a tarefa genérica.", VOZ].join("\n"),
    `Agente: ${a.nome}.\nPrimeira mensagem da pessoa: ${curto(pedido, 600)}`,
  )
  const t = r.saida?.titulo.replace(/["“”.]+/g, "").replace(/\s+/g, " ").trim()
  return { titulo: t ? curto(primeiraMaiuscula(t), 80) : null, uso: r.uso }
}

/** O corpo em JSON; inválido vira nulo (e o zod recusa). */
function lerJson(corpo: string): unknown {
  try {
    return JSON.parse(corpo || "null")
  } catch {
    return null
  }
}

/** Escreve um texto inteiro como uma parte de texto do stream. */
function escreverTexto(writer: Escritor, texto: string) {
  const id = `t-${crypto.randomUUID()}`
  writer.write({ type: "text-start", id })
  writer.write({ type: "text-delta", id, delta: texto })
  writer.write({ type: "text-end", id })
}

/** Onde a pessoa confere o que o agente leu. */
function fontesParaConferir(usadas: Set<string>): { url: string; title: string }[] {
  const out: { url: string; title: string }[] = []
  if (usadas.has("consultar_midia") || usadas.has("detalhar_midia") || usadas.has("anuncios")) out.push({ url: "/performance", title: "Conferir em Desempenho" })
  if (usadas.has("buscar_metas")) out.push({ url: "/goals", title: "Conferir em Metas" })
  if (usadas.has("buscar_achados")) out.push({ url: "/intelligence", title: "Conferir em Achados" })
  if (usadas.has("contexto_da_empresa")) out.push({ url: "/settings?secao=context", title: "Contexto da empresa" })
  return out
}

/** A linha de fontes da entrega e da resposta, pelo que a API viu ler (não pelo que o modelo disse). */
function linhaDeFontes(usadas: Set<string>, conta: string | null, lidos: Set<string>, comPrint: boolean): string {
  const midia = usadas.has("consultar_midia") || usadas.has("detalhar_midia") || usadas.has("anuncios")
  const extras = [usadas.has("buscar_metas") && "metas", usadas.has("buscar_achados") && "achados", usadas.has("contexto_da_empresa") && "contexto da empresa", comPrint && "print anexado"].filter(Boolean) as string[]
  const base = midia ? ["Meta Ads", conta, [...lidos][0]].filter(Boolean).join(" · ") : ""
  const resto = extras.length > 1 ? `${extras.slice(0, -1).join(", ")} e ${extras[extras.length - 1]}` : (extras[0] ?? "")
  if (base && resto) return `${base}, com ${resto}`
  return base || primeiraMaiuscula(resto || "Contexto da conversa")
}

// ─── Rotas ───────────────────────────────────────────────────────────────────────────────────────────────────────

export function rotasDosAgentes(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const job = ambiente.fontes ? bancoDoJob(ambiente, ambiente.fontes.chaveSecreta) : null

  const erro = (c: Context, e: Parameters<typeof erroDoBanco>[0]) => {
    const x = erroDoBanco(e)
    return c.json({ erro: x.erro }, x.status)
  }

  app.get("/api/agentes", autenticado, async (c) => {
    const q = c.req.query("empresa")
    if (!q) return c.json({ agentes: AGENTES.map((a) => paraTela(a, null)), custoResposta: 1 })
    const empresa = Id.safeParse(q)
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("contexto_do_marketing_os", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    const ctx = data as ContextoDoMarketingOs
    return c.json({
      agentes: AGENTES.map((a) => paraTela(a, ctx.empresa.vocabulario, ctx)),
      custoResposta: 1,
      saldo: ctx.saldo,
      midia: temMidiaEm(ctx) ? { conta: ctx.conta?.nome ?? null, atualizadaEm: ctx.conta?.atualizadaEm ?? null } : null,
    })
  })

  app.post("/api/empresas/:empresa/agentes/:agente/conversar", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const a = agenteDoCatalogo(c.req.param("agente"))
    if (!empresa.success || !a) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = await c.req.text()
    // A entrega vai inteira nas mensagens: o limite é o da Vercel (4,5 MB), com folga.
    if (corpo.length > 3_000_000) return c.json({ erro: "dados_invalidos" }, 413)
    const pedido = PedidoDeConversa.safeParse(lerJson(corpo))
    if (!pedido.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { id: conversa, messages, contexto } = pedido.data
    const ultima = messages[messages.length - 1]
    const meta = (ultima.metadata ?? {}) as MetadadosDoAgente
    const gerar = pedido.data.gerar ?? meta.gerar === true
    const ajuste = (pedido.data.ajuste ?? (typeof meta.ajuste === "string" ? meta.ajuste : undefined))?.trim().slice(0, 400) || undefined
    const texto = textoDe(ultima)
    const comImagem = anexosDe(ultima.parts).length > 0
    if (ultima.role !== "user" || (!texto && !comImagem && !gerar) || texto.length > 4000) return c.json({ erro: "dados_invalidos" }, 400)

    const db = banco(c)
    const { data, error } = await db.rpc("contexto_do_marketing_os", { p_empresa: empresa.data, p_conversa: conversa })
    if (error) return erro(c, error)
    const ctx = data as ContextoDoMarketingOs
    if (ctx.conversa.estado === "outra" || (ctx.conversa.estado === "minha" && ctx.conversa.agente !== a.id)) return c.json({ erro: "nao_encontrado" }, 404)
    const nova = ctx.conversa.estado === "nova"
    const v = ctx.empresa.vocabulario
    const temMidia = temMidiaEm(ctx)
    const contextoGravado = { agente: a.id, ...(contexto?.campanha ? { campanha: contexto.campanha } : {}), ...(contexto?.achado ? { achado: contexto.achado } : {}), ...(contexto?.material ? { material: contexto.material } : {}) }
    const primeiroPedido = textoDe(messages.find((m) => m.role === "user") ?? ultima)
    const at = new Date().toISOString()

    const gravar = async (todas: MensagemDoAgente[], titulo: string) => {
      const { error: e } = await db.rpc("gravar_conversa", { p_conversa: conversa, p_empresa: empresa.data, p_titulo: titulo, p_contexto: contextoGravado, p_periodo: "", p_mensagens: todas, p_agente: a.id })
      if (e) console.error("agentes: conversa", e.message)
    }

    /** Resposta sem o modelo (fonte que falta, Meta Ads sem dado, saldo): diz o fato e o caminho, e não cobra. */
    const semModelo = (frase: string, aviso: PartesDoAgente["notice"]) => {
      const ui = createUIMessageStream<MensagemDoAgente>({
        originalMessages: messages as unknown as MensagemDoAgente[],
        execute: ({ writer }) => {
          writer.write({ type: "start", messageMetadata: { at } })
          escreverTexto(writer, frase)
          writer.write({ type: "data-notice", data: aviso })
          writer.write({ type: "finish", finishReason: "stop" })
        },
        onFinish: ({ messages: todas }) => {
          waitUntil(gravar(todas, ctx.conversa.titulo ?? tituloProvisorio(primeiroPedido, a)))
        },
      })
      return createUIMessageStreamResponse({ stream: ui })
    }

    // Sem a fonte de que o agente depende (PD-085 · PD-095): o fato e o caminho para Integrações, sem modelo e sem cobrar.
    const falta = faltaPara(a, ctx)
    if (falta === "ga4" || falta === "loja") {
      const onde = ONDE_CONECTAR[falta]
      const frase =
        falta === "ga4"
          ? `Este agente lê o funil do site no GA4, e ${ctx.empresa.nome} ainda não tem o GA4 conectado. Sem ele não há número para analisar, e esta resposta não consome crédito.`
          : `Este agente lê a loja (pedidos, receita e produtos), e ${ctx.empresa.nome} não tem loja conectada. Sem ela não há número para analisar, e esta resposta não consome crédito.`
      return semModelo(frase, { texto: falta === "ga4" ? "Precisa do GA4 conectado." : "Precisa de loja conectada.", to: onde.to, rotulo: "Abrir Integrações", icone: "fonte" })
    }
    if (falta === "midia") {
      const sincronizando = ctx.conta?.estado === "primeira_sincronizacao"
      return semModelo(
        sincronizando
          ? "A Meta Ads ainda está na primeira sincronização. Assim que o histórico chegar, eu leio as campanhas; até lá esta resposta não consome crédito."
          : `Este agente lê as campanhas da Meta Ads, e ${ctx.empresa.nome} ainda não tem a Meta Ads conectada. Sem ela não há número para analisar, e esta resposta não consome crédito.`,
        { texto: sincronizando ? "A Meta Ads está importando o histórico." : "Precisa da Meta Ads conectada.", to: "/integrations", rotulo: "Abrir Integrações", icone: "fonte" },
      )
    }

    const entregas = entregasDe(messages)
    const ultimaEntrega = entregas[entregas.length - 1]
    // Sem saldo para a entrega (PD-057): não executa. A nota de saldo da tela leva a Comprar créditos.
    if (gerar && ctx.saldo < a.custo) {
      return semModelo(`Esta entrega custa ${creditosEm(a.custo)} e restam ${ctx.saldo}. Não executei nada.`, { texto: "Saldo insuficiente.", to: "/settings?secao=creditos", rotulo: "Comprar créditos", icone: "saldo" })
    }

    const ia = await iaDaEmpresa(ambiente, job, empresa.data)
    if (!ia) return c.json({ erro: "ia_sem_configuracao" }, 503)

    const momento: Momento = gerar ? { tipo: "entrega", ...(ajuste ? { ajuste } : {}), novaVersao: !!ultimaEntrega } : ultimaEntrega ? { tipo: "depois", entrega: ultimaEntrega.titulo, comSaldo: ctx.saldo >= 1 } : { tipo: "antes" }
    const { agente, lidos } = criarAgente(ia, db, {
      agente: a,
      empresa: { id: empresa.data, nome: ctx.empresa.nome, segmento: ctx.empresa.segmento, vocabulario: v },
      conta: ctx.conta,
      temMidia,
      momento,
    })

    // A mensagem nova leva o contexto fixado na abertura (campanha, achado, material) e o gesto (gerar, ajuste).
    const fixado = [
      contexto?.campanha && `campanha ${contexto.campanha.nome ? `"${contexto.campanha.nome}" ` : ""}(id ${contexto.campanha.id})`,
      contexto?.achado && `achado ${contexto.achado.titulo ? `"${contexto.achado.titulo}" ` : ""}(id ${contexto.achado.id})`,
      contexto?.material && `material de Processos ${contexto.material.titulo ? `"${contexto.material.titulo}"` : `"${contexto.material.id.replaceAll("-", " ")}"`} (siga o método dele)`,
    ].filter(Boolean)
    const linhas = [
      fixado.length ? `Contexto fixado na abertura: ${fixado.join("; ")}.` : "",
      gerar ? (ajuste ? `A pessoa tocou no botão para gerar de novo, com o ajuste: "${ajuste}".` : "A pessoa tocou no botão para gerar a entrega.") : "",
      texto ? `Mensagem: ${texto}` : comImagem ? "Mensagem: (só a imagem anexada)" : "",
    ].filter(Boolean)
    const conteudo = await comAnexos(db, linhas.join("\n"), ultima.parts)

    const uso = usoVazio()
    const titulo = nova && primeiroPedido ? gerarTitulo(ia, a, primeiroPedido).catch((e) => (console.error("agentes: título", e), { titulo: null, uso: usoVazio() })) : null
    const parar = momento.tipo === "entrega" ? new Set(["entregar"]) : FERRAMENTAS_DE_CONTROLE
    const stream = await agente.stream([...historico(messages.slice(0, -1), ultimaEntrega), { role: "user" as const, content: conteudo }] as never, {
      maxSteps: momento.tipo === "entrega" ? 10 : 6,
      providerOptions: OPCOES,
      modelSettings: { maxOutputTokens: momento.tipo === "entrega" ? 24000 : 8000 },
      abortSignal: c.req.raw.signal,
      onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
      // Feita a chamada que encerra a vez (a entrega, o botão, a resposta, as opções), para: sem uma chamada a mais ao modelo.
      stopWhen: (({ steps }: { steps: { toolCalls?: { toolName?: string; payload?: { toolName?: string } }[] }[] }) =>
        steps.some((s) => (s.toolCalls ?? []).some((t) => parar.has(t.toolName ?? t.payload?.toolName ?? "")))) as never,
    })

    let creditos = 0
    let tituloFinal = ctx.conversa.titulo ?? tituloProvisorio(primeiroPedido, a)
    const ui = createUIMessageStream<MensagemDoAgente>({
      originalMessages: messages as unknown as MensagemDoAgente[],
      execute: async ({ writer }) => {
        writer.write({ type: "start", messageMetadata: { at } })
        const controle = new Set<string>()
        const usadas = new Set<string>()
        // Algo da vez do agente chegou à tela (texto, botão, opções, resposta, proposta, entrega)?
        let naTela = false
        let entregou = false
        let falhou = false
        let proposta: PropostaNaTela | null = null
        let propostaNaTela = false
        const fontes = () => linhaDeFontes(usadas, ctx.conta?.nome ?? null, lidos, comImagem)

        /** Achado onde a proposta confirmada fica: o de origem, ou o de orçamento aberto (PD-085). */
        const destinoDaProposta = async (): Promise<DestinoDaProposta> => {
          const { data: lista } = await db.rpc("achados_da_empresa", { p_empresa: empresa.data })
          const abertos = ((lista ?? []) as { id: string; titulo: string; regra: string; estado: string }[]).filter((x) => x.estado !== "resolvido")
          const alvo = abertos.find((x) => x.id === contexto?.achado?.id) ?? abertos.find((x) => x.regra.startsWith("B"))
          return alvo ? { tipo: "achado", id: alvo.id, titulo: alvo.titulo } : { tipo: "conversa" }
        }

        try {
          for await (const parte of toAISdkStream(stream, { from: "agent", version: "v7", sendStart: false, sendFinish: false, sendReasoning: false })) {
            const p = parte as { type: string; toolCallId?: string; toolName?: string; input?: unknown; output?: unknown; delta?: string; title?: string }
            if (p.type.startsWith("reasoning")) continue
            if (p.type.startsWith("text-")) {
              // Na entrega, o texto é da API ("Pronto: …"); na conversa, o texto do agente é a resposta.
              if (momento.tipo === "entrega") continue
              if (p.type === "text-delta" && p.delta?.trim()) naTela = true
              writer.write(parte as never)
              continue
            }
            if (p.type === "error") {
              falhou = true
              continue
            }
            if (p.toolCallId && ((p.toolName && FERRAMENTAS_DE_CONTROLE.has(p.toolName)) || controle.has(p.toolCallId))) {
              controle.add(p.toolCallId)
              if (p.type === "tool-input-available") {
                if (p.toolName === "entregar") {
                  const entrega = normalizarEntrega(p.input, fontes(), ajuste)
                  if (!entrega) continue
                  // A entrega leva o próprio preço: cobrada quando chega (parar depois dela mantém a entrega e cobra).
                  const { error: e } = await db.rpc("cobrar_entrega", { p_empresa: empresa.data, p_creditos: a.custo, p_titulo: `${a.nome}: ${entrega.titulo}` })
                  if (e) console.error("agentes: cobrar entrega", e.message)
                  else creditos += a.custo
                  escreverTexto(writer, `${ultimaEntrega ? (ajuste ? "Refeito com o ajuste" : "Nova versão") : "Pronto"}: **${entrega.titulo}**.`)
                  writer.write({ type: "data-deliverable", data: { agente: a.id, custo: a.custo, entrega } })
                  naTela = entregou = true
                  if (proposta && !propostaNaTela) {
                    writer.write({ type: "data-proposta", data: proposta })
                    propostaNaTela = true
                  }
                  for (const f of fontesParaConferir(usadas)) writer.write({ type: "source-url", sourceId: `s-${crypto.randomUUID()}`, url: f.url, title: f.title })
                  const s = sugestoesDaEntrega(p.input)
                  const itens: SugestaoDoAgente[] = [
                    ...(s.ajuste ? [{ text: s.ajuste, acao: "gerar" as const, ajuste: s.ajuste }] : []),
                    ...s.perguntas.map((q) => ({ text: q, acao: "perguntar" as const })),
                  ]
                  if (itens.length) writer.write({ type: "data-suggestions", data: { items: itens } })
                } else if (p.toolName === "pronto_para_entregar") {
                  const x = (p.input ?? {}) as { resumo?: unknown; ajuste?: unknown }
                  const ajusteDoBotao = typeof x.ajuste === "string" && x.ajuste.trim() ? curto(x.ajuste.trim(), 200) : undefined
                  const resumo = typeof x.resumo === "string" && x.resumo.trim() ? curto(x.resumo.trim(), 200) : a.processo
                  writer.write({
                    type: "data-gerar",
                    data: { rotulo: ultimaEntrega ? (ajusteDoBotao ? "Gerar de novo com o ajuste" : "Gerar de novo") : a.rotuloGerar, custo: a.custo, resumo, ...(ajusteDoBotao ? { ajuste: ajusteDoBotao } : {}) },
                  })
                  naTela = true
                } else if (p.toolName === "oferecer_opcoes") {
                  const opcoes = ((p.input as { opcoes?: unknown })?.opcoes ?? []) as unknown[]
                  const itens = opcoes.filter((o): o is string => typeof o === "string" && !!o.trim()).slice(0, 5).map((o) => ({ text: curto(o.trim(), 80), acao: "pedir" as const }))
                  if (itens.length) {
                    writer.write({ type: "data-suggestions", data: { items: itens } })
                    naTela = true
                  }
                } else if (p.toolName === "responder") {
                  const r = Resposta.safeParse(p.input)
                  if (!r.success) continue
                  // Só a resposta com dado gasta (PD-063): 1 crédito, quando chega.
                  if (!r.data.semDado) {
                    const { error: e } = await db.rpc("cobrar", { p_empresa: empresa.data, p_funcionalidade: "marketing-os", p_quantidade: 1, p_titulo: `${a.nome}: “${curto(texto || "pergunta", 160)}”` })
                    if (e) console.error("agentes: cobrar resposta", e.message)
                    else creditos += 1
                  }
                  writer.write({ type: "data-answer", data: paraResposta(r.data, fontes()) })
                  naTela = true
                  const sugestoes = r.data.sugestoes.filter((q) => q.trim().toLowerCase() !== texto.toLowerCase()).slice(0, 3)
                  if (sugestoes.length) writer.write({ type: "data-suggestions", data: { items: sugestoes.map((q) => ({ text: q, acao: "perguntar" as const })) } })
                }
                continue
              }
              if (p.type === "tool-output-available" && p.output && typeof p.output === "object" && "proposta" in p.output) {
                const x = (p.output as { proposta: PropostaDeVerba }).proposta
                proposta = { ...x, id: p.toolCallId, de: { id: x.de.id, nome: x.de.nome }, para: { id: x.para.id, nome: x.para.nome }, destino: await destinoDaProposta(), estado: "pendente" }
                // Na conversa a proposta aparece já; na entrega, logo depois do documento.
                if (momento.tipo !== "entrega" || entregou) {
                  writer.write({ type: "data-proposta", data: proposta })
                  naTela = propostaNaTela = true
                }
              }
              continue
            }
            if (p.toolName) usadas.add(p.toolName)
            // A tela mostra o resumo do que a ferramenta leu; o modelo recebeu o dado inteiro.
            if (p.type === "tool-output-available" && p.output && typeof p.output === "object" && "resumo" in p.output) {
              writer.write({ ...(parte as object), output: (p.output as { resumo: unknown }).resumo } as never)
              continue
            }
            if ((p.type === "tool-input-start" || p.type === "tool-input-available") && p.toolName && !p.title) {
              writer.write({ ...(parte as object), title: TITULOS[p.toolName] ?? p.toolName } as never)
              continue
            }
            writer.write(parte as never)
          }
        } catch (e) {
          if (!c.req.raw.signal.aborted) console.error("agentes: conversar", e)
          falhou = true
        }
        if (c.req.raw.signal.aborted) return

        if (momento.tipo === "entrega" && !entregou) {
          escreverTexto(writer, "Não consegui montar a entrega agora. Nada foi cobrado: tente de novo em instantes.")
        } else if (!naTela) {
          escreverTexto(writer, falhou ? "Não consegui responder agora. Tente de novo em instantes." : "Não entendi o pedido. Pode dizer de outro jeito?")
        }
        if (titulo) {
          // O título vem junto com a primeira resposta; se o modelo demorar, a conversa fica com o provisório.
          const t = await Promise.race([titulo, new Promise<null>((r) => setTimeout(() => r(null), 4000))])
          if (t?.titulo) {
            tituloFinal = t.titulo
            writer.write({ type: "data-titulo", data: { titulo: t.titulo }, transient: true })
          }
        }
        writer.write({ type: "finish", finishReason: "stop", messageMetadata: { creditos } })
      },
      onFinish: ({ messages: todas }) => {
        waitUntil(
          (async () => {
            await gravar(todas, tituloFinal)
            if (titulo) {
              const t = await titulo
              Object.assign(uso, { chamadas: uso.chamadas + t.uso.chamadas, entrada: uso.entrada + t.uso.entrada, saida: uso.saida + t.uso.saida, cacheLeitura: uso.cacheLeitura + t.uso.cacheLeitura, cacheEscrita: uso.cacheEscrita + t.uso.cacheEscrita, custoUsd: uso.custoUsd + t.uso.custoUsd })
            }
            await registrarUso(job, { empresa: empresa.data, pessoa: ctx.pessoa?.id ?? null, funcionalidade: "marketing-os", modelo: ia.modelo, uso, creditos })
          })(),
        )
      },
    })
    return createUIMessageStreamResponse({ stream: ui })
  })

  app.get("/api/empresas/:empresa/agentes/conversas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const busca = c.req.query("busca")?.slice(0, 80) || null
    const { data, error } = await banco(c).rpc("conversas_com_agentes", { p_empresa: empresa.data, p_busca: busca, p_limite: 200 })
    if (error) return erro(c, error)
    type Linha = { id: string; agente: string; titulo: string; fixada: boolean; salva: boolean; criadaEm: string; atualizadaEm: string }
    return c.json({ conversas: ((data ?? []) as Linha[]).map((x) => ({ id: x.id, titulo: x.titulo, agente: x.agente, atualizada: x.atualizadaEm, criada: x.criadaEm, fixada: x.fixada, salva: x.salva })) })
  })

  app.put("/api/empresas/:empresa/agentes/conversas/:conversa", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const conversa = IdDaConversa.safeParse(c.req.param("conversa"))
    if (!empresa.success || !conversa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = await c.req.text()
    if (corpo.length > 3_000_000) return c.json({ erro: "dados_invalidos" }, 413)
    const g = Gravacao.safeParse(lerJson(corpo))
    if (!g.success || !agenteDoCatalogo(g.data.agente)) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    // A tela não troca o contexto nem o título por aqui: a gravação mantém os da conversa.
    const { data: atual, error: e1 } = await db.rpc("conversa", { p_conversa: conversa.data })
    if (e1) return erro(c, e1)
    const x = atual as { titulo?: string; contexto?: unknown } | null
    // Quem cria a conversa é a resposta do agente (com título e contexto). A tela que grava antes dela chega aqui sem a
    // conversa no banco: recebe nao_encontrado e tenta de novo, em vez de criar uma "Conversa" sem título nem achado.
    if (!x) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await db.rpc("gravar_conversa", {
      p_conversa: conversa.data,
      p_empresa: empresa.data,
      p_titulo: x.titulo ?? "Conversa",
      p_contexto: x.contexto ?? { agente: g.data.agente },
      p_periodo: "",
      p_mensagens: g.data.mensagens,
      p_agente: g.data.agente,
      p_salva: g.data.salva ?? null,
    })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  app.post("/api/empresas/:empresa/agentes/propostas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const p = Confirmacao.safeParse(await c.req.json().catch(() => null))
    const a = p.success ? agenteDoCatalogo(p.data.agente) : undefined
    if (!p.success || !a) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { proposta } = p.data
    const texto = curto(`Proposta do ${a.nome} confirmada: mover ${brl(proposta.valorPorDia)} por dia de ${proposta.de.nome} para ${proposta.para.nome}.${proposta.motivo ? ` ${proposta.motivo.trim()}` : ""}`, 300)
    if (p.data.achado) {
      const { data: lista, error } = await db.rpc("achados_da_empresa", { p_empresa: empresa.data })
      if (error) return erro(c, error)
      const achado = ((lista ?? []) as { id: string; titulo: string; regra: string; estado: string }[]).find((x) => x.id === p.data.achado && x.estado !== "resolvido")
      if (achado) {
        // Mover verba entre campanhas não muda o total do mês: no achado de orçamento a proposta entra só no histórico
        // e ele segue aberto (PD-062); nos outros, é decisão, em acompanhamento (PD-031).
        const { data: v } = await db.rpc("contexto_do_marketing_os", { p_empresa: empresa.data })
        const custo = nomes(((v as ContextoDoMarketingOs | null)?.empresa.vocabulario ?? "venda") as Vocabulario).Custo
        const { error: e } = achado.regra.startsWith("B")
          ? await db.rpc("anotar_achado", { p_achado: achado.id, p_texto: texto })
          : await db.rpc("triar_achado", { p_achado: achado.id, p_acao: "decidir", p_texto: texto, p_criterio: `Em 7 dias, o ${custo} das duas campanhas` })
        if (e) return erro(c, e)
        return c.json({ destino: "achado", achado: { id: achado.id, titulo: achado.titulo }, decidido: !achado.regra.startsWith("B") })
      }
    }
    // Sem achado aberto, a decisão fica na conversa (a tela grava o cartão como registrado).
    return c.json({ destino: "conversa" })
  })

  // Aberta de um achado (contrato 06.1 · U6): a entrega volta para o histórico dele, como nota; o estado não muda.
  app.post("/api/empresas/:empresa/agentes/achados/:achado/entrega", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const achado = Id.safeParse(c.req.param("achado"))
    if (!empresa.success || !achado.success) return c.json({ erro: "nao_encontrado" }, 404)
    const b = EntregaNoAchado.safeParse(await c.req.json().catch(() => null))
    const a = b.success ? agenteDoCatalogo(b.data.agente) : undefined
    if (!b.success || !a) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { data: lista, error: e1 } = await db.rpc("achados_da_empresa", { p_empresa: empresa.data })
    if (e1) return erro(c, e1)
    if (!((lista ?? []) as { id: string }[]).some((x) => x.id === achado.data)) return c.json({ erro: "nao_encontrado" }, 404)
    const texto = curto(`Entrega do ${a.nome}: ${b.data.titulo.trim()}.${b.data.resumo.trim() ? ` ${b.data.resumo.trim()}` : ""}`, 400)
    const { error } = await db.rpc("anotar_achado", { p_achado: achado.data, p_texto: texto })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  app.patch("/api/conversas/:conversa", autenticado, async (c) => {
    const conversa = IdDaConversa.safeParse(c.req.param("conversa"))
    if (!conversa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const m = Mudanca.safeParse(await c.req.json().catch(() => null))
    if (!m.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    if (m.data.titulo !== undefined) {
      const { error } = await db.rpc("renomear_conversa", { p_conversa: conversa.data, p_titulo: m.data.titulo })
      if (error) return erro(c, error)
    }
    if (m.data.fixada !== undefined) {
      const { error } = await db.rpc("fixar_conversa", { p_conversa: conversa.data, p_fixada: m.data.fixada })
      if (error) return erro(c, error)
    }
    return c.json({ ok: true })
  })

  app.delete("/api/conversas/:conversa", autenticado, async (c) => {
    const conversa = IdDaConversa.safeParse(c.req.param("conversa"))
    if (!conversa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("excluir_conversa", { p_conversa: conversa.data })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })
}
