// Ponta a ponta no navegador contra o ambiente de subir.sh: contas (20 a 20.3 · PD-077), primeiro acesso (11), empresa
// real ao lado dos exemplos (PD-078), pessoas e convites (12 · PD-053 · PD-076). Fotos em $E2E_CACHE/fotos.
import { readFileSync, mkdirSync } from "node:fs"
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

const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM ?? "/opt/pw-browsers/chromium" })
const errosDeConsole = []
async function novaAba(viewport = { width: 1280, height: 860 }) {
  const ctx = await browser.newContext({ viewport, locale: "pt-BR" })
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
  ok(await visivel(a.getByText("Nenhuma fonte conectada na Loja Teste.")), "Integrações da empresa real: fontes em breve")
  await a.screenshot({ path: `${FOTOS}/14-integracoes-real.png` })

  // Perguntar à IA sem dado
  await a.getByRole("button", { name: "Perguntar à IA" }).click()
  ok(await a.getByText("Ainda não há dado da Loja Teste para ler.", { exact: false }).isVisible(), "Perguntar à IA sem dado na empresa real")
  await a.getByRole("complementary", { name: "Perguntar à IA" }).getByRole("button", { name: "Fechar" }).click()

  // Seletor: empresa real + exemplos
  await a.getByRole("button", { name: /Empresa: Loja Teste/ }).click()
  ok(await visivel(a.getByText("Exemplos")), "seletor tem o grupo Exemplos")
  ok(await visivel(a.getByText(/Exemplo · Vestuário/)), "Norte marcada como exemplo")
  await a.screenshot({ path: `${FOTOS}/pd078-seletor.png` })
  await a.getByRole("menuitemradio", { name: /Norte/ }).click()
  await a.waitForLoadState("load")
  await a.getByRole("button", { name: /Empresa: Norte/ }).waitFor()
  await a.goto(`${APP}/`)
  ok(!(await a.getByText("ainda não tem fonte conectada").isVisible().catch(() => false)), "no exemplo Norte, o Início de sempre (sem lacuna)")
  await a.screenshot({ path: `${FOTOS}/01-exemplo-norte.png` })
  // Volta para a empresa real
  await a.getByRole("button", { name: /Empresa: Norte/ }).click()
  await a.getByRole("menuitemradio", { name: /Loja Teste/ }).click()
  await a.getByRole("button", { name: /Empresa: Loja Teste/ }).waitFor()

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
  ok(await visivel(a.getByRole("button", { name: "Adicionar empresa" })), "quem criou o espaço vê Adicionar empresa (PD-076)")
  await a.screenshot({ path: `${FOTOS}/12-espaco-real.png` })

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
  await h.getByText("A Loja Teste ainda não tem fonte conectada.").waitFor()
  ok(true, "aceitar entra na empresa do convite")
  ok(await visivel(h.getByText("Membro · Loja Teste")), "barra lateral: Membro · Loja Teste")
  await h.goto(`${APP}/settings?secao=users`)
  await h.getByText("pessoas do plano", { exact: false }).waitFor()
  ok(!(await h.getByRole("button", { name: "Convidar pessoa" }).isVisible()), "Membro não convida")
  ok(await visivel(h.getByRole("list", { name: /Pessoas e convites/ }).getByText("Helena Prado")), "Helena na lista")
  await h.goto(`${APP}/settings?secao=workspace`)
  await h.getByText("de 3 empresas do plano.", { exact: false }).waitFor()
  ok(!(await h.getByRole("button", { name: "Adicionar empresa" }).isVisible()), "Membro não adiciona empresa")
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
