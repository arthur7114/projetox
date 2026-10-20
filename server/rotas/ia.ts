import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import { toAISdkStream } from "@mastra/ai-sdk"
import { waitUntil } from "@vercel/functions"
import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { enviarPedidoDeCreditos } from "../email.js"
import { lerWidget, type Widget } from "../../shared/widgets/esquema.js"
import { resumoDoWidget } from "../../shared/widgets/resumo.js"
import { comAnexos, temAnexo } from "../ia/anexos.js"
import { estadoDaIaDaEmpresa } from "../ia/configuracao.js"
import { criarCopiloto, type RespostaDoCopiloto } from "../ia/copiloto.js"
import {
  modeloDoCatalogo,
  motivoDoOpenRouter,
  ONDE_RESOLVER_A_IA,
  OPCOES,
  registrarUso,
  somarUso,
  TEXTO_DO_OPENROUTER,
  usoVazio,
  type MotivoDoOpenRouter,
  type PassoDoModelo,
} from "../ia/modelo.js"
import { dossieEmTexto, lerDossie } from "../ia/dossie.js"
import { faixa, type Vocabulario } from "../ia/textos.js"
import { criarMercado } from "../mercado/consulta.js"
import { TITULOS_DO_MERCADO } from "../mercado/ferramentas.js"
import type { AppDaApi } from "../tipos.js"

// A IA de verdade na empresa real (fase 4 · PD-084), com a sessão da pessoa:
//
//   GET  /api/empresas/:id/ia                 a IA está ligada? saldo e custo da resposta
//   POST /api/empresas/:id/perguntar          Perguntar à IA: stream de UIMessage do AI SDK (contrato 05)
//   GET  /api/empresas/:id/conversas          as conversas de quem pergunta (Q88 A)
//   GET  /api/conversas/:id                   uma conversa, com as mensagens
//   PUT  /api/empresas/:id/conversas/:id      grava o que a tela mudou sem o modelo (troca de contexto, Útil)
//   GET  /api/empresas/:id/insights           Pode melhorar e Indo bem do Início (Q86 A)
//   GET  /api/espacos/:id/creditos            Créditos de IA do espaço (Q87 A)
//   POST /api/espacos/:id/creditos/pedido     Comprar créditos: o pedido ao time da The Growth
//
// Os créditos saíram do produto (PD-131): nada é cobrado nem bloqueado por saldo, e `custo` vai zero para a tela que ainda
// compara saldo e custo. Cada pergunta grava o uso do modelo na medição (Q49 A), com a chave secreta e a origem da chave.
// A resposta pode trazer widgets da biblioteca (PD-104 · parte `data-widget`), montados no servidor pela ferramenta
// `mostrar_widget`.

const Id = z.uuid()
const IdDaConversa = z.string().min(8).max(64).regex(/^[\w-]+$/)
const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

// O contexto da tela é cortado nos limites, não recusado: um título longo ou uma lista grande não derrubam a pergunta
// nem a gravação da conversa. A tela já corta (`useAskScreenContext`); isto cobre a aba aberta com a versão anterior.
const ContextoDaTela = z.object({
  scope: z.string().max(500).transform((s) => s.slice(0, 60)),
  details: z
    .array(z.string().max(2000).transform((s) => s.slice(0, 200)))
    .max(50)
    .transform((a) => a.slice(0, 12))
    .optional(),
  entity: z.object({ kind: z.enum(["campaign", "product", "insight"]), id: z.string().max(64) }).optional(),
})
const Mensagem = z.object({ id: z.string().max(80), role: z.enum(["user", "assistant", "system"]), parts: z.array(z.any()).max(80), metadata: z.any().optional() }).passthrough()
const Mensagens = z.array(Mensagem).max(120)
const PedidoDePergunta = z.object({
  id: IdDaConversa,
  messages: Mensagens.min(1),
  contexto: ContextoDaTela,
  periodo: z.object({ rotulo: z.string().max(60), de: Dia, ate: Dia }),
  comparar: z.enum(["anterior", "ano", "nenhum"]).default("anterior"),
})
const Gravacao = z.object({ titulo: z.string().max(120), contexto: ContextoDaTela, periodo: z.string().max(60), mensagens: Mensagens })
const Pedido = z.object({ pacote: z.union([z.literal(100), z.literal(300), z.literal(500)]) })

type Answer = {
  note?: string
  evidence: { dado?: string; interpretacao?: string; hipotese?: string; recomendacao?: string }
  kpis?: { label: string; value: string; delta?: string }[]
  table?: { columns: string[]; rows: string[][] }
  sources: string
  semDado?: true
  /** "conversa": saudação ou pergunta sem número (sem o rótulo "dado") · "falha": a IA não entregou (com "Tentar de novo"). */
  tipo?: "conversa" | "falha"
}
type MensagemDoCopiloto = UIMessage<{ at?: string; feedback?: string }, { answer: Answer; suggestions: { items: string[] }; widget: Widget }>

type ContextoDaPergunta = {
  pessoa: { id: string; nome: string } | null
  espaco: string
  empresa: { nome: string; segmento: string | null; vocabulario: Vocabulario }
  conta: { nome: string | null; moeda: string | null; estado: string; sincronizadaAte: string | null; atualizadaEm: string | null } | null
  saldo: number
  custo: number
}

const TITULOS: Record<string, string> = { consultar_midia: "Meta Ads", detalhar_midia: "Detalhe das campanhas", buscar_metas: "Metas", buscar_achados: "Achados", consultar_fontes: "Site, busca, loja e CRM", mostrar_widget: "Gráfico", ...TITULOS_DO_MERCADO }

/** Onde a pessoa confere a resposta: a entidade do contexto, ou a tela dele. */
function ondeConferir(ctx: z.infer<typeof ContextoDaTela>): { url: string; title: string } {
  if (ctx.entity?.kind === "campaign") return { url: `/performance/campaigns/${encodeURIComponent(ctx.entity.id)}`, title: "Conferir na campanha" }
  if (ctx.entity?.kind === "insight") return { url: `/intelligence/${encodeURIComponent(ctx.entity.id)}`, title: "Conferir no achado" }
  const telas: Record<string, [string, string]> = { Desempenho: ["/performance", "Desempenho"], Achados: ["/intelligence", "Achados"], Achado: ["/intelligence", "Achados"], Metas: ["/goals", "Metas"] }
  const [url, nome] = telas[ctx.scope] ?? ["/", "Início"]
  return { url, title: `Conferir em ${nome}` }
}

const textoDe = (m: z.infer<typeof Mensagem>) =>
  (m.parts as { type?: string; text?: string }[]).map((p) => (p.type === "text" ? (p.text ?? "") : "")).join(" ").trim()

/** A resposta anterior em texto (o histórico vai ao modelo só em texto: nada de raciocínio de outra chamada). */
function respostaEmTexto(m: z.infer<typeof Mensagem>): string {
  const partes = m.parts as { type?: string; data?: unknown }[]
  const a = partes.find((p) => p.type === "data-answer")?.data as Answer | undefined
  if (!a || a.tipo === "falha") return ""
  const widgets = partes.flatMap((p) => {
    const w = p.type === "data-widget" ? lerWidget(p.data) : null
    return w ? [`Mostrou: ${resumoDoWidget(w)}`] : []
  })
  return [...widgets, a.note, a.evidence?.dado && `Dado: ${a.evidence.dado}`, a.evidence?.interpretacao && `Interpretação: ${a.evidence.interpretacao}`, a.evidence?.hipotese && `Hipótese: ${a.evidence.hipotese}`, a.evidence?.recomendacao && `Recomendação: ${a.evidence.recomendacao}`, a.sources && `Fontes: ${a.sources}`]
    .filter(Boolean)
    .join("\n")
}

/**
 * A linha de fontes pelo que a API viu ler, não pelo que o modelo disse: a Meta Ads só quando uma ferramenta leu a conta
 * com dado (`leuAConta`); o print, quando a pergunta trouxe imagem. Como `linhaDeFontes` do Marketing OS.
 */
function fontesDaResposta(leuAConta: boolean, conta: string | null, lidos: Set<string>, comImagem: boolean, periodo?: string): string {
  const base = leuAConta ? ["Meta Ads", conta, periodo || [...lidos][0]].filter(Boolean).join(" · ") : ""
  if (base && comImagem) return `${base}, com print anexado`
  return base || (comImagem ? ["Print anexado", periodo].filter(Boolean).join(" · ") : "Contexto da conversa")
}

function paraResposta(r: RespostaDoCopiloto, fontes: string): Answer {
  return {
    ...(r.nota ? { note: r.nota } : {}),
    evidence: { dado: r.dado, ...(r.interpretacao ? { interpretacao: r.interpretacao } : {}), ...(r.hipotese ? { hipotese: r.hipotese } : {}), ...(r.recomendacao ? { recomendacao: r.recomendacao } : {}) },
    ...(r.kpis?.length ? { kpis: r.kpis.map((k) => ({ label: k.rotulo, value: k.valor, ...(k.variacao ? { delta: k.variacao } : {}) })) } : {}),
    ...(r.tabela?.linhas.length ? { table: { columns: r.tabela.colunas, rows: r.tabela.linhas } } : {}),
    sources: fontes,
    ...(r.semDado ? { semDado: true as const } : {}),
    ...(r.conversa && !r.kpis?.length && !r.tabela ? { tipo: "conversa" as const } : {}),
  }
}

export function rotasDaIa(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const job = ambiente.fontes ? bancoDoJob(ambiente, ambiente.fontes.chaveSecreta) : null
  // Concorrentes, anúncios e SEO para o Copiloto (PD-116).
  const mercado = criarMercado(ambiente)

  const erro = (c: Context, e: Parameters<typeof erroDoBanco>[0]) => {
    const x = erroDoBanco(e)
    return c.json({ erro: x.erro }, x.status)
  }

  app.get("/api/empresas/:empresa/ia", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("contexto_da_pergunta", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    const d = data as ContextoDaPergunta
    const { ia, motivo } = await estadoDaIaDaEmpresa(ambiente, banco(c), empresa.data)
    const modelo = ia ? modeloDoCatalogo(ia.modelo) : undefined
    // Quem gerencia o espaço: a tela diz a quem pedir para ligar a IA (PD-088).
    const { data: doEspaco } = ia ? { data: null } : await banco(c).rpc("ia_do_espaco", { p_espaco: d.espaco })
    const gerente = (doEspaco as { gerente?: string | null } | null)?.gerente ?? null
    return c.json({ ligada: !!ia, motivo, espaco: d.espaco, saldo: d.saldo, custo: 0, modelo: ia ? { id: ia.modelo, nome: modelo?.nome ?? ia.modelo, imagem: modelo?.imagem ?? true } : null, gerente })
  })

  app.post("/api/empresas/:empresa/perguntar", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const corpo = await c.req.text()
    if (corpo.length > 600_000) return c.json({ erro: "dados_invalidos" }, 413)
    const pedido = PedidoDePergunta.safeParse(JSON.parse(corpo || "null"))
    if (!pedido.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { id: conversa, messages, contexto, periodo, comparar } = pedido.data
    const ultima = messages[messages.length - 1]
    const comImagem = temAnexo(ultima.parts)
    // Só a imagem, sem texto, também vale: a pergunta vira "o que a imagem mostra".
    const pergunta = textoDe(ultima) || (comImagem ? "Leia a imagem anexada e diga o que ela mostra sobre a mídia da empresa." : "")
    if (ultima.role !== "user" || !pergunta || pergunta.length > 2000) return c.json({ erro: "dados_invalidos" }, 400)

    const db = banco(c)
    const { data, error } = await db.rpc("contexto_da_pergunta", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    const ctx = data as ContextoDaPergunta
    // Sem a Meta Ads com dado, a pergunta segue (PD-089): a IA responde com o que a pessoa mandou (print, pergunta) e diz
    // que a conta não está conectada, ou que ainda importa o histórico; as ferramentas de mídia voltam vazias.
    const comDado = !!ctx.conta && ctx.conta.estado !== "primeira_sincronizacao" && !!ctx.conta.sincronizadaAte
    const { ia, motivo: semIa } = await estadoDaIaDaEmpresa(ambiente, banco(c), empresa.data)
    if (!ia) return c.json({ erro: semIa ?? "ia_sem_configuracao" }, semIa === "ia_limite_da_reserva" ? 429 : 503)

    // O contexto que a equipe preencheu (Configurações › Contexto da empresa); sem ele, a pergunta segue.
    const [{ data: daEmpresa }, dossie] = await Promise.all([db.rpc("contexto_da_empresa", { p_empresa: empresa.data }), lerDossie(db, empresa.data)])
    const { agente, lidos, entrega } = criarCopiloto(ia, db, {
      empresa: empresa.data,
      nome: ctx.empresa.nome,
      segmento: ctx.empresa.segmento,
      vocabulario: ctx.empresa.vocabulario,
      moeda: ctx.conta?.moeda ?? null,
      conta: comDado ? ctx.conta : null,
      importando: ctx.conta?.estado === "primeira_sincronizacao",
      contexto: (daEmpresa as Record<string, string | null> | null) ?? null,
      dossie: dossieEmTexto(dossie) || undefined,
    }, mercado)

    // Histórico em texto, das últimas 12 trocas; a pergunta nova leva o contexto fixado da conversa.
    type Turno = { role: "user"; content: string } | { role: "assistant"; content: string }
    const historico: Turno[] = messages
      .slice(0, -1)
      .slice(-24)
      .map((m): Turno | null => (m.role === "user" ? { role: "user", content: textoDe(m) } : m.role === "assistant" ? { role: "assistant", content: respostaEmTexto(m) } : null))
      .filter((m): m is Turno => !!m && !!m.content)
    const entidade = contexto.entity ? ` (${contexto.entity.kind === "campaign" ? "campanha" : contexto.entity.kind === "insight" ? "achado" : "entidade"} id ${contexto.entity.id})` : ""
    const comparacao = comparar === "nenhum" ? "sem comparação" : comparar === "ano" ? "vs mesmo período do ano anterior" : "vs período anterior"
    const novo = [
      `Contexto da tela: ${[contexto.scope, ...(contexto.details ?? [])].join(" · ")}${entidade}.`,
      `Período do topo: ${periodo.rotulo} (${periodo.de} a ${periodo.ate}, ${faixa(periodo.de, periodo.ate)}), ${comparacao}.`,
      "",
      `Pergunta: ${pergunta}`,
    ].join("\n")

    const uso = usoVazio()
    const conteudo = await comAnexos(db, novo, ultima.parts)
    const stream = await agente.stream([...historico, { role: "user" as const, content: conteudo }] as never, {
      maxSteps: 8,
      providerOptions: OPCOES,
      modelSettings: { maxOutputTokens: 16000 },
      abortSignal: c.req.raw.signal,
      onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
      // Entregue uma resposta válida, a conversa para (sem uma chamada a mais ao modelo). Antes parava no primeiro
      // `responder`, mesmo recusado: a resposta com um campo torto encerrava sem nada ("Não consegui responder agora").
      stopWhen: (() => entrega.resposta !== null) as never,
    })

    const at = new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })
    const ui = createUIMessageStream<MensagemDoCopiloto>({
      originalMessages: messages as unknown as MensagemDoCopiloto[],
      execute: async ({ writer }) => {
        writer.write({ type: "start", messageMetadata: { at } })
        let texto = ""
        let passos = 0
        let chamouResponder = false
        let falhou = false
        // A conta do OpenRouter recusou (chave, saldo, modelo): a resposta diz o que fazer em vez de "tente de novo".
        let motivo: MotivoDoOpenRouter | null = null
        const daResposta = new Set<string>()
        // As ferramentas de leitura que rodaram (para as fontes da resposta).
        const usadas = new Set<string>()
        try {
          for await (const parte of toAISdkStream(stream, { from: "agent", version: "v7", sendStart: false, sendFinish: false, sendReasoning: false })) {
            const p = parte as { type: string; toolCallId?: string; toolName?: string; input?: unknown; output?: unknown; delta?: string; title?: string }
            if (p.type.startsWith("text-") || p.type.startsWith("reasoning")) {
              if (p.type === "text-delta") texto += p.delta ?? ""
              continue
            }
            if (p.type === "error") {
              falhou = true
              motivo ??= motivoDoOpenRouter(p)
              continue
            }
            if (p.type === "start-step") passos++
            if (p.toolCallId && (p.toolName === "responder" || daResposta.has(p.toolCallId))) {
              daResposta.add(p.toolCallId)
              chamouResponder = true
              continue
            }
            if (p.toolName && p.toolName !== "mostrar_widget") usadas.add(p.toolName)
            // O widget montado no servidor vai para a tela como parte própria, logo depois da consulta.
            if (p.type === "tool-output-available" && p.output && typeof p.output === "object" && "widget" in p.output) {
              const w = lerWidget((p.output as { widget: unknown }).widget)
              if (w) {
                usadas.add("mostrar_widget")
                writer.write({ ...(parte as object), output: { mostrado: w.titulo } } as never)
                writer.write({ type: "data-widget", id: `w-${p.toolCallId}`, data: w })
                continue
              }
            }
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
          if (!c.req.raw.signal.aborted) console.error("ia: perguntar", e)
          falhou = true
          motivo ??= motivoDoOpenRouter(e)
        }
        if (c.req.raw.signal.aborted) return

        const resposta: RespostaDoCopiloto | null = entrega.resposta
        // Sem resposta: o motivo vai para o log da Vercel (diagnóstico do erro intermitente, plano › Fundação › Defeitos).
        if (!resposta)
          console.error("ia: sem resposta", JSON.stringify({ empresa: empresa.data, modelo: ia.modelo, passos, chamouResponder, ferramentas: [...usadas], comTexto: !!texto.trim(), falhou, motivo }))
        const leuAConta = comDado && usadas.size > 0
        const conta = ctx.conta?.nome ?? null
        const answer: Answer = resposta
          ? paraResposta(resposta, fontesDaResposta(leuAConta, conta, lidos, comImagem, resposta.periodo))
          : texto.trim() && !falhou
            ? { evidence: { dado: texto.trim().slice(0, 700) }, sources: fontesDaResposta(leuAConta, conta, lidos, comImagem) }
            : { evidence: { dado: motivo ? TEXTO_DO_OPENROUTER[motivo] : "Não consegui responder agora. Tente de novo." }, sources: "Contexto da conversa", semDado: true, tipo: "falha" }
        writer.write({ type: "data-answer", data: answer })
        // Sem resposta por causa da conta do OpenRouter, o link leva aonde se resolve.
        const onde = !resposta && motivo ? { url: ONDE_RESOLVER_A_IA, title: "Abrir Integrações" } : ondeConferir(contexto)
        writer.write({ type: "source-url", sourceId: `s-${Date.now().toString(36)}`, url: onde.url, title: onde.title })
        const sugestoes = (resposta?.sugestoes ?? []).filter((s) => s.trim().toLowerCase() !== pergunta.toLowerCase()).slice(0, 3)
        if (sugestoes.length) writer.write({ type: "data-suggestions", data: { items: sugestoes } })
        writer.write({ type: "finish", finishReason: "stop" })
      },
      onFinish: ({ messages: todas }) => {
        const escrita = textoDe(ultima)
        const titulo = escrita ? escrita.charAt(0).toUpperCase() + escrita.slice(1) : "Imagem anexada"
        waitUntil(
          Promise.all([
            db
              .rpc("gravar_conversa", {
                p_conversa: conversa,
                p_empresa: empresa.data,
                p_titulo: titulo.length > 42 ? `${titulo.slice(0, 40)}…` : titulo,
                p_contexto: contexto,
                p_periodo: periodo.rotulo,
                p_mensagens: todas,
              })
              .then(({ error: e }) => e && console.error("ia: conversa", e.message)),
            registrarUso(job, { empresa: empresa.data, pessoa: ctx.pessoa?.id ?? null, funcionalidade: "perguntar", modelo: ia.modelo, uso, origem: ia.origem }),
          ]),
        )
      },
    })
    return createUIMessageStreamResponse({ stream: ui })
  })

  app.get("/api/empresas/:empresa/conversas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("conversas_da_empresa", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    return c.json({ conversas: data ?? [] })
  })

  app.get("/api/conversas/:conversa", autenticado, async (c) => {
    const conversa = IdDaConversa.safeParse(c.req.param("conversa"))
    if (!conversa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("conversa", { p_conversa: conversa.data })
    if (error) return erro(c, error)
    if (!data) return c.json({ erro: "nao_encontrado" }, 404)
    return c.json(data)
  })

  app.put("/api/empresas/:empresa/conversas/:conversa", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const conversa = IdDaConversa.safeParse(c.req.param("conversa"))
    if (!empresa.success || !conversa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const g = Gravacao.safeParse(await c.req.json().catch(() => null))
    if (!g.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("gravar_conversa", {
      p_conversa: conversa.data,
      p_empresa: empresa.data,
      p_titulo: g.data.titulo,
      p_contexto: g.data.contexto,
      p_periodo: g.data.periodo,
      p_mensagens: g.data.mensagens,
    })
    if (error) return erro(c, error)
    return c.json({ ok: true })
  })

  app.get("/api/empresas/:empresa/insights", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("insights_da_empresa", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    return c.json({ insights: data ?? null })
  })

  app.get("/api/espacos/:espaco/creditos", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    if (!espaco.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("creditos_do_espaco", { p_espaco: espaco.data })
    if (error) return erro(c, error)
    return c.json(data)
  })

  app.post("/api/espacos/:espaco/creditos/pedido", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    if (!espaco.success) return c.json({ erro: "nao_encontrado" }, 404)
    const p = Pedido.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const { data, error } = await db.rpc("pedir_creditos", { p_espaco: espaco.data, p_pacote: p.data.pacote })
    if (error) return erro(c, error)
    // O aviso ao time é melhor esforço: o pedido já está no banco.
    if (ambiente.emailDosPedidos) {
      const { data: cr } = await db.rpc("creditos_do_espaco", { p_espaco: espaco.data })
      const d = cr as { nome?: string; pedido?: { pessoa?: string; valor?: number } } | null
      waitUntil(enviarPedidoDeCreditos(ambiente, { para: ambiente.emailDosPedidos, pedido: String(data), espaco: d?.nome ?? espaco.data, pacote: p.data.pacote, valor: Number(d?.pedido?.valor ?? 0), pessoa: d?.pedido?.pessoa ?? null }))
    }
    return c.json({ pedido: data })
  })
}
