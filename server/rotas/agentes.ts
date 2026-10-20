import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import { toAISdkStream } from "@mastra/ai-sdk"
import { waitUntil } from "@vercel/functions"
import { createUIMessageStream, createUIMessageStreamResponse, readUIMessageStream, type InferUIMessageChunk, type UIMessage, type UIMessageStreamWriter } from "ai"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { AGENTES, agenteDoCatalogo, comVocabulario, FONTES_DE, ONDE_CONECTAR, type AgenteDoCatalogo } from "../ia/agentes/catalogo.js"
import { criarAgente, FERRAMENTAS_DE_CONTROLE } from "../ia/agentes/agente.js"
import { entregaEmTexto, normalizarEntrega, sugestoesDaEntrega, type Entrega } from "../ia/agentes/entrega.js"
import type { Momento } from "../ia/agentes/instrucoes.js"
import { anexosDe, comAnexos, REF_DO_ANEXO } from "../ia/anexos.js"
import { estadoDaIaDaEmpresa } from "../ia/configuracao.js"
import { dossieEmTexto, lerDossie } from "../ia/dossie.js"
import { lerResposta, type RespostaDoCopiloto } from "../ia/copiloto.js"
import { TITULOS, type PropostaDeVerba } from "../ia/ferramentas.js"
import { criarMercado } from "../mercado/consulta.js"
import { TITULOS_DO_MERCADO } from "../mercado/ferramentas.js"
import { escrever } from "../ia/leituras.js"
import {
  motivoDoOpenRouter,
  ONDE_RESOLVER_A_IA,
  OPCOES,
  registrarUso,
  somarUso,
  TEXTO_DO_OPENROUTER,
  usoVazio,
  type IaPronta,
  type MotivoDoOpenRouter,
  type PassoDoModelo,
  type Uso,
} from "../ia/modelo.js"
import { nomes, VOZ, type Vocabulario } from "../ia/textos.js"
import { lerWidget, type Widget } from "../../shared/widgets/esquema.js"
import { resumoDoWidget } from "../../shared/widgets/resumo.js"
import type { AppDaApi } from "../tipos.js"

// O Marketing OS de verdade (PD-085 · PD-090 · contratos 06 e 06.1), com a sessão da pessoa:
//
//   GET    /api/agentes[?empresa=]                                    o catálogo (sem as instruções) e, com a empresa, o que roda nela
//   POST   /api/empresas/:id/agentes/:agente/conversar                a conversa com o agente: stream de UIMessage do AI SDK
//                                                                     (corpo: id, message, gerar?, ajuste?, contexto {campanha, achado, material})
//   GET    /api/empresas/:id/agentes/conversas[?busca=]               a barra lateral de conversas (as fixadas primeiro)
//   POST   /api/empresas/:id/agentes/propostas                        a resposta à proposta de verba: decisão no achado, ou na conversa
//   POST   /api/empresas/:id/agentes/conversas/:conversa/entregas     anexa a entrega ao histórico do achado de onde a conversa veio
//   PATCH  /api/conversas/:conversa/mensagens/:mensagem               Útil ou Não útil numa resposta
//   PATCH  /api/conversas/:conversa                                   renomear ou fixar (só a dona)
//   DELETE /api/conversas/:conversa                                   excluir (só a dona)
//
// O histórico é o gravado no banco: a tela manda só a mensagem nova, e o turno (a mensagem e a resposta) é acrescentado à
// conversa antes de o stream terminar. O que a tela muda depois (Útil, a proposta, a entrega no achado) muda só aquela
// parte, no banco, com a conversa travada.
//
// Créditos (PD-061 · PD-063 · PD-085), sempre no servidor: pedir e a pergunta do agente não gastam; a entrega custa o do
// agente (catálogo do servidor), cobrada quando chega e só depois do gesto com o preço (`gerar`), e sem cobrança não sai;
// depois dela, só a resposta com dado custa 1. Agente sem a fonte de que depende (GA4, loja) responde sem o modelo e não
// cobra; sem a Meta Ads, o agente trabalha com o print e o que a pessoa contar. Cada mensagem grava o uso do modelo na
// medição como "marketing-os".

const Id = z.uuid()
const IdDaConversa = z.string().min(8).max(64).regex(/^[\w-]+$/)
const IdDaMensagem = z.string().min(1).max(80)
const Mensagem = z.object({ id: IdDaMensagem, role: z.enum(["user", "assistant", "system"]), parts: z.array(z.any()).max(20), metadata: z.any().optional() }).passthrough()
const ContextoFixado = z.object({
  campanha: z.object({ id: z.string().max(40), nome: z.string().max(200).optional() }).optional(),
  achado: z.object({ id: z.uuid(), titulo: z.string().max(200).optional() }).optional(),
  // Material de Processos ("Aplicar com o agente"): o agente segue o método do material.
  material: z.object({ id: z.string().max(80).regex(/^[\w-]+$/), titulo: z.string().max(200).optional() }).optional(),
})
const PedidoDeConversa = z.object({
  id: IdDaConversa,
  message: Mensagem,
  gerar: z.boolean().optional(),
  ajuste: z.string().max(400).optional(),
  contexto: ContextoFixado.optional(),
})
const PedidoDeEncaminhar = z.object({ texto: z.string().min(1).max(4000) })
const Avaliacao = z.object({ feedback: z.enum(["util", "nao-util"]).nullable() })
const RespostaAProposta = z.object({ conversa: IdDaConversa, mensagem: IdDaMensagem, proposta: z.string().min(1).max(80), aceita: z.boolean() })
const EntregaNoAchado = z.object({ mensagem: IdDaMensagem, parte: z.number().int().min(0).max(40) })
const Mudanca = z.object({ titulo: z.string().max(200).optional(), fixada: z.boolean().optional() }).refine((m) => m.titulo !== undefined || m.fixada !== undefined)

/** O banco guarda até 200 mensagens e 2 MB por conversa: perto disso, a API avisa antes de rodar o modelo e de cobrar. */
const LIMITE_DE_MENSAGENS = 198
const LIMITE_DE_BYTES = 1_700_000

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
  /** A resposta da pessoa fica gravada no próprio cartão, no banco (PD-058); a API sempre manda pendente. */
  estado: "pendente" | "registrada" | "recusada"
  anotada?: boolean
}

export type PartesDoAgente = {
  /** A entrega (Artifact na conversa), com o custo cobrado. `anexada`: foi para o histórico do achado de origem. */
  deliverable: { agente: string; custo: number; entrega: Entrega; anexada?: boolean }
  /** O botão que gasta (PD-061): "Gerar plano · 8 créditos" ou "Gerar de novo com o ajuste · 8 créditos". */
  gerar: { rotulo: string; custo: number; resumo: string; ajuste?: string }
  /** Aviso na conversa: fonte que falta, saldo, gravação que falhou. */
  notice: { texto: string; to?: string; rotulo?: string; icone?: "fonte" | "saldo" }
  /** Resposta com dado depois da entrega (1 crédito; com `semDado`, não gasta). */
  answer: Answer
  suggestions: { items: SugestaoDoAgente[] }
  proposta: PropostaNaTela
  /** O título gerado para a conversa nova (transiente: a barra lateral troca o provisório por ele). */
  titulo: { titulo: string }
  /** Gráfico ou cartões de criativo da biblioteca (PD-104 · PD-141), montados no servidor com o dado do banco. */
  widget: Widget
}
export type MetadadosDoAgente = { at?: string; creditos?: number; gerar?: boolean; ajuste?: string; feedback?: string }
type MensagemDoAgente = UIMessage<MetadadosDoAgente, PartesDoAgente>
type Escritor = UIMessageStreamWriter<MensagemDoAgente>
type Pedaco = InferUIMessageChunk<MensagemDoAgente>

// ─── Contexto do banco ───────────────────────────────────────────────────────────────────────────────────────────

type ContextoDoMarketingOs = {
  pessoa: { id: string; nome: string } | null
  espaco: string
  empresa: { nome: string; segmento: string | null; vocabulario: Vocabulario }
  conta: { nome: string | null; moeda: string | null; estado: string; sincronizadaAte: string | null; atualizadaEm: string | null } | null
  fontes: { fonte: string; estado: string }[]
  saldo: number
  conversa: { estado: "nova" | "minha" | "outra"; agente?: string | null; titulo?: string; mensagens?: unknown[]; quantas?: number; tamanho?: number }
}

const temMidiaEm = (ctx: Pick<ContextoDoMarketingOs, "conta">) => !!ctx.conta && ctx.conta.estado !== "primeira_sincronizacao" && !!ctx.conta.sincronizadaAte
const temFonte = (ctx: Pick<ContextoDoMarketingOs, "fontes">, requer: keyof typeof FONTES_DE) => ctx.fontes.some((f) => FONTES_DE[requer].includes(f.fonte) && f.estado === "ativa")
/** A Meta Ads da empresa: com dado, importando o histórico ou sem conexão. */
const estadoDaMidia = (ctx: Pick<ContextoDoMarketingOs, "conta">): "com_dado" | "sincronizando" | "sem_conexao" =>
  temMidiaEm(ctx) ? "com_dado" : ctx.conta?.estado === "primeira_sincronizacao" ? "sincronizando" : "sem_conexao"

/** A fonte sem a qual o agente não roda nesta empresa: GA4 ou loja. CRM e Meta Ads não bloqueiam. */
function faltaPara(a: AgenteDoCatalogo, ctx: Pick<ContextoDoMarketingOs, "fontes">): "ga4" | "loja" | null {
  if ((a.requer === "ga4" || a.requer === "loja") && !temFonte(ctx, a.requer)) return a.requer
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
    entrega: t(a.entrega),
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
          // Sem a Meta Ads com dado, o agente que lê campanhas trabalha com o print (PD-089): a tela avisa.
          semMidia: a.precisaDeMidia && !temMidiaEm(ctx),
          // Sem CRM conectado, o Gestor de CRM entrega o modelo sem número (PD-085).
          semNumero: a.requer === "crm" && !temFonte(ctx, "crm"),
          // Quem faz o trabalho parecido sem a fonte que falta (PD-142): só se ele roda nesta empresa.
          alternativa: falta && a.alternativa && !faltaPara(agenteDoCatalogo(a.alternativa) as AgenteDoCatalogo, ctx) ? a.alternativa : null,
        }
      : {}),
  }
}

// ─── Mensagens ───────────────────────────────────────────────────────────────────────────────────────────────────

type Parte = { type?: string; text?: string; data?: unknown; url?: string; mediaType?: string; filename?: string }
type MensagemGravada = { id: string; role: string; parts?: unknown[]; metadata?: unknown }

const partesDe = (m: MensagemGravada) => (Array.isArray(m.parts) ? m.parts : []) as Parte[]
const textoDe = (m: MensagemGravada) =>
  partesDe(m)
    .map((p) => (p.type === "text" ? (p.text ?? "") : ""))
    .join(" ")
    .trim()

/**
 * A mensagem nova da pessoa, como fica gravada: só texto e as imagens anexadas (`anexo:<id>`, até 4) e, nos metadados, a
 * hora e o gesto com preço. O resto que o navegador mandar não entra na conversa.
 */
function mensagemDaPessoa(m: z.infer<typeof Mensagem>): MensagemDoAgente | null {
  if (m.role !== "user") return null
  const partes: MensagemDoAgente["parts"] = []
  let imagens = 0
  for (const p of m.parts as Parte[]) {
    if (p?.type === "text" && typeof p.text === "string") partes.push({ type: "text", text: p.text })
    else if (p?.type === "file" && typeof p.url === "string" && REF_DO_ANEXO.test(p.url) && imagens < 4) {
      imagens += 1
      partes.push({
        type: "file",
        url: p.url,
        mediaType: typeof p.mediaType === "string" ? p.mediaType.slice(0, 40) : "image/png",
        ...(typeof p.filename === "string" ? { filename: p.filename.slice(0, 120) } : {}),
      })
    }
  }
  const meta = (m.metadata ?? {}) as MetadadosDoAgente
  const metadata: MetadadosDoAgente = {
    ...(typeof meta.at === "string" ? { at: meta.at.slice(0, 40) } : {}),
    ...(meta.gerar === true ? { gerar: true } : {}),
    ...(typeof meta.ajuste === "string" && meta.ajuste.trim() ? { ajuste: meta.ajuste.trim().slice(0, 400) } : {}),
  }
  return { id: m.id, role: "user", parts: partes, metadata }
}

/** As entregas que a conversa já tem, na ordem. */
const entregasDe = (ms: MensagemGravada[]) =>
  ms.flatMap((m) => (m.role === "assistant" ? partesDe(m).filter((p) => p.type === "data-deliverable").map((p) => (p.data as PartesDoAgente["deliverable"])?.entrega) : [])).filter((e): e is Entrega => !!e?.titulo)

function respostaEmTexto(a: Answer): string {
  return [a.note, a.evidence?.dado && `Dado: ${a.evidence.dado}`, a.evidence?.interpretacao && `Interpretação: ${a.evidence.interpretacao}`, a.evidence?.hipotese && `Hipótese: ${a.evidence.hipotese}`, a.evidence?.recomendacao && `Recomendação: ${a.evidence.recomendacao}`]
    .filter(Boolean)
    .join("\n")
}

/**
 * O histórico em texto para o modelo (as imagens viram uma nota: as mais recentes vão junto da mensagem nova; o raciocínio
 * de outra chamada não vai). A última entrega vai inteira, para a pergunta sobre ela ser respondida pelo que está nela; as
 * anteriores, só título e resumo.
 */
function historico(ms: MensagemGravada[], ultimaEntrega: Entrega | undefined): { role: "user" | "assistant"; content: string }[] {
  const turnos: { role: "user" | "assistant"; content: string }[] = []
  const janela = ms.slice(-40)
  // Conversa longa: a última entrega vai mesmo que tenha ficado antes da janela (a pergunta pode ser sobre ela).
  if (ultimaEntrega && !entregasDe(janela).includes(ultimaEntrega)) turnos.push({ role: "assistant", content: entregaEmTexto(ultimaEntrega, true) })
  for (const m of janela) {
    let conteudo = ""
    if (m.role === "user") {
      const imagens = anexosDe(partesDe(m)).length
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
          if (p.type === "data-widget") {
            const w = lerWidget(p.data)
            return w ? `[Mostrou: ${resumoDoWidget(w)}]` : ""
          }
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
const curto = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)
const primeiraMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Título provisório da conversa: a primeira mensagem resumida (o modelo dá o definitivo). A tela usa a mesma regra. */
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

/** Sem acento e em minúsculas, para comparar palavras. */
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const palavras = (s: string) => new Set(semAcento(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3))

/** Pergunta de número sobre a conta: vai ao copiloto (o Perguntar à IA responde com o dado e o gráfico). */
const PERGUNTA_DE_NUMERO = /^(quanto|quantos|quantas|como (foi|esta|estao|anda|andam)|qual (foi|e|o|a)|quais (foram|sao)|o que mudou|por que)\b/

/**
 * A escolha pelas palavras (quando o modelo não responde): o agente cujo nome, problema, entrega e exemplos mais se
 * parecem com o pedido; pergunta de número, ou pedido sem nenhum agente parecido, vai ao copiloto.
 */
export function porPalavras(texto: string, candidatos: readonly AgenteDoCatalogo[], v: Vocabulario | null): string {
  const t = semAcento(texto.trim())
  const doPedido = palavras(t)
  let melhor: { id: string; pontos: number } = { id: "copiloto", pontos: 0 }
  for (const a of candidatos) {
    const doAgente = palavras(comVocabulario([a.nome, a.nomeCurto, a.resolve, a.resumo, a.entrega, ...a.starters, ...a.saida].join(" "), v))
    let pontos = 0
    for (const w of doPedido) if (doAgente.has(w) || [...doAgente].some((x) => x.length > 5 && (x.startsWith(w) || w.startsWith(x)))) pontos += 1
    if (pontos > melhor.pontos) melhor = { id: a.id, pontos }
  }
  if (PERGUNTA_DE_NUMERO.test(t) && melhor.pontos < 3) return "copiloto"
  return melhor.pontos >= 2 ? melhor.id : "copiloto"
}

/** A escolha pela IA: um agente que roda nesta empresa, ou o copiloto. */
async function encaminhar(ia: IaPronta, texto: string, candidatos: readonly AgenteDoCatalogo[], v: Vocabulario): Promise<{ destino: string | null; uso: Uso } | null> {
  if (!candidatos.length) return null
  const ids = candidatos.map((a) => a.id) as [string, ...string[]]
  const Escolha = z.object({
    destino: z.enum([...ids, "copiloto"] as [string, ...string[]]).describe("O id do agente que resolve o pedido, ou copiloto."),
    motivo: z.string().describe("Em uma frase curta, por que esse destino."),
  })
  const lista = candidatos.map((a) => `- ${a.id}: ${a.nome}. ${comVocabulario(a.resolve, v)}. Entrega: ${comVocabulario(a.entrega, v)}.`).join("\n")
  const r = await escrever(
    ia,
    "encaminhar_pedido",
    "Escolhe quem resolve o pedido.",
    Escolha,
    [
      "Você é a porta de entrada dos agentes da The Growth: lê o pedido da pessoa e escolhe quem resolve.",
      "Pedido de trabalho (um plano, uma análise com recomendação, textos, peças, um relatório, uma apresentação, um briefing) vai ao agente cuja entrega resolve o pedido.",
      "Pergunta de número sobre a conta (quanto gastou, como foi a semana, qual campanha teve o menor custo) vai ao copiloto, que responde na hora com o dado.",
      "Na dúvida entre dois agentes, o que entrega exatamente o que a pessoa pediu. Pedido que nenhum agente resolve vai ao copiloto.",
      "",
      "Agentes que rodam nesta empresa:",
      lista,
    ].join("\n"),
    `Pedido: ${curto(texto, 1500)}`,
  )
  return { destino: r.saida?.destino ?? null, uso: r.uso }
}

/** O corpo em JSON; inválido vira nulo (e o zod recusa). */
function lerJson(corpo: string): unknown {
  try {
    return JSON.parse(corpo || "null")
  } catch {
    return null
  }
}

/**
 * O que vai para a tela, espelhado: a mensagem do agente montada como o navegador monta (`readUIMessageStream`), para o
 * turno ser gravado antes de o stream terminar. Assim a tela só fica pronta com a conversa gravada, e um aviso chega se a
 * gravação falhar. `soNaTela` escreve o que não fica gravado (o título transitório, o aviso de falha, o fim).
 */
function espelhar(writer: Escritor) {
  let controle: ReadableStreamDefaultController<Pedaco> | null = null
  const entrada = new ReadableStream<Pedaco>({
    start: (c) => {
      controle = c
    },
  })
  const leitura = readUIMessageStream<MensagemDoAgente>({ stream: entrada as never, onError: (e) => console.error("agentes: espelho", e) })
  const final = (async () => {
    let ultima: MensagemDoAgente | undefined
    for await (const m of leitura) ultima = m
    return ultima
  })()
  return {
    write(parte: Pedaco) {
      writer.write(parte)
      try {
        controle?.enqueue(parte)
      } catch {
        /* o espelho já fechou */
      }
    },
    soNaTela: (parte: Pedaco) => writer.write(parte),
    async fechar(): Promise<MensagemDoAgente | undefined> {
      try {
        controle?.close()
      } catch {
        /* já fechado */
      }
      return final
    },
  }
}
type Espelho = ReturnType<typeof espelhar>

/** Escreve um texto inteiro como uma parte de texto do stream. */
function escreverTexto(es: Espelho, texto: string) {
  const id = `t-${crypto.randomUUID()}`
  es.write({ type: "text-start", id })
  es.write({ type: "text-delta", id, delta: texto })
  es.write({ type: "text-end", id })
}

// "Ver", não "Comprar": o aviso vale para todos da empresa, e só quem gerencia o espaço pede créditos (PD-078).
const AVISO_DE_GRAVACAO: PartesDoAgente["notice"] = { texto: "Esta resposta não ficou guardada na conversa. Copie o que precisar antes de sair da página." }
/** A conta do OpenRouter recusou (chave, saldo, modelo): o motivo e o caminho para Integrações › Inteligência artificial. */
const avisoDaIa = (motivo: MotivoDoOpenRouter): PartesDoAgente["notice"] => ({
  texto: TEXTO_DO_OPENROUTER[motivo],
  to: ONDE_RESOLVER_A_IA,
  rotulo: "Abrir Integrações",
})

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
  const midia = usadas.has("consultar_midia") || usadas.has("detalhar_midia") || usadas.has("anuncios") || usadas.has("mostrar_widget")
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
  // Concorrentes, anúncios e SEO para os agentes que planejam e escrevem (PD-116).
  const mercado = criarMercado(ambiente)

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
      meta: estadoDaMidia(ctx),
      midia: temMidiaEm(ctx) ? { conta: ctx.conta?.nome ?? null, atualizadaEm: ctx.conta?.atualizadaEm ?? null } : null,
    })
  })

  // O pedido da primeira tela de Agentes (PD-141): a IA escolhe o agente que roda nesta empresa, ou o copiloto (o
  // Perguntar à IA) para pergunta de número. Sem o modelo responder, a escolha sai pelas palavras do pedido.
  app.post("/api/empresas/:empresa/agentes/encaminhar", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const pedido = PedidoDeEncaminhar.safeParse(lerJson(await c.req.text()))
    if (!pedido.success) return c.json({ erro: "dados_invalidos" }, 400)
    const texto = pedido.data.texto.trim()
    const db = banco(c)
    const { data, error } = await db.rpc("contexto_do_marketing_os", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    const ctx = data as ContextoDoMarketingOs
    const { ia, motivo } = await estadoDaIaDaEmpresa(ambiente, db, empresa.data)
    if (!ia) return c.json({ erro: motivo ?? "ia_sem_configuracao" }, motivo === "ia_limite_da_reserva" ? 429 : 503)
    const candidatos = AGENTES.filter((a) => !faltaPara(a, ctx))
    const escolha = await encaminhar(ia, texto, candidatos, ctx.empresa.vocabulario).catch((e) => {
      console.error("agentes: encaminhar", e instanceof Error ? e.message : e)
      return null
    })
    if (escolha) waitUntil(registrarUso(job, { empresa: empresa.data, pessoa: ctx.pessoa?.id ?? null, funcionalidade: "marketing-os", modelo: ia.modelo, uso: escolha.uso, origem: ia.origem, creditos: 0 }))
    const destino = escolha?.destino ?? porPalavras(texto, candidatos, ctx.empresa.vocabulario)
    return c.json(destino === "copiloto" ? { destino: "copiloto" } : { destino: "agente", agente: destino })
  })

  app.post("/api/empresas/:empresa/agentes/:agente/conversar", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const a = agenteDoCatalogo(c.req.param("agente"))
    if (!empresa.success || !a) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = await c.req.text()
    // Só a mensagem nova vem no corpo (as imagens são referências ao que já subiu).
    if (corpo.length > 200_000) return c.json({ erro: "dados_invalidos" }, 413)
    const pedido = PedidoDeConversa.safeParse(lerJson(corpo))
    if (!pedido.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { id: conversa, contexto } = pedido.data
    const ultima = mensagemDaPessoa(pedido.data.message)
    if (!ultima) return c.json({ erro: "dados_invalidos" }, 400)
    const meta = ultima.metadata ?? {}
    const gerar = pedido.data.gerar ?? meta.gerar === true
    const ajuste = (pedido.data.ajuste ?? meta.ajuste)?.trim().slice(0, 400) || undefined
    const texto = textoDe(ultima)
    const imagensDaMensagem = anexosDe(ultima.parts)
    if ((!texto && !imagensDaMensagem.length && !gerar) || texto.length > 4000) return c.json({ erro: "dados_invalidos" }, 400)

    const db = banco(c)
    const { data, error } = await db.rpc("contexto_do_marketing_os", { p_empresa: empresa.data, p_conversa: conversa })
    if (error) return erro(c, error)
    const ctx = data as ContextoDoMarketingOs
    if (ctx.conversa.estado === "outra" || (ctx.conversa.estado === "minha" && ctx.conversa.agente !== a.id)) return c.json({ erro: "nao_encontrado" }, 404)
    const nova = ctx.conversa.estado === "nova"
    // O histórico é o gravado, não o que o navegador manda. Tentar de novo (a mesma mensagem) troca o fim da conversa,
    // como a gravação do turno faz no banco.
    const gravadas = (nova ? [] : (ctx.conversa.mensagens ?? [])).filter((m): m is MensagemGravada => !!m && typeof m === "object" && typeof (m as MensagemGravada).id === "string")
    const corte = gravadas.findIndex((m) => m.id === ultima.id)
    const anteriores = corte >= 0 ? gravadas.slice(0, corte) : gravadas
    // Perto do limite do banco, avisa antes de rodar o modelo e de cobrar: a conversa continua numa nova.
    if (anteriores.length + 2 > LIMITE_DE_MENSAGENS || (ctx.conversa.tamanho ?? 0) > LIMITE_DE_BYTES) return c.json({ erro: "conversa_longa" }, 409)

    const v = ctx.empresa.vocabulario
    const temMidia = temMidiaEm(ctx)
    const contextoGravado = { agente: a.id, ...(contexto?.campanha ? { campanha: contexto.campanha } : {}), ...(contexto?.achado ? { achado: contexto.achado } : {}), ...(contexto?.material ? { material: contexto.material } : {}) }
    const primeiroPedido = textoDe(anteriores.find((m) => m.role === "user") ?? ultima)
    const provisorio = tituloProvisorio(primeiroPedido, a)
    const at = new Date().toISOString()

    /** Grava o turno (a mensagem da pessoa e a resposta) acrescentado à conversa. Falhou: a tela recebe o aviso. */
    const gravarTurno = async (resposta: MensagemDoAgente | undefined, titulo: string): Promise<boolean> => {
      const novas = [ultima, ...(resposta?.parts.length ? [resposta] : [])]
      const { error: e } = await db.rpc("gravar_turno", { p_conversa: conversa, p_empresa: empresa.data, p_agente: a.id, p_titulo: titulo, p_contexto: contextoGravado, p_mensagens: novas })
      if (e) console.error("agentes: turno", e.message)
      return !e
    }

    /** Resposta sem o modelo (fonte que falta, saldo): diz o fato e o caminho, e não cobra. */
    const semModelo = (frase: string, aviso: PartesDoAgente["notice"]) => {
      const ui = createUIMessageStream<MensagemDoAgente>({
        execute: async ({ writer }) => {
          const es = espelhar(writer)
          es.write({ type: "start", messageId: crypto.randomUUID(), messageMetadata: { at } })
          escreverTexto(es, frase)
          es.write({ type: "data-notice", data: aviso })
          const resposta = await es.fechar()
          if (!(await gravarTurno(resposta, ctx.conversa.titulo ?? provisorio))) es.soNaTela({ type: "data-notice", data: AVISO_DE_GRAVACAO })
          es.soNaTela({ type: "finish", finishReason: "stop" })
        },
      })
      return createUIMessageStreamResponse({ stream: ui })
    }

    // Sem a fonte de que o agente depende (PD-085 · PD-095): o fato e o caminho para Integrações, sem modelo e sem cobrar.
    const falta = faltaPara(a, ctx)
    if (falta) {
      const frase =
        falta === "ga4"
          ? `Este agente lê o funil do site no GA4, e ${ctx.empresa.nome} ainda não tem o GA4 conectado. Sem ele não há número para analisar.`
          : `Este agente lê a loja (pedidos, receita e produtos), e ${ctx.empresa.nome} não tem loja conectada. Sem ela não há número para analisar.`
      return semModelo(frase, { texto: falta === "ga4" ? "Precisa do GA4 conectado." : "Precisa de loja conectada.", to: ONDE_CONECTAR[falta].to, rotulo: "Abrir Integrações", icone: "fonte" })
    }

    const entregas = entregasDe(anteriores)
    const ultimaEntrega = entregas[entregas.length - 1]
    // Os créditos saíram do produto (PD-131): nada bloqueia por saldo. Sem IA (sem chave, ou a reserva acabou), não roda.
    const [{ ia, motivo: semIa }, dossie] = await Promise.all([estadoDaIaDaEmpresa(ambiente, db, empresa.data), lerDossie(db, empresa.data)])
    if (!ia) return c.json({ erro: semIa ?? "ia_sem_configuracao" }, semIa === "ia_limite_da_reserva" ? 429 : 503)

    const momento: Momento = gerar ? { tipo: "entrega", ...(ajuste ? { ajuste } : {}), novaVersao: !!ultimaEntrega } : ultimaEntrega ? { tipo: "depois", entrega: ultimaEntrega.titulo, comSaldo: true } : { tipo: "antes" }
    const { agente, lidos } = criarAgente(ia, db, {
      agente: a,
      empresa: { id: empresa.data, nome: ctx.empresa.nome, segmento: ctx.empresa.segmento, vocabulario: v },
      conta: ctx.conta,
      temMidia,
      momento,
      dossie: dossieEmTexto(dossie) || undefined,
      mercado,
    })

    // As imagens vão ao modelo em toda mensagem: as da mensagem nova e, depois delas, as mais recentes da conversa (até 4).
    // O print mandado para pedir a análise segue visível quando a pessoa toca em Gerar (PD-089).
    const daConversa = [...anteriores].reverse().flatMap((m) => (m.role === "user" ? anexosDe(partesDe(m)) : []))
    const imagens = [...new Set([...imagensDaMensagem, ...daConversa])].slice(0, 4)
    const anterioresNaMensagem = imagens.filter((id) => !imagensDaMensagem.includes(id)).length

    // A mensagem nova leva o contexto fixado na abertura (campanha, achado, material) e o gesto (gerar, ajuste).
    const fixado = [
      contexto?.campanha && `campanha ${contexto.campanha.nome ? `"${contexto.campanha.nome}" ` : ""}(id ${contexto.campanha.id})`,
      contexto?.achado && `achado ${contexto.achado.titulo ? `"${contexto.achado.titulo}" ` : ""}(id ${contexto.achado.id})`,
      contexto?.material && `material de Processos ${contexto.material.titulo ? `"${contexto.material.titulo}"` : `"${contexto.material.id.replaceAll("-", " ")}"`} (siga o método dele)`,
    ].filter(Boolean)
    const linhas = [
      fixado.length ? `Contexto fixado na abertura: ${fixado.join("; ")}.` : "",
      gerar ? (ajuste ? `A pessoa tocou no botão para gerar de novo, com o ajuste: "${ajuste}".` : "A pessoa tocou no botão para gerar a entrega.") : "",
      anterioresNaMensagem ? `${anterioresNaMensagem === 1 ? "A imagem anexada antes nesta conversa vai" : `As ${anterioresNaMensagem} imagens anexadas antes nesta conversa vão`} junto desta mensagem.` : "",
      texto ? `Mensagem: ${texto}` : imagensDaMensagem.length ? "Mensagem: (só a imagem anexada)" : "",
    ].filter(Boolean)
    const conteudo = await comAnexos(db, linhas.join("\n"), imagens.map((id) => ({ type: "file", url: `anexo:${id}` })))
    const comPrint = typeof conteudo !== "string"

    const uso = usoVazio()
    // O título da IA, quando a conversa ainda tem o provisório (a primeira resposta pode ter vindo sem o modelo).
    const titulo =
      primeiroPedido && (nova || ctx.conversa.titulo === provisorio)
        ? gerarTitulo(ia, a, primeiroPedido).catch((e) => (console.error("agentes: título", e), { titulo: null, uso: usoVazio() }))
        : null
    const parar = momento.tipo === "entrega" ? new Set(["entregar"]) : FERRAMENTAS_DE_CONTROLE
    const stream = await agente.stream([...historico(anteriores, ultimaEntrega), { role: "user" as const, content: conteudo }] as never, {
      maxSteps: momento.tipo === "entrega" ? 10 : 6,
      providerOptions: OPCOES,
      modelSettings: { maxOutputTokens: momento.tipo === "entrega" ? 24000 : 8000 },
      abortSignal: c.req.raw.signal,
      onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
      // Feita a chamada que encerra a vez (a entrega, o botão, a resposta, as opções), para: sem uma chamada a mais ao modelo.
      stopWhen: (({ steps }: { steps: { toolCalls?: { toolName?: string; payload?: { toolName?: string } }[] }[] }) =>
        steps.some((s) => (s.toolCalls ?? []).some((t) => parar.has(t.toolName ?? t.payload?.toolName ?? "")))) as never,
    })

    /** Depois do turno: o título da IA no lugar do provisório (se chegou tarde) e o uso do modelo na medição. */
    const depoisDoTurno = (creditos: number) =>
      waitUntil(
        (async () => {
          if (titulo) {
            const t = await titulo
            Object.assign(uso, { chamadas: uso.chamadas + t.uso.chamadas, entrada: uso.entrada + t.uso.entrada, saida: uso.saida + t.uso.saida, cacheLeitura: uso.cacheLeitura + t.uso.cacheLeitura, cacheEscrita: uso.cacheEscrita + t.uso.cacheEscrita, custoUsd: uso.custoUsd + t.uso.custoUsd })
            if (t.titulo) {
              const { error: e } = await db.rpc("titular_conversa", { p_conversa: conversa, p_titulo: t.titulo, p_provisorio: provisorio })
              if (e) console.error("agentes: título", e.message)
            }
          }
          await registrarUso(job, { empresa: empresa.data, pessoa: ctx.pessoa?.id ?? null, funcionalidade: "marketing-os", modelo: ia.modelo, uso, origem: ia.origem, creditos })
        })(),
      )

    const ui = createUIMessageStream<MensagemDoAgente>({
      execute: async ({ writer }) => {
        const es = espelhar(writer)
        es.write({ type: "start", messageId: crypto.randomUUID(), messageMetadata: { at } })
        // Os créditos saíram do produto (PD-131): a mensagem segue dizendo 0 para a tela de antes.
        const creditos = 0
        let tituloDaConversa = ctx.conversa.titulo ?? provisorio
        const controle = new Set<string>()
        const usadas = new Set<string>()
        // Algo da vez do agente chegou à tela (texto, botão, opções, resposta, proposta, entrega)?
        let naTela = false
        // Cada ferramenta de controle vale uma vez por mensagem: o modelo pode chamar duas no mesmo passo (em paralelo), e
        // a segunda entrega ou resposta não cobra nem aparece.
        let entregou = false
        let respondeu = false
        let botao = false
        let opcoes = false
        let falhou = false
        let motivo: MotivoDoOpenRouter | null = null
        let proposta: PropostaNaTela | null = null
        let propostaNaTela = false
        const fontes = () => linhaDeFontes(usadas, ctx.conta?.nome ?? null, lidos, comPrint)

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
              es.write(parte as Pedaco)
              continue
            }
            if (p.type === "error") {
              falhou = true
              motivo ??= motivoDoOpenRouter(p)
              continue
            }
            if (p.toolCallId && ((p.toolName && FERRAMENTAS_DE_CONTROLE.has(p.toolName)) || controle.has(p.toolCallId))) {
              controle.add(p.toolCallId)
              if (p.type === "tool-input-available") {
                if (p.toolName === "entregar") {
                  if (entregou) continue
                  const entrega = normalizarEntrega(p.input, fontes(), ajuste)
                  if (!entrega) continue
                  // Os créditos saíram do produto (PD-131): a entrega sai sem débito.
                  escreverTexto(es, `${ultimaEntrega ? (ajuste ? "Refeito com o ajuste" : "Nova versão") : "Pronto"}: **${entrega.titulo}**.`)
                  es.write({ type: "data-deliverable", data: { agente: a.id, custo: a.custo, entrega } })
                  naTela = entregou = true
                  if (proposta && !propostaNaTela) {
                    es.write({ type: "data-proposta", data: proposta })
                    propostaNaTela = true
                  }
                  for (const f of fontesParaConferir(usadas)) es.write({ type: "source-url", sourceId: `s-${crypto.randomUUID()}`, url: f.url, title: f.title })
                  const s = sugestoesDaEntrega(p.input)
                  const itens: SugestaoDoAgente[] = [
                    ...(s.ajuste ? [{ text: s.ajuste, acao: "gerar" as const, ajuste: s.ajuste }] : []),
                    ...s.perguntas.map((q) => ({ text: q, acao: "perguntar" as const })),
                  ]
                  if (itens.length) es.write({ type: "data-suggestions", data: { items: itens } })
                } else if (p.toolName === "pronto_para_entregar") {
                  if (botao) continue
                  botao = true
                  const x = (p.input ?? {}) as { resumo?: unknown; ajuste?: unknown }
                  const ajusteDoBotao = typeof x.ajuste === "string" && x.ajuste.trim() ? curto(x.ajuste.trim(), 200) : undefined
                  const resumo = typeof x.resumo === "string" && x.resumo.trim() ? curto(x.resumo.trim(), 200) : a.processo
                  es.write({
                    type: "data-gerar",
                    data: { rotulo: ultimaEntrega ? (ajusteDoBotao ? "Gerar de novo com o ajuste" : "Gerar de novo") : a.rotuloGerar, custo: a.custo, resumo, ...(ajusteDoBotao ? { ajuste: ajusteDoBotao } : {}) },
                  })
                  naTela = true
                } else if (p.toolName === "oferecer_opcoes") {
                  if (opcoes) continue
                  const lista = ((p.input as { opcoes?: unknown })?.opcoes ?? []) as unknown[]
                  const itens = lista.filter((o): o is string => typeof o === "string" && !!o.trim()).slice(0, 5).map((o) => ({ text: curto(o.trim(), 80), acao: "pedir" as const }))
                  if (itens.length) {
                    es.write({ type: "data-suggestions", data: { items: itens } })
                    naTela = opcoes = true
                  }
                } else if (p.toolName === "responder") {
                  if (respondeu) continue
                  const r = lerResposta(p.input)
                  if (!r) continue
                  respondeu = true
                  es.write({ type: "data-answer", data: paraResposta(r, fontes()) })
                  naTela = true
                  const sugestoes = r.sugestoes.filter((q) => q.trim().toLowerCase() !== texto.toLowerCase()).slice(0, 3)
                  if (sugestoes.length) es.write({ type: "data-suggestions", data: { items: sugestoes.map((q) => ({ text: q, acao: "perguntar" as const })) } })
                }
                continue
              }
              if (p.type === "tool-output-available" && p.output && typeof p.output === "object" && "proposta" in p.output && !proposta) {
                const x = (p.output as { proposta: PropostaDeVerba }).proposta
                proposta = { ...x, id: p.toolCallId, de: { id: x.de.id, nome: x.de.nome }, para: { id: x.para.id, nome: x.para.nome }, destino: await destinoDaProposta(), estado: "pendente" }
                // Na conversa a proposta aparece já; na entrega, logo depois do documento.
                if (momento.tipo !== "entrega" || entregou) {
                  es.write({ type: "data-proposta", data: proposta })
                  naTela = propostaNaTela = true
                }
              }
              continue
            }
            if (p.toolName) usadas.add(p.toolName)
            // O widget montado no servidor (PD-141) vai para a tela como parte própria, logo depois da consulta.
            if (p.type === "tool-output-available" && p.output && typeof p.output === "object" && "widget" in p.output) {
              const w = lerWidget((p.output as { widget: unknown }).widget)
              es.write({ ...(parte as object), output: (p.output as { resumo?: unknown }).resumo ?? {} } as Pedaco)
              if (w) {
                usadas.add("mostrar_widget")
                es.write({ type: "data-widget", id: `w-${p.toolCallId}`, data: w })
                naTela = true
              }
              continue
            }
            // A tela mostra o resumo do que a ferramenta leu; o modelo recebeu o dado inteiro.
            if (p.type === "tool-output-available" && p.output && typeof p.output === "object" && "resumo" in p.output) {
              es.write({ ...(parte as object), output: (p.output as { resumo: unknown }).resumo } as Pedaco)
              continue
            }
            if ((p.type === "tool-input-start" || p.type === "tool-input-available") && p.toolName && !p.title) {
              es.write({ ...(parte as object), title: TITULOS[p.toolName] ?? TITULOS_DO_MERCADO[p.toolName] ?? p.toolName } as Pedaco)
              continue
            }
            es.write(parte as Pedaco)
          }
        } catch (e) {
          if (!c.req.raw.signal.aborted) console.error("agentes: conversar", e)
          falhou = true
          motivo ??= motivoDoOpenRouter(e)
        }

        // A pessoa parou: o que já chegou (e a entrega já cobrada) fica gravado.
        if (c.req.raw.signal.aborted) {
          es.write({ type: "message-metadata", messageMetadata: { creditos } })
          const resposta = await es.fechar()
          waitUntil(gravarTurno(resposta, tituloDaConversa))
          depoisDoTurno(creditos)
          return
        }

        if (momento.tipo === "entrega" && !entregou) {
          if (motivo) es.write({ type: "data-notice", data: avisoDaIa(motivo) })
          else escreverTexto(es, "Não consegui montar a entrega agora. Tente de novo em instantes.")
        } else if (!naTela) {
          if (motivo) es.write({ type: "data-notice", data: avisoDaIa(motivo) })
          else escreverTexto(es, falhou ? "Não consegui responder agora. Tente de novo em instantes." : "Não entendi o pedido. Pode dizer de outro jeito?")
        }

        if (titulo) {
          // O título vem junto com a primeira resposta; se o modelo demorar, a conversa fica com o provisório e o título
          // entra depois, no lugar dele.
          const t = await Promise.race([titulo, new Promise<null>((r) => setTimeout(() => r(null), 4000))])
          if (t?.titulo) {
            tituloDaConversa = t.titulo
            es.soNaTela({ type: "data-titulo", data: { titulo: t.titulo }, transient: true })
          }
        }

        es.write({ type: "message-metadata", messageMetadata: { creditos } })
        const resposta = await es.fechar()
        if (!(await gravarTurno(resposta, tituloDaConversa))) es.soNaTela({ type: "data-notice", data: AVISO_DE_GRAVACAO })
        es.soNaTela({ type: "finish", finishReason: "stop" })
        depoisDoTurno(creditos)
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

  type ConversaGravada = { empresa: string; agente: string | null; mensagens: MensagemGravada[] } | null
  /** A conversa da pessoa nesta empresa, com o agente do catálogo; nula quando não é dela, de outra empresa ou sem agente. */
  const conversaDoAgente = async (db: ReturnType<typeof banco>, empresa: string, conversa: string) => {
    const { data, error } = await db.rpc("conversa", { p_conversa: conversa })
    if (error) return { error }
    const x = data as ConversaGravada
    const a = x?.agente ? agenteDoCatalogo(x.agente) : undefined
    return x && a && x.empresa === empresa ? { conversa: x, agente: a } : null
  }

  // A resposta à proposta (PD-058 · PD-062 · PD-085): o texto sai da proposta gravada na conversa (não do que a tela manda),
  // e o banco confere que ela ainda está pendente, registra no achado e grava a resposta no cartão, numa transação.
  app.post("/api/empresas/:empresa/agentes/propostas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const b = RespostaAProposta.safeParse(await c.req.json().catch(() => null))
    if (!b.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const achada = await conversaDoAgente(db, empresa.data, b.data.conversa)
    if (achada?.error) return erro(c, achada.error)
    if (!achada?.conversa) return c.json({ erro: "nao_encontrado" }, 404)
    const parte = achada.conversa.mensagens
      .find((m) => m.id === b.data.mensagem)
      ?.parts?.map((p) => p as Parte)
      .find((p) => p.type === "data-proposta" && (p.data as PropostaNaTela)?.id === b.data.proposta)
    if (!parte) return c.json({ erro: "nao_encontrado" }, 404)
    const x = parte.data as PropostaNaTela
    const texto = curto(`Proposta do ${achada.agente.nome} confirmada: mover ${brl(Number(x.valorPorDia))} por dia de ${x.de?.nome} para ${x.para?.nome}.${x.motivo ? ` ${String(x.motivo).trim()}` : ""}`, 300)
    const { data: v } = await db.rpc("contexto_do_marketing_os", { p_empresa: empresa.data })
    const custo = nomes(((v as ContextoDoMarketingOs | null)?.empresa.vocabulario ?? "venda") as Vocabulario).Custo
    const { data, error } = await db.rpc("decidir_proposta", {
      p_conversa: b.data.conversa,
      p_mensagem: b.data.mensagem,
      p_proposta: b.data.proposta,
      p_aceita: b.data.aceita,
      p_texto: texto,
      p_criterio: `Em 7 dias, o ${custo} das duas campanhas`,
    })
    if (error) return erro(c, error)
    return c.json(data as { destino: DestinoDaProposta; anotada: boolean; decidido: boolean })
  })

  // Aberta de um achado (contrato 06.1 · U6): a entrega volta para o histórico dele, como nota; o estado não muda.
  app.post("/api/empresas/:empresa/agentes/conversas/:conversa/entregas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const conversa = IdDaConversa.safeParse(c.req.param("conversa"))
    if (!empresa.success || !conversa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const b = EntregaNoAchado.safeParse(await c.req.json().catch(() => null))
    if (!b.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const achada = await conversaDoAgente(db, empresa.data, conversa.data)
    if (achada?.error) return erro(c, achada.error)
    if (!achada?.conversa) return c.json({ erro: "nao_encontrado" }, 404)
    const parte = partesDe(achada.conversa.mensagens.find((m) => m.id === b.data.mensagem) ?? { id: "", role: "" })[b.data.parte]
    const entrega = parte?.type === "data-deliverable" ? (parte.data as PartesDoAgente["deliverable"])?.entrega : undefined
    if (!entrega?.titulo) return c.json({ erro: "nao_encontrado" }, 404)
    const texto = curto(`Entrega do ${achada.agente.nome}: ${entrega.titulo.trim()}.${entrega.resumo?.trim() ? ` ${entrega.resumo.trim()}` : ""}`, 400)
    const { data, error } = await db.rpc("anexar_entrega_ao_achado", { p_conversa: conversa.data, p_mensagem: b.data.mensagem, p_parte: b.data.parte, p_texto: texto })
    if (error) return erro(c, error)
    return c.json(data as { achado: string; titulo: string })
  })

  app.patch("/api/conversas/:conversa/mensagens/:mensagem", autenticado, async (c) => {
    const conversa = IdDaConversa.safeParse(c.req.param("conversa"))
    const mensagem = IdDaMensagem.safeParse(c.req.param("mensagem"))
    if (!conversa.success || !mensagem.success) return c.json({ erro: "nao_encontrado" }, 404)
    const b = Avaliacao.safeParse(await c.req.json().catch(() => null))
    if (!b.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("avaliar_mensagem", { p_conversa: conversa.data, p_mensagem: mensagem.data, p_feedback: b.data.feedback })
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
