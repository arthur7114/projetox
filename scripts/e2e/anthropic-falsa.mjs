// Anthropic de mentira para o teste de ponta a ponta (fase 4 · PD-084): a parte da Messages API que a IA usa, em stream
// (SSE) e sem stream, com raciocínio assinado, ferramentas e uso com cache, como a API real. Responde pelo que a
// requisição oferece:
//   ferramenta `responder` (Copiloto)      1ª volta: consultar_midia + buscar_achados · 2ª: responder, com o CPA lido
//   ferramenta `escrever_leitura`          a leitura do achado, citando o maior conjunto do detalhe
//   ferramenta `escrever_insights`         um Pode melhorar e um Indo bem
// Pergunta sobre a loja ("vendas da loja") responde sem dado, sem consultar nada. `GET /anthropic/registro` devolve o
// que a API pediu, para o roteiro conferir (modelo, esforço, cache, sem temperatura nem ferramenta forçada).

const CHAVE = "chave-de-teste-da-anthropic"
const registro = []
let seq = 0

const json = (res, status, corpo) => {
  res.writeHead(status, { "content-type": "application/json" })
  res.end(JSON.stringify(corpo))
}

const textoDo = (m) => (typeof m.content === "string" ? m.content : (m.content ?? []).filter((b) => b.type === "text").map((b) => b.text).join("\n"))
const resultados = (m) => (Array.isArray(m?.content) ? m.content.filter((b) => b.type === "tool_result") : [])
const conteudoDo = (r) => {
  const c = typeof r.content === "string" ? r.content : (r.content ?? []).map((b) => b.text ?? "").join("")
  try {
    return JSON.parse(c)
  } catch {
    return null
  }
}
const brl = (n) => `R$ ${Number(n ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`

/** O que responder: uma lista de blocos tool_use (nome, entrada) e o motivo da parada. */
function decidir(corpo) {
  const ferramentas = new Set((corpo.tools ?? []).map((t) => t.name))
  const ultima = corpo.messages[corpo.messages.length - 1]

  if (ferramentas.has("escrever_leitura")) {
    const ctx = JSON.parse(textoDo(ultima).replace(/^[\s\S]*?\n\n/, ""))
    const maior = ctx.detalhe?.atual?.[0]?.nome ?? ctx.achado.entidade
    return [["escrever_leitura", {
      interpretacao: `${ctx.achado.titulo}: o investimento subiu e as compras ficaram parecidas.`,
      hipotese: `O conjunto ${maior} pode estar pagando mais caro no leilão.`,
      recomendacao: `Revisar o orçamento de ${maior} e acompanhar o CPA dos próximos 7 dias.`,
    }]]
  }

  if (ferramentas.has("escrever_insights")) {
    const ctx = JSON.parse(textoDo(ultima).replace(/^[\s\S]*?\n\n/, ""))
    const campanhas = ctx.semana?.campanhas ?? []
    const barata = [...campanhas].filter((c) => c.resultado > 0).sort((a, b) => a.investimento / a.resultado - b.investimento / b.resultado)[0]
    const itens = []
    if (barata) itens.push({ grupo: "melhorar", titulo: `${barata.nome} com o menor CPA`, dado: `CPA ${brl(barata.investimento / barata.resultado)} nos últimos 7 dias`, recomendacao: `Testar mais orçamento em ${barata.nome}.`, campanha: barata.id })
    itens.push({ grupo: "bem", titulo: "CTR estável", dado: "CTR parecido nas duas semanas, com mais investimento" })
    return [["escrever_insights", { itens }]]
  }

  if (ferramentas.has("responder")) {
    const feitos = resultados(ultima)
    if (feitos.length === 0) {
      const pergunta = textoDo(ultima)
      if (/vendas da loja/i.test(pergunta)) {
        return [["responder", { dado: "A loja não está conectada: as vendas dela não chegam à The Growth. Conecte a loja em Integrações.", periodo: "", semDado: true, sugestoes: [] }]]
      }
      const [, de, ate] = pergunta.match(/\((\d{4}-\d{2}-\d{2}) a (\d{4}-\d{2}-\d{2})/) ?? []
      return [["consultar_midia", { de, ate, comparar: "anterior" }], ["buscar_achados", {}]]
    }
    const midia = feitos.map(conteudoDo).find((x) => x?.total)
    const custo = midia?.total?.cpa !== undefined ? "cpa" : "cpl"
    const atual = midia?.total?.[custo]
    const variacao = midia?.variacaoEmPct?.[custo]
    return [["responder", {
      dado: `${custo.toUpperCase()} ${brl(atual)} em ${midia?.resumo?.periodo ?? "período"}${variacao !== null && variacao !== undefined ? `, ${variacao > 0 ? "+" : "−"}${Math.abs(variacao)}%` : ""}.`,
      interpretacao: "O investimento subiu mais que o resultado.",
      kpis: [{ rotulo: custo.toUpperCase(), valor: brl(atual), ...(variacao !== null && variacao !== undefined ? { variacao: `${variacao > 0 ? "+" : "−"}${Math.abs(variacao)}%` } : {}) }],
      periodo: midia?.resumo?.periodo ?? "",
      semDado: false,
      sugestoes: ["qual campanha puxou o custo?", "como está o mês?"],
    }]]
  }
  return []
}

function mensagem(corpo, blocos) {
  const id = `msg_${++seq}`
  const conteudo = [
    { type: "thinking", thinking: "", signature: `assinatura-${id}` },
    ...blocos.map(([name, input], i) => ({ type: "tool_use", id: `toolu_${seq}_${i}`, name, input })),
  ]
  const usage = { input_tokens: 1200, output_tokens: 180, cache_creation_input_tokens: corpo.messages.length <= 1 ? 900 : 0, cache_read_input_tokens: corpo.messages.length > 1 ? 900 : 0 }
  return { id, type: "message", role: "assistant", model: corpo.model, content: conteudo, stop_reason: blocos.length ? "tool_use" : "end_turn", stop_sequence: null, usage }
}

function sse(res, m) {
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" })
  const ev = (tipo, dado) => res.write(`event: ${tipo}\ndata: ${JSON.stringify({ type: tipo, ...dado })}\n\n`)
  ev("message_start", { message: { ...m, content: [], stop_reason: null, usage: { ...m.usage, output_tokens: 1 } } })
  m.content.forEach((b, index) => {
    if (b.type === "thinking") {
      ev("content_block_start", { index, content_block: { type: "thinking", thinking: "", signature: "" } })
      ev("content_block_delta", { index, delta: { type: "signature_delta", signature: b.signature } })
    } else {
      ev("content_block_start", { index, content_block: { type: "tool_use", id: b.id, name: b.name, input: {} } })
      const s = JSON.stringify(b.input)
      for (let i = 0; i < s.length; i += 40) ev("content_block_delta", { index, delta: { type: "input_json_delta", partial_json: s.slice(i, i + 40) } })
    }
    ev("content_block_stop", { index })
  })
  ev("message_delta", { delta: { stop_reason: m.stop_reason, stop_sequence: null }, usage: { output_tokens: m.usage.output_tokens } })
  ev("message_stop", {})
  res.end()
}

export function anthropic(req, res, url, corpo) {
  if (url.pathname === "/anthropic/registro") return json(res, 200, registro)
  if (url.pathname !== "/anthropic/v1/messages" || req.method !== "POST") return json(res, 404, {})
  if (req.headers["x-api-key"] !== CHAVE) return json(res, 401, { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } })
  const c = JSON.parse(corpo || "{}")
  registro.push({
    modelo: c.model,
    ferramentas: (c.tools ?? []).map((t) => t.name),
    esforco: c.output_config?.effort ?? null,
    temperatura: c.temperature ?? null,
    escolha: c.tool_choice?.type ?? null,
    cache: JSON.stringify(c.system ?? "").includes("cache_control"),
    // Raciocínio de uma volta anterior da mesma resposta volta assinado; de outra pergunta, nunca (só texto).
    raciocinios: c.messages.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((b) => b.type === "thinking").map((b) => b.signature),
    mensagens: c.messages.length,
  })
  if (c.temperature !== undefined || ["any", "tool"].includes(c.tool_choice?.type)) {
    return json(res, 400, { type: "error", error: { type: "invalid_request_error", message: "temperature/forced tool_choice not supported for this model" } })
  }
  const m = mensagem(c, decidir(c))
  return c.stream ? sse(res, m) : json(res, 200, m)
}
