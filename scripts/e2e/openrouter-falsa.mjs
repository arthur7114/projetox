// OpenRouter de mentira para o teste de ponta a ponta (PD-088 · PD-089): o login com PKCE, a troca do código pela chave,
// a conferência de uma chave colada e as Chat Completions em stream (SSE) e sem stream, com ferramentas, raciocínio e o
// uso com custo e cache, como a API real. Responde pelo nome das ferramentas que a requisição oferece:
//   `responder` (Copiloto)        1ª volta: consultar_midia + buscar_achados (com imagem, só consultar_midia, para
//                                 comparar o print com a Meta Ads) · 2ª: responder, com o CPA lido (e o que o print mostra)
//   `escrever_leitura`            a leitura do achado, citando o maior conjunto do detalhe
//   `escrever_insights`           um Pode melhorar e um Indo bem
//   outras (ou nenhuma)           uma resposta de texto curta
// Pergunta sobre a loja ("vendas da loja") responde sem dado, sem consultar nada. Só chama o modelo quem tem uma chave
// que esta falsa emitiu (login) ou conferiu (colada); chave com "invalida" no texto é recusada, como uma revogada.
// Nos modelos `openai/*`, o opcional que a resposta não usa vai null, como o GPT faz pelo Mastra (os opcionais chegam
// como obrigatórios que aceitam null); nos outros, a chave fica de fora.
//   GET  /openrouter/auth                  a página de login: Permitir ou Cancelar, de volta ao callback_url
//   POST /openrouter/api/v1/auth/keys      troca o código pela chave, conferindo o code_verifier (S256)
//   GET  /openrouter/api/v1/key            200 para chave válida, 401 para inválida
//   POST /openrouter/api/v1/chat/completions
//   GET  /openrouter/registro              o que a API pediu (logins, trocas, chamadas), para o roteiro conferir
import { createHash } from "node:crypto"

const registro = { logins: [], trocas: [], chamadas: [] }
/** code → code_challenge do login que o emitiu. */
const codigos = new Map()
/** Chaves que respondem: as do login e as coladas que passaram pela conferência. */
const chaves = new Set()
let seq = 0

const json = (res, status, corpo) => {
  res.writeHead(status, { "content-type": "application/json" })
  res.end(JSON.stringify(corpo))
}
const html = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const chaveDe = (req) => (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "")

const partes = (m) => (Array.isArray(m?.content) ? m.content : [])
const textoDo = (m) => (typeof m?.content === "string" ? m.content : partes(m).filter((p) => p.type === "text").map((p) => p.text).join("\n"))
const imagensDo = (m) => partes(m).filter((p) => p.type === "image_url")
const lerJson = (s) => {
  try {
    return JSON.parse(s)
  } catch {
    return null
  }
}
const brl = (n) => `R$ ${Number(n ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`
const pct = (v) => (v === null || v === undefined ? "" : `${v > 0 ? "+" : "−"}${Math.abs(v)}%`)

/** O opcional que a entrada não usa, null nos modelos da OpenAI (ver o topo). */
const comNulos = (c, x, opcionais) => (String(c.model ?? "").startsWith("openai/") ? { ...Object.fromEntries(opcionais.map((k) => [k, null])), ...x } : x)
const OPCIONAIS_DA_RESPOSTA = ["nota", "interpretacao", "hipotese", "recomendacao", "kpis", "tabela"]

/** O que responder: as chamadas de ferramenta (nome, entrada), ou um texto. */
function decidir(c) {
  const ferramentas = new Set((c.tools ?? []).map((t) => t.function?.name))
  const mensagens = c.messages ?? []
  const ultima = mensagens[mensagens.length - 1]
  // O contexto do job vem pronto depois da primeira linha em branco ("Empresa: …\n\n{json}").
  const contexto = () => lerJson(textoDo([...mensagens].reverse().find((m) => m.role === "user")).replace(/^[\s\S]*?\n\n/, "")) ?? {}

  if (ferramentas.has("escrever_leitura")) {
    const ctx = contexto()
    const maior = ctx.detalhe?.atual?.[0]?.nome ?? ctx.achado?.entidade
    return { chamadas: [["escrever_leitura", {
      interpretacao: `${ctx.achado?.titulo}: o investimento subiu e as compras ficaram parecidas.`,
      hipotese: `O conjunto ${maior} pode estar pagando mais caro no leilão.`,
      recomendacao: `Revisar o orçamento de ${maior} e acompanhar o CPA dos próximos 7 dias.`,
    }]] }
  }

  if (ferramentas.has("escrever_insights")) {
    const ctx = contexto()
    const campanhas = ctx.semana?.campanhas ?? []
    const barata = [...campanhas].filter((x) => x.resultado > 0).sort((a, b) => a.investimento / a.resultado - b.investimento / b.resultado)[0]
    const itens = []
    if (barata) itens.push({ grupo: "melhorar", titulo: `${barata.nome} com o menor CPA`, dado: `CPA ${brl(barata.investimento / barata.resultado)} nos últimos 7 dias`, recomendacao: `Testar mais orçamento em ${barata.nome}.`, campanha: barata.id })
    itens.push(comNulos(c, { grupo: "bem", titulo: "CTR estável", dado: "CTR parecido nas duas semanas, com mais investimento" }, ["recomendacao", "campanha"]))
    return { chamadas: [["escrever_insights", { itens }]] }
  }

  if (ferramentas.has("responder")) {
    const pergunta = [...mensagens].reverse().find((m) => m.role === "user")
    const imagens = imagensDo(pergunta).length
    if (ultima?.role !== "tool") {
      const texto = textoDo(pergunta)
      if (/vendas da loja/i.test(texto)) {
        return { chamadas: [["responder", comNulos(c, { dado: "A loja não está conectada: as vendas dela não chegam à The Growth. Conecte a loja em Integrações.", periodo: "", semDado: true, sugestoes: [] }, OPCIONAIS_DA_RESPOSTA)]] }
      }
      const [, de, ate] = texto.match(/\((\d{4}-\d{2}-\d{2}) a (\d{4}-\d{2}-\d{2})/) ?? []
      const midia = ["consultar_midia", { de, ate, comparar: "anterior" }]
      return { chamadas: imagens ? [midia] : [midia, ["buscar_achados", {}]] }
    }
    // Os resultados das ferramentas desta volta: as mensagens `tool` depois da última do assistente.
    const desde = mensagens.findLastIndex((m) => m.role === "assistant")
    const lidos = mensagens.slice(desde + 1).filter((m) => m.role === "tool").map((m) => lerJson(typeof m.content === "string" ? m.content : textoDo(m)))
    const midia = lidos.find((x) => x?.total)
    const custo = midia?.total?.cpa !== undefined ? "cpa" : "cpl"
    const atual = midia?.total?.[custo]
    const variacao = midia?.variacaoEmPct?.[custo]
    const periodo = midia?.resumo?.periodo ?? "período"
    const lido = `${custo.toUpperCase()} ${brl(atual)} em ${periodo}${variacao !== null && variacao !== undefined ? `, ${pct(variacao)}` : ""}.`
    return { chamadas: [["responder", comNulos(c, {
      dado: imagens ? `No print: investimento de R$ 1.234 e 56 compras (${imagens === 1 ? "1 imagem lida" : `${imagens} imagens lidas`}). Na Meta Ads, ${lido}` : lido,
      interpretacao: "O investimento subiu mais que o resultado.",
      kpis: [comNulos(c, { rotulo: custo.toUpperCase(), valor: brl(atual), ...(variacao !== null && variacao !== undefined ? { variacao: pct(variacao) } : {}) }, ["variacao"])],
      periodo: midia?.resumo?.periodo ?? "",
      semDado: false,
      sugestoes: ["qual campanha puxou o custo?", "como está o mês?"],
    }, OPCIONAIS_DA_RESPOSTA)]] }
  }
  return { texto: "Resposta de teste do OpenRouter de mentira." }
}

/** Raciocínio como o OpenRouter devolve: assinado nos modelos da Anthropic, cifrado nos outros. */
const raciocinioDe = (modelo, id) =>
  modelo.startsWith("anthropic/")
    ? [{ type: "reasoning.text", text: "Lendo os números antes de responder.", signature: `assinatura-${id}`, format: "anthropic-claude-v1", index: 0 }]
    : [{ type: "reasoning.encrypted", data: `cifrado-${id}`, format: "openai-responses-v1", index: 0 }]

function usoDe(c) {
  // A partir da segunda chamada da mesma conversa, o começo do prompt vem do cache.
  const cache = (c.messages ?? []).length > 2 ? 900 : 0
  return { prompt_tokens: 1200, completion_tokens: 180, total_tokens: 1380, prompt_tokens_details: { cached_tokens: cache }, completion_tokens_details: { reasoning_tokens: 40 }, cost: 0.0042 }
}

function responderEmJson(res, c, id, d) {
  const chamadas = (d.chamadas ?? []).map(([name, input], i) => ({ id: `call_${seq}_${i}`, type: "function", function: { name, arguments: JSON.stringify(input) } }))
  json(res, 200, {
    id,
    provider: "Teste",
    model: c.model,
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    choices: [{ index: 0, message: { role: "assistant", content: d.texto ?? null, ...(chamadas.length ? { tool_calls: chamadas } : {}), reasoning_details: raciocinioDe(c.model, id) }, finish_reason: chamadas.length ? "tool_calls" : "stop" }],
    usage: usoDe(c),
  })
}

function responderEmStream(res, c, id, d) {
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" })
  const base = { id, provider: "Teste", model: c.model, object: "chat.completion.chunk", created: Math.floor(Date.now() / 1000) }
  const pedaco = (choices, extra = {}) => res.write(`data: ${JSON.stringify({ ...base, choices, ...extra })}\n\n`)
  const delta = (dd, finish_reason = null) => pedaco([{ index: 0, delta: dd, finish_reason }])
  res.write(": OPENROUTER PROCESSING\n\n")
  delta({ role: "assistant", content: "", reasoning_details: raciocinioDe(c.model, id) })
  if (d.texto) for (let i = 0; i < d.texto.length; i += 16) delta({ content: d.texto.slice(i, i + 16) })
  ;(d.chamadas ?? []).forEach(([name, input], index) => {
    // Primeiro o nome e o id; depois os argumentos em pedaços, como a API real.
    delta({ tool_calls: [{ index, id: `call_${seq}_${index}`, type: "function", function: { name, arguments: "" } }] })
    const s = JSON.stringify(input)
    for (let i = 0; i < s.length; i += 40) delta({ tool_calls: [{ index, function: { arguments: s.slice(i, i + 40) } }] })
  })
  delta({}, d.chamadas?.length ? "tool_calls" : "stop")
  pedaco([], { usage: usoDe(c) })
  res.write("data: [DONE]\n\n")
  res.end()
}

export function openrouter(req, res, url, corpo) {
  const caminho = url.pathname.replace(/^\/openrouter/, "")
  if (caminho === "/registro") return json(res, 200, registro)

  if (caminho === "/auth" && req.method === "GET") {
    const p = Object.fromEntries(url.searchParams)
    registro.logins.push({ callback_url: p.callback_url, code_challenge_method: p.code_challenge_method, key_label: p.key_label, temEstado: !!p.state, temDesafio: !!p.code_challenge })
    const code = `codigo-${++seq}`
    codigos.set(code, p.code_challenge)
    // Como o OpenRouter: o `state` volta só com a autorização; quem nega volta sem `code` e sem `state`.
    const permitir = `${p.callback_url}?${new URLSearchParams({ code, ...(p.state ? { state: p.state } : {}) })}`
    const cancelar = p.callback_url
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
    return res.end(`<!doctype html><meta charset="utf-8"><title>OpenRouter</title><h1>Autorizar ${html(p.key_label)}</h1>
<p>${html(p.key_label)} quer criar uma chave na sua conta do OpenRouter.</p>
<a href="${html(permitir)}">Permitir</a> <a href="${html(cancelar)}">Cancelar</a>`)
  }

  if (caminho === "/api/v1/auth/keys" && req.method === "POST") {
    const p = lerJson(corpo || "{}") ?? {}
    const desafio = codigos.get(p.code)
    const calculado = createHash("sha256").update(p.code_verifier ?? "").digest("base64url")
    const pkce = !!desafio && desafio === calculado && p.code_challenge_method === "S256"
    registro.trocas.push({ code: p.code, pkce })
    if (!pkce) return json(res, 403, { error: { message: "Invalid code or code_verifier", code: 403 } })
    codigos.delete(p.code)
    const key = `sk-or-v1-espaco-${seq}-0123456789abcdef`
    chaves.add(key)
    return json(res, 200, { key, user_id: "usuario-de-teste" })
  }

  if (caminho === "/api/v1/key" && req.method === "GET") {
    const k = chaveDe(req)
    if (!k || k.includes("invalida")) return json(res, 401, { error: { message: "No auth credentials found", code: 401 } })
    chaves.add(k)
    return json(res, 200, { data: { label: "The Growth", usage: 0, limit: null, is_free_tier: false } })
  }

  if (caminho === "/api/v1/chat/completions" && req.method === "POST") {
    const k = chaveDe(req)
    if (!chaves.has(k)) return json(res, 401, { error: { message: "No auth credentials found", code: 401 } })
    const c = lerJson(corpo || "{}") ?? {}
    const mensagens = c.messages ?? []
    const pergunta = [...mensagens].reverse().find((m) => m.role === "user")
    const imagens = imagensDo(pergunta)
    registro.chamadas.push({
      modelo: c.model,
      chave: k,
      titulo: req.headers["x-title"] ?? null,
      origem: req.headers["http-referer"] ?? null,
      stream: !!c.stream,
      ferramentas: (c.tools ?? []).map((t) => t.function?.name),
      escolha: c.tool_choice ?? null,
      temperatura: c.temperature ?? null,
      usoIncluido: c.usage?.include === true,
      cache: JSON.stringify(mensagens.filter((m) => m.role === "system")).includes("cache_control"),
      papeis: mensagens.map((m) => m.role),
      // O raciocínio que volta numa mensagem do assistente (da volta anterior da mesma resposta).
      raciocinios: mensagens.filter((m) => m.role === "assistant").flatMap((m) => m.reasoning_details ?? []).map((r) => r.signature ?? r.data ?? null),
      imagens: imagens.length,
      imagensComDado: imagens.filter((p) => /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]{40,}/.test(p.image_url?.url ?? "")).length,
    })
    const id = `gen-${++seq}`
    const d = decidir(c)
    return c.stream ? responderEmStream(res, c, id, d) : responderEmJson(res, c, id, d)
  }
  return json(res, 404, { error: { message: "Not Found", code: 404 } })
}
