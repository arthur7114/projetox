// Meta de mentira para o teste de ponta a ponta (fase 2): o login (Permitir ou Cancelar) e a parte da Graph API que a
// API lê. Confere app, segredo, código e token como a Meta; `POST /meta/controle` liga falhas (token revogado,
// erro temporário) e `GET /meta/registro` devolve o que a API pediu, para o roteiro conferir.

const APP_ID = "app-de-teste"
const SEGREDO = "segredo-da-meta"
const CODIGO = "codigo-de-teste"
const CURTO = "token-curto-de-teste"
const LONGO = "token-longo-de-teste"

const controle = { revogado: false, falhar: false }
const registro = { login: [], trocas: [], insights: [], publico: [] }

const CONTAS = [
  { id: "act_111", name: "Loja Teste Principal", currency: "BRL", timezone_name: "America/Sao_Paulo", account_status: 1 },
  { id: "act_222", name: "Loja Teste Antiga", currency: "BRL", timezone_name: "America/Sao_Paulo", account_status: 101 },
  { id: "act_333", name: "Loja Teste Marketplace", currency: "BRL", timezone_name: "America/Sao_Paulo", account_status: 1 },
]
// Duas campanhas por conta na lista (em duas páginas na act_111) e uma arquivada que só aparece nas métricas.
const CAMPANHAS = {
  act_111: [
    { id: "111-c1", name: "Prospecção", effective_status: "ACTIVE", objective: "OUTCOME_SALES", daily_budget: "15000" },
    { id: "111-c2", name: "Remarketing", effective_status: "PAUSED", objective: "OUTCOME_SALES", daily_budget: "5000" },
  ],
  act_333: [{ id: "333-c1", name: "Marketplace", effective_status: "ACTIVE", objective: "OUTCOME_SALES" }],
}
const ANUNCIOS = {
  act_111: [
    { campanha: "111-c1", conjunto: "111-s1", anuncio: "111-a1", nomes: ["Prospecção", "Interesses", "Vídeo 1"], desde: 60 },
    { campanha: "111-c2", conjunto: "111-s2", anuncio: "111-a2", nomes: ["Remarketing", "Visitantes", "Carrossel"], desde: 30 },
    { campanha: "111-c9", conjunto: "111-s9", anuncio: "111-a9", nomes: ["Black Friday 2025", "Todos", "Oferta"], desde: 330, ate: 300 },
  ],
  act_333: [{ campanha: "333-c1", conjunto: "333-s1", anuncio: "333-a1", nomes: ["Marketplace", "Amplo", "Catálogo"], desde: 10 }],
}

const json = (res, status, corpo) => {
  res.writeHead(status, { "content-type": "application/json" })
  res.end(JSON.stringify(corpo))
}
const erro = (res, code, message, subcode) => json(res, 400, { error: { message, type: "OAuthException", code, error_subcode: subcode, fbtrace_id: "teste" } })

// O dia de hoje em Brasília, como o banco e a API: em UTC, depois das 21 h o "hoje" da Meta de mentira já era amanhã e os
// últimos 7 dias da Prospecção saíam da janela da regra D2.
const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" })
const diasAtras = (dia) => Math.round((Date.parse(`${hoje()}T00:00:00Z`) - Date.parse(`${dia}T00:00:00Z`)) / 86_400_000)
function* diasEntre(de, ate) {
  for (let d = new Date(`${de}T00:00:00Z`); d <= new Date(`${ate}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) yield d.toISOString().slice(0, 10)
}

function login(res, url) {
  const q = url.searchParams
  registro.login.push({ client_id: q.get("client_id"), redirect_uri: q.get("redirect_uri"), scope: q.get("scope"), config_id: q.get("config_id") })
  const volta = new URL(q.get("redirect_uri"))
  volta.searchParams.set("state", q.get("state") ?? "")
  const permitir = new URL(volta)
  permitir.searchParams.set("code", CODIGO)
  const cancelar = new URL(volta)
  cancelar.searchParams.set("error", "access_denied")
  cancelar.searchParams.set("error_reason", "user_denied")
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
  res.end(`<!doctype html><meta charset="utf-8"><title>Meta de teste</title><h1>Meta de teste</h1>
<p>${q.get("client_id") === APP_ID ? "The Growth pede acesso às contas de anúncios." : "app desconhecido"}</p>
<a href="${permitir}">Permitir</a> <a href="${cancelar}">Cancelar</a>`)
}

function graph(res, url) {
  const q = url.searchParams
  const caminho = url.pathname.replace(/^\/meta\/graph\/v[\d.]+/, "")
  if (caminho === "/oauth/access_token") {
    if (q.get("client_id") !== APP_ID || q.get("client_secret") !== SEGREDO) return erro(res, 101, "Error validating application")
    if (q.get("grant_type") === "fb_exchange_token") {
      if (q.get("fb_exchange_token") !== CURTO) return erro(res, 190, "Invalid OAuth access token")
      return json(res, 200, { access_token: LONGO, token_type: "bearer", expires_in: 5_184_000 })
    }
    registro.trocas.push({ code: q.get("code"), redirect_uri: q.get("redirect_uri") })
    if (q.get("code") !== CODIGO) return erro(res, 100, "Invalid verification code format")
    return json(res, 200, { access_token: CURTO, token_type: "bearer", expires_in: 5400 })
  }

  if (q.get("access_token") !== LONGO || controle.revogado) return erro(res, 190, "Error validating access token: The user has not authorized application", 458)
  if (controle.falhar) return json(res, 500, { error: { message: "Service temporarily unavailable", type: "OAuthException", code: 2, is_transient: true } })

  if (caminho === "/me/adaccounts") return json(res, 200, { data: CONTAS, paging: {} })
  const m = caminho.match(/^\/(act_\d+)\/(campaigns|adsets|ads|insights)$/)
  if (!m) return erro(res, 803, `caminho desconhecido ${caminho}`)
  const [, conta, borda] = m
  const anuncios = ANUNCIOS[conta] ?? []
  if (borda === "campaigns") {
    const todas = CAMPANHAS[conta] ?? []
    // Página 1 com um item e `paging.next`: a API precisa seguir o cursor.
    if (!q.get("after") && todas.length > 1) {
      const proxima = new URL(url.href.replace(/^http:\/\/x/, "http://127.0.0.1:54321"))
      proxima.searchParams.set("after", "p2")
      return json(res, 200, { data: todas.slice(0, 1), paging: { cursors: { after: "p2" }, next: proxima.href } })
    }
    return json(res, 200, { data: q.get("after") ? todas.slice(1) : todas, paging: {} })
  }
  const listados = anuncios.filter((a) => CAMPANHAS[conta]?.some((c) => c.id === a.campanha))
  if (borda === "adsets") return json(res, 200, { data: listados.map((a) => ({ id: a.conjunto, name: a.nomes[1], campaign_id: a.campanha, effective_status: "ACTIVE", optimization_goal: "OFFSITE_CONVERSIONS", promoted_object: { custom_event_type: "PURCHASE" }, targeting: { age_min: 25, age_max: 44, geo_locations: { countries: ["BR"] }, flexible_spec: [{ interests: [{ id: "6003", name: a.nomes[1] }] }] } })) })
  // O criativo vem no formato de link (o título e o texto no `object_story_spec`), como os anúncios de hoje (PD-085).
  if (borda === "ads") {
    if (!(q.get("fields") ?? "").includes("creative{")) return erro(res, 100, "sem o criativo")
    return json(res, 200, {
      data: listados.map((a) => ({
        id: a.anuncio, name: a.nomes[2], adset_id: a.conjunto, effective_status: "ACTIVE",
        creative: { object_story_spec: { link_data: { name: `${a.nomes[0]}: coleção nova`, message: "Frete grátis acima de R$ 199.", call_to_action: { type: "SHOP_NOW" } } } },
      })),
    })
  }

  // Insights por anúncio e dia: gasto só nos dias em que o anúncio rodou.
  const { since, until } = JSON.parse(q.get("time_range") ?? "{}")
  // Idade e gênero (PD-154): duas faixas por anúncio e dia, metade do gasto em cada.
  if (q.get("breakdowns") === "age,gender") {
    registro.publico.push({ conta, since, until })
    const linhas = []
    for (const dia of diasEntre(since, until)) {
      const atras = diasAtras(dia)
      for (const a of anuncios) {
        if (atras > a.desde || atras < (a.ate ?? 1)) continue
        for (const [age, gender] of [["25-34", "female"], ["35-44", "male"]])
          linhas.push({ campaign_id: a.campanha, adset_id: a.conjunto, ad_id: a.anuncio, date_start: dia, date_stop: dia, age, gender, spend: "40.00", impressions: "1500", clicks: "30", actions: [{ action_type: "omni_purchase", value: gender === "female" ? "1" : "0" }] })
      }
    }
    return json(res, 200, { data: linhas, paging: {} })
  }
  registro.insights.push({ conta, since, until, level: q.get("level"), time_increment: q.get("time_increment") })
  if (q.get("level") !== "ad" || q.get("time_increment") !== "1") return erro(res, 100, "parâmetros inesperados")
  const linhas = []
  for (const dia of diasEntre(since, until)) {
    const atras = diasAtras(dia)
    for (const a of anuncios) {
      if (atras > a.desde || atras < (a.ate ?? 1)) continue
      const n = (atras % 7) + 1
      linhas.push({
        campaign_id: a.campanha, campaign_name: a.nomes[0], adset_id: a.conjunto, adset_name: a.nomes[1], ad_id: a.anuncio, ad_name: a.nomes[2],
        // A Prospecção gasta 60% mais nos últimos 7 dias com as mesmas compras: o CPA sobe 60% (D2 · fase 3).
        date_start: dia, date_stop: dia, spend: ((80 + n * 5) * (a.campanha === "111-c1" && atras <= 7 ? 1.6 : 1)).toFixed(2), impressions: String(3000 + n * 120), clicks: String(60 + n), inline_link_clicks: String(50 + n),
        // Page view e carrinho: as etapas do funil do e-commerce (PD-151); não mexem no resultado (omni_purchase).
        actions: [{ action_type: "link_click", value: String(50 + n) }, { action_type: "landing_page_view", value: String(40 + n) }, { action_type: "omni_add_to_cart", value: String(4 + (n % 4)) }, { action_type: "omni_purchase", value: String(n % 3) }],
        // Alcance e retenção do vídeo (PD-154), para a frequência e os números de vídeo dos criativos.
        reach: String(2000 + n * 50), video_p25_watched_actions: [{ action_type: "video_view", value: String(900 + n) }], video_p100_watched_actions: [{ action_type: "video_view", value: String(200 + n) }],
        action_values: [{ action_type: "omni_purchase", value: ((n % 3) * 189.9).toFixed(2) }],
      })
    }
  }
  return json(res, 200, { data: linhas, paging: {} })
}

export function meta(req, res, url, corpo) {
  if (url.pathname === "/meta/controle" && req.method === "POST") {
    Object.assign(controle, JSON.parse(corpo || "{}"))
    return json(res, 200, controle)
  }
  if (url.pathname === "/meta/registro") return json(res, 200, registro)
  if (/^\/meta\/dialog\/v[\d.]+\/dialog\/oauth$/.test(url.pathname)) return login(res, url)
  if (url.pathname.startsWith("/meta/graph/")) return graph(res, url)
  return json(res, 404, {})
}
