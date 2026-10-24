// OpenRouter de mentira para o teste de ponta a ponta (PD-088 · PD-089): o login com PKCE, a troca do código pela chave,
// a conferência de uma chave colada e as Chat Completions em stream (SSE) e sem stream, com ferramentas, raciocínio e o
// uso com custo e cache, como a API real. Responde pelo nome das ferramentas que a requisição oferece:
//   `entregar` (agente, entrega)  1ª volta: consultar_midia + detalhar_midia (sem a Meta Ads, direto do print) · com
//                                 propor_redistribuicao, a proposta de verba da campanha mais cara para a mais barata ·
//                                 por fim: entregar, com o CPA lido e a tabela das campanhas (ou o que o print mostra)
//   `pronto_para_entregar`        conversa com um agente do Marketing OS antes da entrega: lê as campanhas com
//                                 detalhar_midia, diz o que vai entregar e mostra o botão; sem a Meta Ads, lê o print
//                                 (sem print, pede o print, sem botão); depois da entrega, a pergunta segue como a do
//                                 Copiloto (consultar_midia e responder)
//   `responder` (Copiloto)        1ª volta: consultar_midia + buscar_achados (com imagem, só consultar_midia, para
//                                 comparar o print com a Meta Ads) · 2ª: responder, com o CPA lido (e o que o print mostra);
//                                 sem a Meta Ads conectada e com imagem, responde só pelo print, sem consultar nada
//   `montar_dashboard`            Criar dashboard por prompt: os números do período e o custo por campanha (pedido de
//                                 GA4 ou loja: falta_fonte · pedido vago: perguntar); no editor, com uma peça
//                                 selecionada, o dashboard com os ids e só ela com o título mudado (PD-210)
//   `montar_relatorio`            Criar relatório conversando (PD-147): pedido "diretoria" monta o rascunho; outro pergunta
//                                 para quem é (`perguntar_sobre_o_relatorio`)
//   `escrever_leitura_do_relatorio` a leitura do relatório para quem lê
//   `propor_metas`                metas por conversa (PD-150): CPM de R$ 1.000 e CTR de 0,1%, pelo histórico
//   `propor_taxonomia`            a taxonomia das campanhas (PD-151): "Vendas · {nome}", tipo vendas
//   sem ferramenta, do link       o chat do link público (PD-146): uma resposta que cita o dashboard
//   `dar_titulo`                  o título da conversa com o agente
//   `encaminhar_pedido`           a porta de entrada dos agentes: verba e campanhas → media-plan; "quanto…" → copiloto
//   `escrever_leitura`            a leitura do achado, citando o maior conjunto do detalhe
//   `escrever_insights`           um Pode melhorar e um Indo bem
//   `analisar_criativo`           a análise do criativo, com o título do anúncio no resumo
//   `ler_criativos`               a leitura dos criativos da campanha, com um tipo novo para testar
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

/** Os últimos 30 dias até ontem, em Brasília: o período que os agentes leem quando o pedido não diz outro. */
function ultimos30() {
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
  const dia = (n) => {
    const d = new Date(`${hoje}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() + n)
    return d.toISOString().slice(0, 10)
  }
  return { de: dia(-30), ate: dia(-1) }
}

/** O que o print de teste mostra (a falsa não lê pixels: o roteiro manda sempre o mesmo print das campanhas). */
const DO_PRINT = { investimento: "R$ 1.234", compras: 56, cpa: "R$ 22,04" }

/** Os resultados das ferramentas desta volta: as mensagens `tool` depois da última do assistente. */
function lidosDaVolta(mensagens) {
  const desde = mensagens.findLastIndex((m) => m.role === "assistant")
  return mensagens.slice(desde + 1).filter((m) => m.role === "tool").map((m) => lerJson(typeof m.content === "string" ? m.content : textoDo(m)))
}

/** Tudo o que as ferramentas leram desde a mensagem da pessoa (a entrega lê em mais de uma volta). */
function lidosDesdeAPergunta(mensagens) {
  const desde = mensagens.findLastIndex((m) => m.role === "user")
  return mensagens.slice(desde + 1).filter((m) => m.role === "tool").map((m) => lerJson(typeof m.content === "string" ? m.content : textoDo(m)))
}

/** As campanhas que detalhar_midia leu, da mais cara (CPA) para a mais barata; só as que têm resultado. */
function campanhasLidas(lidos) {
  const linhas = lidos.find((x) => Array.isArray(x?.linhas))?.linhas ?? []
  const custo = (l) => (l.atual?.cpa ?? l.atual?.cpl ?? null)
  return linhas.filter((l) => custo(l) !== null).sort((a, b) => custo(b) - custo(a)).map((l) => ({ id: l.id, nome: l.nome, custo: custo(l), investimento: l.atual?.investimento ?? 0 }))
}

/**
 * Um agente do Marketing OS (PD-085 · PD-090), pelo momento que as ferramentas dizem: `entregar` é a entrega (depois do
 * botão com o preço); `pronto_para_entregar` sem `responder`, a conversa antes da entrega; com `responder`, depois dela.
 */
function decidirAgente(ferramentas, mensagens) {
  const ultima = mensagens[mensagens.length - 1]
  const pergunta = [...mensagens].reverse().find((m) => m.role === "user")
  const imagens = imagensDo(pergunta).length
  const comMidia = ferramentas.has("detalhar_midia")
  const periodo = { ...ultimos30(), comparar: "anterior" }
  const primeira = ultima?.role !== "tool"
  const lidos = primeira ? [] : lidosDesdeAPergunta(mensagens)
  const midia = lidos.find((x) => x?.total)
  const custo = midia?.total?.cpa !== undefined ? "CPA" : "CPL"
  const campanhas = campanhasLidas(lidos)

  if (ferramentas.has("entregar")) {
    // 1ª volta: os números da conta (sem a Meta Ads, a entrega sai do print). Com a proposta de verba disponível, ela
    // vem antes da entrega (instrucoes.ts › entrega), uma vez.
    if (primeira && comMidia) return { chamadas: [["consultar_midia", periodo], ["detalhar_midia", { nivel: "campanha", ...periodo }]] }
    const jaPropos = mensagens.some((m) => m.role === "assistant" && (m.tool_calls ?? []).some((t) => t.function?.name === "propor_redistribuicao"))
    if (ferramentas.has("propor_redistribuicao") && !jaPropos && campanhas.length >= 2) {
      const [cara, barata] = [campanhas[0], campanhas[campanhas.length - 1]]
      return { chamadas: [["propor_redistribuicao", { de: cara.id, para: barata.id, valorPorDia: 20, motivo: `${custo} de ${cara.nome} em ${brl(cara.custo)} contra ${brl(barata.custo)} de ${barata.nome} nos últimos 30 dias.`, estimativa: "Estimativa: de 2 a 4 resultados a mais por semana." }]] }
    }
    const ajuste = /ajuste: "([^"]+)"/.exec(textoDo(pergunta))?.[1]
    const dado = comMidia
      ? `${custo} ${brl(midia?.total?.[custo.toLowerCase()])} nos últimos 30 dias, ${pct(midia?.variacaoEmPct?.[custo.toLowerCase()]) || "sem comparação"} contra os 30 anteriores, com ${brl(midia?.total?.investimento)} investidos.`
      : `No print: investimento de ${DO_PRINT.investimento}, ${DO_PRINT.compras} compras e CPA de ${DO_PRINT.cpa}.`
    return { chamadas: [["entregar", {
      titulo: comMidia ? "Plano de mídia dos próximos 30 dias" : "Plano de mídia a partir do print",
      resumo: comMidia ? `Mover verba de ${campanhas[0]?.nome ?? "a campanha mais cara"} para ${campanhas.at(-1)?.nome ?? "a mais barata"} e acompanhar o ${custo} por 7 dias.` : "Manter o investimento e testar dois criativos novos na campanha do print.",
      ...(ajuste ? { nota: `Ajuste pedido: ${ajuste}.` } : {}),
      evidencia: { dado, interpretacao: "O custo por resultado subiu mais que o investimento.", recomendacao: "Redistribuir a verba para a campanha de menor custo por resultado." },
      secoes: [
        { titulo: "Campanhas", blocos: [comMidia
          ? { tipo: "tabela", colunas: ["Campanha", "Investimento", custo], linhas: campanhas.map((x) => [x.nome, brl(x.investimento), brl(x.custo)]) }
          : { tipo: "kpis", kpis: [{ rotulo: "Investimento", valor: DO_PRINT.investimento }, { rotulo: "Compras", valor: String(DO_PRINT.compras) }, { rotulo: "CPA", valor: DO_PRINT.cpa }] }] },
        { titulo: "O que fazer", blocos: [{ tipo: "lista", itens: ["Mover R$ 20 por dia para a campanha de menor custo.", "Rever os criativos da campanha mais cara."], numerada: true }] },
      ],
      proximosPassos: ["Acompanhar o custo por resultado em 7 dias."],
      sugestoes: { ajuste: "Deixar mais curto", perguntas: ["qual campanha puxou o custo?"] },
    }]] }
  }

  if (!ferramentas.has("responder")) {
    // Antes da entrega: lê as campanhas e mostra o botão; sem a Meta Ads, trabalha com o print (e pede, se não houver).
    // Com a biblioteca de widgets (PD-141), os criativos do período em cartões, junto da leitura das campanhas.
    if (comMidia && primeira) {
      const { de, ate } = ultimos30()
      return { chamadas: [["detalhar_midia", { nivel: "campanha", ...periodo }], ...(ferramentas.has("mostrar_widget") ? [["mostrar_widget", { tipo: "grade_criativos", titulo: "Os criativos do período", de, ate }]] : [])] }
    }
    if (comMidia) {
      const nomes = campanhas.map((x) => x.nome).join(" e ")
      return { texto: `Li as campanhas dos últimos 30 dias: ${nomes}. Vou montar o plano com a redistribuição entre elas.`, chamadas: [["pronto_para_entregar", { resumo: `Plano de mídia com a redistribuição entre ${nomes}` }]] }
    }
    if (!imagens) return { texto: "Para analisar as campanhas sem a Meta Ads conectada, mande o print do Gerenciador de Anúncios com investimento, resultados e custo por resultado." }
    return { texto: `No print: ${DO_PRINT.investimento} investidos, ${DO_PRINT.compras} compras e CPA de ${DO_PRINT.cpa}. Vou montar o plano a partir dele.`, chamadas: [["pronto_para_entregar", { resumo: "Plano de mídia a partir do print das campanhas" }]] }
  }
  return null
}

/** Criar dashboard por prompt (PD-091): monta, pergunta ou diz a fonte que falta. */
function decidirDashboard(mensagens) {
  const texto = textoDo([...mensagens].reverse().find((m) => m.role === "user"))
  const pedido = /Pedido: ([\s\S]*)$/.exec(texto)?.[1]?.trim() ?? texto
  if (/\b(GA4|loja|shopify)\b/i.test(pedido)) return { chamadas: [["falta_fonte", { fonte: /GA4/i.test(pedido) ? "ga4" : "loja", texto: "Esse pedido depende de dado que a Meta Ads não tem." }]] }
  if (pedido.length < 12) return { chamadas: [["perguntar", { texto: "O que você quer acompanhar?", sugestoes: ["cpa por campanha", "investimento por dia"] }]] }
  const mudar = /Dashboard atual \(para mudar\)/.test(texto)
  const peca = (p) => ({ id: null, largura: 12, dimensao: null, ordem: null, limite: null, filtro_nome: null, filtro_status: null, filtro_tipo: null, visual: null, metrica_sua: null, ...p })
  // A métrica sua (PD-213): o id da primeira da lista "Métricas suas" das instruções, numa peça por campanha.
  const sistema = mensagens.filter((m) => m.role === "system").map(textoDo).join("\n")
  const sua = /Métricas suas[^\n]*\n- ([0-9a-f-]{36}): ([^,]+),/.exec(sistema)
  if (/m[eé]trica sua/i.test(pedido) && sua)
    return { chamadas: [["montar_dashboard", {
      titulo: sua[2],
      descricao: "A métrica sua por campanha.",
      resumo: `Montei ${sua[2]} no período e por campanha.`,
      pecas: [
        peca({ tipo: "numeros", titulo: sua[2], metricas: ["resultados"], metrica_sua: sua[1] }),
        peca({ tipo: "barras", titulo: `${sua[2]} por campanha`, metricas: ["resultados"], dimensao: "campanha", ordem: "desc", limite: 8, metrica_sua: sua[1] }),
      ],
      sugestoes: [],
    }]] }
  // O editor (PD-210): com uma peça selecionada, devolve o dashboard inteiro com o id de cada peça e muda só o título da
  // selecionada ("… (só esta)"), como a instrução pede.
  const selecionada = /A pessoa selecionou a peça ([a-z0-9-]+)/.exec(texto)?.[1]
  const atualDoPedido = /Dashboard atual \(para mudar\): (.*)$/m.exec(texto)?.[1]
  if (selecionada && atualDoPedido) {
    const atual = JSON.parse(atualDoPedido)
    return { chamadas: [["montar_dashboard", {
      titulo: atual.titulo,
      descricao: atual.descricao || "O dashboard com a peça mudada.",
      resumo: "Mudei só a peça selecionada.",
      pecas: atual.pecas.map((x) => peca({
        id: x.id,
        tipo: x.tipo,
        titulo: x.id === selecionada ? `${x.titulo} (só esta)` : x.titulo,
        largura: x.largura,
        metricas: x.metricas,
        dimensao: x.dimensao ?? null,
        ordem: x.ordem ?? null,
        limite: x.limite ?? null,
        filtro_nome: x.filtro?.nomeContem ?? null,
        filtro_status: x.filtro?.status ?? null,
        filtro_tipo: x.filtro?.tipo ?? null,
        visual: x.visual ?? null,
        metrica_sua: x.formula?.id ?? null,
      })),
      sugestoes: [],
    }]] }
  }
  // Pediu os criativos: os anúncios em cartões, com a miniatura (PD-160), além das peças de sempre.
  const comCriativos = /criativ/i.test(pedido)
  return { chamadas: [["montar_dashboard", {
    titulo: "CPA por campanha",
    descricao: "Investimento, conversões e CPA do período, com o CPA de cada campanha.",
    resumo: mudar ? "Mantive o dashboard e acrescentei o CTR por campanha." : "Montei os totais do período e o CPA por campanha, do menor ao maior.",
    pecas: [
      peca({ tipo: "numeros", titulo: "Resumo do período", metricas: ["investimento", "resultados", "custo"] }),
      peca({ tipo: "barras", titulo: "CPA por campanha, do menor ao maior", metricas: ["custo"], dimensao: "campanha", ordem: "asc", limite: 8 }),
      ...(mudar ? [peca({ tipo: "barras", titulo: "CTR por campanha", metricas: ["ctr"], dimensao: "campanha", ordem: "desc", limite: 8 })] : []),
      ...(comCriativos ? [peca({ tipo: "tabela", titulo: "Os criativos do período", metricas: ["investimento", "custo", "ctr"], dimensao: "anuncio", ordem: "desc", limite: 8, visual: "cartoes" })] : []),
    ],
    sugestoes: ["só as campanhas ativas", "incluir o ctr por campanha"],
  }]] }
}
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
  const sistema = mensagens.filter((m) => m.role === "system").map(textoDo).join("\n")

  if (ferramentas.has("dar_titulo")) {
    const primeira = /Primeira mensagem da pessoa: (.*)/.exec(textoDo([...mensagens].reverse().find((m) => m.role === "user")))?.[1] ?? ""
    return { chamadas: [["dar_titulo", { titulo: /print/i.test(primeira) ? "Plano a partir do print das campanhas" : "Análise das campanhas da Meta" }]] }
  }
  if (ferramentas.has("montar_dashboard")) return decidirDashboard(mensagens)
  if (ferramentas.has("montar_relatorio")) {
    const pedido = textoDo([...mensagens].reverse().find((m) => m.role === "user"))
    if (!/diretoria/i.test(pedido)) return { chamadas: [["perguntar_sobre_o_relatorio", { texto: "Para quem é o relatório?", sugestoes: ["para a diretoria", "para o analista de criativos"] }]] }
    return { chamadas: [["montar_relatorio", {
      nome: "Resultados para a diretoria", publico: "Diretoria", foco: "diretoria", objetivo: "Mostrar se o mês fecha na meta.", escopo: "empresa",
      secoes: ["resumo_executivo", "indicadores_vs_meta", "o_que_mudou"], periodo: "7d", frequencia: "semanal", dia: 1, hora: "08:00",
      resumo: "Montei um relatório semanal para a diretoria, com o resumo, as metas e o que mudou.",
    }]] }
  }
  // O editor do relatório (PD-211 · 08.5): devolve o documento inteiro, com o id de cada bloco; com um bloco selecionado,
  // muda só ele (o texto da IA ganha "Em duas frases."); sem seleção, põe um título no topo.
  if (ferramentas.has("montar_documento")) {
    const pedido = textoDo([...mensagens].reverse().find((m) => m.role === "user"))
    const atual = JSON.parse(/Documento atual \(para mudar\): (.*)$/m.exec(pedido)?.[1] ?? "[]")
    const selecionados = (/A pessoa selecionou os blocos ([^:]+):/.exec(pedido)?.[1] ?? "").split(",").map((x) => x.trim()).filter(Boolean)
    const vazio = { texto: null, instrucao: null, destaque: null, secao: null, peca: null }
    const daIa = (b) => {
      if (b.tipo === "titulo") return { ...vazio, id: b.id, tipo: "titulo", texto: b.texto }
      if (b.tipo === "texto") return b.modo === "ia" ? { ...vazio, id: b.id, tipo: "texto_ia", instrucao: selecionados.includes(b.id) ? `${b.instrucao} Em duas frases.` : b.instrucao, destaque: b.destaque ?? null } : { ...vazio, id: b.id, tipo: "texto", texto: b.texto, destaque: b.destaque ?? null }
      if (b.tipo === "secao") return { ...vazio, id: b.id, tipo: "secao", secao: b.secao }
      const p = b.peca
      return { ...vazio, id: b.id, tipo: "peca", peca: { tipo: p.tipo, titulo: p.titulo, metricas: p.metricas, dimensao: p.dimensao ?? null, ordem: p.ordem ?? null, limite: p.limite ?? null, filtro_tipo: p.filtro?.tipo ?? null, filtro_nome: p.filtro?.nomeContem ?? null, visual: p.visual ?? null } }
    }
    const blocos = atual.map(daIa)
    return { chamadas: [["montar_documento", {
      resumo: selecionados.length ? "Mudei só o bloco selecionado." : "Pus um título no topo do relatório.",
      blocos: selecionados.length ? blocos : [{ ...vazio, id: null, tipo: "titulo", texto: "A semana em resumo" }, ...blocos],
      sugestoes: [],
    }]] }
  }
  // Os textos da IA do relatório em blocos (PD-211): um por bloco pedido, pelo id.
  if (ferramentas.has("escrever_textos_do_relatorio")) {
    const pedido = textoDo([...mensagens].reverse().find((m) => m.role === "user"))
    const ids = [...pedido.split("O relatório:")[0].matchAll(/^- ([a-z0-9-]+): /gm)].map((x) => x[1])
    return { chamadas: [["escrever_textos_do_relatorio", { textos: ids.map((id) => ({ id, texto: `Texto de teste da IA para o bloco ${id}.` })) }]] }
  }
  if (ferramentas.has("escrever_leitura_do_relatorio")) {
    return { chamadas: [["escrever_leitura_do_relatorio", { texto: "Para a diretoria: o período fechou com os números do relatório; acompanhe o CPA contra a meta do mês.", destaques: ["Leitura de teste para quem lê"] }]] }
  }
  // A etapa 3 do projeto do Mercado e as perguntas do Monitor de GEO (PD-118 · PD-159): dois temas com 5 perguntas.
  if (ferramentas.has("sugerir_perguntas")) {
    const perguntas = (tema) => [1, 2, 3, 4, 5].map((n) => `Qual a melhor opção de ${tema} número ${n} para comprar no Brasil?`)
    return { chamadas: [["sugerir_perguntas", { temas: [{ nome: "Moda praia", perguntas: perguntas("moda praia") }, { nome: "Camisetas básicas", perguntas: perguntas("camiseta básica") }] }]] }
  }
  // A conversa do dossiê (Configurações › Contexto da empresa · PD-129): a primeira pergunta.
  if (ferramentas.has("conduzir_conversa")) return { chamadas: [["conduzir_conversa", { resposta: "O que a Loja Teste vende, e para quem?", dossie: {}, pronto: false }]] }
  if (ferramentas.has("propor_metas")) {
    // A primeira proposta sai da faixa do histórico (CPM de R$ 1.000 numa conta de dezenas · PD-206): a API recusa e a
    // IA propõe de novo, pela sugestão do histórico que vem nas instruções.
    const recusada = lidosDesdeAPergunta(mensagens).some((r) => JSON.stringify(r ?? "").includes("Fora da faixa"))
    if (!recusada)
      return { chamadas: [["propor_metas", { texto: "Proponho duas metas pelo seu histórico.", metas: [
        { metrica: "cpm", alvo: 1000, porque: "O CPM do mês passado ficou bem abaixo disso." },
        { metrica: "ctr", alvo: 0.1, porque: "O CTR do mês passado ficou acima disso." },
      ] }]] }
    const sugestao = (id) => Number(new RegExp(`- ${id}: .*? sugestão ([0-9.]+)`).exec(sistema)?.[1] ?? 0)
    return { chamadas: [["propor_metas", { texto: "Proponho duas metas pelo seu histórico.", metas: [
      { metrica: "cpm", alvo: Math.round(sugestao("cpm") * 150) / 100, porque: "Um teto folgado sobre o CPM do mês passado." },
      { metrica: "ctr", alvo: sugestao("ctr"), porque: "O CTR do mês passado com 5% de melhora." },
    ] }]] }
  }
  if (ferramentas.has("propor_taxonomia")) {
    const linhas = textoDo([...mensagens].reverse().find((m) => m.role === "user")).split("\n").map((l) => /^- ([^:]+): "([^"]*)"/.exec(l)).filter(Boolean)
    return { chamadas: [["propor_taxonomia", { itens: linhas.map(([, id, nome]) => ({ id, nome: `Vendas · ${nome}`, tipo: "vendas" })) }]] }
  }
  if (!ferramentas.size && /compartilhou por link/.test(sistema)) return { texto: "Pelo dashboard, a Prospecção puxou o resultado no período (resposta do link)." }
  if (ferramentas.has("encaminhar_pedido")) {
    // A porta de entrada dos agentes (PD-141): verba e campanhas ao analista de mídia; pergunta de número ao copiloto.
    const pedido = /Pedido: ([\s\S]*)$/.exec(textoDo([...mensagens].reverse().find((m) => m.role === "user")))?.[1] ?? ""
    const destino = /^quanto|^como (foi|est)/i.test(pedido.trim()) ? "copiloto" : /verba|or[cç]amento|campanhas/i.test(pedido) ? "media-plan" : "copiloto"
    return { chamadas: [["encaminhar_pedido", { destino, motivo: "Pelo pedido." }]] }
  }
  if (ferramentas.has("entregar") || ferramentas.has("pronto_para_entregar")) {
    const d = decidirAgente(ferramentas, mensagens)
    if (d) return d
  }

  if (ferramentas.has("escrever_leitura")) {
    const ctx = contexto()
    const maior = ctx.detalhe?.atual?.[0]?.nome ?? ctx.achado?.entidade
    return { chamadas: [["escrever_leitura", {
      interpretacao: `${ctx.achado?.titulo}: o investimento subiu e as compras ficaram parecidas.`,
      hipotese: `O conjunto ${maior} pode estar pagando mais caro no leilão.`,
      recomendacao: `Revisar o orçamento de ${maior} e acompanhar o CPA dos próximos 7 dias.`,
    }]] }
  }

  // A análise do criativo (PD-155): lê o título do anúncio do pedido; sem vídeo, transcrição null.
  if (ferramentas.has("analisar_criativo")) {
    const pedido = textoDo([...mensagens].reverse().find((m) => m.role === "user"))
    const titulo = /Título: (.*)/.exec(pedido)?.[1] ?? "o anúncio"
    return { chamadas: [["analisar_criativo", {
      angulos: ["Frete grátis", "Coleção nova"], formato: "Foto de produto com oferta", gancho: "Oferta logo na primeira linha",
      elementos: ["Produto", "Texto na tela"], cta: "Comprar agora", gatilhos: ["Oferta", "Novidade"],
      dorOuOferta: "Frete grátis acima de R$ 199", frenteAoIcp: "Fala de preço e frete, o que conversa com quem compra pela internet.",
      resumo: `O anúncio abre com ${titulo} e usa o frete grátis como promessa. Termina pedindo a compra.`, transcricao: null,
    }]] }
  }

  // A leitura dos criativos da campanha (PD-156): um tipo novo para testar, sem cruzamento (a falsa tem um conjunto só).
  if (ferramentas.has("ler_criativos")) {
    return { chamadas: [["ler_criativos", {
      interesse: "Vídeo 1 chama a atenção com o CTR da campanha.", intencao: "Quem clica no Vídeo 1 compra na média da campanha.",
      parar: [], testar: [{ tipo: "Vídeo com depoimento de cliente", porque: "A campanha só testa um formato." }], cruzamentos: [],
    }]] }
  }

  if (ferramentas.has("escrever_insights")) {
    const ctx = contexto()
    const campanhas = ctx.semana?.campanhas ?? []
    const barata = [...campanhas].filter((x) => x.resultado > 0).sort((a, b) => a.investimento / a.resultado - b.investimento / b.resultado)[0]
    const itens = []
    if (barata) itens.push({ grupo: "melhorar", titulo: `${barata.nome} com o menor CPA`, dado: `CPA ${brl(barata.investimento / barata.resultado)} nos últimos 7 dias`, recomendacao: `Testar mais orçamento em ${barata.nome}.`, campanha: barata.id })
    itens.push(comNulos(c, { grupo: "bem", titulo: "CTR estável", dado: "CTR parecido nas duas semanas, com mais investimento", metrica: "ctr" }, ["recomendacao", "campanha"]))
    return { chamadas: [["escrever_insights", { itens }]] }
  }

  if (ferramentas.has("responder")) {
    const pergunta = [...mensagens].reverse().find((m) => m.role === "user")
    const imagens = imagensDo(pergunta).length
    const lidas = imagens === 1 ? "1 imagem lida" : `${imagens} imagens lidas`
    // A pergunta sobre os criativos (PD-160): os cartões com a miniatura (mostrar_widget), depois a resposta curta.
    if (/criativ/i.test(textoDo(pergunta)) && ferramentas.has("mostrar_widget")) {
      if (!mensagens.some((m) => (m.tool_calls ?? []).some((t) => t.function?.name === "mostrar_widget"))) {
        const { de, ate } = ultimos30()
        return { chamadas: [["mostrar_widget", { tipo: "grade_criativos", titulo: "Os criativos do período", de, ate, metricas: ["investimento", "resultados", "custo"], limite: 6 }]] }
      }
      return { chamadas: [["responder", comNulos(c, {
        dado: "Os criativos do período estão nos cartões, com a miniatura de cada anúncio e o custo de cada um.",
        periodo: "últimos 30 dias",
        semDado: false,
        sugestoes: ["qual criativo pausar?"],
      }, OPCIONAIS_DA_RESPOSTA)]] }
    }
    if (ultima?.role !== "tool") {
      const texto = textoDo(pergunta)
      if (/vendas da loja/i.test(texto)) {
        return { chamadas: [["responder", comNulos(c, { dado: "A loja não está conectada: as vendas dela não chegam à The Growth. Conecte a loja em Integrações.", periodo: "", semDado: true, sugestoes: [] }, OPCIONAIS_DA_RESPOSTA)]] }
      }
      // Sem a Meta Ads conectada (copiloto.ts), a resposta sai do print, sem consultar a mídia (que viria vazia).
      if (imagens && /Meta Ads ainda não está conectada/.test(sistema)) {
        return { chamadas: [["responder", comNulos(c, {
          dado: `No print: investimento de ${DO_PRINT.investimento}, ${DO_PRINT.compras} compras e CPA de ${DO_PRINT.cpa} (${lidas}). A Meta Ads não está conectada: os números da conta entram quando ela estiver.`,
          kpis: [{ rotulo: "CPA", valor: DO_PRINT.cpa }],
          periodo: "do print",
          semDado: false,
          sugestoes: ["como conectar a meta ads?"],
        }, OPCIONAIS_DA_RESPOSTA)]] }
      }
      // O período vem no pedido (Perguntar à IA, resumo da IA); o agente não diz: os últimos 30 dias até ontem.
      const [, de, ate] = texto.match(/\((\d{4}-\d{2}-\d{2}) a (\d{4}-\d{2}-\d{2})/) ?? []
      const midia = ["consultar_midia", { ...(de ? { de, ate } : ultimos30()), comparar: "anterior" }]
      return { chamadas: imagens || !ferramentas.has("buscar_achados") ? [midia] : [midia, ["buscar_achados", {}]] }
    }
    const midia = lidosDaVolta(mensagens).find((x) => x?.total)
    const custo = midia?.total?.cpa !== undefined ? "cpa" : "cpl"
    const atual = midia?.total?.[custo]
    const variacao = midia?.variacaoEmPct?.[custo]
    // O resumo da consulta: "periodo" no Copiloto, "período" nos agentes (ferramentas.ts › EstiloDoResumo).
    const periodo = midia?.resumo?.periodo ?? midia?.resumo?.["período"] ?? ""
    const lido = `${custo.toUpperCase()} ${brl(atual)} em ${periodo || "período"}${variacao !== null && variacao !== undefined ? `, ${pct(variacao)}` : ""}.`
    return { chamadas: [["responder", comNulos(c, {
      dado: imagens ? `No print: investimento de R$ 1.234 e 56 compras (${lidas}). Na Meta Ads, ${lido}` : lido,
      interpretacao: "O investimento subiu mais que o resultado.",
      kpis: [comNulos(c, { rotulo: custo.toUpperCase(), valor: brl(atual), ...(variacao !== null && variacao !== undefined ? { variacao: pct(variacao) } : {}) }, ["variacao"])],
      periodo,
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

/**
 * O que o modelo pensa antes de escrever, e que conta no teto de saída (`max_tokens`), como no Haiku 5.5 de verdade: com
 * um teto abaixo disso mais a resposta, a resposta volta vazia, cortada (`length`). O link público caiu nisso com 1.200.
 */
const PENSAMENTO = 1500
const cortadoPeloTeto = (c) => {
  const limite = c.max_tokens ?? c.max_completion_tokens
  return Number.isFinite(limite) && limite < PENSAMENTO + 300 ? limite : null
}

function usoDe(c, d) {
  // A partir da segunda chamada da mesma conversa, o começo do prompt vem do cache.
  const cache = (c.messages ?? []).length > 2 ? 900 : 0
  if (d?.cortado) return { prompt_tokens: 1200, completion_tokens: d.cortado, total_tokens: 1200 + d.cortado, prompt_tokens_details: { cached_tokens: cache }, completion_tokens_details: { reasoning_tokens: d.cortado }, cost: 0.0042 }
  return { prompt_tokens: 1200, completion_tokens: 180, total_tokens: 1380, prompt_tokens_details: { cached_tokens: cache }, completion_tokens_details: { reasoning_tokens: 40 }, cost: 0.0042 }
}

const fimDa = (d, chamadas) => (d.cortado ? "length" : chamadas ? "tool_calls" : "stop")

function responderEmJson(res, c, id, d) {
  const chamadas = (d.chamadas ?? []).map(([name, input], i) => ({ id: `call_${seq}_${i}`, type: "function", function: { name, arguments: JSON.stringify(input) } }))
  json(res, 200, {
    id,
    provider: "Teste",
    model: c.model,
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    choices: [{ index: 0, message: { role: "assistant", content: d.texto ?? null, ...(chamadas.length ? { tool_calls: chamadas } : {}), reasoning_details: raciocinioDe(c.model, id) }, finish_reason: fimDa(d, chamadas.length > 0) }],
    usage: usoDe(c, d),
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
  delta({}, fimDa(d, !!d.chamadas?.length))
  pedaco([], { usage: usoDe(c, d) })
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
      limite: c.max_tokens ?? c.max_completion_tokens ?? null,
      imagens: imagens.length,
      imagensComDado: imagens.filter((p) => /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]{40,}/.test(p.image_url?.url ?? "")).length,
    })
    const id = `gen-${++seq}`
    const cortado = cortadoPeloTeto(c)
    const d = cortado ? { cortado } : decidir(c)
    return c.stream ? responderEmStream(res, c, id, d) : responderEmJson(res, c, id, d)
  }
  return json(res, 404, { error: { message: "Not Found", code: 404 } })
}
