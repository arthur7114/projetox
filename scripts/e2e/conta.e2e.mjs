// Ponta a ponta no navegador contra o ambiente de subir.sh: contas (20 a 20.3 · PD-079), primeiro acesso e Comece por
// aqui (11 · PD-087), pessoas e convites (12 · PD-053 · PD-078), a IA do espaço pelo OpenRouter contra um OpenRouter de
// mentira (14 · PD-088), a Meta Ads de verdade contra uma Meta de mentira (14 · PD-043 · PD-055 · PD-060), o Perguntar à
// IA com imagem, com e sem a Meta Ads (05 · PD-089), o Marketing OS (06 · 06.1 · PD-090), os Dashboards por prompt e por
// link (16 · PD-091 · PD-096), Relatórios e Resumos da IA (08 · PD-092), o sino (PD-093) e o Mercado (PD-110), com o
// microfone em toda caixa de conversa e as miniaturas dos criativos em toda tela que mostra criativo (PD-160 · PD-161). O
// que cada parte confere está em README.md. Fotos em $E2E_CACHE/fotos.
import { execFileSync } from "node:child_process"
import { readFileSync, mkdirSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { deflateSync, crc32 } from "node:zlib"
import { chromium } from "playwright-core"

const APP = `http://${process.env.E2E_HOST ?? "localhost"}:${process.env.E2E_PORTA_WEB ?? 5173}`
const AQUI = `${process.env.E2E_CACHE ?? "/tmp/thegrowth-e2e"}/`
const FOTOS = `${AQUI}fotos`
mkdirSync(FOTOS, { recursive: true })

const passos = []
const falhas = []
function ok(cond, regra) {
  passos.push(`${cond ? "✓" : "✗"} ${regra}`)
  if (!cond) falhas.push(regra)
}

const visivel = (l, ms = 8000) => l.waitFor({ state: "visible", timeout: ms }).then(() => true, () => false)
/**
 * O endereço sem o período e a comparação do topo (L-009: a escolha diferente do padrão vai na URL de toda tela):
 * as esperas por endereço comparam só o resto.
 */
const semPeriodo = (alvo) => (url) => {
  const u = new URL(url)
  u.searchParams.delete("periodo")
  u.searchParams.delete("comparar")
  const s = u.toString().replace(/\?$/, "")
  return typeof alvo === "string" ? s === alvo : alvo.test(s)
}

function emails() {
  return readFileSync(`${AQUI}correio.jsonl`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))
}
async function esperarEmail(para, antes) {
  for (let i = 0; i < 40; i++) {
    const e = emails().filter((m) => m.para?.toLowerCase() === para.toLowerCase())
    if (e.length > antes) return e[e.length - 1]
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`nenhum e-mail novo para ${para}`)
}
const qtdEmails = (para) => emails().filter((m) => m.para?.toLowerCase() === para.toLowerCase()).length
function linkDo(email) {
  const m = email.html.match(/href="([^"]+)"/)
  return m ? m[1].replace(/&amp;/g, "&") : null
}

// Meta de mentira, banco e job (scripts/e2e/meta-falsa.mjs · gateway.mjs).
const GW = "http://127.0.0.1:54321"
const API = `http://${process.env.E2E_HOST ?? "localhost"}:${process.env.E2E_PORTA_API ?? 4111}`
const gw = (caminho, corpo) => fetch(`${GW}${caminho}`, corpo === undefined ? {} : { method: "POST", body: JSON.stringify(corpo) }).then((r) => r.json())
/** O job de hora em hora; `esperar` devolve o resumo da rodada (sem ele, o job responde 202 e roda depois). */
async function job(segredo = readFileSync(`${AQUI}cron.secret`, "utf8").trim(), esperar = true) {
  const r = await fetch(`${API}/api/tarefas/sincronizar${esperar ? "?esperar=1" : ""}`, { headers: segredo ? { authorization: `Bearer ${segredo}` } : {} })
  return { status: r.status, corpo: await r.json() }
}
async function ate(fn, ms = 30000) {
  const fim = Date.now() + ms
  while (Date.now() < fim) {
    if (await fn().catch(() => false)) return true
    await new Promise((r) => setTimeout(r, 500))
  }
  return false
}
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
const hojeSP = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
const somar = (dia, n) => {
  const d = new Date(`${dia}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const curto = (dia) => `${Number(dia.slice(8))} ${MESES[Number(dia.slice(5, 7)) - 1]}`
const inicioEsperado = (() => {
  const d = new Date(`${hojeSP}T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() - 13)
  return d.toISOString().slice(0, 10)
})()
const dias = (de, a) => Math.round((Date.parse(a) - Date.parse(de)) / 86_400_000) + 1
const linhaMeta = (p) => p.locator('[data-slot="connections"] [data-fonte="meta_ads"]')
const linhaIa = (p) => p.locator('li[data-fonte="openrouter"]')
/** A linha Modelo de Integrações › Inteligência artificial (PD-130): o seletor e quem paga agora. */
const linhaModelo = (p) => p.locator('li[data-fonte="modelo"]')
/** O que a API pediu ao OpenRouter de mentira (logins, trocas do código e chamadas ao modelo). */
const openrouter = () => gw("/openrouter/registro")

/** Um PNG pequeno de verdade (o navegador reduz a imagem antes de enviar, então precisa abrir): faixas de cor. */
function png(largura, altura) {
  const pedaco = (tipo, dado) => {
    const t = Buffer.from(tipo, "ascii")
    const tam = Buffer.alloc(4)
    tam.writeUInt32BE(dado.length)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(Buffer.concat([t, dado])))
    return Buffer.concat([tam, t, dado, crc])
  }
  const cab = Buffer.alloc(13)
  cab.writeUInt32BE(largura, 0)
  cab.writeUInt32BE(altura, 4)
  cab.set([8, 2, 0, 0, 0], 8)
  const linhas = []
  for (let y = 0; y < altura; y++) {
    const linha = Buffer.alloc(1 + largura * 3)
    for (let x = 0; x < largura; x++) linha.set(y < altura / 2 ? [37, 99, 235] : [240, 244, 248], 1 + x * 3)
    linhas.push(linha)
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco("IHDR", cab), pedaco("IDAT", deflateSync(Buffer.concat(linhas))), pedaco("IEND", Buffer.alloc(0))])
}
/** Recarrega Integrações até a linha da Meta dizer `texto`. */
async function esperarMeta(p, texto, ms = 30000) {
  const deu = await ate(async () => {
    await p.reload()
    await linhaMeta(p).getByText(/Ativa|Sincronizando|Erro|Autorização expirada|Desconectada/).first().waitFor({ timeout: 4000 })
    return (await linhaMeta(p).textContent())?.includes(texto)
  }, ms)
  // Sem o estado esperado, o que a tela mostrava: endereço, empresa aberta e a linha da Meta (para depurar).
  if (!deu) {
    passos.push(`  · esperava "${texto}" em ${p.url()} · empresa ${await p.evaluate(() => localStorage.getItem("growthco:v4:empresa"))} · ${(await linhaMeta(p).textContent().catch(() => ""))?.slice(0, 120)}`)
    passos.push(`  · trocas: ${await p.evaluate(() => localStorage.getItem("e2e:trocas"))}`)
    passos.push(`  · /api/eu: ${await p.evaluate(() => localStorage.getItem("e2e:eu"))}`)
  }
  return deu
}

/** A caixa de conversa única (PD-105) pelo nome do campo, e o microfone dela (o ditado de mentira do roteiro). */
// O `has` do filtro procura dentro da caixa: o campo vem da página, não do escopo (senão procuraria o escopo na caixa).
const caixaDe = (escopo, rotulo) => escopo.locator('[data-slot="caixa-de-conversa"]').filter({ has: (typeof escopo.page === "function" ? escopo.page() : escopo).getByRole("textbox", { name: rotulo }) })
const microfoneDe = (escopo, rotulo) => caixaDe(escopo, rotulo).getByRole("button", { name: "Ditar por voz" })
/** As caixas que mostraram o microfone, para o resumo no fim. */
const comMicrofone = []
async function temMicrofone(escopo, rotulo, onde) {
  const tem = await visivel(microfoneDe(escopo, rotulo), 10000)
  ok(tem, `${onde}: a caixa de conversa tem o microfone`)
  if (tem) comMicrofone.push(onde)
  return tem
}
/** Miniatura copiada para o Storage (o endereço https do bucket criativos), já carregada na tela. */
const MINIATURA = 'img[src*="/storage/v1/object/public/criativos/"]'
async function miniaturaCarregada(escopo, ms = 10000) {
  // A visível: a tabela tem também o desenho do celular, escondido na tela larga.
  const img = escopo.locator(`${MINIATURA}:visible`).first()
  if (!(await visivel(img, ms))) return false
  return ate(() => img.evaluate((i) => i.complete && i.naturalWidth > 0), 8000)
}
/**
 * A foto espera o desenho (PD-163): enquanto um gráfico se desenha, a superfície leva `data-desenhando` (a janela de
 * 600 ms e as séries), e a foto sairia com a linha pela metade. Toda foto de página do roteiro passa por aqui.
 */
async function esperarOsGraficos(p, ms = 5000) {
  await p.waitForFunction(() => !document.querySelector("[data-desenhando]"), null, { timeout: ms, polling: 100 }).catch(() => {})
}
function fotoQueEspera(p) {
  const tirar = p.screenshot.bind(p)
  // Os quadros de uma animação (o Entrar, a abertura do Início, a conversa cinema) não esperam: saem no instante pedido.
  p.quadro = tirar
  p.screenshot = async (opcoes) => {
    await esperarOsGraficos(p)
    return tirar(opcoes)
  }
}
/** Os gráficos da tela terminaram desenhados: nenhum desenhando e nenhuma linha com o tracejado da animação (cortada). */
async function graficosInteiros(p) {
  await esperarOsGraficos(p)
  return p.evaluate(() => {
    const desenhando = document.querySelector("[data-desenhando]")
    const cortada = [...document.querySelectorAll(".recharts-surface path")].some((c) => /px/.test(c.getAttribute("stroke-dasharray") ?? ""))
    return !desenhando && !cortada && document.querySelectorAll(".recharts-surface").length > 0
  })
}

/** As fotos da tela em 1440 e 390 px (auditar-tela), com a conferência de rolagem lateral; volta ao tamanho de antes. */
async function fotosEm(p, foto, preparar) {
  const antes = p.viewportSize()
  let semRolagem = true
  for (const [largura, altura] of [[1440, 900], [390, 844]]) {
    await p.setViewportSize({ width: largura, height: altura })
    await p.waitForTimeout(400)
    if (preparar) await preparar()
    await p.screenshot({ path: `${FOTOS}/${foto}-${largura}.png`, fullPage: true })
    semRolagem = semRolagem && (await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
  }
  if (antes) await p.setViewportSize(antes)
  return semRolagem
}

/**
 * As fotos do ciclo de referência do Desempenho (21/10): a visão geral, a campanha com os criativos em Cartões e em
 * Lista, o cartão com o mouse em cima (o vídeo tocando), o detalhe do criativo e os melhores criativos, em 1440 × 900
 * (a primeira dobra e a página inteira) e em 390 × 844. Prefixo `dd-` (ou `$E2E_FOTOS_DESEMPENHO`), para não misturar
 * com as fotos das outras telas.
 */
async function fotosDoDesempenho(a) {
  const antes = a.viewportSize()
  const prefixo = process.env.E2E_FOTOS_DESEMPENHO ?? "dd"
  const foto = (nome, opcoes = {}) => a.screenshot({ path: `${FOTOS}/${prefixo}-${nome}.png`, ...opcoes })
  const assentar = () => a.waitForTimeout(1200)
  for (const [largura, altura] of [[1440, 900], [390, 844]]) {
    await a.setViewportSize({ width: largura, height: altura })
    await a.goto(`${APP}/performance`)
    // Abaixo de `sm` a tabela vira blocos, numa lista com o mesmo nome (contrato 02.3).
    await a.getByRole(largura < 640 ? "list" : "table", { name: /Campanhas da Meta Ads/ }).waitFor()
    await assentar()
    if (largura === 1440) await foto("visao-1440")
    // A grade abaixo da dobra só sobe quando entra na tela (PD-173): rola até ela antes da foto da página inteira.
    const melhores = a.getByRole("region", { name: "Melhores criativos da conta" })
    const temMelhores = await visivel(melhores, 10000)
    if (temMelhores) {
      await melhores.scrollIntoViewIfNeeded()
      await assentar()
      if (largura === 1440) await melhores.screenshot({ path: `${FOTOS}/${prefixo}-melhores-1440.png` })
    }
    // De volta ao topo: a foto da página inteira sai sem a faixa das abas e o menu grudados no meio.
    await a.evaluate(() => window.scrollTo(0, 0))
    await a.waitForTimeout(300)
    await foto(`visao-${largura}-inteira`, { fullPage: true })
    await a.goto(`${APP}/performance/campaigns/111-c1`)
    const criativos = a.getByRole("region", { name: "Anúncios e criativos" })
    await criativos.waitFor()
    await assentar()
    if (largura === 1440) await foto("campanha-1440")
    await criativos.scrollIntoViewIfNeeded()
    await assentar()
    await foto(`criativos-${largura}`)
    await a.evaluate(() => window.scrollTo(0, 0))
    await a.waitForTimeout(300)
    await foto(`campanha-${largura}-inteira`, { fullPage: true })
    if (largura === 1440) {
      await criativos.screenshot({ path: `${FOTOS}/${prefixo}-cartoes-1440.png` })
      const cartao = criativos.getByRole("list", { name: "Criativos em cartões" }).getByRole("listitem").first()
      await cartao.locator('[data-slot="miniatura"]').hover()
      await a.waitForTimeout(900)
      await cartao.screenshot({ path: `${FOTOS}/${prefixo}-cartao-hover-1440.png` })
      await a.mouse.move(0, 0)
      await criativos.getByRole("button", { name: "Lista" }).click()
      await assentar()
      await criativos.screenshot({ path: `${FOTOS}/${prefixo}-lista-1440.png` })
      await criativos.getByRole("button", { name: "Cartões" }).click()
    }
    await criativos.getByRole("list", { name: "Criativos em cartões" }).getByRole("link", { name: /Vídeo 1/ }).click()
    await a.getByRole("dialog").getByRole("heading", { name: "Vídeo 1" }).waitFor()
    await assentar()
    await foto(`detalhe-${largura}`)
    await a.keyboard.press("Escape")
  }
  if (antes) await a.setViewportSize(antes)
}

/** As barras do painel do Entrar que já subiram até o lugar (PD-182). */
const barrasNoLugar = (p) => p.locator('[data-slot="painel-da-marca"] rect').evaluateAll((rs) => rs.filter((r) => /translateY\(0(\.0+)?px\)/.test(r.style.transform)).length)

/**
 * As fotos do ciclo de referência de uma tela (`ciclo-<tela>-<nome>`): a primeira dobra em 1440 × 900, a página inteira
 * em 1440 e a página inteira em 390 × 844. Volta ao tamanho de antes.
 */
async function fotosDoCiclo(p, foto) {
  const antes = p.viewportSize()
  await p.setViewportSize({ width: 1440, height: 900 })
  await p.waitForTimeout(400)
  await p.screenshot({ path: `${FOTOS}/ciclo-${foto}-1440-dobra.png` })
  await p.screenshot({ path: `${FOTOS}/ciclo-${foto}-1440.png`, fullPage: true })
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(400)
  await p.screenshot({ path: `${FOTOS}/ciclo-${foto}-390.png`, fullPage: true })
  if (antes) await p.setViewportSize(antes)
}

/** Em 390 px (o celular), sem rolagem lateral: a foto e a conferência; volta ao tamanho de antes. */
async function noCelular(p, foto) {
  const antes = p.viewportSize()
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(400)
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  await p.screenshot({ path: `${FOTOS}/${foto}-390.png`, fullPage: true })
  if (antes) await p.setViewportSize(antes)
  return sobra <= 1
}

/**
 * Contas que anunciam (contrato 17 · PD-190 a PD-192), com a SearchAPI de mentira: sem conta da Meta, a busca abre
 * perguntando; a provável no topo, com a evidência do domínio (a página certa tem outro nome e só aparece por ele); as
 * fracas recolhidas; o Google que falha e volta no Tentar de novo; confirmar com um clique; colar o link com a prévia.
 */
async function contasQueAnunciam(a) {
  const meta = a.getByRole("region", { name: "Meta (Facebook e Instagram)" })
  ok(await visivel(meta) && await visivel(meta.getByText("0 de 3 confirmadas")), "contas: a Meta primeiro, com o nome explícito e 0 de 3 confirmadas")
  ok(await visivel(meta.getByText("Encontrei estas contas que parecem anunciar Concorrente E2e. Confere?"), 30000), "contas: sem conta da Meta, a busca já pergunta")
  const chamadas = (await gw("/searchapi/registro")).length
  const topo = meta.locator("li[data-nivel]").first()
  ok((await topo.getAttribute("data-nivel")) === "provavel" && await visivel(topo.getByText("Verão Store")) && await visivel(topo.getByText("Provável", { exact: true })), "contas: a provável no topo, marcada, mesmo com outro nome")
  ok(await visivel(topo.getByText("4 anúncios ativos no Brasil, o link vai para concorrente-e2e.com.br")) && await visivel(topo.getByRole("link", { name: "Ver na Biblioteca de Anúncios" })), "contas: a evidência que decide e o link da Biblioteca à vista")
  ok((await topo.getByRole("link", { name: "Ver na Biblioteca de Anúncios" }).getAttribute("href"))?.includes("view_all_page_id=1110001"), "contas: o link abre a página na Biblioteca")
  const segunda = meta.locator("li[data-nivel]").nth(1)
  ok((await segunda.getAttribute("data-nivel")) === "pode_ser" && await visivel(segunda.getByText("3 anúncios ativos no Brasil")), "contas: a de nome parecido com anúncio no Brasil logo abaixo, pode ser")
  const fracas = meta.getByRole("button", { name: "Ver 3 com nome parecido, sem anúncio no Brasil" })
  ok(await visivel(fracas) && !(await meta.getByText("Concorrente E2E", { exact: true }).isVisible()), "contas: as fracas (a estrangeira de mesmo nome) recolhidas")
  await fracas.click()
  const estrangeira = meta.locator("li[data-nivel=fraca]").filter({ has: a.getByText("Concorrente E2E", { exact: true }) })
  ok(await visivel(estrangeira.getByText("Nenhum anúncio ativo no Brasil")) && await visivel(estrangeira.getByText(/Criador digital/)), "contas: a estrangeira diz que não anuncia no Brasil, com a categoria em português")
  ok(!(await meta.getByText(/Radio Station|Digital creator|Visual Arts/).count()), "contas: nenhuma categoria em inglês")
  // Google falhou na primeira busca: estado e Tentar de novo próprios; o LinkedIn segue com o dele.
  const google = a.getByRole("region", { name: "Google (Central de Transparência)" })
  ok(await visivel(google.getByText("A Central de Transparência não respondeu agora."), 20000), "contas: a falha do Google na linha dele")
  ok(await visivel(a.getByRole("region", { name: "LinkedIn (Biblioteca de anúncios)" }).getByText("Nenhuma conta com anúncios no último ano para Concorrente E2e.")), "contas: o LinkedIn com o estado dele")
  ok(await fotosEm(a, "17-concorrente-contas"), "contas: em 1440 e 390, sem rolagem lateral")
  await a.getByRole("button", { name: "Tentar de novo no Google" }).click()
  ok(await visivel(google.getByText("Concorrente E2e Comércio LTDA"), 15000) && await visivel(google.getByText(/Até 12 anúncios na Central de Transparência/)), "contas: Tentar de novo do Google traz o anunciante")
  const registro = await gw("/searchapi/registro")
  const daBusca = registro.slice(0, chamadas)
  console.log(`  busca completa na SearchAPI: ${registro.length} chamadas (${[...new Set(registro.map((r) => r.engine))].map((e) => `${e} ${registro.filter((r) => r.engine === e).length}`).join(", ")})`)
  ok(daBusca.some((r) => r.engine === "meta_ad_library" && r.parametros.q === "concorrente-e2e.com.br" && r.parametros.country === "BR" && r.parametros.active_status === "active"), "contas: a busca pelo domínio, no Brasil e com anúncios ativos")
  // Confirmar a provável com um clique.
  await meta.getByRole("button", { name: "Confirmar Verão Store" }).click()
  ok(await visivel(meta.getByText("1 de 3 confirmadas"), 15000) && await visivel(meta.getByRole("list", { name: "Confirmadas" }).getByText("Verão Store")), "contas: confirmar a provável, 1 de 3 confirmadas")
  ok(await visivel(topo.getByText("Confirmada", { exact: true })), "contas: a sugestão confirmada diz Confirmada")
  ok(await ate(async () => (await gw("/searchapi/registro")).some((r) => r.engine === "meta_ad_library" && r.parametros.page_id === "1110001" && r.parametros.sort_by === "most_recent"), 15000), "contas: a primeira coleta da conta confirmada começa")
  // Colar o link: o de um anúncio só diz o que fazer; o da página na Biblioteca mostra a prévia antes de confirmar.
  const campo = a.getByLabel("Cole o link da Biblioteca de Anúncios ou da página")
  await campo.fill("https://www.facebook.com/ads/library/?id=1234567890123")
  await a.getByRole("button", { name: "Ver a conta" }).click()
  ok(await visivel(a.getByText(/Esse link é de um anúncio só/)), "colar: link de um anúncio diz como achar o da página")
  await campo.fill("https://www.instagram.com/veraostore/")
  await a.getByRole("button", { name: "Ver a conta" }).click()
  const jaConfirmada = a.getByRole("group", { name: "Prévia de Verão Store" })
  ok(await visivel(jaConfirmada.getByText("Esta conta já está confirmada."), 15000), "colar: o Instagram da conta já confirmada diz que já está")
  await jaConfirmada.getByRole("button", { name: "Cancelar" }).click()
  ok(!(await a.getByRole("group", { name: /^Prévia de/ }).count()), "colar: Cancelar fecha a prévia")
  await campo.fill("https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&view_all_page_id=2220099&search_type=page")
  await a.getByRole("button", { name: "Ver a conta" }).click()
  const previa = a.getByRole("group", { name: "Prévia de Marcelo, fundador do Concorrente" })
  ok(await visivel(previa, 15000) && await visivel(previa.getByText("ID 2220099")) && await visivel(previa.getByText("5 anúncios ativos no Brasil")), "colar: a prévia com nome, ID e anúncios ativos no Brasil")
  await fotosEm(a, "17-concorrente-colar-link")
  await previa.getByRole("button", { name: "Confirmar esta conta" }).click()
  ok(await visivel(meta.getByText("2 de 3 confirmadas"), 15000) && await visivel(meta.getByRole("list", { name: "Confirmadas" }).getByText("Marcelo, fundador do Concorrente")), "colar: confirmar pela prévia, 2 de 3 confirmadas")
  // Buscar de novo com o mesmo nome refaz a busca.
  const pedidos = []
  const anotar = (r) => r.url().includes("/paginas/sugestoes") && pedidos.push(r.url())
  a.on("request", anotar)
  await a.getByRole("button", { name: "Buscar", exact: true }).click()
  ok(await ate(async () => pedidos.length >= 3, 10000), `contas: Buscar de novo com o mesmo nome refaz a busca nas 3 plataformas (${pedidos.length})`)
  a.off("request", anotar)
  ok(await visivel(meta.getByText("Encontrei estas contas que parecem anunciar Concorrente E2e. Confere?"), 20000), "contas: a busca refeita volta com as contas")
  // A primeira coleta chega: os números e a lista de Anúncios no ar contam a mesma coisa (sem "nenhum anúncio" ao lado de "4 ativos").
  const noAr = a.getByRole("region", { name: "Anúncios no ar" })
  ok(await ate(async () => (await noAr.getByRole("link", { name: "Ver na biblioteca", exact: true }).count()) > 0 && !(await noAr.getByText("Nenhum anúncio no ar agora").count()), 20000), "Anúncios no ar: a lista relê depois da primeira coleta")
}

const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM ?? "/opt/pw-browsers/chromium" })
const errosDeConsole = []
const pendentes = new Map()
async function novaAba(viewport = { width: 1280, height: 860 }, { ditado = true, reducedMotion = "no-preference" } = {}) {
  // O gateway em TLS tem certificado de teste: a miniatura e a imagem da Meta de mentira abrem mesmo assim.
  const ctx = await browser.newContext({ viewport, locale: "pt-BR", ignoreHTTPSErrors: true, reducedMotion })
  // A entrada no app (PD-183): conta as View Transitions e marca o começo da última, para os quadros.
  await ctx.addInitScript(() => {
    window.__transicoes = 0
    const comecar = document.startViewTransition?.bind(document)
    if (comecar)
      document.startViewTransition = (...args) => {
        window.__transicoes++
        window.__inicioDaTransicao = performance.now()
        return comecar(...args)
      }
  })
  // O ditado (PD-105): um reconhecimento de fala de mentira, que "ouve" o que o roteiro pôs em window.__fala; sem ele
  // (`ditado: false`), o navegador sem reconhecimento de fala, onde o microfone some.
  await ctx.addInitScript((comDitado) => {
    if (!comDitado) {
      delete window.SpeechRecognition
      delete window.webkitSpeechRecognition
      return
    }
    class Reconhecimento extends EventTarget {
      lang = ""
      continuous = false
      interimResults = false
      onresult = null
      onerror = null
      onend = null
      start() {
        window.__ditados = (window.__ditados ?? 0) + 1
        this.vivo = true
        setTimeout(() => this.vivo && this.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: window.__fala ?? "quais criativos foram melhor?" } }] }), 200)
      }
      stop() {
        this.vivo = false
        setTimeout(() => this.onend?.(), 0)
      }
      abort() {
        this.vivo = false
        this.onend?.()
      }
    }
    window.SpeechRecognition = Reconhecimento
    window.webkitSpeechRecognition = Reconhecimento
  }, ditado)
  // Diagnóstico: toda troca da empresa aberta fica registrada com o endereço e a pilha de quem trocou.
  await ctx.addInitScript(() => {
    const gravar = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === "growthco:v4:empresa") {
        const lista = JSON.parse(this.getItem("e2e:trocas") ?? "[]")
        lista.push({ v, em: location.href, pilha: (new Error().stack ?? "").split("\n").slice(2, 7).join(" | ") })
        gravar.call(this, "e2e:trocas", JSON.stringify(lista.slice(-6)))
      }
      return gravar.call(this, k, v)
    }
    // E as últimas respostas de /api/eu (a troca para outra empresa vem de uma delas · app/conta.tsx).
    const buscar = window.fetch
    window.fetch = async function (...args) {
      const r = await buscar.apply(this, args)
      const url = String(args[0] instanceof Request ? args[0].url : args[0])
      if (url.endsWith("/api/eu")) {
        r.clone().text().then((t) => {
          const lista = JSON.parse(localStorage.getItem("e2e:eu") ?? "[]")
          lista.push({ status: r.status, em: location.href, corpo: t.slice(0, 300) })
          gravar.call(localStorage, "e2e:eu", JSON.stringify(lista.slice(-4)))
        }, () => {})
      }
      return r
    }
  })
  // Toda aba do contexto (a do link, a com ditado) tira a foto depois de os gráficos terminarem de desenhar.
  ctx.on("page", fotoQueEspera)
  const page = await ctx.newPage()
  page.on("console", (m) => {
    // Com o endereço do recurso que falhou: o 410 e o 429 esperados só valem nos seus endereços (fim do roteiro).
    if (m.type() === "error") errosDeConsole.push(m.location()?.url ? `${m.text()} (${m.location().url})` : m.text())
  })
  page.on("pageerror", (e) => errosDeConsole.push(String(e)))
  // Diagnóstico: as chamadas à API que ainda não responderam, para o fim do roteiro quando ele para.
  page.on("request", (r) => r.url().includes("/api/") && pendentes.set(r, Date.now()))
  page.on("requestfinished", (r) => pendentes.delete(r))
  page.on("requestfailed", (r) => pendentes.delete(r))
  return { ctx, page }
}

/**
 * O relatório aberto (o diálogo) em 1440 × 900 e 390 × 844: a primeira dobra e o diálogo inteiro (a janela da altura
 * dele). Para o ciclo de referências da tela; volta ao tamanho de antes.
 */
async function fotosDoDialogo(p, nome) {
  const antes = p.viewportSize()
  for (const [largura, altura] of [[1440, 900], [390, 844]]) {
    await p.setViewportSize({ width: largura, height: altura })
    await p.waitForTimeout(700)
    await p.screenshot({ path: `${FOTOS}/${nome}-${largura}.png` })
    const alto = await p.getByRole("dialog").last().evaluate((d) => d.scrollHeight).catch(() => altura)
    await p.setViewportSize({ width: largura, height: Math.max(altura, alto + 64) })
    await p.waitForTimeout(700)
    await p.screenshot({ path: `${FOTOS}/${nome}-${largura}-inteiro.png` })
  }
  if (antes) await p.setViewportSize(antes)
}

/** Relatórios e Resumos da IA (08 · PD-066 · PD-092): o passo do roteiro, também sozinho com E2E_SO=relatorios. */
async function relatorios(a) {
  // ── 4g. Relatórios e Resumos da IA (08 · PD-066 · PD-092) ──────────────────────────────────────────────────────
  await a.goto(`${APP}/reports`)
  await a.getByRole("heading", { name: "Relatórios", level: 1 }).waitFor()
  await a.getByRole("button", { name: "Novo relatório" }).click()
  const dRel = a.getByRole("dialog")
  ok(await visivel(dRel.getByRole("heading", { name: "Novo relatório · passo 1 de 3" })), "Novo relatório: três passos")
  await dRel.getByRole("radio", { name: "Executivo semanal" }).click()
  ok((await dRel.getByLabel("Nome").inputValue()) === "Executivo semanal", "o modelo preenche o nome")
  await dRel.getByRole("button", { name: "Avançar" }).click()
  await dRel.getByRole("heading", { name: "Novo relatório · passo 2 de 3" }).waitFor()
  ok(await visivel(dRel.getByText("Seções incluídas · 5 escolhidas")), "passo 2: as seções do modelo")
  await dRel.getByRole("button", { name: "Avançar" }).click()
  await dRel.getByRole("heading", { name: "Novo relatório · passo 3 de 3" }).waitFor()
  await dRel.getByRole("checkbox", { name: "Por e-mail" }).click()
  await dRel.getByRole("textbox", { name: "Destinatários" }).fill("cliente@teste.com")
  ok(await visivel(dRel.getByText(/^Executivo semanal, a empresa toda, últimos 7 dias\. Seções: .+\. Primeira execução .+\.$/)), "passo 3: o resumo do que foi escolhido e a primeira execução")
  await a.screenshot({ path: `${FOTOS}/08-novo-relatorio.png` })
  await fotosDoDialogo(a, "08c-agenda")
  await dRel.getByRole("button", { name: "Criar relatório" }).click()
  ok(await visivel(a.getByText("Relatório criado: Executivo semanal")), "criar o relatório")
  const agendados = a.getByRole("list", { name: "Relatórios agendados" })
  ok(await visivel(agendados.getByText("Executivo semanal", { exact: true }).first()) && await visivel(agendados.getByText("cliente@teste.com")), "o relatório na aba Agendados, com para quem vai")
  // Contado antes do Gerar agora: ele entrega só no aplicativo, nenhum e-mail ao cliente.
  const antesDoCliente = qtdEmails("cliente@teste.com")
  await agendados.getByRole("button", { name: "Gerar agora: Executivo semanal" }).click()
  const dExec = a.getByRole("dialog")
  ok(await visivel(dExec.getByRole("heading", { name: "Executivo semanal" }), 30000) && await visivel(dExec.getByText(/^Gerado .+ · dados até .+$/)), "Gerar agora: o relatório gerado no servidor abre na hora")
  ok(await visivel(dExec.getByText("No aplicativo, no Histórico de Relatórios.")) && !(await dExec.getByText("Por e-mail:").count()) && qtdEmails("cliente@teste.com") === antesDoCliente, "gerar para ver entrega só no aplicativo, sem e-mail ao cliente")
  await a.screenshot({ path: `${FOTOS}/08-relatorio-gerado.png`, fullPage: true })
  await dExec.getByRole("button", { name: "Fechar" }).last().click()
  // Enviar agora: o e-mail sai num lote do Resend, um por pessoa (server/email.ts › enviarRelatorios). Gerar para conferir
  // e logo enviar não espera; a mesma ação de novo no mesmo minuto, sim (`relatorio_iniciar` › reenvio_recente).
  const enviarAgora = async () => {
    await agendados.getByRole("button", { name: "Mais ações: Executivo semanal" }).click()
    await a.getByRole("menuitem", { name: "Enviar agora para 1 e-mail" }).click()
  }
  await enviarAgora()
  ok(await visivel(a.getByRole("dialog").getByRole("list", { name: "Destinatários" }).getByText("cliente@teste.com")), "Enviar agora confirma os destinatários")
  await a.getByRole("dialog").getByRole("button", { name: "Enviar para 1 e-mail" }).click()
  ok(await visivel(a.getByText("Enviado para 1 e-mail: Executivo semanal"), 30000), "Enviar agora logo depois do Gerar agora: enviado, sem esperar")
  const doRelatorio = await esperarEmail("cliente@teste.com", antesDoCliente)
  ok(doRelatorio.via === "resend-lote" && doRelatorio.assunto.startsWith("Executivo semanal, Loja Teste, ") && !!doRelatorio.sair && !!doRelatorio.chave, `o e-mail sai pelo lote do Resend, com o link de sair da lista (${doRelatorio.via} · ${doRelatorio.assunto})`)
  const depoisDoEnvio = qtdEmails("cliente@teste.com")
  await enviarAgora()
  await a.getByRole("dialog").getByRole("button", { name: "Enviar para 1 e-mail" }).click()
  ok(await visivel(a.getByText("Você fez o mesmo há menos de um minuto. Espere um minuto para repetir.")) && qtdEmails("cliente@teste.com") === depoisDoEnvio, "Enviar de novo no mesmo minuto: o aviso, e nenhum e-mail sai")
  await a.getByRole("button", { name: "Fechar" }).first().click()
  await gw("/teste/passar-um-minuto", {})
  // Resumo da IA: a instrução vai ao Copiloto do servidor com o período; 1 crédito por execução com dado.
  await a.getByRole("button", { name: "Novo resumo da IA" }).click()
  const dRes = a.getByRole("dialog")
  await dRes.getByLabel("Nome").fill("Campanhas da semana")
  await dRes.getByLabel("Instrução").fill("Compare o CPA de cada campanha com a semana anterior")
  ok(!(await dRes.getByText(/crédito/).count()), "o Novo resumo da IA sem custo nem saldo (PD-131)")
  await dRes.getByRole("button", { name: "Criar resumo" }).click()
  ok(await visivel(a.getByText("Resumo da IA criado: Campanhas da semana")), "criar o resumo da IA")
  const resumos = a.getByRole("list", { name: "Resumos da IA" })
  await resumos.getByRole("button", { name: "Gerar agora: Campanhas da semana" }).click()
  const dResumo = a.getByRole("dialog")
  // O resumo é um modelo de relatório (PD-211): o texto da IA escrito no envio, pela instrução, com o dado do período.
  ok(await visivel(dResumo.getByText("Texto de teste da IA para o bloco resumo."), 30000) && await visivel(dResumo.getByText("Escrito pela IA")), "Gerar agora: o texto da IA do resumo, escrito no envio")
  const doResumo = (await openrouter()).chamadas.filter((r) => r.ferramentas.includes("escrever_textos_do_relatorio")).at(-1)
  ok(!!doResumo, "a IA escreve o resumo com o dado do período")
  ok(!(await dResumo.getByText(/^Gastou \d+ créditos? de IA\.$/).count()), "a execução não gasta crédito (PD-131)")
  await a.screenshot({ path: `${FOTOS}/08-resumo-gerado.png`, fullPage: true })
  await fotosDoDialogo(a, "08c-resumo")
  await dResumo.getByRole("button", { name: "Fechar" }).last().click()
  await a.getByRole("tab", { name: /^Histórico/ }).click()
  const historico = a.getByRole("list", { name: "Execuções de relatórios e resumos da IA" })
  ok(await visivel(historico.getByText("Campanhas da semana")) && (await historico.getByRole("listitem").filter({ hasText: "Executivo semanal" }).count()) === 2, "o Histórico guarda as execuções: o relatório gerado, o enviado e o resumo")
  await a.screenshot({ path: `${FOTOS}/08-historico.png`, fullPage: true })
  // A linha abre a última versão, sem gerar de novo (defeito 7); as versões ficam à vista (PD-148).
  await a.getByRole("tab", { name: /^Agendados/ }).click()
  ok(await visivel(agendados.getByText(/2 versões/)), "a linha diz quantas versões o relatório tem")
  await agendados.getByRole("button", { name: "Abrir: Executivo semanal" }).click()
  const dVersao = a.getByRole("dialog")
  ok(await visivel(dVersao.getByText("Versões · 2")) && await visivel(dVersao.locator('[data-slot="widget"]').first()), "Abrir mostra a última versão, com as versões e os gráficos do retrato")
  ok(await visivel(dVersao.locator('[data-slot="widget"][data-tipo="antes_depois"]')), "a comparação com o período anterior em gráfico")
  await fotosDoDialogo(a, "08c-executivo")
  await dVersao.getByRole("button", { name: "Fechar" }).last().click()
  // Criar conversando (PD-147): a IA pergunta para quem é e monta o rascunho; a leitura vai para quem lê.
  const conversaDoRelatorio = a.getByRole("textbox", { name: "Descreva o relatório" })
  await temMicrofone(a, "Descreva o relatório", "Relatórios (criar conversando)")
  await conversaDoRelatorio.fill("quero um relatório semanal")
  await conversaDoRelatorio.press("Enter")
  ok(await visivel(a.getByText("Para quem é o relatório?"), 20000), "criar conversando: a IA pergunta para quem é")
  await a.getByRole("button", { name: "para a diretoria" }).first().click()
  const rascunho = a.getByRole("region", { name: "Rascunho: Resultados para a diretoria" })
  ok(await visivel(rascunho, 20000) && await visivel(rascunho.getByText("Diretoria", { exact: true })), "e monta o rascunho com para quem é")
  await rascunho.getByRole("button", { name: "Criar relatório" }).click()
  ok(await visivel(a.getByText("Relatório criado: Resultados para a diretoria")) && await visivel(agendados.getByText(/^Para Diretoria · Empresa, últimos 7 dias/)), "criar pelo rascunho, com o leitor na linha")
  await agendados.getByRole("button", { name: "Gerar agora: Resultados para a diretoria" }).click()
  const dLeitor = a.getByRole("dialog")
  ok(await visivel(dLeitor.getByRole("heading", { name: "Para Diretoria" }), 30000) && await visivel(dLeitor.getByText("Leitura de teste para quem lê")), "a execução abre com a leitura da IA para quem lê")
  await a.screenshot({ path: `${FOTOS}/08-relatorio-para-quem-le.png`, fullPage: true })
  await fotosDoDialogo(a, "08c-diretoria")
  ok(await noCelular(a, "08-relatorio-para-quem-le"), "o relatório aberto em 390 px, sem rolagem lateral")
  await dLeitor.getByRole("button", { name: "Fechar" }).last().click()
  // Gerar de novo no mesmo minuto abre a última versão, sem o aviso de espera preso na tela.
  await agendados.getByRole("button", { name: "Mais ações: Resultados para a diretoria" }).click()
  await a.getByRole("menuitem", { name: "Gerar agora" }).click()
  ok(await visivel(a.getByText(/foi gerado há menos de um minuto: abrindo a última versão\./)) && await visivel(a.getByRole("dialog").getByRole("heading", { name: "Para Diretoria" }), 15000), "gerar de novo no mesmo minuto abre a última versão")
  await a.getByRole("dialog").getByRole("button", { name: "Fechar" }).last().click()
  // "Do zero" (era "Em branco"): sai só com a seção escolhida (defeito 6).
  await a.getByRole("button", { name: "Novo relatório" }).click()
  const dZero = a.getByRole("dialog")
  await dZero.getByRole("radio", { name: "Do zero" }).click()
  await dZero.getByLabel("Nome").fill("Só o que mudou")
  await dZero.getByRole("button", { name: "Avançar" }).click()
  await dZero.getByRole("button", { name: /^O que mudou/ }).click()
  ok(await visivel(dZero.getByText("Seções incluídas · 1 escolhida")), "Do zero começa sem seção")
  await dZero.getByRole("button", { name: "Avançar" }).click()
  await dZero.getByRole("button", { name: "Criar relatório" }).click()
  ok(await visivel(a.getByText("Relatório criado: Só o que mudou")), "criar do zero")
  await agendados.getByRole("button", { name: "Gerar agora: Só o que mudou" }).click()
  const dSo = a.getByRole("dialog")
  await dSo.getByRole("heading", { name: "Só o que mudou" }).waitFor({ timeout: 30000 })
  ok(await ate(async () => (await dSo.locator('[data-slot="report-view"] > section').count()) === 1) && await visivel(dSo.getByRole("heading", { name: "O que mudou", level: 3 })), "e o relatório sai só com a seção escolhida")
  await dSo.getByRole("button", { name: "Fechar" }).last().click()

  // A agenda (L-018 · PD-092): a hora do "Executivo semanal" chega, o Supabase Cron chama /api/tarefas/relatorios com o
  // CRON_SECRET e o relatório roda em nome de quem criou, envia o e-mail à lista e marca a próxima vez.
  {
    const segredo = readFileSync(`${AQUI}cron.secret`, "utf8").trim()
    const agenda = (auth) => fetch(`${API}/api/tarefas/relatorios?esperar=1`, { headers: auth ? { authorization: `Bearer ${auth}` } : {} }).then(async (r) => ({ status: r.status, corpo: await r.json() }))
    ok((await agenda("errado")).status === 401, "a agenda recusa quem não tem o segredo")
    await gw("/teste/passar-um-minuto", {})
    const antes = await gw("/teste/proxima-do-relatorio?nome=Executivo%20semanal")
    const vencidos = await gw("/teste/vencer-relatorio", { nome: "Executivo semanal" })
    const emailsAntes = qtdEmails("cliente@teste.com")
    const rodada = await agenda(segredo)
    ok(vencidos.vencidos === 1 && rodada.status === 200 && rodada.corpo.execucoes === 1 && rodada.corpo.ok === 1, `a agenda roda o relatório vencido (${JSON.stringify(rodada.corpo)})`)
    const email = await esperarEmail("cliente@teste.com", emailsAntes).catch(() => null)
    ok(!!email && /Executivo semanal/.test(`${email.assunto ?? ""} ${email.html ?? ""}`), "e envia o e-mail à lista")
    const depois = await gw("/teste/proxima-do-relatorio?nome=Executivo%20semanal")
    ok(depois?.futura === true && depois.execucoes === (antes?.execucoes ?? 0) + 1, "uma versão nova no histórico e a próxima vez marcada para frente")
    const deNovo = await agenda(segredo)
    ok(deNovo.status === 200 && deNovo.corpo.execucoes === 0, "a mesma hora não roda duas vezes")
  }
  await a.screenshot({ path: `${FOTOS}/08-relatorios.png`, fullPage: true })
  ok(await noCelular(a, "08-relatorios"), "Relatórios em 390 px, sem rolagem lateral")
  await a.setViewportSize({ width: 1440, height: 900 })
  await a.waitForTimeout(400)
  await a.screenshot({ path: `${FOTOS}/08c-lista-1440-dobra.png` })
  ok(await fotosEm(a, "08c-lista"), "Relatórios em 1440 e 390 px, sem rolagem lateral")
}

try {
  // ── 1. Sem sessão, a shell leva a /entrar com o caminho de volta ──────────────────────────────────────────────
  const { ctx: ctxA, page: a } = await novaAba()
  await a.goto(`${APP}/goals`)
  await a.waitForURL(/\/entrar\?voltar=%2Fgoals/)
  ok(true, "sem sessão, /goals leva a /entrar?voltar=/goals")
  await a.getByRole("heading", { name: "Entrar" }).waitFor()
  await a.screenshot({ path: `${FOTOS}/20-entrar.png` })
  ok(await fotosEm(a, "20-entrar"), "Entrar em 1440 e 390 px, sem rolagem lateral (PD-180)")
  // O gráfico que vira a marca (PD-182): na carga, a linha se desenha e os três últimos pontos sobem e viram as barras,
  // uma vez, e para. Os quadros contam de quando a arte começa (`data-desenhando`).
  {
    const antes = a.viewportSize()
    await a.setViewportSize({ width: 1440, height: 900 })
    await a.reload()
    await a.locator('[data-slot="painel-da-marca"] [data-desenhando]').waitFor({ state: "attached" })
    const inicio = Date.now()
    for (const t of [0, 400, 900, 1600, 3000]) {
      const falta = t - (Date.now() - inicio)
      if (falta > 0) await a.waitForTimeout(falta)
      await a.quadro({ path: `${FOTOS}/20-entrar-arte-${String(t).padStart(4, "0")}.png` })
    }
    const parou = await ate(() => a.evaluate(() => !document.querySelector("[data-desenhando]")), 3000)
    const barras = await barrasNoLugar(a)
    ok(parou && barras === 3, `Entrar: a linha vira as três barras e para (PD-182 · ${barras} barras no lugar)`)
    if (antes) await a.setViewportSize(antes)
  }

  // Erro de campos e credenciais
  await a.getByRole("button", { name: "Entrar", exact: true }).click()
  ok(await visivel(a.getByText("Digite um e-mail válido.")), "entrar vazio pede e-mail válido")
  await a.getByLabel("E-mail").fill("ninguem@teste.com")
  await a.locator("#entrar-senha").fill("errada123")
  await a.getByRole("button", { name: "Entrar", exact: true }).click()
  await a.getByText("E-mail ou senha incorretos.").waitFor()
  ok(true, "e-mail sem conta: \"E-mail ou senha incorretos.\"")

  // ── 2. Criar conta (20.1) ───────────────────────────────────────────────────────────────────────────────────────
  await a.getByRole("link", { name: "Criar conta" }).click()
  await a.getByRole("heading", { name: "Criar conta" }).waitFor()
  ok(!(await a.locator("[data-desenhando]").count()), "trocar de tela de conta não repete o desenho do painel (PD-182)")
  await a.waitForTimeout(300)
  ok(!(await a.getByText("Digite seu nome.").isVisible()), "criar conta abre sem erro (o foco fica no primeiro campo)")
  ok(await a.evaluate(() => document.activeElement?.id === "conta-nome"), "o foco abre no Nome")
  await a.getByRole("button", { name: "Criar conta" }).click()
  ok(await visivel(a.getByText("Digite seu nome.")), "criar conta vazio: nome")
  ok(await visivel(a.getByText("Aceite os termos para continuar.")), "criar conta sem aceite: termos")
  await a.getByLabel("Nome").fill("Arthur Brito")
  await a.getByLabel("E-mail").fill("arthur@teste.com")
  await a.locator("#conta-senha").fill("curta")
  await a.getByRole("button", { name: "Criar conta" }).click()
  ok(await visivel(a.locator("#conta-senha-regra.text-destructive")), "senha fora da regra fica vermelha")
  await a.locator("#conta-senha").fill("senhaboa123")
  await a.getByRole("checkbox").click()
  await a.screenshot({ path: `${FOTOS}/20.1-criar-conta.png` })
  const antesA = qtdEmails("arthur@teste.com")
  await a.getByRole("button", { name: "Criar conta" }).click()
  await a.getByRole("heading", { name: "Confirme seu e-mail" }).waitFor()
  ok(await visivel(a.getByText("Enviamos um link para arthur@teste.com.")), "estado Confirme seu e-mail")
  await a.screenshot({ path: `${FOTOS}/20.1-confirme.png` })

  // Entrar antes de confirmar
  const e1 = await esperarEmail("arthur@teste.com", antesA)
  ok(e1.assunto === "Confirme seu e-mail na The Growth", `assunto em português (${e1.assunto})`)
  const linkConfirma = linkDo(e1)
  ok(Boolean(linkConfirma?.startsWith(`${APP}/confirmar?de=cadastro&token_hash=`)), `link de confirmação volta ao app (${linkConfirma})`)

  await a.goto(`${APP}/entrar`)
  await a.getByLabel("E-mail").fill("arthur@teste.com")
  await a.locator("#entrar-senha").fill("senhaboa123")
  await a.getByRole("button", { name: "Entrar", exact: true }).click()
  await a.getByText("Confirme o e-mail antes de entrar.").waitFor()
  ok(await visivel(a.getByRole("button", { name: "Reenviar e-mail" })), "não confirmado: Reenviar e-mail")

  // ── 3. Confirmar → Configuração inicial (primeiro acesso) → empresa real ──────────────────────────────────────────
  await a.goto(linkConfirma)
  await a.waitForURL(semPeriodo(/\/onboarding$/))
  await a.getByRole("heading", { name: "Configuração inicial" }).waitFor()
  ok(true, "confirmar o e-mail abre a sessão e leva à Configuração inicial")
  await a.screenshot({ path: `${FOTOS}/11-primeiro-acesso.png` })
  await a.getByLabel("Nome da empresa").fill("Loja Teste")
  await a.getByLabel("Segmento").fill("Vestuário")
  await a.getByRole("button", { name: "Criar empresa" }).click()
  // Criar a empresa abre Comece por aqui (11 · PD-087): cada passo com o estado lido do banco, nada feito ainda.
  await a.waitForURL(semPeriodo(/\/onboarding\?passos=1$/))
  await a.getByRole("heading", { name: "Comece por aqui", level: 1 }).waitFor()
  ok(true, "criar a empresa leva a Comece por aqui (/onboarding?passos=1)")
  ok(await visivel(a.getByText("O que falta para usar a Loja Teste de verdade.", { exact: false })) && await visivel(a.getByText("0 de 5 feitos.")), "Comece por aqui: 0 de 5 feitos")
  const passosIniciais = ["Conectar a Meta Ads", "Ligar a IA", "Contar sobre a empresa", "Definir as metas do mês", "Convidar alguém"]
  const linhasDosPassos = await a.locator("main ul li").allTextContents()
  ok(passosIniciais.every((t, i) => linhasDosPassos[i]?.includes(`${t}, A fazer`)), `os 5 passos em ordem, todos A fazer (${linhasDosPassos.map((l) => l.slice(0, 40)).join(" | ")})`)
  ok(await visivel(a.getByRole("link", { name: "Conectar", exact: true })) && await visivel(a.getByRole("link", { name: "Conectar o OpenRouter" })) && await visivel(a.getByRole("link", { name: "Definir metas" })), "cada passo leva ao lugar onde se resolve")
  await a.screenshot({ path: `${FOTOS}/11-comece-por-aqui.png`, fullPage: true })
  ok(await fotosEm(a, "11-comece-por-aqui"), "Comece por aqui em 1440 e 390 px, sem rolagem lateral")
  await a.getByRole("link", { name: "Ir para o Início" }).click()
  await a.waitForURL(semPeriodo(`${APP}/`))
  // Início sem dado da Meta Ads: no lugar da lacuna seca, os passos (PD-087).
  await a.getByText("A Loja Teste ainda não tem dado de mídia. Quatro passos para começar.").waitFor()
  ok(true, "Início sem dado: a frase e os passos para começar")
  const cartao = a.locator("main").getByText("Comece por aqui", { exact: true })
  ok(await visivel(cartao) && await visivel(a.getByText("0 de 4 feitos")), "Início: o cartão Comece por aqui, 0 de 4 feitos")
  ok(await visivel(a.getByRole("link", { name: "Conectar a Meta Ads" })) && await visivel(a.getByRole("link", { name: "Ligar a IA" })) && await visivel(a.getByRole("link", { name: "Definir metas" })) && await visivel(a.getByRole("link", { name: "Preencher" })), "Início: Meta Ads, IA, metas e contexto com o botão de cada um")
  ok(!(await a.getByText("Receita").first().isVisible().catch(() => false)), "empresa real: nenhum número do seed no Início")
  await a.screenshot({ path: `${FOTOS}/01-empresa-real.png` })

  // Outras telas de dado também dão lacuna; Formações ficou oculta e leva ao Início (PD-103)
  await a.goto(`${APP}/goals`)
  await a.getByText("A Loja Teste ainda não tem fonte conectada.").waitFor()
  ok(await a.getByRole("heading", { name: "Metas", level: 1 }).isVisible(), "Metas da empresa real: título + lacuna")
  await a.goto(`${APP}/learn`)
  await a.waitForURL(semPeriodo(`${APP}/`))
  ok(!(await a.getByRole("link", { name: "Formações" }).count()), "Formações oculta: /learn leva ao Início e o menu não tem o item (PD-103)")
  await a.goto(`${APP}/integrations`)
  const semFonte = await visivel(a.getByText("Nenhuma fonte conectada na Loja Teste."))
  ok(semFonte, "Integrações da empresa real: nenhuma fonte conectada")
  if (!semFonte) passos.push(`  · empresa ${await a.evaluate(() => localStorage.getItem("growthco:v4:empresa"))} · trocas: ${await a.evaluate(() => localStorage.getItem("e2e:trocas"))} · /api/eu: ${await a.evaluate(() => localStorage.getItem("e2e:eu"))}`)
  // Sem o app do Google, da Nuvemshop e do HubSpot no e2e, eles ficam Em breve com Google Ads, Shopify e Pipedrive; o RD
  // Station CRM conecta pelo token, sem app (PD-095 · PD-122 · PD-125).
  ok((await a.locator('[data-slot="connections"] [role="group"]').filter({ hasText: "Em breve" }).count()) === 7, "fontes sem conector ou sem app: 7 cartões Em breve (PD-095 · PD-122)")
  ok(await visivel(a.locator('[data-slot="connections"] [data-fonte="rd_station_crm"]').getByRole("button", { name: "Conectar RD Station CRM" })), "RD Station CRM conecta pelo token (PD-125)")
  await a.screenshot({ path: `${FOTOS}/14-integracoes-real.png`, fullPage: true })
  // Os cartões no celular (PD-122): uma coluna, sem rolagem lateral.
  const larguraAntes = a.viewportSize()
  await a.setViewportSize({ width: 390, height: 844 })
  ok(await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Integrações em 390 px: sem rolagem lateral")
  await a.screenshot({ path: `${FOTOS}/14-integracoes-390.png`, fullPage: true })
  if (larguraAntes) await a.setViewportSize(larguraAntes)

  // Perguntar à IA sem dado e sem a IA ligada (PD-088): quem gerencia o espaço vai conectar o OpenRouter.
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  const painelSemDado = a.getByRole("complementary", { name: "Perguntar à IA" })
  ok(await visivel(painelSemDado.getByText("Ainda não há dado da Loja Teste para ler.", { exact: false })), "Perguntar à IA sem dado na empresa real")
  ok(await visivel(painelSemDado.getByText("Conecte o OpenRouter para a IA responder.")), "e sem a IA ligada: quem gerencia conecta o OpenRouter")
  await a.screenshot({ path: `${FOTOS}/05-ia-desligada.png` })
  await painelSemDado.getByRole("link", { name: "Conectar o OpenRouter" }).click()
  await a.waitForURL(semPeriodo(/\/integrations\?categoria=ia$/))
  ok(!(await painelSemDado.isVisible()), "o botão leva a Integrações › Inteligência artificial e fecha o painel")

  // ── 3b. A IA do espaço pelo OpenRouter (14 · PD-088) ────────────────────────────────────────────────────────────
  const ia = linhaIa(a)
  ok(await visivel(ia.getByText("Não conectado")), "OpenRouter: Não conectado")
  ok(!(await linhaMeta(a).isVisible()), "o filtro da categoria mostra só a IA")
  // Chave colada que o OpenRouter recusa
  await ia.getByRole("button", { name: "Colar chave" }).click()
  const dChave = a.getByRole("dialog")
  await dChave.getByLabel("Chave").fill("sk-or-v1-invalida-0123456789abcdef")
  await dChave.getByRole("button", { name: "Salvar chave" }).click()
  ok(await visivel(dChave.getByText("O OpenRouter não aceitou esta chave. Confira e cole de novo.")), "colar chave inválida: o OpenRouter não aceitou")
  await a.screenshot({ path: `${FOTOS}/14-ia-chave-invalida.png` })
  await dChave.getByRole("button", { name: "Cancelar" }).click()
  // Conectar com o OpenRouter: cancelar no login volta sem mudar nada
  await ia.getByRole("button", { name: "Conectar com o OpenRouter" }).click()
  await a.waitForURL(/\/openrouter\/auth\?/)
  const login = (await openrouter()).logins.at(-1)
  ok(login?.callback_url === `${APP}/api/ia/openrouter/retorno` && login?.code_challenge_method === "S256" && login?.temDesafio && login?.temEstado && login?.key_label === "The Growth", `login no OpenRouter com PKCE (S256) e volta ao app (${JSON.stringify(login)})`)
  // O OpenRouter não devolve o `state` a quem nega (a falsa faz igual): a volta diz "cancelada", não "falhou".
  await a.getByRole("link", { name: "Cancelar" }).click()
  await a.waitForURL(/\/integrations/)
  ok(await visivel(a.getByText("Conexão com o OpenRouter cancelada")), "cancelar no OpenRouter (volta sem state): o aviso, e nada muda")
  ok(await visivel(ia.getByText("Não conectado")), "e a IA segue não conectada")
  // Permitir: o código vira a chave do espaço, cifrada no banco
  await ia.getByRole("button", { name: "Conectar com o OpenRouter" }).click()
  await a.waitForURL(/\/openrouter\/auth\?/)
  await a.getByRole("link", { name: "Permitir" }).click()
  await a.waitForURL(/\/integrations/)
  ok(await visivel(a.getByText("OpenRouter conectado")), "permitir no OpenRouter: OpenRouter conectado")
  ok((await openrouter()).trocas.at(-1)?.pkce === true, "o código troca pela chave com o code_verifier certo")
  await a.waitForURL((u) => !u.searchParams.has("ia"))
  ok(new URL(a.url()).searchParams.get("categoria") === "ia", "o retorno sai do endereço (recarregar não repete o aviso) e abre o grupo da IA")
  ok(await visivel(ia.getByText("Conectado com a conta do espaço")) && await visivel(ia.getByText(/^Desde \d+ \w+, por Arthur Brito$/)), "a linha: conectado com a conta do espaço, desde quando e por quem")
  ok(await visivel(linhaModelo(a).getByText("Padrão da plataforma (GPT-6.1 Sol)")), "modelo: o padrão da plataforma")
  ok(await visivel(linhaModelo(a).getByText("Responde agora: GPT-6.1 Sol, pelo OpenRouter do espaço.")), "a linha Modelo diz quem paga agora (PD-130)")
  ok(await visivel(a.locator('li[data-fonte="anthropic"]').getByText("Não conectado")) && await visivel(a.locator('li[data-fonte="openai"]').getByText("Não conectado")), "as chaves diretas da Anthropic e da OpenAI aparecem, não conectadas")
  ok((await gw("/teste/contagem")).chaves_da_ia_cifradas === 1, "a chave do OpenRouter fica cifrada no banco")
  await a.screenshot({ path: `${FOTOS}/14-ia-conectada.png` })
  // Com a IA ligada e sem a Meta Ads, a conversa abre do mesmo jeito (PD-089): a IA responde pelo print das campanhas.
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  ok(await visivel(painelSemDado.getByText("A Meta Ads ainda não está conectada nesta empresa. A IA responde com o que você mandar", { exact: false })) && !(await painelSemDado.getByText("Conecte o OpenRouter").isVisible()), "com a IA ligada e sem a Meta Ads, a conversa abre e diz que a IA lê o print")
  writeFileSync(`${FOTOS}/campanhas.png`, png(320, 180))
  const campoSemMeta = painelSemDado.getByRole("textbox", { name: "Pergunte sobre os dados desta tela" })
  await painelSemDado.locator('input[type="file"]').setInputFiles(`${FOTOS}/campanhas.png`)
  await painelSemDado.getByRole("button", { name: "Tirar campanhas.png" }).waitFor()
  await campoSemMeta.fill("o que este print das campanhas mostra?")
  await campoSemMeta.press("Enter")
  ok(await visivel(painelSemDado.getByText(/No print: investimento de R\$ 1\.234, 56 compras e CPA de R\$ 22,04 \(1 imagem lida\)\. A Meta Ads não está conectada/), 20000), "sem a Meta Ads: a IA lê o print das campanhas e responde")
  const peloPrint = (await openrouter()).chamadas.filter((r) => r.ferramentas.includes("responder")).at(-1)
  ok(peloPrint?.imagens === 1 && peloPrint?.imagensComDado === 1, `o print vai ao modelo como imagem (${JSON.stringify(peloPrint && [peloPrint.imagens, peloPrint.imagensComDado])})`)
  ok(await ate(async () => (await gw("/teste/uso")).perguntar?.n >= 1) && (await gw("/teste/uso")).perguntar?.creditos === 0, "a resposta lida do print é medida, sem crédito (créditos fora do produto · PD-131)")
  await a.screenshot({ path: `${FOTOS}/05-perguntar-print-sem-meta.png` })
  await painelSemDado.getByRole("button", { name: "Fechar" }).click()
  // O agente de mídia do Marketing OS sem a Meta Ads (PD-089): trabalha com o print das campanhas. Pedir não gasta.
  await a.goto(`${APP}/agents`)
  const cartaoSemMeta = a.getByRole("list", { name: /^\d+ agentes?$/ }).getByRole("listitem").filter({ hasText: "Analista de mídia paga" })
  ok(await visivel(cartaoSemMeta.getByText("Sem a Meta Ads conectada, trabalha com o print das campanhas.")), "Agentes sem a Meta Ads: o cartão do agente de mídia diz que ele trabalha com o print")
  await cartaoSemMeta.getByRole("link", { name: "Analista de mídia paga" }).click()
  ok(await visivel(a.getByText("A Meta Ads não está conectada nesta empresa. O agente trabalha com o print das campanhas", { exact: false })), "a conversa avisa que o agente trabalha com o print")
  const campoSemMetaNoAgente = a.getByRole("textbox", { name: "Mensagem para Analista de mídia paga" })
  await campoSemMetaNoAgente.fill("analise as campanhas deste print")
  await a.locator('main input[type="file"]').setInputFiles(`${FOTOS}/campanhas.png`)
  await a.getByRole("button", { name: "Tirar campanhas.png" }).waitFor()
  await campoSemMetaNoAgente.press("Enter")
  ok(await visivel(a.getByText("No print: R$ 1.234 investidos, 56 compras e CPA de R$ 22,04. Vou montar o plano a partir dele."), 20000), "o agente lê o print das campanhas e diz o que vai entregar")
  ok(await visivel(a.getByRole("button", { name: "Gerar plano", exact: true })), "e mostra o botão de gerar, sem preço (PD-131)")
  const agenteSemMeta = (await openrouter()).chamadas.filter((r) => r.ferramentas.includes("pronto_para_entregar")).at(-1)
  ok(!!agenteSemMeta && !agenteSemMeta.ferramentas.includes("consultar_midia") && agenteSemMeta.imagens === 1 && agenteSemMeta.imagensComDado === 1, `sem a Meta Ads, o agente recebe a imagem e não tem as ferramentas de mídia (${JSON.stringify(agenteSemMeta?.ferramentas)})`)
  await a.screenshot({ path: `${FOTOS}/06.1-agente-sem-meta.png` })

  // ── 4. Configurações da empresa real: convidar ──────────────────────────────────────────────────────────────────
  await a.goto(`${APP}/settings?secao=users`)
  await a.getByText("1 de 5 pessoas do plano", { exact: false }).waitFor()
  ok(true, "Usuários e perfis: 1 de 5 pessoas do plano")
  await a.getByRole("button", { name: "Convidar pessoa" }).click()
  const dialogo = a.getByRole("dialog")
  await dialogo.getByLabel("E-mail").fill("Helena@Teste.com")
  const antesH = qtdEmails("helena@teste.com")
  await dialogo.getByRole("button", { name: "Enviar convite" }).click()
  await a.getByText("Convite enviado para helena@teste.com.").waitFor()
  ok(true, "convite enviado")
  ok(await a.getByText("2 de 5 pessoas do plano, somando as empresas do espaço e os convites pendentes.").isVisible(), "convite pendente ocupa vaga")
  await a.screenshot({ path: `${FOTOS}/12-usuarios-real.png` })
  const convite = await esperarEmail("helena@teste.com", antesH)
  ok(convite.via === "resend" && convite.assunto === "Convite para a Loja Teste na The Growth", `e-mail do convite pelo Resend (${convite.assunto})`)
  const linkConvite = linkDo(convite)
  ok(Boolean(linkConvite?.startsWith(`${APP}/convite/`)), `link do convite (${linkConvite})`)

  // Duplicado
  await a.getByRole("button", { name: "Convidar pessoa" }).click()
  await a.getByRole("dialog").getByLabel("E-mail").fill("helena@teste.com")
  await a.getByRole("dialog").getByRole("button", { name: "Enviar convite" }).click()
  ok(await visivel(a.getByRole("dialog").getByText("Este e-mail já tem um convite pendente.")), "convite repetido é barrado")
  await a.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click()

  // Espaço de trabalho, sem Plano e Créditos de IA (PD-128): o endereço antigo cai no Espaço de trabalho.
  await a.goto(`${APP}/settings?secao=billing`)
  ok(await visivel(a.getByRole("tab", { name: "Espaço de trabalho", selected: true })) && !(await a.getByRole("tab", { name: "Plano" }).count()) && !(await a.getByRole("tab", { name: "Créditos de IA" }).count()), "Configurações sem Plano e Créditos de IA; ?secao=billing abre o Espaço de trabalho")
  ok(await visivel(a.getByText("Sistemas integrados")) && await visivel(a.getByText(/^Nenhum sistema conectado na /)), "o cartão Sistemas integrados, ainda sem fonte")
  await a.goto(`${APP}/settings?secao=workspace`)
  ok(await visivel(a.getByRole("button", { name: "Adicionar empresa" })), "quem criou o espaço vê Adicionar empresa (PD-078)")
  ok(await visivel(a.getByRole("table", { name: "Empresas" })) && (await a.getByText("Aberta agora").count()) === 1 && (await a.getByRole("tab", { name: "Sua conta" }).count()) === 1,
    "as empresas numa tabela, a aberta marcada, e a aba Sua conta (PD-099 · PD-102)")

  // Renomear o espaço de trabalho (PD-207): quem criou o espaço troca o nome; o seletor e o menu da conta mudam na hora.
  {
    const nomeDoEspaco = a.getByRole("textbox", { name: "Espaço de trabalho" })
    const salvarNome = a.getByRole("button", { name: "Salvar", exact: true })
    ok(await visivel(nomeDoEspaco) && (await nomeDoEspaco.inputValue()) === "Loja Teste" && await salvarNome.isDisabled(), "Espaço de trabalho: o nome editável para quem criou o espaço, Salvar parado sem mudança")
    await nomeDoEspaco.fill("   ")
    await salvarNome.click()
    ok(await visivel(a.getByText("Digite o nome do espaço de trabalho.")) && (await nomeDoEspaco.getAttribute("aria-invalid")) === "true", "nome vazio: o erro com texto no campo")
    await nomeDoEspaco.fill("  Grupo Teste  ")
    await salvarNome.click()
    ok(await visivel(a.getByText("Espaço de trabalho renomeado para Grupo Teste.")), "renomear o espaço: a nota de confirmação")
    ok((await nomeDoEspaco.inputValue()) === "Grupo Teste" && await salvarNome.isDisabled(), "o nome salvo sem espaço nas pontas")
    await a.screenshot({ path: `${FOTOS}/12-espaco-renomeado.png` })
    await a.getByRole("button", { name: /Trocar de empresa/ }).click()
    ok(await visivel(a.getByRole("menu").getByText("Grupo Teste", { exact: true })), "o seletor de empresa mostra o nome novo do espaço, sem recarregar")
    await a.keyboard.press("Escape")
    await a.getByRole("button", { name: /Menu da conta/ }).click()
    ok(await visivel(a.getByRole("menuitem", { name: /Grupo Teste/ })), "o menu da conta mostra o nome novo do espaço")
    await a.keyboard.press("Escape")
    await a.reload()
    ok(await visivel(nomeDoEspaco) && (await nomeDoEspaco.inputValue()) === "Grupo Teste", "o nome novo fica no banco (recarregar mantém)")
    // A API recusa nome longo com o código do padrão (a tela não deixa passar de 80: maxLength).
    const longo = await a.evaluate(async () => {
      const token = JSON.parse(localStorage.getItem("growthco:sessao") ?? "null")?.access_token
      const id = JSON.parse(localStorage.getItem("growthco:v4:conta") ?? "null")?.espacos?.[0]?.id
      const r = await fetch(`/api/espacos/${id}`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ nome: "x".repeat(81) }) })
      return { status: r.status, corpo: await r.json().catch(() => ({})) }
    })
    ok(longo.status === 400 && longo.corpo.erro === "dados_invalidos", `API: nome com mais de 80 caracteres é dados_invalidos (${longo.status} ${longo.corpo.erro})`)
  }
  await a.screenshot({ path: `${FOTOS}/12-espaco-real.png` })
  ok(await fotosEm(a, "12-espaco"), "Configurações › Espaço de trabalho em 1440 e 390 px, sem rolagem lateral")

  // ── 4b. Meta Ads de verdade (14 · PD-043 · PD-060) ─────────────────────────────────────────────────────────────
  await a.goto(`${APP}/integrations`)
  const meta = linhaMeta(a)
  await meta.getByRole("button", { name: "Conectar Meta Ads" }).click()
  ok(await visivel(a.getByRole("dialog").getByText("Nada é publicado, pausado ou alterado no Meta Ads.")), "conectar: Autorizar diz o que a The Growth lê")
  await a.screenshot({ path: `${FOTOS}/14-meta-autorizar.png` })
  await a.getByRole("dialog").getByRole("button", { name: "Continuar com a Meta" }).click()
  await a.waitForURL(/\/meta\/dialog\//)
  const pedido = (await gw("/meta/registro")).login.at(-1)
  ok(pedido?.client_id === "app-de-teste" && pedido?.scope === "ads_read" && pedido?.redirect_uri === `${APP}/api/fontes/meta_ads/retorno`, `login da Meta pede ads_read e volta ao app (${pedido?.redirect_uri})`)
  await a.getByRole("link", { name: "Cancelar" }).click()
  await a.waitForURL(/\/integrations/)
  ok(await visivel(a.getByRole("dialog").getByText("A autorização foi cancelada na Meta.")), "cancelar na Meta volta ao diálogo com o aviso")
  await a.getByRole("dialog").getByRole("button", { name: "Continuar com a Meta" }).click()
  await a.waitForURL(/\/meta\/dialog\//)
  await a.getByRole("link", { name: "Permitir" }).click()
  await a.waitForURL(/\/integrations/)
  const dConta = a.getByRole("dialog")
  await dConta.getByText("Escolha a conta de anúncios da Loja Teste.").waitFor()
  ok(true, "permitir na Meta volta ao passo Escolher conta")
  ok((await gw("/meta/registro")).trocas.at(-1)?.redirect_uri === `${APP}/api/fontes/meta_ads/retorno`, "o código troca com o mesmo endereço de retorno")
  ok(await dConta.getByRole("radio", { name: /Loja Teste Antiga/ }).isDisabled(), "conta encerrada na Meta não se escolhe")
  ok(await visivel(dConta.getByText("Conta encerrada na Meta.")), "e diz o porquê")
  ok(await dConta.getByRole("radio", { name: /Loja Teste Principal/ }).isChecked(), "a primeira conta ativa vem marcada")
  await a.screenshot({ path: `${FOTOS}/14-meta-conta.png` })
  await dConta.getByRole("button", { name: "Conectar conta" }).click()
  await dConta.getByText("Importando o histórico de", { exact: false }).waitFor()
  ok(true, "conectar conta: passo Sincronizar")
  await dConta.getByRole("button", { name: "Concluir" }).click()
  ok(await ate(async () => (await meta.textContent())?.includes("Ativa"), 60000), "a primeira sincronização termina sozinha: Ativa")
  await a.screenshot({ path: `${FOTOS}/14-meta-ativa.png` })
  ok(await fotosEm(a, "14-integracoes-ativa"), "Integrações com a Meta Ads ativa em 1440 e 390 px, sem rolagem lateral (PD-179)")
  ok(await visivel(meta.getByRole("button", { name: "Sincronizar agora Meta Ads" })), "Meta Ads ativa: Sincronizar agora ao lado do frescor")
  const janelas = (await gw("/meta/registro")).insights
  ok(janelas[0]?.since === inicioEsperado && janelas.at(-1)?.until === hojeSP, `histórico de 13 meses até hoje (${janelas[0]?.since} a ${janelas.at(-1)?.until})`)
  ok(janelas.length > 1 && janelas.every((j) => dias(j.since, j.until) <= 30 && j.level === "ad" && j.time_increment === "1"), `em janelas de até 30 dias, por anúncio e dia (${janelas.length})`)
  const c1 = await gw("/teste/contagem")
  ok(c1.dias.act_111 > 0 && c1.so_nome === 3, `métricas por dia e o nome da campanha arquivada (${JSON.stringify(c1)})`)
  ok(c1.tokens_cifrados === 1, "o token da Meta fica cifrado no banco")
  // As miniaturas dos criativos (PD-107 · PD-160): a primeira sincronização copia a imagem e o quadro do vídeo para o
  // Storage, e o carrossel sem imagem na Meta fica com o formato, para o quadro neutro.
  ok(c1.miniaturas === 2 && c1.arquivos === 2 && c1.formatos["111-a1"] === "video" && c1.formatos["111-a4"] === "imagem" && c1.formatos["111-a2"] === "carrossel", `a primeira sincronização copia as miniaturas e anota o formato do carrossel sem imagem (${JSON.stringify({ miniaturas: c1.miniaturas, arquivos: c1.arquivos, formatos: c1.formatos })})`)
  // O estado de produção em 20/10: anúncios importados antes de a cópia existir e a revisão do dia já feita.
  const zeradas = await gw("/teste/sem-miniaturas", {})
  ok(zeradas.anuncios >= 4 && (await gw("/teste/contagem")).miniaturas === 0, `sem nenhuma miniatura, como os 221 anúncios de 20/10 (${zeradas.anuncios} anúncios)`)
  await gw("/teste/vencer", {})
  const antesDaHora = await gw("/meta/registro")
  // E2E_SO=relatorios: só o passo dos Relatórios, logo depois da Meta Ads e do job (o ciclo de referências da tela).
  if (process.env.E2E_SO === "relatorios") {
    await job()
    await relatorios(a)
    throw new Error("E2E_SO=relatorios: o roteiro parou depois dos Relatórios")
  }
  // ── 4c. As telas da empresa real lendo a Meta Ads (fase 3 · PD-083) ───────────────────────────────────────────
  // A Meta de mentira faz a Prospecção gastar 60% mais nos últimos 7 dias com as mesmas compras.
  // A IA que roda sozinha (fase 4 · PD-084): o job, depois das rodadas, lê os achados que abriram e escreve os Insights.
  const comIa = await job()
  // A rodada de hora (3 dias) achou anúncios sem miniatura: buscou os criativos na Meta e copiou, depois dos dias.
  const depoisDaHora = await gw("/meta/registro")
  const comAsMiniaturas = await gw("/teste/contagem")
  const diasDaHora = depoisDaHora.insights.slice(antesDaHora.insights.length)
  ok(diasDaHora.length === 1 && diasDaHora[0].since === somar(hojeSP, -2) && depoisDaHora.anuncios === antesDaHora.anuncios + 1 && comAsMiniaturas.miniaturas === 2 && comAsMiniaturas.formatos["111-a2"] === "carrossel", `a rodada de hora copia as miniaturas que faltavam, sem esperar a revisão do dia (${JSON.stringify({ dias: diasDaHora, anuncios: depoisDaHora.anuncios - antesDaHora.anuncios, miniaturas: comAsMiniaturas.miniaturas })})`)
  ok(depoisDaHora.imagens.length > antesDaHora.imagens.length, "as imagens vêm do CDN da Meta (de mentira), em https")
  ok(comIa.corpo.leituras >= 3 && comIa.corpo.insights === 1, `job: a leitura dos achados de Precisa de ação e os Insights do dia (${JSON.stringify(comIa.corpo)})`)
  const doJob = (await openrouter()).chamadas.filter((r) => r.ferramentas.includes("escrever_leitura") || r.ferramentas.includes("escrever_insights"))
  const chaveDoEspaco = doJob[0]?.chave
  ok(doJob.length >= 4 && doJob.every((r) => r.modelo === "openai/gpt-6.1-sol" && r.chave === chaveDoEspaco && r.usoIncluido && r.titulo === "The Growth") && chaveDoEspaco?.startsWith("sk-or-v1-espaco-"), `a IA do job usa a chave do espaço e o modelo padrão, pedindo o custo (${JSON.stringify(doJob.map((r) => [r.modelo, r.usoIncluido]))})`)
  await a.goto(`${APP}/`)
  // A cabine do Início (PD-185): a saudação, a frase do mês como título com os números, o que pede ação e a fonte numa
  // linha só (a cadeia "·" com dois segmentos).
  ok(await visivel(a.getByText(/Meta Ads · Loja Teste Principal, atualizada até \d\d:\d\d de hoje/)), "Início: a fonte atualizada até a hora de hoje (PD-082)")
  ok(await visivel(a.getByRole("heading", { name: "Precisa de ação" })), "Início real: Precisa de ação")
  ok(await visivel(a.getByRole("link", { name: "CPA +60% na Prospecção" })), "achado D2: CPA +60% na Prospecção")
  const fraseDoMes = a.getByRole("heading", { level: 1, name: /^[\d.]+ conversões (até hoje\.( No ritmo, [\d.]+ no fim de [a-zç]+\.)?|nos últimos 7 dias\.)$/ })
  ok(await visivel(fraseDoMes), `Início real: a frase do mês é o título, com o ritmo (ou os 7 dias no dia 1): "${await fraseDoMes.textContent().catch(() => "")}"`)
  ok(await visivel(a.getByText(/^(Bom dia|Boa tarde|Boa noite)(, \S+)?$/)), "Início: a saudação pela hora, com o primeiro nome")
  const pedemAcao = a.locator('[data-slot="pedem-acao"]')
  ok(await visivel(pedemAcao) && /^\d+ achados? pedem? ação$/.test((await pedemAcao.textContent())?.trim() ?? "") && (await pedemAcao.getAttribute("href")) === "/intelligence", `Início: "${(await pedemAcao.textContent())?.trim()}" leva aos achados`)
  ok(await visivel(a.getByText("leitura por IA")), "Início: Insights com a leitura da IA (PD-068 · PD-084)")
  // Insights em colunas por cor, cada item um cartão que leva a algum lugar (PD-136), inclusive o da conta inteira.
  ok(await visivel(a.getByRole("heading", { name: /^Pode melhorar/ })) && await visivel(a.getByRole("heading", { name: /^Indo bem/ })), "Insights: Precisa de ação, Pode melhorar e Indo bem, cada um no seu grupo")
  const daCampanha = a.getByRole("link", { name: /com o menor CPA/ })
  ok(await visivel(daCampanha) && /^\/performance\/campaigns\//.test((await daCampanha.getAttribute("href")) ?? ""), "Pode melhorar: o que a IA leu, ligado à campanha")
  const daConta = a.getByRole("link", { name: /CTR estável/ })
  ok(await visivel(daConta) && /^\/performance\?.*metrica=ctr/.test((await daConta.getAttribute("href")) ?? ""), "Indo bem: o insight da conta inteira leva ao Desempenho no CTR (PD-136)")
  ok(/^\/intelligence\//.test((await a.getByRole("link", { name: /CPA \+60% na Prospecção/ }).first().getAttribute("href")) ?? ""), "Precisa de ação: o cartão abre o achado")
  const alturasDosInsights = await a.locator('[data-slot="coluna-de-insights"]').evaluateAll((cs) => cs.map((c) => ({ h: Math.round(c.getBoundingClientRect().height), linhas: c.querySelectorAll("li").length })))
  ok(alturasDosInsights.every((c) => c.linhas <= 3), `Insights: até três linhas por coluna, sem esticar a coluna vazia (${JSON.stringify(alturasDosInsights)})`)
  // Números grandes com a meta e a minilinha suave (PD-136 · PD-185), a cascata da meta (PD-137) e nada de crédito (PD-131).
  ok((await a.locator('[data-slot="numero-grande"]').count()) === 5, "Início: cinco números grandes")
  ok(await visivel(a.getByRole("link", { name: /^CPA: R\$.+Abrir no Desempenho$/ })), "o número grande leva ao Desempenho na métrica")
  const curvas = await a.locator('[data-slot="numero-grande"] [data-slot="mini-linha"] path').evaluateAll((ps) => ps.map((p) => p.getAttribute("d") ?? ""))
  ok(curvas.length >= 4 && curvas.some((d) => d.includes("C")) && curvas.some((d) => d.endsWith("Z")), `as minilinhas são curvas suaves, com a área e o ponto de hoje (${curvas.length} traços)`)
  const comparacoes = await a.locator('[data-slot="numero-grande"]:not([data-destaque]) [data-slot="comparacao"]').evaluateAll((cs) => cs.map((c) => c.getBoundingClientRect().width))
  ok(comparacoes.every((w) => w <= 1), `"vs período anterior" não se repete nos quatro números: só o destaque diz (${comparacoes.length} escondidas da vista, lidas pelo leitor de tela)`)
  const definirNoCartao = a.locator('[data-slot="numero-grande"]:not([data-destaque])').filter({ has: a.getByRole("link", { name: "Definir meta" }) }).first()
  if (await definirNoCartao.count()) {
    const opacidade = () => definirNoCartao.getByRole("link", { name: "Definir meta" }).evaluate((e) => getComputedStyle(e).opacity)
    const parado = await opacidade()
    await definirNoCartao.hover()
    await a.waitForTimeout(300)
    const noHover = await opacidade()
    await a.mouse.move(0, 0)
    ok(parado === "0" && noHover === "1", `"Definir meta" só no hover do cartão (parado ${parado}, no hover ${noHover})`)
  }
  // As minilinhas dos quatro em média de 7 dias (PD-193), rotuladas na legenda e para o leitor de tela, com o ponto no
  // valor real do último dia e o dado do dia leve por baixo.
  const medias = await a.locator('[data-slot="numero-grande"]:not([data-destaque]) [data-slot="mini-linha"]').evaluateAll((ss) => ss.map((s) => ({ media: s.getAttribute("data-media"), rotulo: s.getAttribute("aria-label") ?? "", doDia: s.querySelectorAll('[data-slot="dado-do-dia"]').length })))
  ok(medias.length === 4 && medias.every((m) => m.media === "7" && /^Média de 7 dias/.test(m.rotulo) && m.doDia >= 1) && (await a.getByText("média de 7 dias", { exact: true }).count()) === 4, `as minilinhas dos números são a média de 7 dias, rotulada, com o dado do dia por baixo (${JSON.stringify(medias.map((m) => [m.media, m.doDia]))})`)
  ok(await visivel(a.locator('[data-tipo="cascata_meta"]')) && (await visivel(a.getByText(/^Sem meta de conversões em [a-zç]+$/)) || await visivel(a.getByText("A meta acompanha o mês corrente"))), "a cascata da meta, sem meta de conversões: diz o que mostra e leva a Metas")
  const alturaDaFaixa = await a.locator('[data-tipo="cascata_meta"]').evaluate((e) => e.getBoundingClientRect().height)
  ok(alturaDaFaixa < 140, `sem a meta, a cascata é uma faixa compacta, não o cartão vazio de 300 px (${Math.round(alturaDaFaixa)} px)`)
  ok(!(await a.locator("main").getByText(/crédito|saldo/i).count()), "Início sem crédito nem saldo à vista (PD-131)")

  // A abertura do Início (PD-164 · PD-185): a saudação, a frase com os números rolando, a caixa, o destaque com a área
  // ciano e os quatro números em cascata. Quadros em 1440 × 900 (a tela do vídeo), contados do fim da carga.
  const tamanhoAntesDaAbertura = a.viewportSize()
  await a.setViewportSize({ width: 1440, height: 900 })
  await a.goto(`${APP}/`)
  const t0 = Date.now()
  for (const ms of [0, 300, 700, 1200, 2000]) {
    await a.waitForTimeout(Math.max(0, t0 + ms - Date.now()))
    await a.quadro({ path: `${FOTOS}/01-inicio-abertura-${String(ms).padStart(4, "0")}ms.png` })
  }
  const destaque = a.locator("[data-destaque]")
  ok(await visivel(destaque) && (await destaque.getByRole("link", { name: /^Conversões: .+Abrir no Desempenho$/ }).count()) === 1, "Início: o resultado em destaque no oceano, levando ao Desempenho")
  ok((await a.locator('[data-slot="coluna-de-insights"]').count()) >= 1 && (await a.locator('[data-slot="coluna-de-insights"][data-tom="ruim"]').count()) === 1, "Insights: as colunas com o cabeçalho do tom, Precisa de ação em vermelho")
  await a.waitForTimeout(800)
  await a.screenshot({ path: `${FOTOS}/01-inicio-abertura-1440.png` })
  // A caixa centrada na coluna de leitura, com as sugestões e o modelo no mesmo eixo (PD-186).
  const eixo = await a.evaluate(() => {
    const centro = (s) => {
      const r = document.querySelector(s)?.getBoundingClientRect()
      return r ? Math.round(r.left + r.width / 2) : null
    }
    return { pagina: centro('[data-slot="inicio"]'), caixa: centro('[data-slot="caixa-do-inicio"] [data-slot="input-group"]'), sugestoes: centro('[data-slot="caixa-do-inicio"] [role="group"]'), titulo: centro("#frase-do-mes") }
  })
  ok(eixo.caixa !== null && [eixo.sugestoes, eixo.titulo].every((c) => c !== null && Math.abs(c - eixo.caixa) <= 2) && Math.abs(eixo.pagina - eixo.caixa) <= 2, `a caixa, as sugestões e a frase no eixo da página (${JSON.stringify(eixo)})`)

  // O gráfico que atualiza o número (assinatura 3 · PD-185): o cursor no meio do gráfico leva o número ao acumulado do
  // dia, com "até 14 out"; ao sair, volta ao de hoje. Pelo teclado, as setas andam de dia em dia.
  const grafico = destaque.locator('[data-slot="grafico-do-destaque"]')
  const numeroDoDestaque = destaque.locator('[data-slot="numero-que-rola"]').first()
  const deHoje = await numeroDoDestaque.getAttribute("aria-label")
  const caixaDoGrafico = await grafico.boundingBox()
  if (caixaDoGrafico) {
    await a.mouse.move(caixaDoGrafico.x + caixaDoGrafico.width * 0.3, caixaDoGrafico.y + caixaDoGrafico.height / 2)
    await a.mouse.move(caixaDoGrafico.x + caixaDoGrafico.width * 0.5, caixaDoGrafico.y + caixaDoGrafico.height / 2, { steps: 6 })
  }
  await a.waitForTimeout(450)
  const rotuloDoDia = destaque.locator('[data-slot="rotulo-do-dia"]')
  const noMeio = await numeroDoDestaque.getAttribute("aria-label")
  ok(/^até \d+ \w+$/.test((await rotuloDoDia.textContent())?.trim() ?? "") && await visivel(destaque.locator('[data-slot="cursor-do-dia"]')), `scrub: o cursor no meio do gráfico mostra "${(await rotuloDoDia.textContent())?.trim()}" e o acumulado do dia (${noMeio}, hoje ${deHoje})`)
  await a.quadro({ path: `${FOTOS}/01-inicio-scrub-1440.png` })
  await a.mouse.move(10, 10)
  ok(await ate(async () => (await numeroDoDestaque.getAttribute("aria-label")) === deHoje, 3000) && !(await destaque.locator('[data-slot="cursor-do-dia"]').count()), "ao sair do gráfico, o número volta ao de hoje")
  await grafico.focus()
  const hojeNoControle = await grafico.getAttribute("aria-valuetext")
  await a.keyboard.press("ArrowLeft")
  await a.keyboard.press("ArrowLeft")
  const doisDiasAntes = await grafico.getAttribute("aria-valuetext")
  ok(/^até \d+ \w+: [\d.]+$/.test(hojeNoControle ?? "") && doisDiasAntes !== hojeNoControle && /^até /.test(doisDiasAntes ?? ""), `pelo teclado, as setas andam de dia em dia (${hojeNoControle} → ${doisDiasAntes})`)
  await a.keyboard.press("End")
  await grafico.blur()
  if (tamanhoAntesDaAbertura) await a.setViewportSize(tamanhoAntesDaAbertura)

  // A conversa cinema (PD-186): perguntar na caixa transforma a página. A frase e os números sobem e saem, a caixa
  // desliza e assenta no fim da coluna, a conversa ocupa a página. Quadros logo após o Enter, a 200 e a 500 ms, com a
  // resposta chegando e com ela completa, em 1440 × 900.
  ok(!(await a.getByRole("button", { name: "Perguntar à IA" }).count()), "Início: sem o botão Perguntar à IA no topo, redundante com a caixa da página")
  await a.setViewportSize({ width: 1440, height: 900 })
  const campoDoInicio = a.getByRole("textbox", { name: "Pergunte sobre a sua conta" })
  await campoDoInicio.fill("como está o mês?")
  await campoDoInicio.press("Enter")
  const tEnter = Date.now()
  for (const ms of [0, 200, 500]) {
    await a.waitForTimeout(Math.max(0, tEnter + ms - Date.now()))
    await a.quadro({ path: `${FOTOS}/01-inicio-cinema-${String(ms).padStart(4, "0")}ms.png` })
  }
  const respostaDoInicio = a.locator('[data-slot="resposta-do-inicio"]')
  await visivel(respostaDoInicio.locator('[data-slot="resposta-da-ia"]'), 10000)
  await a.quadro({ path: `${FOTOS}/01-inicio-cinema-chegando.png` })
  ok(await visivel(respostaDoInicio.getByText(/CPA R\$ [\d.,]+ em .+ vs .+/), 20000), "Início: a pergunta leva à conversa na página, com a resposta e o CPA lido da Meta Ads")
  await a.waitForTimeout(900)
  await a.screenshot({ path: `${FOTOS}/01-inicio-cinema-completa.png` })
  const cinema = await a.evaluate(() => {
    const caixa = document.querySelector('[data-slot="caixa-do-inicio"]')?.getBoundingClientRect()
    const recolhidos = [...document.querySelectorAll('[data-slot="recolhe"]')].map((e) => Math.round(e.getBoundingClientRect().height))
    return { fundo: caixa ? Math.round(window.innerHeight - caixa.bottom) : null, recolhidos }
  })
  ok(cinema.fundo !== null && cinema.fundo >= 0 && cinema.fundo <= 48 && cinema.recolhidos.every((h) => h === 0), `na conversa, a caixa assenta no fim da tela e a frase e os números saem (${JSON.stringify(cinema)})`)
  ok(await visivel(a.getByRole("button", { name: "Voltar ao painel" })), "a conversa tem Voltar ao painel no topo")
  // A cabine recolhida no topo da conversa e a conversa assentada junto da caixa, sem o vão no meio (PD-194).
  const cabine = a.locator('[data-slot="cabine-recolhida"]')
  ok(await visivel(cabine) && (await cabine.locator("dt").count()) === 5 && (await cabine.locator("dt").first().textContent()) === "Conversões", "na conversa, os cinco números do período ficam no topo, recolhidos numa faixa")
  const vao = await a.evaluate(() => {
    const respostas = [...document.querySelectorAll('[data-slot="resposta-do-inicio"] > *')]
    const fim = respostas.at(-1)?.getBoundingClientRect().bottom ?? 0
    const caixa = document.querySelector('[data-slot="caixa-do-inicio"]')?.getBoundingClientRect().top ?? 0
    return Math.round(caixa - fim)
  })
  ok(vao >= 0 && vao <= 120, `a resposta curta fica junto da caixa, sem o vão no meio da tela (${vao} px entre a resposta e a caixa)`)
  await a.screenshot({ path: `${FOTOS}/01-empresa-real-meta.png`, fullPage: true })
  // Mais um turno ali mesmo, pela próxima pergunta sugerida.
  const proxima = caixaDe(a, "Pergunte sobre a sua conta").getByRole("button", { name: "Qual campanha puxou o custo?" })
  if (await visivel(proxima, 3000)) {
    await proxima.click()
    ok(await ate(async () => (await respostaDoInicio.locator('[data-slot="resposta-da-ia"]').count()) === 2 && (await respostaDoInicio.getByText("qual campanha puxou o custo?").count()) === 1, 20000), "a conversa continua ali mesmo, em vários turnos")
    await ate(async () => (await a.getByRole("button", { name: "Abrir no Perguntar à IA" }).count()) === 1, 20000)
  } else ok(false, "a resposta sugere a próxima pergunta acima da caixa")
  // Voltar ao painel: a conversa sai e os números voltam como estavam, sem rolar do zero.
  await a.getByRole("button", { name: "Voltar ao painel" }).click()
  ok(await ate(async () => (await a.locator('[data-slot="inicio"]').getAttribute("data-modo")) === "painel", 3000), "Voltar ao painel desfaz a conversa")
  const voltou = await numeroDoDestaque.evaluate((e) => ({ escrito: e.textContent, final: e.getAttribute("aria-label") }))
  ok(voltou.escrito === voltou.final, `os números voltam como estavam, sem rolar do zero (${JSON.stringify(voltou)})`)
  await a.quadro({ path: `${FOTOS}/01-inicio-voltar-ao-painel-0000ms.png` })
  await a.waitForTimeout(500)
  await a.screenshot({ path: `${FOTOS}/01-inicio-voltar-ao-painel.png` })
  ok(await visivel(fraseDoMes) && await visivel(destaque), "de volta ao painel, a frase do mês e o destaque")
  // Esc também volta, e "Voltar à conversa" reabre a mesma conversa.
  await a.getByRole("button", { name: "Voltar à conversa" }).click()
  ok(await visivel(respostaDoInicio.getByText("como está o mês?").first()), "Voltar à conversa reabre a mesma conversa")
  await a.waitForTimeout(700)
  await a.keyboard.press("Escape")
  ok(await ate(async () => (await a.locator('[data-slot="inicio"]').getAttribute("data-modo")) === "painel", 3000), "Esc volta ao painel")
  // Abrir no Perguntar à IA (PD-186, no lugar do "Ver a conversa inteira" da PD-135): o painel expandido continua a
  // mesma conversa, e a caixa do Início recomeça.
  await a.getByRole("button", { name: "Voltar à conversa" }).click()
  await a.getByRole("button", { name: "Abrir no Perguntar à IA" }).click()
  const inteira = a.getByRole("dialog")
  ok(await visivel(inteira.getByText("como está o mês?", { exact: true })) && await visivel(inteira.getByText(/CPA R\$ [\d.,]+ em .+ vs .+/).first()), "Abrir no Perguntar à IA: o painel expandido continua a mesma conversa")
  await a.screenshot({ path: `${FOTOS}/01-inicio-conversa-inteira.png` })
  await inteira.getByRole("button", { name: "Fechar" }).click()
  ok(!(await respostaDoInicio.count()) && !(await a.getByRole("button", { name: "Voltar à conversa" }).count()), "e a caixa do Início recomeça, de volta ao painel")
  const larguraDoInicio = a.viewportSize()
  await a.setViewportSize({ width: 390, height: 844 })
  ok(await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Início em 390 px: sem rolagem lateral")
  await a.screenshot({ path: `${FOTOS}/01-empresa-real-390.png`, fullPage: true })
  if (larguraDoInicio) await a.setViewportSize(larguraDoInicio)
  // A caixa do Início na coluna de leitura (PD-161), com o microfone: o ditado em português põe a fala no campo, Esc
  // para (sem sair da página), e a pergunta sobre os criativos volta com os cartões e a miniatura de cada um (PD-160).
  const larguraDaCaixa = await a.locator("[data-conversa-da-tela]").evaluate((e) => e.getBoundingClientRect().width)
  ok(larguraDaCaixa <= 721 && larguraDaCaixa >= 600, `Início: a conversa na coluna de leitura de 720 px, não na largura da página (${Math.round(larguraDaCaixa)} px)`)
  await temMicrofone(a, "Pergunte sobre a sua conta", "Início")
  await microfoneDe(a, "Pergunte sobre a sua conta").click()
  ok(await visivel(caixaDe(a, "Pergunte sobre a sua conta").getByRole("button", { name: "Parar o ditado" })) && await visivel(caixaDe(a, "Pergunte sobre a sua conta").getByText("Ouvindo…")), "ditar: o microfone ouve, com as barras da marca no lugar do ícone")
  ok(await ate(async () => (await campoDoInicio.inputValue()) === "quais criativos foram melhor?", 5000), "a fala entra no campo, sem enviar sozinha")
  await campoDoInicio.press("Escape")
  ok(await visivel(microfoneDe(a, "Pergunte sobre a sua conta")), "Esc para o ditado e o texto fica")
  await campoDoInicio.press("Enter")
  const gradeDoInicio = respostaDoInicio.locator('[data-tipo="grade_criativos"]')
  ok(await visivel(gradeDoInicio, 20000) && await miniaturaCarregada(gradeDoInicio), "Início: a resposta sobre os criativos traz os cartões com a miniatura de cada um")
  ok(await visivel(gradeDoInicio.getByRole("img", { name: /Carrossel: carrossel, sem prévia/ })), "e o criativo sem imagem na Meta, o quadro neutro com o formato")
  ok(await fotosEm(a, "01-inicio-criativos", () => a.evaluate(() => window.scrollTo(0, 0))), "Início com a resposta dos criativos em 1440 e 390 px, sem rolagem lateral")
  // No celular, a conversa ocupa a tela com a caixa presa embaixo.
  await a.setViewportSize({ width: 390, height: 844 })
  await a.waitForTimeout(400)
  const fundoNoCelular = await a.evaluate(() => Math.round(window.innerHeight - (document.querySelector('[data-slot="caixa-do-inicio"]')?.getBoundingClientRect().bottom ?? 0)))
  ok(fundoNoCelular >= 0 && fundoNoCelular <= 48 && (await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)), `no celular, a caixa presa embaixo e sem rolagem lateral (${fundoNoCelular} px do fim)`)
  await a.quadro({ path: `${FOTOS}/01-inicio-cinema-390.png` })
  await a.setViewportSize({ width: 1440, height: 900 })
  // Movimento reduzido (PD-163): a troca é direta, só com opacidade, e chega ao mesmo lugar. O motion lê a preferência ao
  // montar, então a tela abre de novo já com ela.
  await a.getByRole("button", { name: "Voltar ao painel" }).click()
  await ate(async () => (await a.locator('[data-slot="inicio"]').getAttribute("data-modo")) === "painel", 3000)
  await a.emulateMedia({ reducedMotion: "reduce" })
  await a.goto(`${APP}/`)
  await visivel(fraseDoMes, 10000)
  await a.waitForTimeout(300)
  await a.quadro({ path: `${FOTOS}/01-inicio-reduzido-abertura.png` })
  await campoDoInicio.fill("como está o mês?")
  await campoDoInicio.press("Enter")
  const tReduzido = Date.now()
  const deslizes = []
  for (const ms of [0, 150, 400]) {
    await a.waitForTimeout(Math.max(0, tReduzido + ms - Date.now()))
    deslizes.push(await a.locator('[data-slot="caixa-do-inicio"]').evaluate((e) => getComputedStyle(e).transform))
    await a.quadro({ path: `${FOTOS}/01-inicio-reduzido-cinema-${String(ms).padStart(4, "0")}ms.png` })
  }
  const parada = (t) => t === "none" || /^matrix\(1, 0, 0, 1, 0, 0\)$/.test(t)
  ok(await ate(async () => (await a.locator('[data-slot="inicio"]').getAttribute("data-modo")) === "conversa", 3000) && deslizes.every(parada), `movimento reduzido: a caixa troca de lugar sem deslizar (${deslizes.join(" | ")})`)
  await visivel(respostaDoInicio.getByText(/CPA R\$ [\d.,]+ em .+ vs .+/), 20000)
  await a.keyboard.press("Escape")
  ok(await ate(async () => (await a.locator('[data-slot="inicio"]').getAttribute("data-modo")) === "painel", 3000), "movimento reduzido: Esc volta ao painel")
  await a.waitForTimeout(400)
  await a.quadro({ path: `${FOTOS}/01-inicio-reduzido-painel.png` })
  await a.emulateMedia({ reducedMotion: null })
  // As fotos finais do Início em 1440 e 390.
  await a.goto(`${APP}/`)
  await a.waitForTimeout(1500)
  ok(await fotosEm(a, "01-inicio-final"), "o Início em 1440 e 390 px, sem rolagem lateral")
  if (tamanhoAntesDaAbertura) await a.setViewportSize(tamanhoAntesDaAbertura)
  if (process.env.E2E_ATE === "inicio") throw new Error("E2E_ATE=inicio: o roteiro parou depois do Início")

  await a.goto(`${APP}/performance`)
  // Os últimos 7 dias sempre têm dado na Meta de mentira (o mês de hoje pode estar no dia 1).
  await a.getByRole("button", { name: "Período" }).click()
  await a.getByRole("menuitemradio", { name: "Últimos 7 dias" }).click()
  // O período escolhido vai na URL e sobrevive à recarga (L-009); no padrão, o endereço fica limpo.
  await a.waitForURL(/[?&]periodo=7d\b/)
  await a.reload()
  ok((await a.getByRole("button", { name: "Período" }).innerText()).includes("Últimos 7 dias"), "o período escolhido vai na URL e sobrevive à recarga (L-009)")
  const campanhas = a.getByRole("table", { name: /Campanhas da Meta Ads/ })
  await campanhas.waitFor()
  ok(await visivel(campanhas.getByRole("link", { name: "Prospecção", exact: true })) && await visivel(campanhas.getByRole("link", { name: "Remarketing", exact: true })), "Desempenho real: as campanhas da conta")
  ok(await visivel(campanhas.getByRole("link", { name: /Investigar: .*Prospecção/ })), "a campanha com achado tem o ⚠")
  await campanhas.getByRole("button", { name: /Expandir Prospecção/ }).click()
  await campanhas.getByRole("button", { name: /Expandir Interesses/ }).click()
  ok(await visivel(campanhas.getByText("Vídeo 1")), "campanha → conjunto → anúncio")
  await a.screenshot({ path: `${FOTOS}/02-desempenho-real.png`, fullPage: true })
  await campanhas.getByRole("link", { name: "Prospecção", exact: true }).click()
  // O ponteiro sai de onde clicou: parado ali, ele cairia sobre a miniatura do vídeo quando a grade desenhasse embaixo
  // dele, e a entrada do mouse "gastaria" o vídeo de mentira (que não toca) antes do passo do hover, lá embaixo.
  await a.mouse.move(0, 0)
  await a.waitForURL(semPeriodo(/\/performance\/campaigns\/111-c1$/))
  ok(await visivel(a.getByRole("heading", { name: "Prospecção", level: 1 })), "detalhe da campanha")
  ok(await visivel(a.getByRole("region", { name: "Achados da campanha" }).getByRole("link", { name: "CPA +60% na Prospecção" })), "os achados da campanha")
  ok(await visivel(a.getByRole("table", { name: /Conjuntos de anúncios de Prospecção/ }).getByText("Interesses")), "os conjuntos da campanha")
  await a.screenshot({ path: `${FOTOS}/02.3-campanha-real.png`, fullPage: true })
  // O cabeçalho da base (CabecalhoDaPagina): no celular, as três ações descem para baixo do resumo e quebram a linha.
  ok(await noCelular(a, "02.3-campanha"), "a campanha em 390 px, sem rolagem lateral")
  // ── 4d. Criativos da campanha (PD-152 a PD-156 · requisitos do William): cartões, lista e matriz, avaliação, filtro
  // pelo conjunto, gráficos por criativo e por idade e gênero, a leitura por interesse e intenção, o detalhe e a análise
  // do criativo pela IA do espaço, guardada. A Prospecção otimiza compra: o resultado é "Compras".
  const criativos = a.getByRole("region", { name: "Anúncios e criativos" })
  const cartoesDeCriativo = criativos.getByRole("list", { name: "Criativos em cartões" })
  ok(await visivel(cartoesDeCriativo.getByRole("link", { name: /Vídeo 1/ })), "criativos em cartões, com a prévia e o link ao detalhe")
  ok(await visivel(criativos.getByText(/resultado: compras$/)), "o resultado segue o objetivo da campanha (compra)")
  ok(await visivel(cartoesDeCriativo.getByText(/^(Sem avaliação|Acima da média|Na média|Abaixo da média)$/)), "a avaliação do criativo, em tag")
  ok(await visivel(cartoesDeCriativo.getByText(/^No ar desde \d+ \w+ · R\$\s[\d.,]+ por dia$/)), "desde quando está no ar e o investimento por dia")
  ok(await visivel(cartoesDeCriativo.getByText("Custo por compra")), "os números de destaque de performance")
  ok(await visivel(criativos.getByRole("combobox", { name: "Ordenar os criativos" })) && (await criativos.getByRole("button", { name: "Cartões" }).getAttribute("aria-pressed")) === "true", "a ordem dos criativos e o controle Cartões, Lista e Matriz (PD-173)")
  ok(await miniaturaCarregada(cartoesDeCriativo), "os cartões com a miniatura do criativo, copiada para o Storage (PD-160)")
  ok(await visivel(cartoesDeCriativo.getByLabel("Vídeo", { exact: true })), "o vídeo leva a marca do formato sobre a miniatura")
  // Passar o mouse no vídeo toca o vídeo mudo, pelo endereço que a API pede à Meta (direção visual de 20/10 › 3.5).
  // A miniatura sobe por clip-path quando a grade entra na tela (PD-173): rola a grade para a tela com o mouse fora dela
  // e deixa a subida terminar (600 ms + a cascata) antes de passar o mouse.
  await a.mouse.move(0, 0)
  await cartoesDeCriativo.scrollIntoViewIfNeeded()
  await a.waitForTimeout(1200)
  await a.waitForFunction(() => ![...document.querySelectorAll('[data-slot="miniatura"]')].some((m) => /100%/.test(m.style.clipPath)), null, { timeout: 5000 }).catch(() => {})
  const pedidoDoVideo = a.waitForRequest((r) => /\/meta\/videos\/111-a1\.mp4$/.test(r.url()), { timeout: 15000 }).then(() => true, () => false)
  await cartoesDeCriativo.locator('[data-slot="miniatura"]').first().hover()
  ok(await pedidoDoVideo, "passar o mouse no cartão do vídeo toca o vídeo, mudo")
  ok((await gw("/meta/registro")).videos.includes("111-a1"), "o endereço do vídeo vem da Meta, com o token da conexão")
  await a.mouse.move(0, 0)
  await criativos.getByRole("button", { name: "Lista" }).click()
  const listaDeCriativos = criativos.getByRole("table", { name: "Anúncios e criativos, para comparar" })
  ok(await visivel(listaDeCriativos.getByRole("link", { name: "Vídeo 1" })), "a lista, para comparar")
  ok(await miniaturaCarregada(listaDeCriativos), "a lista com a miniatura na primeira coluna")
  ok(await visivel(listaDeCriativos.getByText("Frequência por dia")) && await visivel(listaDeCriativos.getByText("% do investimento do conjunto")), "a lista com frequência e % do investimento do conjunto")
  await criativos.getByRole("button", { name: "Matriz" }).click()
  ok(await visivel(criativos.getByRole("combobox", { name: "Eixos" })) && (await criativos.getByText(/^Os criativos na matriz: Vídeo 1, (Sem avaliação|Acima da média|Na média|Abaixo da média)\.$/).count()) === 1, "a matriz de dispersão, com os eixos à escolha")
  ok(await ate(async () => (await criativos.locator('[data-slot="ponto-com-miniatura"] image').count()) >= 1), "a matriz com a miniatura de cada criativo no lugar do ponto")
  await a.getByRole("table", { name: /Conjuntos de anúncios de Prospecção/ }).getByRole("button", { name: /Expandir Interesses/ }).click()
  ok(await visivel(criativos.getByText("Só os criativos de Interesses: 1 de 1.")), "abrir o conjunto filtra os criativos embaixo")
  await criativos.getByRole("button", { name: "Mostrar todos" }).click()
  ok(!(await criativos.getByText(/^Só os criativos de/).isVisible()), "mostrar todos tira o filtro")
  await criativos.getByRole("button", { name: "Cartões" }).click()
  const graficos = a.getByRole("region", { name: "Gráficos dos criativos" })
  ok(await visivel(graficos.getByText("Compras por criativo")) && await visivel(graficos.getByText("Investimento por criativo")), "os gráficos de resultado e de investimento por criativo")
  ok(await visivel(graficos.locator('[data-slot="widget"][data-tipo="barras_empilhadas"]').first(), 15000) && (await graficos.locator('[data-slot="widget"][data-tipo="barras_empilhadas"]').count()) === 2, "idade e gênero do investimento e das compras, da sincronização da Meta")
  const leitura = a.getByRole("region", { name: "O que os criativos dizem" })
  ok(await visivel(leitura.getByText("Nenhum criativo abaixo da média nem saturando neste período.")), "quais criativos parar")
  await leitura.getByRole("button", { name: "Sugerir testes com IA" }).click()
  ok(await visivel(leitura.getByText("Vídeo com depoimento de cliente."), 20000), "a IA sugere que tipos novos de criativo testar")
  await a.screenshot({ path: `${FOTOS}/02.3-criativos.png`, fullPage: true })
  await cartoesDeCriativo.getByRole("link", { name: /Vídeo 1/ }).click()
  await a.waitForURL(semPeriodo(/\?criativo=111-a1$/))
  const detalhe = a.getByRole("dialog")
  ok(await visivel(detalhe.getByRole("heading", { name: "Vídeo 1" })), "clicar no criativo abre o detalhe")
  ok(await miniaturaCarregada(detalhe) && await visivel(detalhe.locator('[data-slot="player-do-criativo"]')), "o detalhe com a prévia grande no player (PD-173)")
  ok(await visivel(detalhe.getByText(/^No ar desde/)) && await visivel(detalhe.getByText("Investimento por dia", { exact: true })), "detalhe: vigência e investimento por dia")
  ok(await visivel(detalhe.getByText("Os últimos 7 dias", { exact: true })), "detalhe: a minilinha dos últimos 7 dias")
  await detalhe.getByRole("button", { name: "Analisar com IA" }).click()
  ok(await visivel(detalhe.getByText("Foto de produto com oferta"), 20000) && await visivel(detalhe.getByText(/^O anúncio abre com Prospecção: coleção nova/)), "a análise do criativo pela IA: formato e resumo")
  ok(await visivel(detalhe.getByText("Frente ao cliente ideal")) && await visivel(detalhe.getByText("Dor ou oferta")), "com a dor ou oferta e a comunicação frente ao ICP")
  const daAnalise = (await openrouter()).chamadas.filter((r) => r.ferramentas.includes("analisar_criativo") || r.ferramentas.includes("ler_criativos"))
  ok(daAnalise.length === 2 && daAnalise.every((r) => r.chave === chaveDoEspaco), "a análise e a leitura rodam na IA do espaço")
  ok((await detalhe.getByText(/crédito|US\$/).count()) === 0, "nenhum crédito ou custo à vista (PD-131)")
  await a.reload()
  ok(await visivel(a.getByRole("dialog").getByText("Foto de produto com oferta"), 15000), "a análise fica guardada: volta sem pedir de novo")
  ok((await openrouter()).chamadas.filter((r) => r.ferramentas.includes("analisar_criativo")).length === 1, "sem chamar a IA de novo")
  // As fotos da tela em 1440 e 390 px (auditar-tela), com o detalhe aberto e fechado.
  for (const [largura, altura] of [[1440, 900], [390, 844]]) {
    await a.setViewportSize({ width: largura, height: altura })
    await a.getByRole("dialog").getByText("Foto de produto com oferta").waitFor()
    await a.screenshot({ path: `${FOTOS}/02.3-criativo-detalhe-${largura}.png` })
    ok(await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `detalhe do criativo sem rolagem lateral em ${largura} px`)
  }
  await a.keyboard.press("Escape")
  await a.waitForURL(semPeriodo(/\/performance\/campaigns\/111-c1$/))
  ok(true, "fechar o detalhe volta à campanha")
  for (const [largura, altura] of [[390, 844], [1440, 900]]) {
    await a.setViewportSize({ width: largura, height: altura })
    await criativos.scrollIntoViewIfNeeded()
    // A grade entra em cascata e cada miniatura sobe ao chegar na tela (PD-173): a foto espera o fim (600 ms + 8 × 40 ms).
    await a.waitForTimeout(1000)
    await a.screenshot({ path: `${FOTOS}/02.3-criativos-${largura}.png`, fullPage: true })
    ok(await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `campanha com os criativos sem rolagem lateral em ${largura} px`)
  }
  await a.setViewportSize({ width: 1280, height: 860 })
  await a.goto(`${APP}/performance`)
  ok(await visivel(a.getByRole("region", { name: "Melhores criativos da conta" }), 15000), "Desempenho: o histórico dos melhores criativos da conta")
  const melhores = a.getByRole("region", { name: "Melhores criativos da conta" })
  ok(await visivel(melhores.getByText("Oferta da semana")) && await miniaturaCarregada(melhores), "os melhores criativos da conta com a miniatura")
  // O Remarketing: a oferta com a imagem e o carrossel sem imagem na Meta, no quadro neutro com o formato, nunca um buraco.
  await a.goto(`${APP}/performance/campaigns/111-c2`)
  const doRemarketing = a.getByRole("region", { name: "Anúncios e criativos" })
  ok(await visivel(doRemarketing.getByRole("img", { name: /Carrossel: carrossel, sem prévia/ }), 15000) && await miniaturaCarregada(doRemarketing), "o criativo sem miniatura mostra o quadro neutro com o formato; o outro, a miniatura")
  ok(await fotosEm(a, "02.3-criativos-remarketing", async () => (await doRemarketing.scrollIntoViewIfNeeded(), await a.waitForTimeout(1000))), "a campanha com o quadro neutro em 1440 e 390 px, sem rolagem lateral")
  await fotosDoDesempenho(a)
  if (process.env.E2E_ATE === "desempenho") throw new Error("E2E_ATE=desempenho: o roteiro parou depois do Desempenho")

  await a.goto(`${APP}/goals`)
  ok(await visivel(a.getByText(/Nenhuma meta em \w+/)), "Metas real: sem meta no mês")
  await a.getByRole("button", { name: "Nova meta" }).click()
  const dMeta = a.getByRole("dialog")
  await dMeta.getByRole("combobox", { name: "Métrica" }).click()
  await a.getByRole("option", { name: "CPA" }).click()
  await dMeta.getByLabel("Alvo").fill("10")
  await dMeta.getByRole("button", { name: "Criar meta" }).click()
  ok(await visivel(a.getByText("Meta de CPA criada: R$\u00a010,00.")), "Membro ou Administrador cria a meta (Q81 A)")
  // Cada meta num cartão com o valor, o alvo e a régua (PD-171, no lugar da tabela e do widget de progresso).
  const cartoesDasMetas = a.getByRole("list", { name: /Metas de/ })
  ok(await visivel(cartoesDasMetas.getByText("R$\u00a010,00")), "a meta no cartão, com o alvo")
  // Metas por conversa e visuais; as regras de detecção saem da tela (PD-150).
  ok(await visivel(cartoesDasMetas.getByRole("img", { name: /de R\$\s10,00$/ })), "Metas: o progresso de cada meta, na régua do cartão")
  ok(!(await a.getByText("Regras de detecção", { exact: true }).count()), "as regras de detecção saem da tela (a detecção segue no banco)")
  const pedidoDeMetas = a.getByRole("textbox", { name: "Diga o que quer alcançar este mês" })
  await temMicrofone(a, "Diga o que quer alcançar este mês", "Metas")
  await pedidoDeMetas.fill("sugira as metas pelo meu histórico")
  await pedidoDeMetas.press("Enter")
  const propostas = a.getByRole("region", { name: "Metas propostas" })
  ok(await visivel(propostas.getByText("Um teto folgado sobre o CPM do mês passado."), 20000) && await visivel(propostas.getByRole("button", { name: "Aceitar as 2 metas" })), "Metas por conversa: a IA propõe as metas com o porquê")
  // A faixa do histórico (PD-206): o CPM de R$ 1.000 da primeira proposta não chega à tela; cada proposta diz o atual.
  ok(!(await propostas.getByText("R$\u00a01.000", { exact: true }).count()) && (await propostas.getByText(/^atual /).count()) === 2, "as propostas da IA ficam na faixa do histórico e mostram o atual ao lado do alvo")
  await propostas.getByRole("button", { name: "Aceitar a meta de CPM" }).click()
  ok(await visivel(cartoesDasMetas.getByText("CPM", { exact: true })) && await visivel(propostas.getByText("Aceita", { exact: true })), "aceitar uma meta proposta grava a meta")
  await a.screenshot({ path: `${FOTOS}/07-metas-real.png`, fullPage: true })
  ok(await noCelular(a, "07-metas-real"), "Metas em 390 px, sem rolagem lateral")

  // ── Metas: todas as métricas com meta no mês, o mês seguinte e os erros (PD-205 · PD-206) ─────────────────────────
  // A Fronte em produção tinha meta nas 5 métricas e "Nova meta" ficava cinza. Aqui a Loja Teste (vende: 6 métricas)
  // chega ao mesmo estado: orçamento e conversões pelo "Usar" (a sugestão nunca abaixo do ritmo do mês), ROAS e CTR pelo
  // diálogo, com alvos que não disparam achado. No fim desta parte voltam as metas de antes (CPA e CPM).
  const tamanhoDasMetas = a.viewportSize()
  const mesLongo = (d) => new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(d)
  const [anoBr, mesBr] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).format(new Date()).split("-").map(Number)
  const mesAtual = mesLongo(new Date(Date.UTC(anoBr, mesBr - 1, 1)))
  const mesSeguinte = mesLongo(new Date(Date.UTC(anoBr, mesBr, 1)))
  const maiusculo = (t) => t.charAt(0).toUpperCase() + t.slice(1)
  const secaoSemMeta = a.locator("section", { has: a.locator("#sem-meta") })
  const linhaSemMeta = (nome) => secaoSemMeta.getByRole("listitem").filter({ hasText: nome })
  ok(await visivel(linhaSemMeta("Orçamento").getByText(`pelo ritmo de ${mesAtual}`)), "a sugestão do orçamento não fica abaixo do que já foi gasto: vem do ritmo do mês (PD-206)")
  for (const nome of ["Orçamento", "Conversões"]) {
    await linhaSemMeta(nome).getByRole("button", { name: "Usar" }).click()
    ok(await visivel(a.getByText(new RegExp(`^Meta de ${nome.toLowerCase()} criada: `))), `"Usar" grava a sugestão de ${nome.toLowerCase()}`)
  }
  const dMetas = a.getByRole("dialog")
  const novaMeta = a.getByRole("button", { name: "Nova meta" })
  const novaMetaPeloDialogo = async (opcao, alvo) => {
    await novaMeta.click()
    await dMetas.getByRole("combobox", { name: "Métrica" }).click()
    await a.getByRole("option", { name: opcao }).click()
    await dMetas.getByLabel(/^Alvo/).fill(alvo)
    await dMetas.getByRole("button", { name: "Criar meta" }).click()
    await dMetas.waitFor({ state: "hidden" })
  }
  await novaMetaPeloDialogo("ROAS", "1")
  await novaMetaPeloDialogo(/^CTR/, "0,5")
  ok(await ate(async () => (await cartoesDasMetas.getByRole("listitem").count()) === 6) && !(await secaoSemMeta.count()), "as 6 métricas com meta no mês: a seção Sem meta sai")
  ok(await novaMeta.isEnabled(), "com todas as métricas com meta, Nova meta segue ativo (PD-206)")
  await novaMeta.click()
  ok(await visivel(dMetas.getByText(/Aceitam meta: orçamento, conversões, CPA, ROAS, CTR e CPM\./)), "o diálogo diz quais métricas aceitam meta, no vocabulário da conta")
  await dMetas.getByRole("combobox", { name: "Métrica" }).click()
  ok(await ate(async () => (await a.getByRole("option").count()) === 6) && (await a.getByRole("option", { name: /· meta / }).count()) === 6, "o diálogo lista todas as métricas, com a meta atual ao lado")
  await a.screenshot({ path: `${FOTOS}/07-metas-ocupadas-dialogo-1440.png` })
  await a.getByRole("option", { name: /^ROAS ?· meta 1/ }).click()
  ok(await visivel(dMetas.getByRole("heading", { name: "Editar meta" })) && (await dMetas.getByLabel(/^Alvo/).inputValue()) === "1" && await visivel(dMetas.getByText(new RegExp(`^Substitui a meta de ${mesAtual} [(]1`))) && await visivel(dMetas.getByRole("button", { name: "Salvar" })), "escolher uma métrica com meta vira edição: o alvo atual, Salvar e a linha do que substitui")
  await dMetas.getByLabel(/^Alvo/).fill("1,2")
  await dMetas.getByRole("button", { name: "Salvar" }).click()
  ok(await visivel(a.getByText("Meta de ROAS atualizada: 1,2x.")), "a nota diz atualizada quando substitui")
  // O erro com o texto do código (P1): o servidor recusa por permissão; reabrir o diálogo começa sem o erro velho (P3).
  await a.route("**/api/empresas/*/metas", (r) => (r.request().method() === "POST" ? r.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ erro: "sem_permissao" }) }) : r.fallback()))
  await novaMeta.click()
  await dMetas.getByRole("combobox", { name: "Métrica" }).click()
  await a.getByRole("option", { name: /^CTR/ }).click()
  await dMetas.getByLabel(/^Alvo/).fill("0,6")
  await dMetas.getByRole("button", { name: "Salvar" }).click()
  ok(await visivel(dMetas.getByRole("alert").getByText("Seu perfil nesta empresa não pode salvar a meta. Peça a quem administra a empresa.")), "o erro da API vira texto: sem permissão")
  await dMetas.screenshot({ path: `${FOTOS}/07-metas-erro.png` })
  await a.unroute("**/api/empresas/*/metas")
  await dMetas.getByRole("button", { name: "Cancelar" }).click()
  await dMetas.waitFor({ state: "hidden" })
  await novaMeta.click()
  await dMetas.getByRole("combobox", { name: "Métrica" }).waitFor()
  ok(!(await dMetas.getByRole("alert").count()), "reabrir o diálogo não traz o erro da vez anterior")
  // A meta do mês seguinte (PD-205): o mês no diálogo, a seção Planejadas e o editar dela.
  await dMetas.getByRole("button", { name: maiusculo(mesSeguinte) }).click()
  await dMetas.getByRole("combobox", { name: "Métrica" }).click()
  await a.getByRole("option").first().waitFor()
  ok(!(await a.getByRole("option", { name: /· meta / }).count()), `em ${mesSeguinte}, nenhuma métrica com meta ainda`)
  await a.getByRole("option", { name: /^CPA/ }).click()
  await dMetas.getByLabel(/^Alvo/).fill("9")
  await dMetas.getByRole("button", { name: "Criar meta" }).click()
  ok(await visivel(a.getByText(`Meta de CPA de ${mesSeguinte} criada: R$ 9,00.`)), `criar a meta de ${mesSeguinte}`)
  const planejadas = a.getByRole("list", { name: `Planejadas para ${mesSeguinte}` })
  ok(await visivel(planejadas.getByText("R$ 9,00")), `a meta de ${mesSeguinte} aparece em Planejadas para ${mesSeguinte}`)
  ok(await visivel(cartoesDasMetas.getByText("R$ 10,00")), "e a régua do mês segue com a meta de CPA do mês corrente")
  ok(await fotosEm(a, "07-metas-planejadas"), "Metas com tudo ocupado e as planejadas em 1440 e 390 px, sem rolagem lateral")
  await planejadas.getByRole("button", { name: `Editar a meta de CPA de ${mesSeguinte}` }).click()
  ok(await visivel(dMetas.getByText(`Substitui a meta de ${mesSeguinte} (R$ 9,00).`)) && await visivel(dMetas.getByRole("button", { name: maiusculo(mesSeguinte), pressed: true })), `editar a planejada abre em ${mesSeguinte}, com o alvo dela`)
  await dMetas.getByRole("button", { name: "Cancelar" }).click()
  await planejadas.getByRole("button", { name: `Excluir a meta de CPA de ${mesSeguinte}` }).click()
  ok(await ate(async () => !(await planejadas.count())), `excluir a planejada tira a seção de ${mesSeguinte}`)
  // A chegada pela URL (Início, paleta): com meta, o diálogo abre na edição com o alvo atual.
  await a.goto(`${APP}/goals?nova=1&metrica=Conversões`)
  ok(await visivel(dMetas.getByRole("heading", { name: "Editar meta" })) && await ate(async () => (await dMetas.getByLabel(/^Alvo/).inputValue()) !== ""), "/goals?nova=1&metrica=Conversões abre a edição da meta de conversões, com o alvo atual")
  await a.setViewportSize({ width: 390, height: 844 })
  await a.waitForTimeout(400)
  await a.screenshot({ path: `${FOTOS}/07-metas-dialogo-390.png` })
  if (tamanhoDasMetas) await a.setViewportSize(tamanhoDasMetas)
  await dMetas.getByRole("button", { name: "Cancelar" }).click()
  // De volta às metas de antes (CPA e CPM): as outras saem, e o resto do roteiro segue igual.
  for (const nome of ["Orçamento", "Conversões", "ROAS", "CTR"]) {
    await cartoesDasMetas.getByRole("button", { name: `Ações da meta de ${nome}` }).click()
    await a.getByRole("menuitem", { name: "Excluir" }).click()
    await a.getByText(`Meta de ${nome === "ROAS" || nome === "CTR" ? nome : nome.toLowerCase()} excluída.`).waitFor()
  }
  // No celular, a nota entra abaixo do botão e não cobre o título da conversa.
  await a.setViewportSize({ width: 390, height: 844 })
  await a.evaluate(() => window.scrollTo(0, 0))
  await a.waitForTimeout(300)
  const notaNoCelular = await a.locator('[data-slot="status-note"]').boundingBox()
  const tituloDaConversa = await a.getByRole("heading", { name: "Definir conversando" }).boundingBox()
  ok(notaNoCelular && tituloDaConversa && notaNoCelular.y + notaNoCelular.height <= tituloDaConversa.y + 1, `no celular, a nota não cobre o título da seção (${JSON.stringify([notaNoCelular?.y, notaNoCelular?.height, tituloDaConversa?.y])})`)
  await a.screenshot({ path: `${FOTOS}/07-metas-nota-390.png` })
  if (tamanhoDasMetas) await a.setViewportSize(tamanhoDasMetas)
  ok(await ate(async () => (await cartoesDasMetas.getByRole("listitem").count()) === 2), "as metas voltam a ser CPA e CPM")
  if (process.env.E2E_ATE === "metas") throw new Error("E2E_ATE=metas: o roteiro parou depois das Metas")
  // Contexto da empresa › Conversar com a IA (PD-129): a resposta sai pela caixa única, com o microfone.
  await a.goto(`${APP}/settings?secao=context`)
  await a.getByRole("button", { name: "Conversar com a IA" }).waitFor()
  ok(await fotosEm(a, "12-contexto"), "Contexto da empresa em 1440 e 390 px, sem rolagem lateral")
  await a.getByRole("button", { name: "Conversar com a IA" }).click()
  await temMicrofone(a, "Sua resposta", "Contexto da empresa")
  await a.getByRole("region", { name: "Conversa sobre a empresa" }).screenshot({ path: `${FOTOS}/12-contexto-conversa.png` })
  await a.getByRole("button", { name: "Fechar a conversa" }).first().click()
  // Comece por aqui lê o estado de verdade de cada passo: Meta Ads, IA e metas feitas; o convite aguarda o aceite.
  await a.goto(`${APP}/onboarding?passos=1`)
  ok(await visivel(a.getByText("3 de 5 feitos.")), "Comece por aqui depois de conectar: 3 de 5 feitos")
  ok(await visivel(a.getByText("Conectar a Meta Ads, Feito")) && await visivel(a.getByText("Ligar a IA, Feito")) && await visivel(a.getByText("Definir as metas do mês, Feito")), "Meta Ads, IA e metas marcadas como feitas, sem nada à mão")
  ok(await visivel(a.getByText("Convite enviado para helena@teste.com. Aguardando o aceite.")), "o convite pendente fica Em andamento")
  ok(await fotosEm(a, "11-comece-3-de-5"), "Comece por aqui com 3 de 5 em 1440 e 390 px, sem rolagem lateral")

  await a.goto(`${APP}/intelligence`)
  ok(await visivel(a.getByRole("link", { name: /^CPA \+\d+% acima da meta$/ })), "a meta nova vira achado G2 na hora")
  await a.getByRole("button", { name: "Ações: ROAS −38% na Prospecção" }).click()
  await a.getByRole("menuitem", { name: "Adiar 7 dias" }).click()
  ok(await visivel(a.getByText(/Adiado até \d+ \w+\./)), "adiar 7 dias")
  ok(!(await a.getByRole("link", { name: "ROAS −38% na Prospecção" }).isVisible()), "adiado sai dos abertos")
  await a.screenshot({ path: `${FOTOS}/04-achados-real.png`, fullPage: true })
  await a.getByRole("link", { name: "CPA +60% na Prospecção" }).click()
  await a.getByRole("heading", { name: "CPA +60% na Prospecção", level: 1 }).waitFor()
  ok(await visivel(a.getByText("dado: CPA R$\u00a0", { exact: false })), "detalhe: o dado do achado")
  ok(await visivel(a.getByRole("region", { name: "Leitura da IA" }).getByText(/O conjunto Interesses pode estar pagando mais caro/)), "detalhe: a leitura da IA, com o conjunto que puxa")
  await a.getByRole("button", { name: "Registrar decisão" }).click()
  await a.getByRole("dialog").getByLabel("O que foi decidido").fill("Reduzir o orçamento da Prospecção")
  await a.getByRole("dialog").getByRole("button", { name: "Registrar" }).click()
  ok(await visivel(a.getByText("Decisão registrada. O achado fica em acompanhamento.")), "registrar decisão")
  await a.screenshot({ path: `${FOTOS}/04.1-achado-real.png`, fullPage: true })
  await a.goto(`${APP}/`)
  ok(await visivel(a.getByRole("region", { name: "Em acompanhamento" }).getByRole("link", { name: "CPA +60% na Prospecção" })), "Início: o decidido vai para Em acompanhamento")

  // ── 4d. Perguntar à IA com o dado de verdade, créditos no servidor (fase 4 · PD-084 · PD-088 · PD-089) ─────────
  // O espaço escolhe o modelo (PD-088): vale para a próxima pergunta, em todas as empresas do espaço. O que já foi
  // perguntado antes (o print sem a Meta Ads) fica de fora das contas desta parte.
  const chamadasAntes = (await openrouter()).chamadas.length
  const perguntasAntes = (await gw("/teste/uso")).perguntar ?? { n: 0, creditos: 0 }
  await a.goto(`${APP}/integrations?categoria=ia`)
  await linhaModelo(a).getByRole("combobox", { name: "Modelo da IA" }).click()
  await a.getByRole("option", { name: /^Claude Opus 5\.5/ }).click()
  ok(await visivel(a.getByText("A IA do espaço passa a responder com Claude Opus 5.5.")), "trocar o modelo do espaço para Claude Opus 5.5")
  await a.reload()
  ok(await visivel(linhaModelo(a).getByRole("combobox", { name: "Modelo da IA" }).getByText("Claude Opus 5.5", { exact: true })), "o modelo escolhido fica salvo")
  await a.screenshot({ path: `${FOTOS}/14-ia-modelo.png` })
  ok(await fotosEm(a, "14-ia"), "Integrações › Inteligência artificial em 1440 e 390 px, sem rolagem lateral")
  await a.goto(`${APP}/conectar-ia`)
  await a.getByRole("heading", { name: "Conecte a The Growth à sua IA", level: 1 }).waitFor()
  ok(await fotosEm(a, "21-conectar-ia"), "Conecte a sua IA em 1440 e 390 px, sem rolagem lateral")
  await a.goto(`${APP}/performance`)
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  const painel = a.getByRole("complementary", { name: "Perguntar à IA" })
  ok(await visivel(painel.getByText("Claude Opus 5.5 responde", { exact: true })), "o rodapé diz o modelo que responde, sem custo (PD-131)")
  const campo = painel.getByRole("textbox", { name: "Pergunte sobre os dados desta tela" })
  await campo.fill("por que o CPA subiu?")
  await campo.press("Enter")
  ok(await visivel(painel.getByText(/CPA R\$ [\d.,]+ em .+ vs .+/)), "Perguntar à IA: a resposta com o CPA lido da Meta Ads")
  ok(await visivel(painel.getByText("Consultou Meta Ads e achados")), "e o que a IA consultou")
  ok(await ate(async () => (await gw("/teste/uso")).perguntar?.n === perguntasAntes.n + 1) && (await gw("/teste/uso")).perguntar?.creditos === perguntasAntes.creditos, "a resposta com dado é medida e não cobra (PD-131)")
  await campo.fill("quais as vendas da loja?")
  await campo.press("Enter")
  ok(await visivel(painel.getByText("A loja não está conectada", { exact: false })), "fora das fontes: diz o que falta")
  ok(await ate(async () => (await gw("/teste/uso")).perguntar?.n === perguntasAntes.n + 2), "a resposta sem dado entra na medição")
  const uso = await gw("/teste/uso")
  ok(uso.perguntar.creditos === perguntasAntes.creditos && uso.leitura?.n >= 3 && uso.insights?.n === 1 && uso.perguntar.custo > 0, `e não gasta crédito; leitura e Insights medidos, sem crédito, com o custo do OpenRouter (${JSON.stringify(uso)})`)
  const reg = (await openrouter()).chamadas.slice(chamadasAntes).filter((r) => r.ferramentas.includes("responder"))
  ok(reg.length > 0 && reg.every((r) => r.modelo === "anthropic/claude-opus-5.5" && r.chave === chaveDoEspaco && r.stream && r.usoIncluido && r.temperatura === null && [null, "auto"].includes(r.escolha) && r.cache), `o modelo do espaço, com a chave do espaço, em stream, com cache e sem ferramenta forçada (${JSON.stringify(reg.map((r) => [r.modelo, r.escolha, r.cache]))})`)
  ok(reg.some((r) => r.raciocinios.some((x) => x?.startsWith("assinatura-"))), "na mesma resposta, o raciocínio volta assinado")
  const novaPergunta = reg.at(-1)
  ok(novaPergunta.raciocinios.length === 0 && novaPergunta.papeis.join(" ") === "system user assistant user", `a pergunta nova leva o histórico em texto, sem raciocínio de outra resposta (${novaPergunta.papeis.join(" ")})`)
  await a.screenshot({ path: `${FOTOS}/05-perguntar-real.png` })

  // Uma pergunta com o print das campanhas (PD-089): a imagem vai ao modelo e fica no histórico.
  await painel.locator('input[type="file"]').setInputFiles(`${FOTOS}/campanhas.png`)
  ok(await visivel(painel.getByRole("button", { name: "Tirar campanhas.png" })), "a imagem escolhida aparece em miniatura")
  await campo.fill("o que este print mostra?")
  await campo.press("Enter")
  ok(await visivel(painel.getByText(/No print: investimento de R\$ 1\.234 e 56 compras \(1 imagem lida\)\. Na Meta Ads, CPA R\$/), 20000), "a resposta lê o print e compara com a Meta Ads")
  const comImagem = (await openrouter()).chamadas.slice(chamadasAntes).filter((r) => r.ferramentas.includes("responder") && r.imagens > 0)
  ok(comImagem.length > 0 && comImagem.every((r) => r.imagens === 1 && r.imagensComDado === 1), `o modelo recebe a imagem (image_url com o dado) (${JSON.stringify(comImagem.map((r) => [r.imagens, r.imagensComDado]))})`)
  ok(await visivel(painel.getByRole("link", { name: "Abrir campanhas.png" })), "a imagem fica na pergunta, no histórico")
  ok(await ate(async () => (await gw("/teste/uso")).perguntar?.n === perguntasAntes.n + 3) && (await gw("/teste/uso")).perguntar?.creditos === perguntasAntes.creditos, "a resposta com o print é medida, sem crédito")
  await a.screenshot({ path: `${FOTOS}/05-perguntar-imagem.png` })
  await a.reload()
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  await painel.getByRole("button", { name: "Expandir conversa" }).click()
  await a.getByRole("dialog").getByRole("button", { name: /Por que o CPA subiu\?/ }).click()
  ok(await visivel(a.getByRole("dialog").getByText(/CPA R\$ [\d.,]+ em .+ vs .+/).first()), "a conversa fica no banco e volta depois (Q88 A)")
  ok(await visivel(a.getByRole("dialog").getByRole("link", { name: "Abrir campanhas.png" })), "e a imagem volta com ela")
  await a.screenshot({ path: `${FOTOS}/05-perguntar-real-expandido.png` })
  // Expandir, recolher e fechar não perdem o que ainda não foi enviado: o rascunho e a imagem escolhida.
  const expandido = a.getByRole("dialog")
  await expandido.getByRole("textbox", { name: "Pergunte sobre os dados desta tela" }).fill("rascunho que fica")
  await expandido.locator('input[type="file"]').setInputFiles(`${FOTOS}/campanhas.png`)
  await expandido.getByRole("button", { name: "Tirar campanhas.png" }).waitFor()
  await expandido.getByRole("button", { name: "Recolher conversa" }).click()
  ok((await campo.inputValue()) === "rascunho que fica" && (await visivel(painel.getByRole("button", { name: "Tirar campanhas.png" }))), "recolher a conversa guarda o rascunho e a imagem escolhida")
  await painel.getByRole("button", { name: "Fechar" }).click()
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  ok((await campo.inputValue()) === "rascunho que fica" && (await visivel(painel.getByRole("button", { name: "Tirar campanhas.png" }))), "fechar e abrir o painel também")
  await painel.getByRole("button", { name: "Tirar campanhas.png" }).click()
  await campo.fill("")
  await painel.getByRole("button", { name: "Fechar" }).click()
  // Os criativos no Perguntar à IA (PD-160): a resposta traz os cartões com a miniatura; o microfone no painel e no
  // expandido, e o expandido na coluna de leitura (PD-161).
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  await temMicrofone(painel, "Pergunte sobre os dados desta tela", "Perguntar à IA (painel)")
  await campo.fill("quais criativos foram melhor?")
  await campo.press("Enter")
  ok(await visivel(painel.locator('[data-tipo="grade_criativos"]'), 20000) && await miniaturaCarregada(painel.locator('[data-tipo="grade_criativos"]')), "Perguntar à IA: a resposta sobre os criativos com a miniatura de cada um")
  await painel.getByRole("button", { name: "Expandir conversa" }).click()
  const expandidoComCriativos = a.getByRole("dialog")
  await temMicrofone(expandidoComCriativos, "Pergunte sobre os dados desta tela", "Perguntar à IA (expandido)")
  const larguraDoExpandido = await caixaDe(expandidoComCriativos, "Pergunte sobre os dados desta tela").evaluate((e) => e.getBoundingClientRect().width)
  ok(larguraDoExpandido <= 721, `o expandido com a caixa na coluna de leitura (${Math.round(larguraDoExpandido)} px)`)
  ok(await fotosEm(a, "05-perguntar-criativos"), "o expandido com os criativos em 1440 e 390 px, sem rolagem lateral")
  await expandidoComCriativos.getByRole("button", { name: "Fechar" }).click()

  // Créditos saíram do produto (PD-131): o endereço antigo de Créditos de IA abre o Espaço de trabalho, sem comprar.
  await a.goto(`${APP}/settings?secao=creditos`)
  ok(await visivel(a.getByRole("tab", { name: "Espaço de trabalho", selected: true })) && !(await a.getByRole("button", { name: "Comprar créditos" }).count()), "sem Créditos de IA nem Comprar créditos (PD-131)")
  ok(await visivel(a.getByRole("button", { name: "Trocar conta da Meta" })) && await visivel(a.getByText("Sistemas integrados")), "Sistemas integrados lista a Meta Ads e oferece Trocar conta da Meta (PD-128)")
  await a.screenshot({ path: `${FOTOS}/12-espaco-sistemas.png`, fullPage: true })

  // ── 4e. Agentes (06 · 06.1 · PD-090 · PD-140 a PD-144): o pedido no centro, os cartões e a conversa ─────────────
  // A primeira tela é conversa: o pedido vai à API, que escolhe o agente que roda na empresa (ou o copiloto), e a conversa
  // abre com o pedido já enviado. Os cartões têm arte, a entrega e um exemplo, sem preço; o que não roda diz o que falta.
  // O agente lê a Meta Ads, mostra os criativos em cartões (widget) e o botão de gerar. A conversa fica no banco.
  const usoDoAgente = async () => (await gw("/teste/uso"))["marketing-os"] ?? { n: 0, creditos: 0 }
  const chamadasDoAgente = (await openrouter()).chamadas.length
  await a.goto(`${APP}/agents`)
  const barra = a.getByRole("complementary", { name: "Conversas com os agentes" })
  await a.getByRole("heading", { name: "O que vamos resolver hoje?" }).waitFor()
  ok(await visivel(barra.getByRole("link", { name: /^Plano a partir do print das campanhas/ })), "Agentes: a conversa do print, de antes da Meta Ads, segue na barra")
  const listaDeAgentes = a.getByRole("list", { name: /^\d+ agentes?$/ })
  const quantosAgentes = async () => Number((await listaDeAgentes.getAttribute("aria-label"))?.match(/^\d+/)?.[0])
  await listaDeAgentes.waitFor()
  const todosOsAgentes = await quantosAgentes()
  const textoDosCartoes = (await listaDeAgentes.textContent()) ?? ""
  ok(todosOsAgentes === 21 && (textoDosCartoes.match(/Entrega:/g) ?? []).length === 21 && !/crédito/.test(textoDosCartoes), `os 21 cartões dizem a entrega, sem preço (PD-140 · PD-131 · ${todosOsAgentes})`)
  ok((await listaDeAgentes.locator("svg[aria-hidden]").count()) >= 21, "cada cartão tem a arte do agente (PD-140)")
  const cartaoDoFunil = listaDeAgentes.getByRole("listitem").filter({ hasText: "Analista de funil" })
  ok(await visivel(cartaoDoFunil.getByText("Falta conectar o GA4.", { exact: false })) && await visivel(cartaoDoFunil.getByText(/o planejador de Growth faz o trabalho parecido/)), "o agente que não roda diz o que falta e quem faz o trabalho parecido (PD-142)")
  ok(await visivel(a.getByRole("link", { name: /^(Ver|Montar) o dossiê$/ }).first()) && await visivel(a.getByRole("link", { name: /^Contexto da .+: o dossiê que os agentes leem$/ })), "o dossiê da empresa fica a um clique (PD-144)")
  ok(await fotosEm(a, "06-agentes"), "Agentes em 1440 e 390 px, sem rolagem lateral")
  await listaDeAgentes.screenshot({ path: `${FOTOS}/06-agentes-cartoes.png` })
  // No celular (390 px): o pedido e os cartões numa coluna, sem rolagem lateral.
  const larguraDosAgentes = a.viewportSize()
  await a.setViewportSize({ width: 390, height: 844 })
  await a.getByRole("heading", { name: "O que vamos resolver hoje?" }).scrollIntoViewIfNeeded()
  ok(await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Agentes no celular: sem rolagem lateral")
  await a.screenshot({ path: `${FOTOS}/06-agentes-celular.png` })
  if (larguraDosAgentes) await a.setViewportSize(larguraDosAgentes)
  await a.getByRole("searchbox", { name: "Buscar agente" }).fill("midia paga")
  const cartaoDoAgente = listaDeAgentes.getByRole("listitem").filter({ hasText: "Analista de mídia paga" })
  ok(await ate(async () => (await quantosAgentes()) < todosOsAgentes, 5000) && await visivel(cartaoDoAgente.getByText(/^Entrega:/)), `a busca sem acento filtra o catálogo e acha o agente, com a entrega no cartão (${todosOsAgentes} → ${await quantosAgentes()})`)
  await a.getByRole("searchbox", { name: "Buscar agente" }).fill("")
  const pedidoAosAgentes = a.getByRole("textbox", { name: "Pedido para os agentes" })
  // O exemplo do cartão leva o pedido à caixa, com o agente como destino (PD-167); tirar o destino devolve a escolha à IA.
  await cartaoDoAgente.getByRole("button", { name: /^Levar ao pedido, para o analista de mídia paga: / }).click()
  const destinoDoPedido = a.locator('[data-slot="destino-do-pedido"]')
  ok((await pedidoAosAgentes.inputValue()).length > 0 && await visivel(destinoDoPedido.getByText("Analista de mídia paga", { exact: true })), "o exemplo do cartão vai para a caixa, com o agente como destino (PD-167)")
  await destinoDoPedido.getByRole("button", { name: /^Tirar o destino Analista de mídia paga/ }).click()
  ok(!(await destinoDoPedido.count()), "tirar o destino: a The Growth volta a escolher o agente")
  await temMicrofone(a, "Pedido para os agentes", "Agentes (primeira tela)")
  await pedidoAosAgentes.fill("analise as minhas campanhas e diga onde pôr a verba")
  // O momento da tela (PD-167), em 1440 × 900: as barras sobem e o nome do agente escolhido entra antes de a conversa abrir.
  const larguraDoPedido = a.viewportSize()
  await a.setViewportSize({ width: 1440, height: 900 })
  await pedidoAosAgentes.press("Enter")
  const chamando = a.locator('[role="status"]').filter({ hasText: /^Chamando o / })
  if (await visivel(chamando, 5000)) await a.screenshot({ path: `${FOTOS}/06-agentes-encaminhando-1440.png` })
  await a.waitForURL(semPeriodo(/\/agents\/media-plan\?conversa=[\w-]+$/), { timeout: 20000 })
  ok((await openrouter()).chamadas.slice(chamadasDoAgente).some((r) => r.ferramentas.includes("encaminhar_pedido")), "o pedido do centro vai à IA, que escolhe o agente (PD-141)")
  ok(await visivel(a.getByText("A The Growth chamou o analista de mídia paga para este pedido.")), "a conversa abre no agente certo, com o pedido já enviado")
  const campoDoAgente = a.getByRole("textbox", { name: "Mensagem para Analista de mídia paga" })
  ok(await visivel(a.getByText(/^Li as campanhas dos últimos 30 dias: (Prospecção e Remarketing|Remarketing e Prospecção)\./), 20000), "o agente lê as campanhas da Meta Ads e diz o que vai entregar")
  ok(await visivel(a.getByText("Os criativos do período", { exact: true })), "a resposta traz os criativos em cartões com miniatura, pela biblioteca de widgets (PD-141)")
  ok(await miniaturaCarregada(a.locator('[data-tipo="grade_criativos"]').last()), "os cartões do agente com a miniatura do criativo (PD-160)")
  await temMicrofone(a, "Mensagem para Analista de mídia paga", "Agentes (conversa)")
  ok(await visivel(a.getByRole("button", { name: "Consultou campanhas, conjuntos e anúncios" })), "e o que consultou")
  const autorDaResposta = a.locator('[data-slot="autor-da-resposta"]').filter({ hasText: /^Analista de mídia paga/ }).last()
  ok(await visivel(autorDaResposta) && await visivel(autorDaResposta.getByText(/^pronto em \d+s$/), 10000), "quem responde aparece uma vez por resposta, com o tempo da resposta (PD-168)")
  // O símbolo de quem responde termina com as três barras em pé (a chegada única, sem ficar preso no começo).
  await a.waitForTimeout(800)
  const barrasDoAutor = await autorDaResposta.locator('[data-slot="barras-da-marca"] rect').evaluateAll((rs) => rs.map((r) => Math.round(r.getBoundingClientRect().height)))
  ok(barrasDoAutor.length === 3 && barrasDoAutor.every((h) => h >= 3) && barrasDoAutor[2] >= 12, `o símbolo de quem responde fica com as três barras em pé (${barrasDoAutor.join(", ")} px)`)
  // A conversa com resposta, ferramenta e widget, em 1440 × 900 e no celular.
  await a.screenshot({ path: `${FOTOS}/06.1-agente-pedido-1440.png` })
  await a.setViewportSize({ width: 390, height: 844 })
  await a.waitForTimeout(400)
  await a.screenshot({ path: `${FOTOS}/06.1-agente-pedido-390.png` })
  await a.setViewportSize({ width: 1440, height: 900 })
  const gerarPlano = a.getByRole("button", { name: "Gerar plano", exact: true })
  ok(await visivel(gerarPlano), "o botão de gerar aparece só quando o agente tem o que precisa (PD-061), sem preço (PD-131)")
  ok(await ate(async () => (await usoDoAgente()).n >= 1) && (await usoDoAgente()).creditos === 0, "pedir e conversar não gastam crédito (medido, sem crédito)")
  ok(await ate(async () => barra.getByRole("link", { name: /^Análise das campanhas da Meta/ }).isVisible(), 15000), "a conversa entra na barra com o título que a IA deu")
  await a.screenshot({ path: `${FOTOS}/06.1-agente-pedido.png` })
  await gerarPlano.click()
  const entregaDoAgente = a.getByRole("heading", { name: "Plano de mídia dos próximos 30 dias", level: 2 })
  ok(await visivel(entregaDoAgente, 30000), "Gerar: a entrega chega na conversa, com o OpenRouter de mentira")
  ok(await visivel(a.getByText("Pronto: Plano de mídia dos próximos 30 dias.")), "com a frase de pronto")
  const tabelaDaEntrega = a.getByRole("table").filter({ hasText: "Campanha" }).last()
  ok(await visivel(tabelaDaEntrega.getByRole("cell", { name: "Prospecção" })) && await visivel(tabelaDaEntrega.getByRole("cell", { name: "Remarketing" })), "a entrega traz as campanhas que o agente leu da Meta Ads")
  ok(await ate(async () => (await usoDoAgente()).n >= 2) && (await usoDoAgente()).creditos === 0, `a entrega é medida e não cobra (PD-131 · ${JSON.stringify(await usoDoAgente())})`)
  const doAgente = (await openrouter()).chamadas.slice(chamadasDoAgente)
  const naEntrega = doAgente.filter((r) => r.ferramentas.includes("entregar"))
  ok(naEntrega.length >= 2 && naEntrega.every((r) => r.modelo === "anthropic/claude-opus-5.5" && r.chave === chaveDoEspaco && r.stream && r.cache) && !doAgente.some((r) => r.ferramentas.includes("entregar") && r.ferramentas.includes("pronto_para_entregar")), `a entrega roda com o modelo e a chave do espaço, só com a ferramenta de entregar (${JSON.stringify(naEntrega.map((r) => r.ferramentas.join(",")))})`)
  const proposta = a.getByRole("group", { name: /^Mover R\$\s20 por dia de Prospecção para Remarketing$/ })
  ok(await visivel(proposta), "a proposta de verba vem com a entrega: da campanha de CPA mais alto para a de mais baixo")
  ok(await visivel(proposta.getByText("Estimativa: de 2 a 4 resultados a mais por semana.", { exact: true })), "a estimativa marcada uma vez só (o modelo escreve \"Estimativa:\" e a tela também)")
  await proposta.getByRole("button", { name: "Registrar decisão" }).click()
  ok(await visivel(proposta.getByText(/Decisão registrada|Proposta anotada/)), "registrar a decisão da proposta (nada muda na Meta Ads)")
  await a.screenshot({ path: `${FOTOS}/06.1-agente-entrega.png`, fullPage: true })
  if (larguraDoPedido) await a.setViewportSize(larguraDoPedido)
  const conversaDoAgente = new URL(a.url()).searchParams.get("conversa")
  await a.reload()
  ok(await visivel(entregaDoAgente, 15000) && new URL(a.url()).searchParams.get("conversa") === conversaDoAgente, "a conversa fica gravada no banco e volta ao recarregar a página")
  ok(await visivel(a.getByText("analise as minhas campanhas e diga onde pôr a verba", { exact: true })) && await visivel(proposta.getByText(/Decisão registrada|Proposta anotada/)), "com o pedido, a entrega e a resposta à proposta")
  ok(!(await a.getByText(/crédito/).count()), "a conversa não mostra custo nem saldo (PD-131)")
  // Depois da entrega, um print das campanhas: o agente lê a imagem e compara com a Meta Ads (1 crédito, resposta com dado).
  await a.locator('main input[type="file"]').setInputFiles(`${FOTOS}/campanhas.png`)
  await a.getByRole("button", { name: "Tirar campanhas.png" }).waitFor()
  await campoDoAgente.fill("e o que este print das campanhas mostra?")
  await campoDoAgente.press("Enter")
  ok(await visivel(a.getByText(/No print: investimento de R\$ 1\.234 e 56 compras \(1 imagem lida\)\. Na Meta Ads, CPA R\$ [\d.,]+ em .+/), 20000), "anexar o print: o agente lê a imagem e compara com a Meta Ads")
  ok(await visivel(a.getByRole("img", { name: /campanhas\.png/ }).first()), "a imagem fica na mensagem da conversa")
  const comPrint = (await openrouter()).chamadas.slice(chamadasDoAgente).filter((r) => r.ferramentas.includes("responder") && r.ferramentas.includes("pronto_para_entregar"))
  ok(comPrint.length > 0 && comPrint.every((r) => r.imagens === 1 && r.imagensComDado === 1), `o agente recebe a imagem (${JSON.stringify(comPrint.map((r) => [r.imagens, r.imagensComDado]))})`)
  ok((await usoDoAgente()).creditos === 0, "a resposta com dado depois da entrega também não cobra (PD-131)")
  await a.screenshot({ path: `${FOTOS}/06.1-agente-print.png`, fullPage: true })
  // A barra: renomear (no lugar), fixar e excluir, gravados no banco.
  await barra.getByRole("button", { name: /^Ações da conversa Análise das campanhas da Meta/ }).click()
  await a.getByRole("menuitem", { name: "Renomear" }).click()
  const novoNome = barra.getByRole("textbox", { name: "Novo nome da conversa" })
  await novoNome.fill("Plano de mídia de teste")
  await novoNome.press("Enter")
  ok(await visivel(barra.getByRole("link", { name: /^Plano de mídia de teste/ })), "renomear a conversa na barra")
  await barra.getByRole("button", { name: "Ações da conversa Plano de mídia de teste" }).click()
  await a.getByRole("menuitem", { name: "Fixar" }).click()
  ok(await visivel(barra.getByRole("heading", { name: "Fixadas" })), "fixar: a conversa vai para Fixadas")
  await a.reload()
  ok(await visivel(barra.getByRole("region", { name: "Fixadas" }).getByRole("link", { name: /^Plano de mídia de teste/ })), "o nome e a fixação ficam gravados")
  await barra.getByRole("link", { name: "Nova conversa" }).click()
  await a.waitForURL(semPeriodo(/\/agents$/))
  ok(await visivel(a.getByRole("heading", { name: "O que vamos resolver hoje?" })) && await visivel(barra.getByRole("link", { name: /^Plano de mídia de teste/ })), "Nova conversa pela barra volta à primeira tela, e a conversa segue na barra")
  // Pergunta de número vai ao copiloto: o Perguntar à IA abre com a pergunta (PD-141).
  await a.getByRole("textbox", { name: "Pedido para os agentes" }).fill("quanto gastei nos últimos 30 dias?")
  await a.getByRole("textbox", { name: "Pedido para os agentes" }).press("Enter")
  const painelDoCopiloto = a.getByRole("complementary", { name: "Perguntar à IA" })
  ok(await visivel(painelDoCopiloto.getByText("quanto gastei nos últimos 30 dias?", { exact: true }), 20000) && new URL(a.url()).pathname === "/agents", "pergunta de número vai ao Perguntar à IA, que abre ao lado com a pergunta")
  await painelDoCopiloto.getByRole("button", { name: "Fechar" }).click()
  // "Aplicar com agente" nunca leva a agente que não roda (PD-142): o funil sem GA4 vai ao Planejador de Growth, e o
  // rastreamento, sem alternativa, diz o que falta.
  await a.goto(`${APP}/processes`)
  await a.getByRole("heading", { name: "Conhecimento", level: 1 }).waitFor()
  ok(await fotosEm(a, "10-conhecimento"), "Conhecimento em 1440 e 390 px, sem rolagem lateral (PD-181)")
  ok(await visivel(a.getByRole("link", { name: "Aplicar Revisão do funil com o Planejador de Growth" })), "Conhecimento: a revisão do funil, sem GA4, aplica com o Planejador de Growth")
  ok(await visivel(a.getByRole("link", { name: /^Aplicar Convenção de UTM: o Especialista em rastreamento precisa do GA4/ })), "e a convenção de UTM diz que precisa do GA4")
  await a.getByRole("link", { name: "Aplicar Revisão do funil com o Planejador de Growth" }).click()
  await a.waitForURL(semPeriodo(/\/agents\/growth-plan\?material=revisao-funil$/))
  ok(await visivel(a.getByText("Material: Revisão do funil")), "o agente abre com o documento no contexto, pelo nome")
  await a.goto(`${APP}/agents`)
  await a.getByRole("heading", { name: "O que vamos resolver hoje?" }).waitFor()
  await barra.getByRole("button", { name: "Ações da conversa Plano de mídia de teste" }).click()
  await a.getByRole("menuitem", { name: "Excluir" }).click()
  ok(await visivel(a.getByRole("dialog").getByText("“Plano de mídia de teste” e as imagens anexadas nela serão apagadas. Não dá para desfazer.")), "excluir pede confirmação")
  await a.getByRole("dialog").getByRole("button", { name: "Excluir" }).click()
  ok(await ate(async () => !(await barra.getByRole("link", { name: /^Plano de mídia de teste/ }).count())) && await visivel(barra.getByRole("link", { name: /^Plano a partir do print das campanhas/ })), "excluir tira só aquela conversa da barra")
  await a.reload()
  ok(await visivel(barra.getByRole("link", { name: /^Plano a partir do print das campanhas/ })) && !(await barra.getByRole("link", { name: /^Plano de mídia de teste/ }).count()), "e do banco")

  if (process.env.E2E_ATE === "agentes") throw new Error("E2E_ATE=agentes: o roteiro parou depois dos Agentes")

  // ── 4f. Dashboards (16 · 16.1 · 16.2 · 16.3 · PD-091 · PD-096) ─────────────────────────────────────────────────
  await a.goto(`${APP}/dashboards`)
  const modelos = a.getByRole("list", { name: "Modelos prontos" })
  const cartaoMarketing = modelos.getByRole("listitem").filter({ hasText: "Para quem acompanha a verba da mídia" })
  ok(await visivel(cartaoMarketing) && /R\$/.test((await cartaoMarketing.textContent()) ?? ""), "Dashboards: o modelo Marketing com os números da Meta Ads")
  ok(await visivel(modelos.getByText(/^Precisa de Google Ads/).first()), "o modelo que depende de outra fonte diz o conector que falta, sem número (PD-095)")
  ok((await modelos.getByRole("listitem").count()) >= 25, `muitos modelos prontos (${await modelos.getByRole("listitem").count()})`)
  ok(await visivel(a.getByRole("region", { name: "Seus dashboards" }).getByText("Diga o que quer saber na conversa acima", { exact: false })), "Seus dashboards vazio: criar pela conversa")
  // A conversa na lista: enquanto escreve, os prontos que respondem (PD-145).
  const oQueSaber = a.getByRole("textbox", { name: "O que você quer saber?" })
  await temMicrofone(a, "O que você quer saber?", "Dashboards (lista)")
  await oQueSaber.fill("onde o funil do e-commerce perde gente?")
  ok(await visivel(a.getByRole("list", { name: "Prontos que respondem" }).getByRole("link", { name: /Funil do e-commerce/ })), "enquanto escreve, recomenda os prontos que respondem")
  await oQueSaber.fill("")
  // Favoritos ao lado, guardados no navegador por empresa.
  await cartaoMarketing.getByRole("button", { name: "Favoritar Marketing" }).click()
  ok(await visivel(a.getByRole("list", { name: "Dashboards favoritos" }).getByRole("link", { name: "Marketing" })), "favoritar põe o dashboard nos Favoritos")
  await a.reload()
  ok(await visivel(a.getByRole("list", { name: "Dashboards favoritos" }).getByRole("link", { name: "Marketing" })), "o favorito fica depois de recarregar")
  await a.screenshot({ path: `${FOTOS}/16-dashboards.png`, fullPage: true })
  await fotosDoCiclo(a, "dashboards-lista")
  ok(await noCelular(a, "16-dashboards"), "Dashboards em 390 px, sem rolagem lateral")
  await cartaoMarketing.getByRole("link", { name: "Marketing" }).click()
  await a.waitForURL(semPeriodo(/\/dashboards\/marketing$/))
  ok(await visivel(a.getByRole("heading", { name: "Marketing", level: 1 })), "abrir o predefinido")
  ok(await visivel(a.getByRole("table", { name: "Campanhas" }).getByText("Prospecção").first(), 15000), "as peças calculadas no servidor com o dado da Meta Ads")
  // Perguntar sobre o dashboard é pela bolinha do canto (PD-208): a caixa do pé saiu, e o cabeçalho não tem mais o botão.
  ok(await visivel(a.locator('[data-slot="bolinha-da-ia"]')) && !(await a.getByRole("textbox", { name: "Pergunte sobre este dashboard" }).count()) && !(await a.getByRole("banner").getByRole("button", { name: "Perguntar à IA" }).count()), "o dashboard com a bolinha da IA no canto, sem a caixa do pé (PD-208)")
  // O gráfico que se desenha termina desenhado (PD-163): a linha inteira, sem o tracejado da animação.
  ok(await graficosInteiros(a), "Investimento e resultado por dia terminam desenhados")
  await a.screenshot({ path: `${FOTOS}/16.1-predefinido.png`, fullPage: true })
  ok(await fotosEm(a, "16.1-marketing"), "o Marketing em 1440 e 390 px, sem rolagem lateral (o cabeçalho, os gráficos e a caixa no pé)")
  await fotosDoCiclo(a, "dashboards-marketing")
  // A visão da tela: só um tipo de campanha (PD-151). A Prospecção é de vendas (objetivo OUTCOME_SALES).
  await a.getByRole("combobox", { name: "Tipo de campanha" }).click()
  await a.getByRole("option", { name: "Captação de leads" }).click()
  ok(await visivel(a.getByText("Só captação de leads")) && await ate(async () => !(await a.getByRole("table", { name: "Campanhas" }).count())), "o filtro por tipo de campanha: sem campanha de leads, a tabela some")
  await a.getByRole("combobox", { name: "Tipo de campanha" }).click()
  await a.getByRole("option", { name: "Vendas" }).click()
  ok(await visivel(a.getByRole("table", { name: "Campanhas" }).getByText("Prospecção").first(), 15000), "e com o tipo da campanha, ela volta")
  ok(await graficosInteiros(a), "e, trocada a visão, os gráficos terminam desenhados de novo")
  // Os modelos novos: o funil do e-commerce, os públicos e a variação por dia.
  await a.goto(`${APP}/dashboards/funil-ecommerce`)
  ok(await visivel(a.locator('[data-slot="widget"][data-tipo="funil"]').getByText("Carrinhos"), 15000), "Funil do e-commerce: as etapas das ações da Meta (page view, carrinho)")
  await a.goto(`${APP}/dashboards/publicos`)
  ok(await visivel(a.locator('[data-slot="widget"][data-tipo="grade_criativos"]').getByText(/Acima da média|Na média|Abaixo da média|Sem avaliação/).first(), 15000) && await visivel(a.locator('[data-slot="widget"][data-tipo="dispersao"]')), "Públicos: cartões com a avaliação e a dispersão investimento × resultado")
  await a.screenshot({ path: `${FOTOS}/16.1-publicos.png`, fullPage: true })
  await fotosDoCiclo(a, "dashboards-publicos")
  ok(await noCelular(a, "16.1-publicos"), "Públicos em 390 px, sem rolagem lateral")
  await a.goto(`${APP}/dashboards/variacao-diaria`)
  ok(await visivel(a.getByText(/^Média por dia da semana · melhor: /).first(), 15000), "Variação por dia: o padrão dos melhores e piores dias da semana")
  // O pronto Criativos (PD-160): os criativos em cartões e o ranking com a miniatura de cada anúncio.
  await a.goto(`${APP}/dashboards/criativos`)
  const gradeDoPronto = a.locator('[data-slot="widget"][data-tipo="grade_criativos"]')
  ok(await visivel(gradeDoPronto, 15000) && await miniaturaCarregada(gradeDoPronto), "o pronto Criativos mostra os criativos com a miniatura")
  ok(await miniaturaCarregada(a.locator('[data-slot="widget"][data-tipo="tabela"]')) && await miniaturaCarregada(a.locator('[data-slot="widget"][data-tipo="ranking"]')), "e a tabela e o ranking dos anúncios também")
  ok(await visivel(gradeDoPronto.getByRole("img", { name: /Carrossel: carrossel, sem prévia/ })), "o anúncio sem imagem, no quadro neutro com o formato")
  ok(await fotosEm(a, "16.1-criativos"), "o pronto Criativos em 1440 e 390 px, sem rolagem lateral")
  await fotosDoCiclo(a, "dashboards-criativos")
  // Criar por prompt: a prévia custa 5 créditos quando chega (PD-091); salvar não gasta.
  const chamadasDoDashboard = (await openrouter()).chamadas.length
  await a.goto(`${APP}/dashboards/novo`)
  const pedidoDoDashboard = a.getByRole("textbox", { name: "Descreva o dashboard" })
  await temMicrofone(a, "Descreva o dashboard", "Criar dashboard")
  await pedidoDoDashboard.fill("CPA por campanha, o investimento do período e os criativos")
  await pedidoDoDashboard.press("Enter")
  ok(await visivel(a.getByText("Montei os totais do período e o CPA por campanha, do menor ao maior."), 20000), "Criar dashboard: a IA monta pelo pedido")
  const previa = a.getByRole("list", { name: "CPA por campanha, do menor ao maior" })
  ok(await visivel(previa.getByText("Prospecção"), 15000) && await visivel(previa.getByText("Remarketing")), "a prévia desenhada com o dado real")
  ok(await miniaturaCarregada(a.locator('[data-tipo="grade_criativos"]')), "a peça dos criativos na prévia, com a miniatura")
  ok(await ate(async () => (await gw("/teste/uso")).dashboards?.n >= 1) && (await gw("/teste/uso")).dashboards?.creditos === 0, "a prévia é medida e não cobra (PD-131)")
  const doCompositor = (await openrouter()).chamadas.slice(chamadasDoDashboard).filter((r) => r.ferramentas.includes("montar_dashboard"))
  ok(doCompositor.length === 1 && doCompositor[0].modelo === "anthropic/claude-opus-5.5" && doCompositor[0].chave === chaveDoEspaco, `uma chamada ao modelo do espaço (${JSON.stringify(doCompositor.map((r) => [r.modelo, r.ferramentas]))})`)
  await a.screenshot({ path: `${FOTOS}/16.2-previa.png`, fullPage: true })
  await fotosDoCiclo(a, "dashboards-previa")
  await a.getByRole("button", { name: "Salvar dashboard" }).click()
  await a.waitForURL(semPeriodo(/\/dashboards\/[0-9a-f-]{36}$/))
  ok(await visivel(a.getByRole("heading", { name: "CPA por campanha", level: 1 })) && await visivel(a.getByText("Pedido: “CPA por campanha, o investimento do período e os criativos”")), "salvar abre o dashboard novo, com o pedido")
  ok((await gw("/teste/uso")).dashboards?.creditos === 0, "salvar não gasta crédito")
  await fotosDoCiclo(a, "dashboards-salvo")
  // Enviar como relatório (PD-211): o relatório leva as peças do dashboard e um texto da IA no topo, escrito a cada envio.
  const urlDoDashboard = a.url()
  await a.getByRole("link", { name: "Enviar como relatório" }).click()
  const dDoDash = a.getByRole("dialog")
  await dDoDash.getByRole("heading", { name: "Novo relatório · passo 1 de 3" }).waitFor()
  // O nome vem do dashboard quando a leitura dele chega (junto com as peças).
  ok(await ate(async () => (await dDoDash.getByLabel("Nome").inputValue()) === "CPA por campanha", 15000), "o nome vem do dashboard")
  await dDoDash.getByRole("button", { name: "Avançar" }).click()
  const blocosDoDash = dDoDash.getByRole("list", { name: "Blocos do relatório" })
  ok(await visivel(blocosDoDash.getByText("Texto da IA que lê o período")) && await visivel(blocosDoDash.getByText("CPA por campanha, do menor ao maior")), "Enviar como relatório: as peças do dashboard viram os blocos")
  await dDoDash.getByRole("button", { name: "Avançar" }).click()
  await dDoDash.getByRole("button", { name: "Criar relatório" }).click()
  ok(await visivel(a.getByText("Relatório criado: CPA por campanha")), "o relatório do dashboard criado")
  ok(await visivel(a.getByRole("list", { name: "Relatórios agendados" }).getByText(/· 4 blocos$/)), "a linha conta os blocos (o texto da IA e as 3 peças)")
  await a.getByRole("list", { name: "Relatórios agendados" }).getByRole("button", { name: "Gerar agora: CPA por campanha" }).click()
  const dDoDashGerado = a.getByRole("dialog")
  ok(await visivel(dDoDashGerado.getByText("Texto de teste da IA para o bloco leitura."), 30000) && await visivel(dDoDashGerado.getByText("Escrito pela IA")), "o texto da IA escrito no envio")
  ok(await visivel(dDoDashGerado.locator('[data-slot="widget"]').filter({ hasText: "CPA por campanha, do menor ao maior" }).first()), "e a peça do dashboard com o dado do período")
  await a.screenshot({ path: `${FOTOS}/08-relatorio-em-blocos.png`, fullPage: true })
  // Publicar (PD-211 · 08.6): o PDF pela impressão do navegador e o link para quem não tem login, com a última versão.
  const [pdf] = await Promise.all([a.waitForEvent("popup"), dDoDashGerado.getByRole("link", { name: "Baixar PDF" }).click()])
  ok(await visivel(pdf.getByRole("heading", { name: "CPA por campanha", level: 1 }), 15000) && await visivel(pdf.getByRole("button", { name: "Imprimir ou salvar em PDF" })), "Baixar PDF: a versão numa página limpa para imprimir")
  await pdf.close()
  await dDoDashGerado.getByRole("button", { name: "Compartilhar link" }).click()
  const dLinkDoRel = a.getByRole("dialog", { name: "Compartilhar o relatório" })
  await dLinkDoRel.getByRole("button", { name: "Criar link" }).click()
  const urlDoRelatorio = await dLinkDoRel.getByRole("textbox", { name: "Link do relatório" }).inputValue({ timeout: 15000 })
  ok(/\/relatorio\/[A-Za-z0-9_-]{43}$/.test(urlDoRelatorio), "Compartilhar link: o endereço aparece uma vez")
  const publica = await a.context().newPage()
  await publica.goto(urlDoRelatorio)
  ok(await visivel(publica.getByRole("heading", { name: "CPA por campanha", level: 1 }), 15000) && await visivel(publica.getByText("Texto de teste da IA para o bloco leitura.")) && await visivel(publica.getByRole("button", { name: "Baixar PDF" })), "quem tem o link vê a última versão, sem entrar")
  await publica.screenshot({ path: `${FOTOS}/08.6-relatorio-compartilhado.png`, fullPage: true })
  await dLinkDoRel.getByRole("button", { name: "Parar de compartilhar" }).click()
  ok(await visivel(dLinkDoRel.getByText("Link desligado: quem tinha não abre mais.")), "parar de compartilhar")
  await publica.reload()
  ok(await visivel(publica.getByText("Este link não está mais disponível."), 15000), "e o link para de abrir na hora")
  await publica.close()
  await dLinkDoRel.getByRole("button", { name: "Close" }).or(dLinkDoRel.getByRole("button", { name: "Fechar" })).first().click()
  await dDoDashGerado.getByRole("button", { name: "Fechar" }).last().click()
  // O editor do relatório (PD-211 · 08.5): o documento no meio com a prévia, a conversa na bandeja; à mão, um título; a
  // IA muda só o bloco selecionado; Salvar grava e a linha conta os blocos.
  await a.getByRole("list", { name: "Relatórios agendados" }).getByRole("button", { name: "Mais ações: CPA por campanha" }).click()
  await a.getByRole("menuitem", { name: "Editar documento" }).click()
  await a.waitForURL(semPeriodo(/\/reports\/[0-9a-f-]{36}\/editar$/))
  const edRel = a.locator('[data-slot="editor-de-relatorio"]')
  const blocoDaIa = edRel.getByRole("group", { name: /^Bloco: Texto da IA: Leia o período/ })
  ok(await visivel(blocoDaIa, 15000) && await visivel(edRel.locator('[data-slot="widget"]').filter({ hasText: "CPA por campanha, do menor ao maior" }).first(), 15000), "Editor do relatório: os blocos com a prévia do dado")
  await edRel.getByRole("group", { name: "Acrescentar bloco" }).getByRole("button", { name: "Título" }).click()
  await edRel.getByRole("textbox", { name: "Título" }).fill("Fechamento da semana")
  await edRel.getByRole("button", { name: "Aplicar" }).click()
  ok(await visivel(edRel.getByRole("group", { name: "Bloco: Título: Fechamento da semana" })), "à mão: um título novo")
  await blocoDaIa.hover()
  await blocoDaIa.getByRole("button", { name: /^Selecionar Texto da IA/ }).click()
  ok(await visivel(edRel.locator('[data-slot="selecao-do-editor"]').getByText(/^Texto da IA/)), "o bloco selecionado vai como contexto da conversa")
  const pedidoDoRelatorio = edRel.getByRole("textbox", { name: "O que muda no relatório" })
  await pedidoDoRelatorio.fill("deixe mais curto")
  await pedidoDoRelatorio.press("Enter")
  ok(await visivel(edRel.getByText(/Em duas frases\.”$/), 20000) && await visivel(edRel.getByRole("group", { name: "Bloco: Título: Fechamento da semana" })), "a IA muda só o bloco selecionado; o resto fica")
  await edRel.getByText(/, atualizando…/).waitFor({ state: "detached", timeout: 15000 }).catch(() => undefined)
  ok(await visivel(edRel.locator('[data-slot="widget"]').filter({ hasText: "CPA por campanha, do menor ao maior" }).first(), 15000), "a prévia segue com as peças depois da mudança")
  await a.screenshot({ path: `${FOTOS}/08.5-editor-do-relatorio.png` })
  await edRel.getByRole("button", { name: "Salvar", exact: true }).click()
  ok(await visivel(edRel.getByText(/^Documento salvo: o próximo envio sai assim\./)), "Salvar grava o documento")
  await a.goto(`${APP}/reports`)
  ok(await visivel(a.getByRole("list", { name: "Relatórios agendados" }).getByText(/· 5 blocos$/), 15000), "a linha conta os blocos novos")
  await a.goto(urlDoDashboard)
  await a.getByRole("heading", { name: "CPA por campanha", level: 1 }).waitFor()
  // Editar (PD-210): o editor abre com o dashboard no meio e a conversa na bandeja; a peça selecionada vai como contexto
  // e só ela muda; Desfazer volta; à mão, remover; Salvar grava a versão nova e a anterior fica em Versões.
  await a.getByRole("link", { name: "Editar", exact: true }).click()
  await a.waitForURL(semPeriodo(/\/dashboards\/[0-9a-f-]{36}\/editar$/))
  const editor = a.locator('[data-slot="editor-de-dashboard"]')
  const pecaDoCpa = editor.getByRole("group", { name: "Peça: CPA por campanha, do menor ao maior", exact: true })
  await pecaDoCpa.waitFor({ timeout: 15000 })
  await pecaDoCpa.hover()
  await pecaDoCpa.getByRole("button", { name: "Selecionar CPA por campanha, do menor ao maior para a conversa" }).click()
  ok(await visivel(editor.locator('[data-slot="selecao-do-editor"]').getByText("CPA por campanha, do menor ao maior")), "Editar: a peça selecionada vai como contexto da conversa")
  const pedidoNoEditor = editor.getByRole("textbox", { name: "O que muda no dashboard" })
  await pedidoNoEditor.fill("mude o título desta peça")
  await pedidoNoEditor.press("Enter")
  ok(
    await visivel(editor.getByRole("group", { name: "Peça: CPA por campanha, do menor ao maior (só esta)" }), 20000) && await visivel(editor.getByRole("group", { name: "Peça: Resumo do período" })),
    "só a peça selecionada mudou; as outras ficaram, com o id de cada uma",
  )
  await a.screenshot({ path: `${FOTOS}/16.2-editor.png` })
  await editor.getByRole("button", { name: "Desfazer" }).click()
  ok(await visivel(pecaDoCpa) && !(await editor.getByRole("group", { name: /\(só esta\)/ }).count()), "Desfazer volta o passo da IA")
  const pecaDosCriativos = editor.getByRole("group", { name: "Peça: Os criativos do período" })
  await pecaDosCriativos.hover()
  await pecaDosCriativos.getByRole("button", { name: "Remover Os criativos do período" }).click()
  ok(!(await pecaDosCriativos.count()), "remover uma peça à mão, sem a IA")
  await editor.getByRole("button", { name: "Salvar", exact: true }).click()
  await a.waitForURL(semPeriodo(/\/dashboards\/[0-9a-f-]{36}$/))
  ok(await visivel(a.getByText("Alterações salvas. A versão anterior fica em Versões.")) && !(await a.locator('[data-tipo="grade_criativos"]').count()), "salvar grava a versão nova")
  await a.getByRole("button", { name: "Mais ações para CPA por campanha" }).click()
  await a.getByRole("menuitem", { name: "Versões" }).click()
  const dVersoes = a.getByRole("dialog")
  ok(await visivel(dVersoes.getByRole("list", { name: "Versões guardadas" }).getByText("3 peças", { exact: false })), "Versões: a anterior, com as 3 peças")
  await dVersoes.getByRole("button", { name: "Restaurar" }).click()
  ok(await visivel(a.getByText("Versão restaurada. A de antes ficou em Versões.")) && await visivel(a.locator('[data-tipo="grade_criativos"]'), 15000), "restaurar volta a versão anterior, com os criativos")
  // Compartilhar: o link público abre sem login e para de abrir ao revogar (16.3).
  await a.getByRole("button", { name: "Compartilhar" }).click()
  const dLink = a.getByRole("dialog")
  // Compartilhar com acesso à IA (PD-146): o chat de quem recebe usa a IA do espaço, até o limite do link.
  await dLink.getByRole("switch", { name: /Compartilhar com acesso à IA/ }).click()
  await dLink.getByRole("button", { name: "Criar link" }).click()
  const campoDoLink = dLink.getByRole("textbox", { name: "Link do dashboard" })
  await campoDoLink.waitFor()
  const linkPublico = await campoDoLink.inputValue()
  ok(linkPublico.startsWith(`${APP}/compartilhado/`), `criar o link público (${linkPublico.replace(/[\w-]{20,}$/, "…")})`)
  await a.screenshot({ path: `${FOTOS}/16.1-compartilhar-com-ia.png` })
  ok(await visivel(dLink.getByText("Links ativos · 1")) && await visivel(dLink.getByText(/com IA \(0 de 20 perguntas\)/)), "o link entra nos ativos, com a IA e o limite")
  await a.screenshot({ path: `${FOTOS}/16.1-compartilhar.png` })
  // Quem recebe o link usa um navegador sem reconhecimento de fala: o microfone some.
  const { ctx: ctxLink, page: quemRecebe } = await novaAba(undefined, { ditado: false })
  await quemRecebe.goto(linkPublico)
  ok(await visivel(quemRecebe.getByRole("heading", { name: "CPA por campanha", level: 1 }), 15000) && await visivel(quemRecebe.getByText(/^Loja Teste · /)), "o link abre sem login: o dashboard e a empresa")
  ok(await visivel(quemRecebe.getByRole("list", { name: "CPA por campanha, do menor ao maior" }).getByText("Prospecção")), "com os números vivos da Meta Ads")
  ok(await miniaturaCarregada(quemRecebe.locator('[data-tipo="grade_criativos"]')), "o link público mostra os criativos com a miniatura, sem login (PD-160)")
  ok(!(await quemRecebe.locator('[data-tipo="grade_criativos"] video').count()), "sem tocar o vídeo de quem não está logado")
  // Quem recebe não sabe que a bolinha conversa: o balão da IA convida, logo acima dela (16.3, 23/10).
  ok(await visivel(quemRecebe.locator('[data-slot="convite-da-ia"]').getByText(/^(Quer que eu explique o que aconteceu\?|Me pergunte o que quiser sobre este dashboard\.)$/)), "o balão da IA convida para a conversa")
  // A conversa do link é pela bolinha do canto (PD-208): o painel flutua por cima do dashboard.
  await quemRecebe.getByRole("button", { name: "Perguntar à IA sobre este dashboard" }).click()
  ok(await visivel(quemRecebe.getByRole("textbox", { name: "Pergunte sobre este dashboard" })) && !(await quemRecebe.getByRole("button", { name: "Ditar por voz" }).count()), "no navegador sem reconhecimento de fala, o microfone some e a caixa segue")
  const linkComDitado = await ctxA.newPage()
  await linkComDitado.goto(linkPublico)
  const conviteComDitado = linkComDitado.locator('[data-slot="convite-da-ia"]')
  await conviteComDitado.waitFor({ timeout: 15000 })
  await conviteComDitado.getByRole("button", { name: "Fechar a mensagem da IA" }).click()
  await linkComDitado.reload()
  await linkComDitado.getByRole("button", { name: "Perguntar à IA sobre este dashboard" }).waitFor({ timeout: 15000 })
  ok(!(await visivel(conviteComDitado, 2500)), "fechado o balão, ele não volta neste navegador")
  await linkComDitado.getByRole("button", { name: "Perguntar à IA sobre este dashboard" }).click()
  await temMicrofone(linkComDitado, "Pergunte sobre este dashboard", "Link público com IA")
  await linkComDitado.close()
  ok(await visivel(quemRecebe.getByText(/^Compartilhado por Arthur Brito em .+\. Só leitura\.$/)) && !(await quemRecebe.getByRole("button", { name: "Perguntar à IA", exact: true }).count()), "só leitura, fora da shell")
  ok(!/\/entrar/.test(quemRecebe.url()), "sem pedir login")
  ok(await visivel(quemRecebe.locator('[data-slot="leitura-do-link"]').getByText(/no período\./).first()), "o link abre com a leitura curta do período (PD-146)")
  const perguntaDoLink = quemRecebe.getByRole("textbox", { name: "Pergunte sobre este dashboard" })
  await perguntaDoLink.fill("qual campanha puxou o resultado?")
  await perguntaDoLink.press("Enter")
  ok(await visivel(quemRecebe.getByText("Pelo dashboard, a Prospecção puxou o resultado no período (resposta do link).", { exact: false }), 20000) && await visivel(quemRecebe.getByText(/^19 perguntas restantes neste link\./)), "quem recebe pergunta e a IA do dono responde, contando o limite")
  ok(await ate(async () => (await gw("/teste/uso"))["link-publico"]?.n >= 1), "a pergunta do link é medida no espaço do dono")
  await quemRecebe.screenshot({ path: `${FOTOS}/16.3-compartilhado.png`, fullPage: true })
  await fotosDoCiclo(quemRecebe, "dashboards-link")
  ok(await noCelular(quemRecebe, "16.3-compartilhado"), "o link em 390 px, sem rolagem lateral")
  await dLink.getByRole("button", { name: /^Revogar o link de/ }).click()
  ok(await visivel(dLink.getByText("Nenhum link ativo. Quem tinha um link antigo não vê mais o dashboard.")), "revogar o link")
  await quemRecebe.reload()
  ok(await visivel(quemRecebe.getByRole("heading", { name: "Este link não está mais disponível." })), "o link revogado diz que encerrou")
  await quemRecebe.screenshot({ path: `${FOTOS}/16.3-revogado.png` })
  await ctxLink.close()
  await dLink.getByRole("button", { name: "Fechar" }).last().click()
  // Pedido que depende de uma fonte sem conector: a IA diz qual falta e nada é cobrado (PD-095).
  await a.goto(`${APP}/dashboards/novo`)
  await pedidoDoDashboard.fill("vendas da loja por produto")
  await pedidoDoDashboard.press("Enter")
  ok(await visivel(a.getByText('o pronto "E-commerce" mostra loja.', { exact: false }), 20000) && await visivel(a.getByRole("link", { name: "Abrir E-commerce" })), "pedido que depende da loja: leva ao dashboard pronto da loja, sem cobrar (PD-127)")
  ok(await ate(async () => (await gw("/teste/uso")).dashboards?.n === 3) && (await gw("/teste/uso")).dashboards?.creditos === 0, "e não gasta crédito (medido, sem crédito)")
  // Taxonomia das campanhas (PD-151 · PD-212): em Dados da empresa, aberta pelo atalho da lista de Dashboards. A IA
  // propõe o nome e o tipo; a pessoa salva; os dashboards mostram o nome novo.
  await a.goto(`${APP}/dashboards`)
  await a.getByRole("link", { name: "Taxonomia das campanhas" }).click()
  await a.waitForURL(semPeriodo(/\/data\?aba=taxonomia$/))
  const dTax = a.getByRole("tabpanel", { name: "Taxonomia das campanhas" })
  await dTax.getByRole("button", { name: "Sugerir com a IA" }).click()
  ok(await ate(async () => (await dTax.getByRole("textbox", { name: "Nome normalizado de Prospecção" }).inputValue()) === "Vendas · Prospecção", 20000), "Taxonomia: a IA sugere o nome normalizado")
  await dTax.getByRole("button", { name: "Salvar a taxonomia" }).click()
  const taxonomiaSalva = await visivel(a.getByText(/^Taxonomia salva: \d+ campanhas?\.$/))
  ok(taxonomiaSalva, "salvar a taxonomia")
  if (!taxonomiaSalva) passos.push(`  · a aba dizia: ${(await dTax.textContent().catch(() => ""))?.slice(0, 300)}`)
  // Dados da empresa (PD-212): o resultado diz o evento que conta; as métricas dizem como se calculam.
  await a.getByRole("tab", { name: "Resultado e conversões" }).click()
  const abaDoResultado = a.getByRole("tabpanel", { name: "Resultado e conversões" })
  ok(await visivel(abaDoResultado.getByText("omni_purchase", { exact: false }).first()) && await visivel(abaDoResultado.getByRole("radio", { name: "Automático" })), "Dados da empresa: o resultado diz o evento da Meta que conta")
  await a.getByRole("tab", { name: "Métricas" }).click()
  const tabelaDeMetricas = a.getByRole("table", { name: "Métricas da empresa" })
  ok(await visivel(tabelaDeMetricas.getByText("Investimento ÷ conversões.")), "e as métricas dizem como se calculam")
  // O resultado por tipo de campanha (PD-213 · L-022): o total segue com a compra; a linha da campanha de um tipo com
  // outro resultado mostra o dela numa nota. Aqui, Vendas passa a contar o lead, e depois volta.
  const trocarVendas = async (evento) => {
    await a.goto(`${APP}/data?aba=resultado`)
    await a.getByRole("combobox", { name: "Resultado de Vendas" }).click()
    await a.getByRole("option", { name: evento, exact: true }).click()
    await a.getByRole("button", { name: "Salvar o resultado por tipo" }).click()
    return visivel(a.getByText("Resultado por tipo salvo.", { exact: false }))
  }
  ok(await trocarVendas("Lead"), "Dados da empresa: o resultado por tipo de campanha")
  await a.goto(`${APP}/performance`)
  const linhaDaProspeccao = a.getByRole("row").filter({ hasText: "Prospecção" }).first()
  ok(await visivel(linhaDaProspeccao.getByText(/^\d+ leads?$/), 15000), "Desempenho: a campanha de outro resultado mostra o dela numa nota")
  ok(await trocarVendas("Compra"), "e volta ao padrão")
  await a.goto(`${APP}/data?aba=metricas`)
  ok(await noCelular(a, "22-dados-da-empresa"), "Dados da empresa em 390 px, sem rolagem lateral")
  // Métrica sua (PD-213): a fórmula sobre os números da Meta Ads, com o filtro por tipo de campanha.
  await a.getByRole("button", { name: "Nova métrica" }).click()
  const dMetrica = a.getByRole("dialog")
  await dMetrica.getByRole("textbox", { name: "Nome", exact: true }).fill("Conversões de vendas")
  await dMetrica.getByRole("combobox", { name: "Só as campanhas do tipo" }).click()
  await a.getByRole("option", { name: "Vendas" }).click()
  ok(await visivel(dMetrica.getByText("Conversões, das campanhas de Vendas.", { exact: false })), "a fórmula por escrito enquanto monta")
  await dMetrica.getByRole("button", { name: "Criar métrica" }).click()
  ok(await visivel(a.getByRole("table", { name: "Suas métricas" }).getByText("Conversões de vendas")), "a métrica sua entra em Suas métricas")
  // Meta por recorte: a métrica sua, e o investimento só das campanhas de vendas; o valor vem do servidor.
  await a.goto(`${APP}/goals`)
  await a.getByRole("button", { name: "Nova meta" }).click()
  const dRecorte = a.getByRole("dialog")
  await dRecorte.getByRole("combobox", { name: "Métrica" }).click()
  await a.getByRole("option", { name: "Conversões de vendas" }).click()
  await dRecorte.getByRole("textbox", { name: /^Alvo/ }).fill("10")
  await dRecorte.getByRole("button", { name: "Criar meta" }).click()
  await a.getByRole("button", { name: "Nova meta" }).click()
  await dRecorte.getByRole("combobox", { name: "Métrica" }).click()
  await a.getByRole("option", { name: /^Orçamento/ }).click()
  await dRecorte.getByRole("combobox", { name: "Campanhas" }).click()
  await a.getByRole("option", { name: "Só vendas" }).click()
  await dRecorte.getByRole("textbox", { name: /^Alvo/ }).fill("5000")
  await dRecorte.getByRole("button", { name: "Criar meta" }).click()
  const metasPorRecorte = a.getByRole("list", { name: /^Metas por recorte de / })
  ok(
    await visivel(metasPorRecorte.getByText("Conversões de vendas"), 15000) && await visivel(metasPorRecorte.getByText("Orçamento · só vendas")),
    "Metas: as metas por recorte em cartões, a sua métrica e o tipo de campanha",
  )
  await a.screenshot({ path: `${FOTOS}/07-metas-por-recorte.png`, fullPage: true })
  // A meta por recorte vira achado (PD-213 · G4 · G5): o orçamento só de vendas passa da meta; a métrica sua, atingida.
  await a.goto(`${APP}/intelligence`)
  ok(await visivel(a.getByText(/^Orçamento · só vendas projetado \+\d+% acima da meta$/).first(), 15000), "Achados: a meta por recorte fora da meta vira achado (G4)")
  ok(await visivel(a.getByText("Meta de Conversões de vendas atingida").first()), "e a métrica sua atingida (G5)")
  if (!(await visivel(a.getByText("Meta de Conversões de vendas atingida").first(), 1000))) passos.push(`  · a tela dizia: ${(await a.locator("main").textContent().catch(() => ""))?.slice(0, 600)}`)
  // A métrica sua no Desempenho e nos Dashboards (PD-213): o número do servidor, e a fórmula vai junto na peça.
  await a.goto(`${APP}/performance`)
  const faixaSua = a.locator('[data-slot="widget"]').filter({ has: a.getByText("Suas métricas", { exact: true }) })
  ok(await visivel(faixaSua.getByText("Conversões de vendas"), 15000), "Desempenho: Suas métricas, com a métrica sua no período")
  await a.goto(`${APP}/dashboards/novo`)
  const pedidoDaSua = a.getByRole("textbox", { name: "Descreva o dashboard" })
  await pedidoDaSua.fill("a minha métrica sua por campanha")
  await pedidoDaSua.press("Enter")
  ok(await visivel(a.getByRole("list", { name: "Conversões de vendas por campanha" }).getByText("Prospecção"), 20000), "Criar dashboard: a métrica sua numa peça por campanha")
  await a.screenshot({ path: `${FOTOS}/16.2-metrica-sua.png`, fullPage: true })
  await a.goto(`${APP}/goals`)
  // A meta de teste do orçamento só de vendas sai: o achado dela (alta) vai para resolvido e não ocupa o Início.
  await a.getByRole("list", { name: /^Metas por recorte de / }).getByRole("button", { name: "Ações da meta de Orçamento · só vendas" }).click()
  await a.getByRole("menuitem", { name: "Excluir" }).click()
  ok(await visivel(a.getByText("Meta de Orçamento · só vendas excluída.")), "excluir a meta por recorte")
  await a.goto(`${APP}/intelligence`)
  ok(await ate(async () => (await a.getByText(/^Orçamento · só vendas projetado/).count()) === 0, 15000), "e o achado dela sai de Precisa de ação")
  await a.goto(`${APP}/goals`)
  // A meta Principal (PD-213): sem marca, a primeira; a pessoa troca no ⋯ e o gráfico dela abre os visuais.
  const metasDoMes = a.getByRole("list", { name: /^Metas de / })
  const cartaoCpm = metasDoMes.getByRole("listitem").filter({ hasText: "CPM" })
  ok(await visivel(metasDoMes.getByRole("listitem").filter({ hasText: "CPA" }).getByText("Principal")), "sem escolha, a primeira meta é a principal")
  await cartaoCpm.getByRole("button", { name: /^Ações da meta de / }).click()
  await a.getByRole("menuitem", { name: "Tornar principal" }).click()
  ok(await visivel(cartaoCpm.getByText("Principal"), 15000), "Tornar principal: a estrela muda de cartão")
  ok((await a.getByText(/ por dia, contra a meta$/).first().textContent())?.startsWith("CPM"), "o gráfico da principal vem primeiro")
  await a.reload()
  ok(await visivel(a.getByRole("list", { name: /^Metas de / }).getByRole("listitem").filter({ hasText: "CPM" }).getByText("Principal"), 15000), "a principal fica gravada no banco")
  await a.getByRole("list", { name: /^Metas de / }).getByRole("listitem").filter({ hasText: "CPM" }).getByRole("button", { name: /^Ações da meta de / }).click()
  await a.getByRole("menuitem", { name: "Ver no Desempenho" }).click()
  await a.waitForURL(/\/performance\?metrica=cpm/)
  ok(true, "Ver no Desempenho leva à métrica da meta")
  // Padrão de nomes (PD-213): o pedaço do nome diz o tipo, acima do objetivo e abaixo da tag; tirar volta ao objetivo.
  await a.goto(`${APP}/data?aba=padrao`)
  const dPad = a.getByRole("tabpanel", { name: "Padrão de nomes" })
  await dPad.getByRole("combobox", { name: "Tipo de Remarketing" }).click()
  await a.getByRole("option", { name: "Engajamento" }).click()
  ok(await visivel(dPad.getByText(/^1 de \d+ campanhas? ganh/)), "Padrão de nomes: a conta das campanhas que ganham o tipo pelo nome")
  await a.screenshot({ path: `${FOTOS}/22-padrao-de-nomes.png`, fullPage: true })
  await dPad.getByRole("button", { name: "Salvar o padrão" }).click()
  ok(await visivel(a.getByText("Padrão de nomes salvo: 1 campanha ganha o tipo pelo nome.")), "salvar o padrão de nomes")
  await a.getByRole("tab", { name: "Taxonomia das campanhas" }).click()
  ok(await visivel(a.getByRole("tabpanel", { name: "Taxonomia das campanhas" }).getByRole("combobox", { name: "Tipo de Remarketing" }).getByText("Pelo nome (Engajamento)")), "a taxonomia diz o tipo pelo nome")
  // O Início avisa a campanha ativa que o padrão não conhece e leva ao padrão (PD-212).
  await a.goto(`${APP}/`)
  const classificar = a.locator('[data-slot="para-classificar"]')
  ok(await visivel(classificar, 15000) && /fora do padrão de nomes/.test((await classificar.textContent()) ?? ""), "Início: o aviso das campanhas fora do padrão de nomes")
  await classificar.click()
  await a.waitForURL(semPeriodo(/\/data\?aba=padrao$/))
  await dPad.getByRole("button", { name: "Tirar o padrão" }).click()
  ok(await visivel(a.getByText(/^Padrão de nomes tirado/)), "Classificar leva ao padrão; tirar o padrão volta ao objetivo")
  // O Início: a cascata segue a meta Principal marcada quando ela acumula no mês (PD-213); depois, a meta sai.
  await a.goto(`${APP}/goals`)
  await a.getByRole("button", { name: "Nova meta" }).click()
  const dOrc = a.getByRole("dialog")
  await dOrc.getByRole("combobox", { name: "Métrica" }).click()
  await a.getByRole("option", { name: "Orçamento", exact: true }).click()
  await dOrc.getByRole("textbox", { name: /^Alvo/ }).fill("8000")
  await dOrc.getByRole("button", { name: "Criar meta" }).click()
  const cartaoOrc = a.getByRole("list", { name: /^Metas de / }).getByRole("listitem").filter({ hasText: "Orçamento" })
  await cartaoOrc.getByRole("button", { name: /^Ações da meta de / }).click()
  await a.getByRole("menuitem", { name: "Tornar principal" }).click()
  ok(await visivel(cartaoOrc.getByText("Principal"), 15000), "o orçamento vira a principal")
  await a.goto(`${APP}/`)
  ok(await visivel(a.getByText(/^Meta de orçamento de /).first(), 15000), "Início: a cascata segue a meta principal")
  await a.goto(`${APP}/goals`)
  await cartaoOrc.getByRole("button", { name: /^Ações da meta de / }).click()
  await a.getByRole("menuitem", { name: "Excluir" }).click()
  ok(await ate(async () => (await cartaoOrc.count()) === 0, 15000), "a meta do teste sai")
  await a.goto(`${APP}/goals`)
  await a.goto(`${APP}/dashboards/marketing`)
  ok(await visivel(a.getByRole("table", { name: "Campanhas" }).getByText("Vendas · Prospecção").first(), 15000), "o dashboard mostra o nome normalizado")
  if (process.env.E2E_ATE === "dashboards") throw new Error("E2E_ATE=dashboards: o roteiro parou depois dos Dashboards")

  await relatorios(a)
  if (process.env.E2E_ATE === "relatorios") throw new Error("E2E_ATE=relatorios: o roteiro parou depois dos Relatórios")

  // ── 4h. Sino (PD-093): os achados novos de Precisa de ação avisam quem é da empresa ────────────────────────────
  await a.goto(`${APP}/`)
  const sino = a.getByRole("button", { name: /^Notificações, \d+ não lidas?$/ })
  ok(await visivel(sino), "o sino mostra as não lidas")
  const naoLidasAntes = Number((await sino.getAttribute("aria-label"))?.match(/\d+/)?.[0])
  await sino.click()
  const avisos = a.getByRole("list", { name: "Notificações recentes" })
  const avisoDoAchado = avisos.getByRole("link", { name: /CPA \+60% na Prospecção/ }).first()
  ok(await visivel(avisoDoAchado), "o achado novo de Precisa de ação chega no sino")
  await a.screenshot({ path: `${FOTOS}/sino.png` })
  await avisoDoAchado.click()
  await a.waitForURL(semPeriodo(/\/intelligence\/[0-9a-f-]{36}$/))
  ok(await visivel(a.getByRole("heading", { name: "CPA +60% na Prospecção", level: 1 })), "o aviso leva ao achado")
  ok(await ate(async () => (await a.getByRole("button", { name: /^Notificações/ }).getAttribute("aria-label")) === (naoLidasAntes - 1 ? `Notificações, ${naoLidasAntes - 1} ${naoLidasAntes - 1 === 1 ? "não lida" : "não lidas"}` : "Notificações"), 10000), "e fica lido")
  if (naoLidasAntes > 1) {
    await a.getByRole("button", { name: /^Notificações/ }).click()
    await a.getByRole("button", { name: "Marcar todas como lidas" }).click()
    ok(await ate(async () => (await a.getByRole("button", { name: /^Notificações/ }).getAttribute("aria-label")) === "Notificações", 10000), "Marcar todas como lidas")
    await a.keyboard.press("Escape")
  }

  // ── 4i. Mercado (PD-110 a PD-116 · PD-159): Concorrentes de verdade, sem fornecedor no e2e (DataForSEO e SearchAPI
  // ficam de fora): o painel vazio, o site, a configuração rápida, os 3 passos de verdade (o site do e2e não abre e a
  // busca pelo Google não está ligada) e as 4 etapas, com a 3 pulada; o projeto pronto mostra a pulada com "Fazer agora".
  await a.setViewportSize({ width: 1440, height: 900 })
  await a.goto(`${APP}/competitors`)
  ok(await visivel(a.getByRole("heading", { name: "Concorrentes", level: 1 })) && await visivel(a.getByText("Adicione o site e veja quem disputa o seu público")), "Concorrentes sem projeto: adicione o site, com os 3 passos")
  ok((await a.getByText("Beta · dados de exemplo").count()) === 0, "Concorrentes sem a faixa Beta")
  await a.screenshot({ path: `${FOTOS}/17-concorrentes-comeco-1440.png`, fullPage: true })
  await a.getByLabel("Endereço do site").fill("https://www.norte-e2e.com.br/loja")
  await a.getByRole("button", { name: "Adicionar site" }).click()
  ok(await visivel(a.getByRole("heading", { name: "Para quem é este projeto?" }), 15000), "projeto: o site cria o projeto e abre a configuração rápida")
  await a.screenshot({ path: `${FOTOS}/17-projeto-configuracao-1440.png`, fullPage: true })
  await a.getByRole("button", { name: /^Minha marca/ }).click()
  ok(await visivel(a.getByRole("heading", { name: "O que você quer ver primeiro?" })), "projeto: a segunda pergunta")
  await a.getByRole("button", { name: /^Os anúncios dos concorrentes/ }).click()
  await a.screenshot({ path: `${FOTOS}/17-projeto-gerando-1440.png`, fullPage: true }).catch(() => {})
  ok(await visivel(a.getByRole("heading", { name: "Resumo do seu negócio" }), 30000), "projeto: os 3 passos terminam e abrem a etapa 1")
  ok(await visivel(a.getByText(/Não consegui abrir o site/)), "projeto: o site que não abre diz o porquê, sem resumo inventado")
  // Campo vazio não leva polegar; escrito à mão pelo lápis, passa a levar.
  ok(!(await a.getByRole("group", { name: "Avaliar: Sobre o negócio" }).count()), "projeto: sem texto, sem polegar")
  await a.getByRole("button", { name: "Editar sobre o negócio" }).click()
  await a.getByRole("textbox", { name: "Sobre o negócio" }).fill("Loja de moda praia e camisetas para o Brasil todo.")
  await a.getByRole("button", { name: "Pronto" }).click()
  await a.getByRole("group", { name: "Avaliar: Sobre o negócio" }).getByRole("button", { name: "Útil", exact: true }).click()
  ok((await a.getByRole("group", { name: "Avaliar: Sobre o negócio" }).getByRole("button", { name: "Útil", exact: true }).getAttribute("aria-pressed")) === "true", "projeto: o polegar do cartão marca")
  await a.screenshot({ path: `${FOTOS}/17-projeto-etapa1-1440.png`, fullPage: true })
  await a.getByRole("button", { name: "Continuar" }).click()
  ok(await visivel(a.getByRole("heading", { name: "Sites concorrentes", level: 1 })) && await visivel(a.getByText("Configuração pendente").first()), "projeto: etapa 2 sem a DataForSEO diz Configuração pendente")
  await a.getByLabel("Endereço de um concorrente").fill("teste")
  await a.getByLabel("Endereço de um concorrente").press("Enter")
  ok(await visivel(a.getByText("Endereço inválido. Use o domínio, como concorrente.com.br.")), "projeto: endereço inválido diz o porquê")
  await a.getByLabel("Endereço de um concorrente").fill("concorrente-e2e.com.br")
  await a.getByLabel("Endereço de um concorrente").press("Enter")
  ok(await visivel(a.getByText("1/10 concorrentes selecionados")), "projeto: concorrente digitado entra marcado")
  await a.screenshot({ path: `${FOTOS}/17-projeto-etapa2-1440.png`, fullPage: true })
  await a.getByRole("button", { name: "Continuar" }).click()
  ok(await visivel(a.getByRole("heading", { name: "Prompts de IA para acompanhar" })), "projeto: etapa 3, os prompts de IA")
  ok(await visivel(a.getByRole("button", { name: /^Moda praia/ }), 20000) && await visivel(a.getByText("4 perguntas selecionadas", { exact: false })), "projeto: os temas da IA com 2 perguntas marcadas em cada")
  await a.screenshot({ path: `${FOTOS}/17-projeto-etapa3-1440.png`, fullPage: true })
  await a.getByRole("button", { name: "Pular" }).click()
  ok(await visivel(a.getByRole("heading", { name: "Palavras-chave para acompanhar" })), "projeto: etapa 3 pulada, etapa 4 as palavras-chave")
  await a.getByLabel("Palavra-chave", { exact: true }).fill("Camiseta Básica")
  await a.getByLabel("Palavra-chave", { exact: true }).press("Enter")
  await a.screenshot({ path: `${FOTOS}/17-projeto-etapa4-1440.png`, fullPage: true })
  await a.getByRole("button", { name: "Concluir" }).click()
  ok(await visivel(a.getByRole("heading", { name: "Projeto quase pronto" })) && await visivel(a.getByRole("button", { name: "Fazer agora: Prompts de IA" })), "projeto: a conclusão mostra a etapa pulada com Fazer agora")
  ok(await visivel(a.getByText("1 concorrente acompanhado")) && await visivel(a.getByText("1 palavra, posição conferida toda semana")), "projeto: a conclusão conta o que entrou")
  await a.screenshot({ path: `${FOTOS}/17-projeto-pronto-1440.png`, fullPage: true })
  await a.getByRole("link", { name: "Ver os concorrentes" }).click()
  ok(await visivel(a.getByRole("link", { name: "Concorrente E2e", exact: true })) && await visivel(a.getByRole("link", { name: "Posições (1)" })), "Concorrentes: o concorrente e a palavra do projeto")
  ok(await visivel(a.getByText("norte-e2e.com.br no Google")), "Concorrentes: o site do projeto, com o domínio limpo")
  ok(await visivel(a.getByText(/Etapa pulada: prompts de IA/)) && await visivel(a.getByRole("link", { name: "Encontrar a conta" })), "Concorrentes: a etapa pulada e o passo que traz os anúncios")
  // Sem a DataForSEO (PD-176): a Configuração pendente do SEO mostra o que vai aparecer e a ação do agora. Com a SearchAPI
  // (a de mentira), os anúncios pedem a conta que anuncia de cada concorrente.
  ok((await a.getByRole("heading", { name: "Configuração pendente" }).count()) === 1 && await visivel(a.getByRole("link", { name: "Ver a palavra acompanhada" })), "Concorrentes: Configuração pendente do SEO, com a palavra acompanhada")
  ok(await visivel(a.getByRole("link", { name: "Confirmar a conta de Concorrente E2e" })), "Concorrentes: os anúncios pedem a conta que anuncia, com o link para o concorrente")
  await a.screenshot({ path: `${FOTOS}/17-concorrentes-1440.png`, fullPage: true })
  await a.goto(`${APP}/competitors/novo`)
  ok(await visivel(a.getByRole("heading", { name: "Projeto quase pronto" })), "quem já tem projeto não vê o começo de novo: abre o resumo do projeto")
  await a.goto(`${APP}/competitors`)
  await a.getByRole("link", { name: "Concorrente E2e", exact: true }).click()
  ok(await visivel(a.getByRole("heading", { name: "Concorrente E2e", level: 1 })) && await visivel(a.getByText("Sem contas confirmadas")), "Concorrente: o detalhe, sem contas que anunciam")
  const concorrenteE2e = new URL(a.url()).pathname.slice(1)
  await contasQueAnunciam(a)
  // O detalhe aberto de novo, com a conta confirmada e sem a DataForSEO (o estado de produção hoje): o Google na faixa
  // compacta da Configuração pendente, o dossiê e o blog lado a lado (ciclo de 21/10).
  await a.goto(`${APP}/${concorrenteE2e}`)
  const noGoogle = a.getByRole("region", { name: /^No Google/ })
  ok(await visivel(noGoogle.getByRole("heading", { name: "Configuração pendente", level: 3 }), 15000) && await visivel(a.getByRole("button", { name: "Escrever o dossiê" })), "Concorrente: o Google na faixa da Configuração pendente e o dossiê com a ação")
  ok(await fotosEm(a, "17-concorrente-detalhe"), "Concorrente: o detalhe em 1440 e 390, sem rolagem lateral")
  for (const [rota, titulo] of [["anuncios", "Anúncios dos concorrentes"], ["trafego", "Tráfego"], ["palavras", "Palavras-chave"], ["backlinks", "Backlinks"], ["posicoes", "Posições"], ["auditoria", "Auditoria do site"]]) {
    await a.goto(`${APP}/competitors/${rota}`)
    ok(await visivel(a.getByRole("heading", { name: titulo, level: 1 })), `Mercado: ${titulo} abre`)
    await a.screenshot({ path: `${FOTOS}/17-${rota}-1440.png`, fullPage: true })
  }
  ok(await visivel(a.getByRole("button", { name: "Auditar o site" })), "Auditoria do site: começar")
  await a.goto(`${APP}/trends`)
  ok(await visivel(a.getByRole("heading", { name: "Tendências", level: 1 })), "Tendências abre")
  await a.getByLabel("Adicionar termo").fill("moda praia")
  await a.getByLabel("Adicionar termo").press("Enter")
  ok(await visivel(a.getByText("moda praia").first()) && await visivel(a.getByText("Configuração pendente").first(), 15000), "Tendências: o termo entra e o gráfico diz Configuração pendente")
  await a.screenshot({ path: `${FOTOS}/18-tendencias-1440.png`, fullPage: true })
  await a.setViewportSize({ width: 390, height: 844 })
  for (const rota of ["competitors", "competitors/novo", "competitors/novo?etapa=1", "competitors/novo?etapa=2", "competitors/anuncios", "competitors/trafego", "competitors/posicoes", "trends", `${concorrenteE2e}#paginas`]) {
    await a.goto(`${APP}/${rota}`)
    await a.waitForTimeout(1500)
    const larg = await a.evaluate(() => document.documentElement.scrollWidth)
    ok(larg <= 390, `/${rota} no celular sem rolagem lateral (${larg}px)`)
    await a.screenshot({ path: `${FOTOS}/17-${rota.startsWith("competitors/c/") ? "concorrente-confirmadas" : rota.replace(/[/?=]/g, "-")}-390.png`, fullPage: true })
  }
  await a.setViewportSize({ width: 1280, height: 860 })

  // ── 4j. Monitor de GEO/AEO (17G · 17G.1 · PD-117 · PD-118): sem a DataForSEO, Configuração pendente e nenhum número de
  // exemplo; a pergunta própria entra, conta no limite do espaço e o Rodar agora fica bloqueado com o motivo.
  await a.goto(`${APP}/geo`)
  ok(await visivel(a.getByRole("heading", { name: "Sua marca nas respostas das IAs", level: 1 })) && await visivel(a.getByRole("heading", { name: "Preparar a primeira coleta" })), "GEO: sem pergunta, Preparar a primeira coleta (17G.5 · PD-220)")
  ok(!(await a.getByText("Beta · dados de exemplo").count()) && await visivel(a.getByRole("link", { name: "Escolher as perguntas" })), "GEO: sem dado de exemplo, começa pelas perguntas")
  await a.getByRole("link", { name: "Escolher as perguntas" }).click()
  ok(await visivel(a.getByRole("heading", { name: "Adicionar e organizar" })) && await visivel(a.getByText("0 ligadas nesta empresa")), "GEO: aba Perguntas com o contador da empresa (PD-222)")
  ok(!(await a.getByRole("button", { name: "Período" }).count()), "GEO: sem o Período do topo (PD-221)")
  const pergunta = "Qual a melhor ferramenta de marketing para pequenas empresas?"
  await a.getByLabel("Escreva uma pergunta").fill(pergunta)
  await a.getByLabel("Escreva uma pergunta").press("Enter")
  ok(await visivel(a.getByText("1 pergunta adicionada.")) && await visivel(a.getByText("1 ligada nesta empresa")), "GEO: a pergunta própria entra e conta")
  ok(await a.getByRole("switch", { name: pergunta }).first().isChecked(), "GEO: a pergunta aparece ligada, com o nome fixo no interruptor")
  // Excluir não pergunta e oferece Desfazer (DESIGN.md › Row actions · PD-222).
  await a.getByRole("button", { name: `Mais ações: ${pergunta}` }).click()
  await a.getByRole("menuitem", { name: "Excluir" }).click()
  const saiu = await a.getByRole("switch", { name: pergunta }).first().waitFor({ state: "detached", timeout: 5000 }).then(() => true, () => false)
  ok(saiu && await visivel(a.getByText("Pergunta excluída.")), "GEO: excluir tira a pergunta e avisa")
  await a.getByRole("button", { name: "Desfazer" }).click()
  ok(await visivel(a.getByRole("switch", { name: pergunta }).first()), "GEO: Desfazer traz a pergunta de volta")
  // Configurar (gaveta · PD-220): os concorrentes do projeto do Mercado (etapa 4i) entram no monitor sozinhos (PD-222).
  await a.getByRole("button", { name: "Configurar" }).click()
  ok(await visivel(a.getByText("do Mercado").first()) && !(await a.getByText("Sem concorrente, não há participação").count()), "GEO: os concorrentes do Mercado entram no monitor")
  ok(await visivel(a.getByText("sua marca", { exact: true })), "GEO: a marca da empresa nasce acompanhada")
  await a.screenshot({ path: `${FOTOS}/17-geo-configurar.png` })
  await a.keyboard.press("Escape")
  await a.screenshot({ path: `${FOTOS}/17-geo-perguntas.png` })
  await a.goto(`${APP}/geo`)
  ok(await visivel(a.getByText(/^1 pergunta em 4 IAs/)) && await a.getByRole("button", { name: "Rodar agora" }).isDisabled() && await visivel(a.getByText("A coleta ainda não está configurada.")), "GEO: Rodar agora bloqueado com o motivo")
  ok(await visivel(a.getByRole("heading", { name: "Perguntas da primeira coleta" })) && await visivel(a.getByRole("cell", { name: pergunta })), "GEO: sem coleta, a pergunta aparece entre as da primeira coleta (PD-176)")
  await a.screenshot({ path: `${FOTOS}/17-geo.png` })
  {
    const tamanho = a.viewportSize()
    await a.setViewportSize({ width: 390, height: 844 })
    for (const rota of ["/geo", "/geo/perguntas"]) {
      await a.goto(`${APP}${rota}`)
      await visivel(a.getByRole("heading", { level: 1 }))
      const largo = await a.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 ? null : [...document.querySelectorAll("main *")].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).slice(-3).map((e) => `${e.tagName}.${String(e.className).slice(0, 60)}`).join(" | "))
      ok(!largo, `GEO ${rota} no celular (390) sem rolagem lateral${largo ? ` (${largo})` : ""}`)
      await a.screenshot({ path: `${FOTOS}/17-geo-390${rota.replace(/\//g, "-")}.png`, fullPage: true })
    }
    if (tamanho) await a.setViewportSize(tamanho)
  }

  // ── 4k. GEO com coleta (onda 1 · PD-220 a PD-224): sem DataForSEO no e2e, a semente grava duas coletas prontas, as
  // ações e um achado GEO2, como o job gravaria. Visão geral, o filtro e o detalhe da pergunta, Ações com o agente e o
  // achado no Início.
  execFileSync(process.env.E2E_PSQL ?? "psql", ["-h", "127.0.0.1", "-p", "54329", "-U", "postgres", "-d", "postgres", "-X", "-q", "-v", "ON_ERROR_STOP=1", "-f", fileURLToPath(new URL("./geo-semente.sql", import.meta.url))], { stdio: "inherit" })
  await a.goto(`${APP}/geo`)
  ok(await visivel(a.getByRole("heading", { name: "Presença", exact: true })) && await visivel(a.getByRole("heading", { name: "Participação", exact: true })) && await visivel(a.getByRole("heading", { name: "Seu site como fonte" })), "GEO: os três números da Visão geral")
  ok(await visivel(a.getByRole("heading", { name: /^O que mudou desde/ })) && await visivel(a.getByText("deixou de citar você").first()) && await visivel(a.getByText("passou a citar Concorrente E2e, e não você").first()), "GEO: o que mudou desde a coleta anterior")
  ok(await visivel(a.getByText('Página "Growth para PME" no site').first()), "GEO: Faça esta semana com a ação de maior oportunidade")
  ok(await visivel(a.locator("svg text").filter({ hasText: /^1 ação feita$/ }).first()), "GEO: a ação feita marcada no gráfico de evolução")
  ok(!(await a.locator("svg text").filter({ hasText: /^1(0[1-9]|[1-9]\d)(,\d)?%$/ }).count()) && await visivel(a.locator("svg text").filter({ hasText: /^100%$/ }).first()), "GEO: o eixo da presença para em 100%, sem casa decimal")
  await a.screenshot({ path: `${FOTOS}/17-geo-painel.png`, fullPage: true })
  await a.getByRole("link", { name: "Perguntas", exact: true }).click()
  await a.getByRole("radio", { name: /Concorrente aparece, você não/ }).or(a.getByRole("button", { name: /Concorrente aparece, você não/ })).first().click()
  ok(await visivel(a.getByRole("button", { name: /Vale a pena contratar uma plataforma de growth/ })) && !(await a.getByRole("button", { name: /Qual o melhor software de marketing/ }).count()), "GEO: filtro Concorrente aparece, você não")
  await a.getByRole("button", { name: /Vale a pena contratar uma plataforma de growth/ }).click()
  const gaveta = a.getByRole("dialog")
  const detalheOk = (await visivel(gaveta.getByText("Você em 0 de 2 IAs", { exact: false }))) && (await visivel(gaveta.getByText("Vale. O Concorrente E2e tem um plano para PME.")))
  if (!detalheOk) console.log(`  · gaveta: ${(await gaveta.innerText().catch(() => "sem gaveta")).replace(/\s+/g, " ").slice(0, 400)}`)
  ok(detalheOk, "GEO: o detalhe abre as respostas lado a lado")
  await a.waitForTimeout(600)
  await a.screenshot({ path: `${FOTOS}/17-geo-pergunta.png` })
  await a.keyboard.press("Escape")
  // Seleção em lote (17G.1): a caixa do cabeçalho pega as visíveis; Desligar avisa e Desfazer liga de novo.
  await a.getByRole("radio", { name: /^Todas/ }).or(a.getByRole("button", { name: /^Todas/ })).first().click()
  await a.getByRole("checkbox", { name: "Selecionar as perguntas visíveis" }).click()
  const barraDoLote = a.getByRole("toolbar", { name: "Ações nas perguntas selecionadas" })
  ok(await visivel(barraDoLote.getByText(/^\d+ selecionadas$/)), "GEO: a seleção em lote abre a barra com a contagem")
  await a.screenshot({ path: `${FOTOS}/17-geo-lote.png` })
  await barraDoLote.getByRole("button", { name: "Desligar" }).click()
  const desligou = await a.waitForFunction(() => [...document.querySelectorAll('[role="switch"]')].filter((s) => /plataforma de growth|software de marketing/.test(s.getAttribute("aria-label") ?? "")).every((s) => s.getAttribute("aria-checked") === "false"), null, { timeout: 8000 }).then(() => true, () => false)
  ok(desligou && await visivel(a.getByText(/^\d+ perguntas desligadas\.$/)), "GEO: Desligar em lote")
  await a.getByRole("button", { name: "Desfazer" }).click()
  const religou = await a.waitForFunction(() => [...document.querySelectorAll('[role="switch"]')].filter((s) => /plataforma de growth|software de marketing/.test(s.getAttribute("aria-label") ?? "")).every((s) => s.getAttribute("aria-checked") === "true"), null, { timeout: 8000 }).then(() => true, () => false)
  ok(religou, "GEO: Desfazer liga todas de novo")
  await a.goto(`${APP}/geo/acoes`)
  ok(await visivel(a.getByRole("heading", { name: 'Página "Growth para PME" no site' })), "GEO: a ação na aba Ações")
  await a.screenshot({ path: `${FOTOS}/17-geo-acoes.png`, fullPage: true })
  await a.getByRole("button", { name: "Fazer com agente" }).first().click()
  ok(await a.waitForURL(/\/agents\/content-plan/, { timeout: 8000 }).then(() => true, () => false), "GEO: Fazer com agente abre o Planejador de conteúdo")
  await a.goto(`${APP}/geo/acoes`)
  ok(await visivel(a.getByRole("radio", { name: /Em andamento 1/ }).or(a.getByRole("button", { name: /Em andamento 1/ })).first()), "GEO: a ação passa a Em andamento")
  await a.goto(`${APP}/`)
  ok(await visivel(a.getByText("Concorrente E2e passou a aparecer em 2 perguntas em que você não aparece").first(), 10000), "GEO: o achado GEO2 em Precisa de ação no Início")

  // Job de hora em hora (PD-082): só com o CRON_SECRET; responde na hora e roda depois. A rodada de hora reimporta
  // os últimos 3 dias, até hoje; uma vez por dia ela vira revisão dos últimos 28.
  ok((await job("")).status === 401 && (await job("errado")).status === 401, "job sem o CRON_SECRET: 401")
  const nada = await job()
  ok(nada.status === 200 && nada.corpo.conexoes === 0, "job sem conexão na hora não sincroniza")
  const agendado = await job(undefined, false)
  ok(agendado.status === 202 && agendado.corpo.iniciado === true, "a chamada da agenda responde na hora (202)")
  // A rodada que a agenda pediu segue em segundo plano (com a IA depois): termina antes de a fila vencer, senão ela pega a conexão.
  await new Promise((r) => setTimeout(r, 3000))
  await gw("/teste/vencer", {})
  let antes = (await gw("/meta/registro")).insights.length
  const deHora = await job()
  let novas = (await gw("/meta/registro")).insights.slice(antes)
  ok(deHora.corpo.conexoes === 1 && novas.length === 1 && novas[0].since === somar(hojeSP, -2) && novas[0].until === hojeSP, `rodada de hora reimporta os últimos 3 dias, até hoje (${deHora.corpo.conexoes} · ${JSON.stringify(novas)})`)
  await gw("/teste/vencer", { revisao: true })
  antes = (await gw("/meta/registro")).insights.length
  await job()
  novas = (await gw("/meta/registro")).insights.slice(antes)
  ok(novas.length === 1 && novas[0].since === somar(hojeSP, -27) && novas[0].until === hojeSP, `uma vez por dia, a revisão reimporta os últimos 28 dias (${JSON.stringify(novas)})`)

  // Token revogado na Meta → Autorização expirada → Reconectar sem escolher conta de novo.
  await gw("/meta/controle", { revogado: true })
  await gw("/teste/vencer", {})
  ok((await job()).corpo.falhas === 1, "token revogado: a rodada falha")
  await a.goto(`${APP}/`)
  ok(await visivel(a.getByText("A Meta Ads pediu nova autorização.")), "Início: a Meta Ads pediu nova autorização")
  await a.getByRole("link", { name: "Reconectar Meta Ads" }).click()
  await a.waitForURL(semPeriodo(/\/integrations$/))
  ok(await visivel(meta.getByText("Autorização expirada")), "Integrações: Autorização expirada")
  ok(await visivel(meta.getByText(`A Meta Ads pediu nova autorização. Os dados param em ${curto(hojeSP)}.`)), "e até quando há dado")
  await a.screenshot({ path: `${FOTOS}/14-meta-expirada.png` })
  await gw("/meta/controle", { revogado: false })
  await meta.getByRole("button", { name: "Reconectar Meta Ads" }).click()
  await a.getByRole("dialog").getByRole("button", { name: "Continuar com a Meta" }).click()
  await a.waitForURL(/\/meta\/dialog\//)
  await a.getByRole("link", { name: "Permitir" }).click()
  await a.waitForURL(/\/integrations/)
  ok(await visivel(a.getByText("Meta Ads reconectada. A sincronização recomeça em instantes.")), "reconectar com a mesma conta volta sem escolher conta")
  ok(!(await a.getByRole("dialog").isVisible()), "e sem diálogo aberto")
  ok(await esperarMeta(a, "Ativa"), "reconectada: Ativa")

  // Erro temporário da Meta → Erro com a nova tentativa → Tentar agora.
  await gw("/meta/controle", { falhar: true })
  await gw("/teste/vencer", {})
  await job()
  ok(await esperarMeta(a, "Erro", 10000), "erro da Meta: Erro")
  ok(await visivel(meta.getByText(/A última sincronização falhou às \d\d:\d\d\. Nova tentativa (às|amanhã às) \d\d:\d\d\./)), "erro: quando falhou e quando tenta de novo")
  await a.screenshot({ path: `${FOTOS}/14-meta-erro.png` })
  await gw("/meta/controle", { falhar: false })
  await meta.getByRole("button", { name: "Tentar agora a sincronização de Meta Ads" }).click()
  ok(await visivel(a.getByText("Sincronização da Meta Ads pedida.")), "Tentar agora")
  ok(await esperarMeta(a, "Ativa"), "Tentar agora sincroniza: Ativa")

  // Sair
  await a.getByRole("button", { name: /Menu da conta/ }).click()
  await a.getByRole("menuitem", { name: "Sair" }).click()
  await a.waitForURL(/\/entrar/)
  ok(true, "Sair leva a /entrar")

  // ── 4b. Entrar de verdade: o painel vira a barra lateral (PD-183) ───────────────────────────────────────────────
  {
    const antes = a.viewportSize()
    await a.setViewportSize({ width: 1440, height: 900 })
    await a.getByRole("heading", { name: "Entrar no The Growth OS" }).waitFor()
    await a.evaluate(() => (window.__semRecarga = true))
    // A conta demora um pouco a responder, para o botão "entrando" aparecer na foto.
    const devagar = async (rota) => {
      await new Promise((s) => setTimeout(s, 500))
      await rota.continue()
    }
    await a.route("**/api/eu", devagar)
    await a.getByLabel("E-mail").fill("arthur@teste.com")
    await a.locator("#entrar-senha").fill("senhaboa123")
    await a.getByRole("button", { name: "Entrar", exact: true }).click()
    const entrando = a.getByRole("button", { name: "Entrando…" })
    ok((await visivel(entrando, 3000)) && (await entrando.locator('[data-slot="barras-da-marca"]').count()) === 1, "entrando: as barras da marca no botão e o texto para o leitor de tela")
    await a.quadro({ path: `${FOTOS}/20-entrar-entrando.png` })
    await a.waitForFunction(() => window.__inicioDaTransicao !== undefined, null, { timeout: 10000 }).catch(() => {})
    const t0 = await a.evaluate(() => window.__inicioDaTransicao ?? performance.now())
    for (const t of [0, 150, 300, 600]) {
      await a.waitForFunction((alvo) => performance.now() >= alvo, t0 + t, { polling: 5 })
      await a.quadro({ path: `${FOTOS}/20-entrar-transicao-${String(t).padStart(3, "0")}.png` })
    }
    await a.unroute("**/api/eu", devagar)
    await a.waitForURL(semPeriodo(`${APP}/`))
    ok(await a.evaluate(() => window.__semRecarga === true && window.__transicoes === 1), "entrar abre o Início sem recarregar, com a View Transition do painel para a barra lateral (PD-183)")
    ok(await visivel(a.getByText("Administrador · Loja Teste")), "e a empresa aberta na barra lateral, sem recarga")
    ok(await ate(() => a.evaluate(() => !document.documentElement.dataset.transicao), 3000), "a transição termina e solta os nomes")
    await a.screenshot({ path: `${FOTOS}/20-entrar-inicio-1440.png` })
    await a.getByRole("button", { name: /Menu da conta/ }).click()
    await a.getByRole("menuitem", { name: "Sair" }).click()
    await a.waitForURL(/\/entrar/)
    if (antes) await a.setViewportSize(antes)
  }

  // Com movimento reduzido: o painel abre no quadro final e a entrada é a troca normal, sem transição.
  {
    const { ctx: ctxR, page: r } = await novaAba({ width: 1440, height: 900 }, { reducedMotion: "reduce" })
    await r.goto(`${APP}/entrar`)
    await r.getByRole("heading", { name: "Entrar no The Growth OS" }).waitFor()
    await r.locator('[data-slot="painel-da-marca"] rect').first().waitFor({ state: "attached" })
    await r.quadro({ path: `${FOTOS}/20-entrar-reduzido-0000.png` })
    ok(!(await r.locator("[data-desenhando]").count()) && (await barrasNoLugar(r)) === 3, "movimento reduzido: o painel abre direto no quadro final")
    await r.evaluate(() => (window.__semRecarga = true))
    await r.getByLabel("E-mail").fill("arthur@teste.com")
    await r.locator("#entrar-senha").fill("senhaboa123")
    await r.getByRole("button", { name: "Entrar", exact: true }).click()
    await r.waitForURL(semPeriodo(`${APP}/`))
    await r.getByText("Administrador · Loja Teste").waitFor()
    ok(await r.evaluate(() => window.__transicoes === 0 && window.__semRecarga === true), "movimento reduzido: entra sem transição (e sem recarregar)")
    await r.screenshot({ path: `${FOTOS}/20-entrar-reduzido-inicio.png` })
    await ctxR.close()
  }

  // ── 5. Aceitar convite com outra pessoa (20.3) ──────────────────────────────────────────────────────────────────
  const { ctx: ctxH, page: h } = await novaAba()
  await h.goto(linkConvite)
  await h.getByRole("heading", { name: "Arthur Brito convidou você para a Loja Teste como Membro." }).waitFor()
  ok(true, "convite sem sessão: quem convidou, empresa e perfil")
  await h.screenshot({ path: `${FOTOS}/20.3-convite.png` })
  await h.getByRole("link", { name: "Criar conta" }).click()
  await h.getByRole("heading", { name: "Criar conta" }).waitFor()
  await h.locator("#conta-email[readonly]").waitFor()
  ok((await h.getByLabel("E-mail").inputValue()) === "helena@teste.com", "criar conta pelo convite: e-mail do convite, travado")
  await h.getByLabel("Nome").fill("Helena Prado")
  await h.locator("#conta-senha").fill("helena1234")
  await h.getByRole("checkbox").click()
  const antesH2 = qtdEmails("helena@teste.com")
  await h.getByRole("button", { name: "Criar conta" }).click()
  await h.getByRole("heading", { name: "Confirme seu e-mail" }).waitFor()
  const conf = await esperarEmail("helena@teste.com", antesH2)
  const linkH = linkDo(conf)
  ok(Boolean(linkH?.includes("convite=")), "confirmação carrega o convite")
  await h.goto(linkH)
  await h.waitForURL(/\/convite\//)
  await h.getByRole("button", { name: "Aceitar convite" }).click()
  await h.waitForURL(semPeriodo(`${APP}/`))
  await h.getByText(/Meta Ads · Loja Teste Principal, atualizada até/).waitFor()
  ok(true, "aceitar entra na empresa do convite")
  ok(await visivel(h.getByText("Membro · Loja Teste")), "barra lateral: Membro · Loja Teste")
  await h.goto(`${APP}/settings?secao=users`)
  await h.getByText("pessoas do plano", { exact: false }).waitFor()
  ok(!(await h.getByRole("button", { name: "Convidar pessoa" }).isVisible()), "Membro não convida")
  ok(await visivel(h.getByRole("list", { name: /Pessoas e convites/ }).getByText("Helena Prado")), "Helena na lista")
  await h.goto(`${APP}/settings?secao=workspace`)
  await h.getByText("de 3 empresas do plano", { exact: false }).waitFor()
  ok(!(await h.getByRole("button", { name: "Adicionar empresa" }).isVisible()), "Membro não adiciona empresa")
  ok(await visivel(h.getByText("Grupo Teste", { exact: true })) && !(await h.getByRole("textbox", { name: "Espaço de trabalho" }).count()) && await visivel(h.getByText("Só quem criou o espaço de trabalho muda o nome.")), "Membro lê o nome novo do espaço, sem campo para mudar (PD-207)")
  const doMembro = await h.evaluate(async () => {
    const token = JSON.parse(localStorage.getItem("growthco:sessao") ?? "null")?.access_token
    const id = JSON.parse(localStorage.getItem("growthco:v4:conta") ?? "null")?.espacos?.[0]?.id
    const r = await fetch(`/api/espacos/${id}`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ nome: "Da Helena" }) })
    return { status: r.status, corpo: await r.json().catch(() => ({})) }
  })
  ok(doMembro.status === 403 && doMembro.corpo.erro === "sem_permissao", `API: quem não gerencia o espaço não renomeia, sem_permissao (${doMembro.status} ${doMembro.corpo.erro})`)
  await h.goto(`${APP}/integrations`)
  ok(await visivel(linhaMeta(h).getByText("Ativa")), "Membro vê a Meta Ads Ativa")
  ok(!(await linhaMeta(h).getByRole("button").count()), "e não conecta, troca nem desconecta")
  ok(await visivel(linhaIa(h).getByText("Conectado com a conta do espaço")) && await visivel(linhaModelo(h).getByText("Claude Opus 5.5", { exact: true })), "Membro vê a IA do espaço e o modelo")
  ok(!(await linhaIa(h).getByRole("button").count()) && !(await linhaModelo(h).getByRole("combobox").count()), "e não conecta, desconecta nem troca o modelo")

  // ── 5b. Gestão de acesso (L-020 · PD-053): o Administrador muda o perfil, reenvia e cancela convite e remove a pessoa;
  // o que muda vale na hora para ela, na tela e na API.
  {
    const { ctx: ctxAdm, page: adm } = await novaAba({ width: 1440, height: 900 })
    await adm.goto(`${APP}/entrar`)
    await adm.getByLabel("E-mail").fill("arthur@teste.com")
    await adm.locator("#entrar-senha").fill("senhaboa123")
    await adm.getByRole("button", { name: "Entrar", exact: true }).click()
    await adm.waitForURL(semPeriodo(`${APP}/`))
    await adm.goto(`${APP}/settings?secao=users`)
    const pessoas = adm.getByRole("list", { name: /Pessoas e convites/ })
    await pessoas.getByText("Helena Prado").waitFor()
    const perfilDaHelena = async (perfil) => {
      await pessoas.getByRole("combobox", { name: "Perfil de Helena Prado" }).click()
      await adm.getByRole("option", { name: perfil, exact: true }).click()
      return visivel(adm.getByText(`Helena Prado agora é ${perfil}.`))
    }
    ok(await perfilDaHelena("Administrador"), "trocar o perfil: Helena vira Administrador, com a nota")
    await h.goto(`${APP}/settings?secao=users`)
    ok(await visivel(h.getByRole("button", { name: "Convidar pessoa" })), "o perfil novo vale para Helena na hora: Administrador convida")
    ok(await perfilDaHelena("Membro"), "e volta a Membro")
    await h.reload()
    await h.getByText("pessoas do plano", { exact: false }).waitFor()
    ok(!(await h.getByRole("button", { name: "Convidar pessoa" }).isVisible()), "Membro de novo, Helena não convida")

    // Reenviar e cancelar convite.
    await adm.getByRole("button", { name: "Convidar pessoa" }).click()
    await adm.getByRole("dialog").getByLabel("E-mail").fill("bruno@teste.com")
    const antesB = qtdEmails("bruno@teste.com")
    await adm.getByRole("dialog").getByRole("button", { name: "Enviar convite" }).click()
    await adm.getByText("Convite enviado para bruno@teste.com.").waitFor()
    await esperarEmail("bruno@teste.com", antesB)
    await pessoas.getByRole("button", { name: "Reenviar convite para bruno@teste.com" }).click()
    ok(await visivel(adm.getByText("Reenviado há pouco. Tente de novo em um minuto.")) && qtdEmails("bruno@teste.com") === antesB + 1, "reenviar logo depois de enviar espera um minuto, sem e-mail repetido")
    await pessoas.getByRole("button", { name: "Cancelar convite para bruno@teste.com" }).click()
    ok(await visivel(adm.getByText("Convite para bruno@teste.com cancelado.")) && !(await pessoas.getByText("bruno@teste.com").count()), "cancelar o convite tira a linha")

    // Remover a Helena: a confirmação diz o que acontece, e o acesso some na hora.
    await pessoas.getByRole("button", { name: "Remover Helena Prado" }).click()
    const dRemover = adm.getByRole("dialog")
    ok(await visivel(dRemover.getByRole("heading", { name: "Remover Helena Prado?" })) && await visivel(dRemover.getByText(/deixa de acessar a Loja Teste/)), "remover pede confirmação e diz o que acontece")
    await dRemover.getByRole("button", { name: "Remover", exact: true }).click()
    ok(await visivel(adm.getByText("Helena Prado não acessa mais a Loja Teste.")) && !(await pessoas.getByText("Helena Prado").count()), "remover: a nota e a linha some")
    const semAcesso = await h.evaluate(async () => {
      const token = JSON.parse(localStorage.getItem("growthco:sessao") ?? "null")?.access_token
      const bruto = localStorage.getItem("growthco:v4:empresa") ?? ""
      let id = bruto
      try {
        id = JSON.parse(bruto)
      } catch {
        /* guardado sem aspas */
      }
      const r = await fetch(`/api/empresas/${id}/metas`, { headers: { Authorization: `Bearer ${token}` } })
      return { status: r.status, corpo: await r.json().catch(() => ({})) }
    })
    ok(semAcesso.status === 403 && semAcesso.corpo.erro === "sem_permissao", `API: Helena removida não lê mais a empresa (${semAcesso.status} ${semAcesso.corpo.erro})`)
    await h.goto(`${APP}/`)
    ok(await ate(async () => /\/onboarding/.test(h.url())), "Helena sem nenhuma empresa cai em /onboarding")
    await ctxAdm.close()
  }
  await ctxH.close()

  // ── 6. Recuperar senha (20.2) ────────────────────────────────────────────────────────────────────────────────────
  await a.getByLabel("E-mail").fill("arthur@teste.com")
  await a.getByRole("link", { name: "Esqueci a senha" }).click()
  await a.getByRole("heading", { name: "Recuperar senha" }).waitFor()
  ok((await a.getByLabel("E-mail").inputValue()) === "arthur@teste.com", "o e-mail digitado vem junto")
  const antesR = qtdEmails("arthur@teste.com")
  await a.getByRole("button", { name: "Enviar link" }).click()
  await a.getByText("Se houver conta com arthur@teste.com, o link chega em alguns minutos.").waitFor()
  ok(true, "recuperar: resposta neutra")
  const rec = await esperarEmail("arthur@teste.com", antesR)
  ok(rec.assunto === "Crie uma senha nova na The Growth", `assunto do recuperar (${rec.assunto})`)
  await a.goto(linkDo(rec))
  await a.getByRole("heading", { name: "Nova senha" }).waitFor()
  await a.getByLabel("Nova senha").waitFor()
  await a.screenshot({ path: `${FOTOS}/20.2-nova-senha.png` })
  await a.getByLabel("Nova senha").fill("senhanova456")
  await a.getByRole("button", { name: "Salvar senha" }).click()
  await a.waitForURL(semPeriodo(`${APP}/`))
  await a.getByText("Senha alterada.").waitFor()
  ok(true, "nova senha → Início com \"Senha alterada.\"")
  // O mesmo link não vale de novo
  await a.goto(linkDo(rec))
  await a.getByText("Este link não vale mais.").waitFor()
  ok(true, "link de senha nova usado não vale de novo")

  // Recuperar para e-mail sem conta: mesma resposta
  await a.goto(`${APP}/recuperar-senha`)
  await a.getByLabel("E-mail").fill("fantasma@teste.com")
  await a.getByRole("button", { name: "Enviar link" }).click()
  await a.getByText("Se houver conta com fantasma@teste.com", { exact: false }).waitFor()
  ok(true, "recuperar sem conta: a mesma resposta")

  // ── 6a. Desconectar o OpenRouter: sem a chave da plataforma, a IA para no espaço todo (PD-088) ──────────────────
  await a.goto(`${APP}/integrations?categoria=ia`)
  await ia.getByRole("button", { name: "Desconectar o OpenRouter" }).click()
  ok(await visivel(a.getByRole("dialog").getByText("A IA para de responder em todas as empresas do espaço até uma nova conexão.")), "desconectar o OpenRouter: a confirmação diz o que acontece")
  await a.getByRole("dialog").getByRole("button", { name: "Desconectar" }).click()
  ok(await visivel(a.getByText("OpenRouter desconectado do espaço.")) && await visivel(ia.getByText("Não conectado")), "desconectado: Não conectado")
  ok((await gw("/teste/contagem")).chaves_da_ia_cifradas === 0, "a chave do espaço sai do banco")
  await a.goto(`${APP}/performance`)
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  ok(await visivel(painel.getByText("Conecte o OpenRouter para a IA responder.")) && !(await painel.getByRole("textbox").count()), "Perguntar à IA com dado e sem a IA: conectar, sem campo de pergunta")
  await a.screenshot({ path: `${FOTOS}/05-ia-desconectada.png` })
  await painel.getByRole("button", { name: "Fechar" }).click()

  // ── 6b. Trocar a conta da Meta e desconectar ─────────────────────────────────────────────────────────────────────
  await a.goto(`${APP}/integrations`)
  await meta.getByRole("button", { name: "Trocar conta de Meta Ads" }).click()
  const dTroca = a.getByRole("dialog")
  await dTroca.getByText("Escolha a conta de anúncios da Loja Teste.").waitFor()
  ok(await dTroca.getByRole("button", { name: "Conta atual" }).isDisabled(), "trocar conta: a atual vem marcada e não se escolhe de novo")
  await dTroca.getByRole("radio", { name: /Loja Teste Marketplace/ }).click()
  await dTroca.getByRole("button", { name: "Trocar para esta conta" }).click()
  await dTroca.getByText("Importando o histórico de", { exact: false }).waitFor()
  await dTroca.getByRole("button", { name: "Concluir" }).click()
  ok(await ate(async () => { const t = await meta.textContent(); return t?.includes("Ativa") && t?.includes("Loja Teste Marketplace") }, 60000), "a conta nova sincroniza")
  const c2 = await gw("/teste/contagem")
  ok(!c2.dias.act_111 && c2.dias.act_333 > 0, `os dados da conta anterior saem quando a nova termina (${JSON.stringify(c2.dias)})`)
  await meta.getByRole("button", { name: "Desconectar Meta Ads" }).click()
  ok(await visivel(a.getByRole("dialog").getByText("O que já foi importado fica", { exact: false })), "desconectar: a confirmação diz o que acontece")
  await a.getByRole("dialog").getByRole("button", { name: "Desconectar" }).click()
  ok(await visivel(a.getByText("Meta Ads desconectada.")), "desconectar")
  ok(await visivel(meta.getByRole("button", { name: "Conectar Meta Ads" })), "a linha volta a Conectar")
  const c3 = await gw("/teste/contagem")
  ok(c3.dias.act_333 > 0 && c3.tokens_cifrados === 0, "desconectar apaga o token e mantém os dados")
  await a.goto(`${APP}/`)
  ok(await visivel(a.getByText("A Meta Ads está desconectada.")), "Início: desconectada, com o último dia")

  // ── 6c. Duas empresas no espaço (L-019 · PD-042 · PD-048): criar uma de leads, trocar e conferir que nada da outra
  // aparece; voltar traz o que era da primeira.
  {
    await a.goto(`${APP}/settings?secao=workspace`)
    await a.getByRole("button", { name: "Adicionar empresa" }).click()
    const dEmp = a.getByRole("dialog")
    await dEmp.getByLabel("Nome da empresa").fill("Clínica Teste")
    await dEmp.getByLabel("Segmento").fill("Saúde")
    await dEmp.getByRole("radio", { name: "Leads" }).click()
    await dEmp.getByRole("button", { name: "Criar empresa" }).click()
    ok(await visivel(a.getByText("Clínica Teste criada. Troque para ela no seletor de empresa.")), "Adicionar empresa: a segunda empresa do espaço")
    await a.goto(`${APP}/`)
    const trocarPara = async (nome) => {
      await a.getByRole("button", { name: /Trocar de empresa/ }).click()
      await a.getByRole("menuitemradio", { name: new RegExp(`^${nome}`) }).click()
      return visivel(a.getByRole("button", { name: `Empresa: ${nome}. Trocar de empresa` }))
    }
    ok(await trocarPara("Clínica Teste"), "trocar de empresa pelo seletor")
    ok(await visivel(a.getByText("Comece por aqui")) && !(await a.getByText("A Meta Ads está desconectada.").count()), "o Início da Clínica começa do zero, sem a fonte da Loja")
    await a.goto(`${APP}/performance`)
    await a.getByRole("heading", { level: 1 }).first().waitFor()
    ok(!(await a.getByText("Vendas · Prospecção").count()) && !(await a.getByText("Loja Teste Principal").count()), "o Desempenho da Clínica não mostra campanha nem conta da Loja")
    await a.goto(`${APP}/reports`)
    await a.getByRole("heading", { name: "Relatórios", level: 1 }).waitFor()
    // "Executivo semanal" também é o nome de um modelo, que a tela vazia oferece: a conferência é na lista.
    ok(!(await a.getByRole("list", { name: "Relatórios agendados" }).getByText("Executivo semanal", { exact: true }).count()), "nem os relatórios da Loja")
    ok(await trocarPara("Loja Teste"), "voltar para a Loja")
    await a.goto(`${APP}/`)
    ok(await visivel(a.getByText("A Meta Ads está desconectada.")), "a Loja volta com o que era dela")
  }

  // ── 7. Celular (390) ─────────────────────────────────────────────────────────────────────────────────────────────
  const { ctx: ctxM, page: m } = await novaAba({ width: 390, height: 844 })
  await m.goto(`${APP}/criar-conta`)
  await m.getByRole("heading", { name: "Criar conta" }).waitFor()
  await m.waitForTimeout(300)
  ok(!(await m.getByText("Digite seu nome.").isVisible()), "no celular, criar conta abre sem erro")
  const larg = await m.evaluate(() => document.documentElement.scrollWidth)
  ok(larg <= 390, `criar conta no celular sem rolagem lateral (${larg}px)`)
  await m.screenshot({ path: `${FOTOS}/20.1-celular.png`, fullPage: true })
  await ctxM.close()
  await ctxA.close()
} catch (e) {
  falhas.push(`erro: ${e.message}`)
  passos.push(`✗ parou: ${e.message.split("\n")[0]}`)
  for (const [nome, url] of [["app", APP], ["api", `${API}/api/saude`]]) {
    const vivo = await fetch(url, { signal: AbortSignal.timeout(3000) }).then((r) => `responde ${r.status}`, (e) => `não responde (${e.cause?.code ?? e.name})`)
    passos.push(`  · ${nome} ${vivo}`)
  }
  for (const [r, desde] of pendentes) passos.push(`  · sem resposta há ${Math.round((Date.now() - desde) / 1000)}s: ${r.method()} ${r.url()}`)
} finally {
  await browser.close()
}

passos.push(`  · caixas de conversa com o microfone (${comMicrofone.length}): ${comMicrofone.join(", ")}`)
console.log(passos.join("\n"))
// 410: o link revogado do dashboard; 429: o segundo "Enviar agora" no mesmo minuto. Os dois de propósito, e
// conferidos; em outro endereço, contam como erro.
const esperado = (t) =>
  /Failed to load resource: the server responded with a status of (400|401|403|404|409)\b/.test(t) ||
  (/status of 410\b/.test(t) && /\/api\/compartilhado\//.test(t)) ||
  (/status of 429\b/.test(t) && /\/api\/relatorios\/[\w-]+\/gerar\b/.test(t))
const relevantes = errosDeConsole.filter((t) => !esperado(t))
if (relevantes.length) console.log(`\nerros de console:\n${[...new Set(relevantes)].join("\n")}`)
console.log(`\n${falhas.length ? `${falhas.length} falha(s)` : "tudo passou"}`)
process.exit(falhas.length ? 1 : 0)
