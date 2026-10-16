// Ponta a ponta no navegador contra o ambiente de subir.sh: contas (20 a 20.3 · PD-079), primeiro acesso (11) direto na
// empresa da pessoa, sem exemplos (PD-087), pessoas e convites (12 · PD-053 · PD-078), a IA do espaço pelo OpenRouter
// contra um OpenRouter de mentira (14 · PD-088), a Meta Ads de verdade contra uma Meta de mentira (14 · PD-043 · PD-055 ·
// PD-060) e o Perguntar à IA com imagem (05 · PD-089). Fotos em $E2E_CACHE/fotos.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs"
import { deflateSync, crc32 } from "node:zlib"
import { chromium } from "playwright-core"

const APP = "http://localhost:5173"
const AQUI = `${process.env.E2E_CACHE ?? "/tmp/thegrowth-e2e"}/`
const FOTOS = `${AQUI}fotos`
mkdirSync(FOTOS, { recursive: true })

const passos = []
const falhas = []
function ok(cond, regra) {
  passos.push(`${cond ? "✓" : "✗"} ${regra}`)
  if (!cond) falhas.push(regra)
}

const visivel = (l) => l.waitFor({ state: "visible", timeout: 8000 }).then(() => true, () => false)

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
const API = "http://localhost:4111"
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
const linhaMeta = (p) => p.locator('[data-slot="connections"] li').filter({ hasText: "Meta Ads" })
const linhaIa = (p) => p.locator('li[data-fonte="openrouter"]')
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

const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM ?? "/opt/pw-browsers/chromium" })
const errosDeConsole = []
async function novaAba(viewport = { width: 1280, height: 860 }) {
  const ctx = await browser.newContext({ viewport, locale: "pt-BR" })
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
  const page = await ctx.newPage()
  page.on("console", (m) => {
    if (m.type() === "error") errosDeConsole.push(m.text())
  })
  page.on("pageerror", (e) => errosDeConsole.push(String(e)))
  return { ctx, page }
}

try {
  // ── 1. Sem sessão, a shell leva a /entrar com o caminho de volta ──────────────────────────────────────────────
  const { ctx: ctxA, page: a } = await novaAba()
  await a.goto(`${APP}/goals`)
  await a.waitForURL(/\/entrar\?voltar=%2Fgoals/)
  ok(true, "sem sessão, /goals leva a /entrar?voltar=/goals")
  await a.getByRole("heading", { name: "Entrar" }).waitFor()
  await a.screenshot({ path: `${FOTOS}/20-entrar.png` })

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
  await a.waitForURL(/\/onboarding$/)
  await a.getByRole("heading", { name: "Configuração inicial" }).waitFor()
  ok(true, "confirmar o e-mail abre a sessão e leva à Configuração inicial")
  await a.screenshot({ path: `${FOTOS}/11-primeiro-acesso.png` })
  await a.getByLabel("Nome da empresa").fill("Loja Teste")
  await a.getByLabel("Segmento").fill("Vestuário")
  await a.getByRole("button", { name: "Criar empresa" }).click()
  await a.waitForURL(`${APP}/`)
  await a.getByText("A Loja Teste ainda não tem fonte conectada.").waitFor()
  ok(true, "empresa real: Início mostra a lacuna de fonte")
  ok(!(await a.getByText("Receita").first().isVisible().catch(() => false)), "empresa real: nenhum número do seed no Início")
  await a.screenshot({ path: `${FOTOS}/01-empresa-real.png` })

  // Outras telas de dado também dão lacuna; Formações abre
  await a.goto(`${APP}/goals`)
  await a.getByText("A Loja Teste ainda não tem fonte conectada.").waitFor()
  ok(await a.getByRole("heading", { name: "Metas" }).isVisible(), "Metas da empresa real: título + lacuna")
  await a.goto(`${APP}/learn`)
  ok(await a.getByRole("heading", { name: "Formações", level: 1 }).isVisible(), "Formações abre na empresa real")
  await a.goto(`${APP}/integrations`)
  const semFonte = await visivel(a.getByText("Nenhuma fonte conectada na Loja Teste."))
  ok(semFonte, "Integrações da empresa real: nenhuma fonte conectada")
  if (!semFonte) passos.push(`  · empresa ${await a.evaluate(() => localStorage.getItem("growthco:v4:empresa"))} · trocas: ${await a.evaluate(() => localStorage.getItem("e2e:trocas"))} · /api/eu: ${await a.evaluate(() => localStorage.getItem("e2e:eu"))}`)
  ok((await a.locator('[data-slot="connections"] li').filter({ hasText: /Em breve$/ }).count()) === 7, "fontes sem conector: Google Ads, GA4, lojas e CRMs em breve (PD-095)")
  await a.screenshot({ path: `${FOTOS}/14-integracoes-real.png` })

  // Perguntar à IA sem dado e sem a IA ligada (PD-088): quem gerencia o espaço vai conectar o OpenRouter.
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  const painelSemDado = a.getByRole("complementary", { name: "Perguntar à IA" })
  ok(await visivel(painelSemDado.getByText("Ainda não há dado da Loja Teste para ler.", { exact: false })), "Perguntar à IA sem dado na empresa real")
  ok(await visivel(painelSemDado.getByText("Conecte o OpenRouter para a IA responder.")), "e sem a IA ligada: quem gerencia conecta o OpenRouter")
  await a.screenshot({ path: `${FOTOS}/05-ia-desligada.png` })
  await painelSemDado.getByRole("link", { name: "Conectar o OpenRouter" }).click()
  await a.waitForURL(/\/integrations\?categoria=ia$/)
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
  ok(await visivel(ia.getByText("Conectado com a conta do espaço")) && await visivel(ia.getByText(/^Desde \d+ \w+ · por Arthur Brito$/)), "a linha: conectado com a conta do espaço, desde quando e por quem")
  ok(await visivel(ia.getByText("Padrão da plataforma (GPT-6.1 Sol)")), "modelo: o padrão da plataforma")
  ok((await gw("/teste/contagem")).chaves_da_ia_cifradas === 1, "a chave do OpenRouter fica cifrada no banco")
  await a.screenshot({ path: `${FOTOS}/14-ia-conectada.png` })
  // Com a IA ligada, o painel só diz o que falta: o dado
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  ok(await visivel(painelSemDado.getByText("Ainda não há dado da Loja Teste para ler.", { exact: false })) && !(await painelSemDado.getByText("Conecte o OpenRouter").isVisible()), "com a IA ligada, o painel diz só que falta o dado")
  await painelSemDado.getByRole("button", { name: "Fechar" }).click()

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

  // Plano e Espaço
  await a.goto(`${APP}/settings?secao=billing`)
  ok(await visivel(a.getByText("Pessoas: 2 de 5")), "Plano: pessoas 2 de 5")
  await a.goto(`${APP}/settings?secao=workspace`)
  ok(await visivel(a.getByRole("button", { name: "Adicionar empresa" })), "quem criou o espaço vê Adicionar empresa (PD-078)")
  await a.screenshot({ path: `${FOTOS}/12-espaco-real.png` })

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
  const janelas = (await gw("/meta/registro")).insights
  ok(janelas[0]?.since === inicioEsperado && janelas.at(-1)?.until === hojeSP, `histórico de 13 meses até hoje (${janelas[0]?.since} a ${janelas.at(-1)?.until})`)
  ok(janelas.length > 1 && janelas.every((j) => dias(j.since, j.until) <= 30 && j.level === "ad" && j.time_increment === "1"), `em janelas de até 30 dias, por anúncio e dia (${janelas.length})`)
  const c1 = await gw("/teste/contagem")
  ok(c1.dias.act_111 > 0 && c1.so_nome === 3, `métricas por dia e o nome da campanha arquivada (${JSON.stringify(c1)})`)
  ok(c1.tokens_cifrados === 1, "o token da Meta fica cifrado no banco")
  // ── 4c. As telas da empresa real lendo a Meta Ads (fase 3 · PD-083) ───────────────────────────────────────────
  // A Meta de mentira faz a Prospecção gastar 60% mais nos últimos 7 dias com as mesmas compras.
  // A IA que roda sozinha (fase 4 · PD-084): o job, depois das rodadas, lê os achados que abriram e escreve os Insights.
  const comIa = await job()
  ok(comIa.corpo.leituras >= 3 && comIa.corpo.insights === 1, `job: a leitura dos achados de Precisa de ação e os Insights do dia (${JSON.stringify(comIa.corpo)})`)
  const doJob = (await openrouter()).chamadas.filter((r) => r.ferramentas.includes("escrever_leitura") || r.ferramentas.includes("escrever_insights"))
  const chaveDoEspaco = doJob[0]?.chave
  ok(doJob.length >= 4 && doJob.every((r) => r.modelo === "openai/gpt-6.1-sol" && r.chave === chaveDoEspaco && r.usoIncluido && r.titulo === "The Growth") && chaveDoEspaco?.startsWith("sk-or-v1-espaco-"), `a IA do job usa a chave do espaço e o modelo padrão, pedindo o custo (${JSON.stringify(doJob.map((r) => [r.modelo, r.usoIncluido]))})`)
  await a.goto(`${APP}/`)
  ok(await visivel(a.getByText(/Meta Ads · Loja Teste Principal · atualizada até \d\d:\d\d de hoje/)), "Início: a fonte atualizada até a hora de hoje (PD-082)")
  ok(await visivel(a.getByRole("heading", { name: "Precisa de ação" })), "Início real: Precisa de ação")
  ok(await visivel(a.getByRole("link", { name: "CPA +60% na Prospecção" })), "achado D2: CPA +60% na Prospecção")
  ok(await visivel(a.getByText(/Conversões: [\d.]+ (até o dia \d+\. No ritmo atual, [\d.]+ no fim do mês|nos últimos 7 dias)\./)), "Início real: a frase do ritmo (do mês, ou dos 7 dias no dia 1)")
  ok(await visivel(a.getByText("leitura por IA")), "Início: Insights com a leitura da IA (PD-068 · PD-084)")
  ok(await visivel(a.getByRole("link", { name: /com o menor CPA$/ })), "Pode melhorar: o que a IA leu, ligado à campanha")
  ok(await visivel(a.getByText("CTR estável")), "Indo bem")
  await a.screenshot({ path: `${FOTOS}/01-empresa-real-meta.png`, fullPage: true })

  await a.goto(`${APP}/performance`)
  // Os últimos 7 dias sempre têm dado na Meta de mentira (o mês de hoje pode estar no dia 1).
  await a.getByRole("button", { name: "Período" }).click()
  await a.getByRole("menuitemradio", { name: "Últimos 7 dias" }).click()
  const campanhas = a.getByRole("table", { name: /Campanhas da Meta Ads/ })
  await campanhas.waitFor()
  ok(await visivel(campanhas.getByRole("link", { name: "Prospecção", exact: true })) && await visivel(campanhas.getByRole("link", { name: "Remarketing", exact: true })), "Desempenho real: as campanhas da conta")
  ok(await visivel(campanhas.getByRole("link", { name: /Investigar: .*Prospecção/ })), "a campanha com achado tem o ⚠")
  await campanhas.getByRole("button", { name: /Expandir Prospecção/ }).click()
  await campanhas.getByRole("button", { name: /Expandir Interesses/ }).click()
  ok(await visivel(campanhas.getByText("Vídeo 1")), "campanha → conjunto → anúncio")
  await a.screenshot({ path: `${FOTOS}/02-desempenho-real.png`, fullPage: true })
  await campanhas.getByRole("link", { name: "Prospecção", exact: true }).click()
  await a.waitForURL(/\/performance\/campaigns\/111-c1$/)
  ok(await visivel(a.getByRole("heading", { name: "Prospecção", level: 1 })), "detalhe da campanha")
  ok(await visivel(a.getByRole("region", { name: "Achados da campanha" }).getByRole("link", { name: "CPA +60% na Prospecção" })), "os achados da campanha")
  ok(await visivel(a.getByRole("table", { name: /Conjuntos de anúncios de Prospecção/ }).getByText("Interesses")), "os conjuntos da campanha")
  await a.screenshot({ path: `${FOTOS}/02.3-campanha-real.png`, fullPage: true })

  await a.goto(`${APP}/goals`)
  ok(await visivel(a.getByText(/Nenhuma meta em \w+/)), "Metas real: sem meta no mês")
  await a.getByRole("button", { name: "Nova meta" }).click()
  const dMeta = a.getByRole("dialog")
  await dMeta.getByRole("combobox", { name: "Métrica" }).click()
  await a.getByRole("option", { name: "CPA" }).click()
  await dMeta.getByLabel("Alvo").fill("10")
  await dMeta.getByRole("button", { name: "Criar meta" }).click()
  ok(await visivel(a.getByText("Meta de CPA criada: R$\u00a010,00.")), "Membro ou Administrador cria a meta (Q81 A)")
  ok(await visivel(a.getByRole("table", { name: /Metas de/ }).getByText("R$\u00a010,00")), "a meta na tabela, com o alvo")
  await a.screenshot({ path: `${FOTOS}/07-metas-real.png`, fullPage: true })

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
  // O espaço escolhe o modelo (PD-088): vale para a próxima pergunta, em todas as empresas do espaço.
  await a.goto(`${APP}/integrations?categoria=ia`)
  await ia.getByRole("combobox", { name: "Modelo" }).click()
  await a.getByRole("option", { name: /^Claude Opus 5\.5/ }).click()
  ok(await visivel(a.getByText("A IA do espaço passa a responder com Claude Opus 5.5.")), "trocar o modelo do espaço para Claude Opus 5.5")
  await a.reload()
  ok(await visivel(ia.getByRole("combobox", { name: "Modelo" }).getByText("Claude Opus 5.5", { exact: true })), "o modelo escolhido fica salvo")
  await a.screenshot({ path: `${FOTOS}/14-ia-modelo.png` })
  await a.goto(`${APP}/performance`)
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  const painel = a.getByRole("complementary", { name: "Perguntar à IA" })
  ok(await visivel(painel.getByText("Claude Opus 5.5 responde · 1 crédito por resposta com dado")), "o rodapé diz o modelo que responde e o custo")
  const campo = painel.getByRole("textbox", { name: "Pergunte sobre os dados desta tela" })
  await campo.fill("por que o CPA subiu?")
  await campo.press("Enter")
  ok(await visivel(painel.getByText(/CPA R\$ [\d.,]+ em .+ vs .+/)), "Perguntar à IA: a resposta com o CPA lido da Meta Ads")
  ok(await visivel(painel.getByText("Consultou Meta Ads e achados")), "e o que a IA consultou")
  ok(await ate(async () => (await gw("/teste/uso")).perguntar?.creditos === 1), "a resposta com dado gasta 1 crédito, no servidor (PD-064)")
  await campo.fill("quais as vendas da loja?")
  await campo.press("Enter")
  ok(await visivel(painel.getByText("A loja não está conectada", { exact: false })), "fora das fontes: diz o que falta")
  ok(await ate(async () => (await gw("/teste/uso")).perguntar?.n === 2), "a resposta sem dado entra na medição")
  const uso = await gw("/teste/uso")
  ok(uso.perguntar.creditos === 1 && uso.leitura?.n >= 3 && uso.insights?.n === 1 && uso.perguntar.custo > 0, `e não gasta crédito; leitura e Insights medidos, sem crédito, com o custo do OpenRouter (${JSON.stringify(uso)})`)
  const reg = (await openrouter()).chamadas.filter((r) => r.ferramentas.includes("responder"))
  ok(reg.length > 0 && reg.every((r) => r.modelo === "anthropic/claude-opus-5.5" && r.chave === chaveDoEspaco && r.stream && r.usoIncluido && r.temperatura === null && [null, "auto"].includes(r.escolha) && r.cache), `o modelo do espaço, com a chave do espaço, em stream, com cache e sem ferramenta forçada (${JSON.stringify(reg.map((r) => [r.modelo, r.escolha, r.cache]))})`)
  ok(reg.some((r) => r.raciocinios.some((x) => x?.startsWith("assinatura-"))), "na mesma resposta, o raciocínio volta assinado")
  const novaPergunta = reg.at(-1)
  ok(novaPergunta.raciocinios.length === 0 && novaPergunta.papeis.join(" ") === "system user assistant user", `a pergunta nova leva o histórico em texto, sem raciocínio de outra resposta (${novaPergunta.papeis.join(" ")})`)
  await a.screenshot({ path: `${FOTOS}/05-perguntar-real.png` })

  // Uma pergunta com o print das campanhas (PD-089): a imagem vai ao modelo e fica no histórico.
  writeFileSync(`${FOTOS}/campanhas.png`, png(320, 180))
  await painel.locator('input[type="file"]').setInputFiles(`${FOTOS}/campanhas.png`)
  ok(await visivel(painel.getByRole("button", { name: "Tirar campanhas.png" })), "a imagem escolhida aparece em miniatura")
  await campo.fill("o que este print mostra?")
  await campo.press("Enter")
  ok(await visivel(painel.getByText(/No print: investimento de R\$ 1\.234 e 56 compras \(1 imagem lida\)\. Na Meta Ads, CPA R\$/), 20000), "a resposta lê o print e compara com a Meta Ads")
  const comImagem = (await openrouter()).chamadas.filter((r) => r.ferramentas.includes("responder") && r.imagens > 0)
  ok(comImagem.length > 0 && comImagem.every((r) => r.imagens === 1 && r.imagensComDado === 1), `o modelo recebe a imagem (image_url com o dado) (${JSON.stringify(comImagem.map((r) => [r.imagens, r.imagensComDado]))})`)
  ok(await visivel(painel.getByRole("link", { name: "Abrir campanhas.png" })), "a imagem fica na pergunta, no histórico")
  ok(await ate(async () => (await gw("/teste/uso")).perguntar?.creditos === 2), "a resposta com o print gasta 1 crédito, como qualquer resposta com dado")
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

  await a.goto(`${APP}/settings?secao=creditos`)
  ok(await visivel(a.getByRole("region", { name: "Saldo" }).getByText("298", { exact: true })), "Créditos de IA: o saldo do espaço no banco (300 − 2)")
  ok(await visivel(a.getByRole("region", { name: /Consumo em/ }).getByText("Perguntar à IA")), "consumo por funcionalidade")
  await a.getByRole("button", { name: "Comprar créditos" }).click()
  await a.getByRole("dialog").getByRole("button", { name: /^Pedir 100 créditos por R\$\s50$/ }).click()
  ok(await visivel(a.getByText("Pedido de 100 créditos enviado.", { exact: false })), "Comprar créditos vira um pedido ao time (Q87 A)")
  ok((await esperarEmail("time@thegrowth.teste", 0)).assunto.startsWith("Pedido de 100 créditos"), "o time recebe o pedido por e-mail")
  await a.screenshot({ path: `${FOTOS}/12-creditos-real.png`, fullPage: true })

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
  await a.waitForURL(/\/integrations$/)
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
  await h.waitForURL(`${APP}/`)
  await h.getByText(/Meta Ads · Loja Teste Principal · atualizada até/).waitFor()
  ok(true, "aceitar entra na empresa do convite")
  ok(await visivel(h.getByText("Membro · Loja Teste")), "barra lateral: Membro · Loja Teste")
  await h.goto(`${APP}/settings?secao=users`)
  await h.getByText("pessoas do plano", { exact: false }).waitFor()
  ok(!(await h.getByRole("button", { name: "Convidar pessoa" }).isVisible()), "Membro não convida")
  ok(await visivel(h.getByRole("list", { name: /Pessoas e convites/ }).getByText("Helena Prado")), "Helena na lista")
  await h.goto(`${APP}/settings?secao=workspace`)
  await h.getByText("de 3 empresas do plano.", { exact: false }).waitFor()
  ok(!(await h.getByRole("button", { name: "Adicionar empresa" }).isVisible()), "Membro não adiciona empresa")
  await h.goto(`${APP}/integrations`)
  ok(await visivel(linhaMeta(h).getByText("Ativa")), "Membro vê a Meta Ads Ativa")
  ok(!(await linhaMeta(h).getByRole("button").count()), "e não conecta, troca nem desconecta")
  ok(await visivel(linhaIa(h).getByText("Conectado com a conta do espaço")) && await visivel(linhaIa(h).getByText("Claude Opus 5.5", { exact: true })), "Membro vê a IA do espaço e o modelo")
  ok(!(await linhaIa(h).getByRole("button").count()) && !(await linhaIa(h).getByRole("combobox").count()), "e não conecta, desconecta nem troca o modelo")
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
  await a.waitForURL(`${APP}/`)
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
} finally {
  await browser.close()
}

console.log(passos.join("\n"))
const relevantes = errosDeConsole.filter((t) => !/Failed to load resource: the server responded with a status of (400|401|403|404|409)/.test(t))
if (relevantes.length) console.log(`\nerros de console:\n${[...new Set(relevantes)].join("\n")}`)
console.log(`\n${falhas.length ? `${falhas.length} falha(s)` : "tudo passou"}`)
process.exit(falhas.length ? 1 : 0)
