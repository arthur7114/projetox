import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { createHash, randomBytes } from "node:crypto"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { criarCofre } from "../fontes/cofre.js"
import { contextoDaChaveDaIa, estadoDaIaDoEspaco } from "../ia/configuracao.js"
import { CONFERIR_CHAVE, MODELOS, PROVEDORES_DIRETOS, type ProvedorDireto } from "../ia/modelo.js"
import type { AppDaApi } from "../tipos.js"

// A IA do espaço (PD-088 · ADR-003 · PD-130 · PD-131): Integrações › Inteligência artificial.
//
//   GET    /api/espacos/:id/ia                      ligada? quem paga (origem), modelo que responde, catálogo, chaves,
//                                                   reserva da plataforma usada no mês, quem gerencia
//   PUT    /api/espacos/:id/ia/modelo               { modelo | null } (só quem gerencia o espaço)
//   POST   /api/espacos/:id/ia/conectar             { url } do login no OpenRouter (OAuth com PKCE, sem app a cadastrar)
//   GET    /api/ia/openrouter/retorno               volta do login no navegador → /integrations?ia=trocar&code&state
//   POST   /api/espacos/:id/ia/trocar               { code, state } com a sessão: troca o código pela chave, cifra e guarda
//   PUT    /api/espacos/:id/ia/chave                { chave } colada: conferida no OpenRouter antes de guardar
//   DELETE /api/espacos/:id/ia/chave                desconecta a chave própria (volta à da plataforma, se houver)
//   PUT    /api/espacos/:id/ia/chave/:provedor      { chave } da Anthropic ou da OpenAI: conferida no fornecedor antes
//   DELETE /api/espacos/:id/ia/chave/:provedor      tira a chave direta
//
// A chave nunca volta para o navegador. O estado do login leva o `code_verifier` cifrado (AES-256-GCM, CHAVE_DOS_TOKENS):
// o OpenRouter devolve o `state` como recebeu, e só a API lê o que está dentro. Tudo roda com a sessão de quem gerencia
// o espaço: a IA liga sem a chave secreta do banco (só CHAVE_DOS_TOKENS), antes de a Meta Ads estar configurada.

const Id = z.uuid()
const EscolhaDoModelo = z.object({ modelo: z.string().max(80).nullable() })
const ChaveColada = z.object({ chave: z.string().trim().min(20).max(300) })
const Troca = z.object({ code: z.string().min(4).max(500), state: z.string().min(10).max(2000) })

type EstadoDaIa = { espaco: string; pessoa: string; verificador: string; origem: string; expira: number }
type IaDoEspacoNoBanco = { modelo: string | null; gerencia: boolean; chave: { origem: string; em: string; por: string | null } | null }

export function rotasDaConfigDaIa(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const cofre = ambiente.chaveDosTokens ? criarCofre(ambiente.chaveDosTokens) : null
  const pessoa = (c: Context): string | undefined => (c.get("requestContext")?.get("user") as { id?: string } | undefined)?.id
  const origem = (c: Context): string | null => {
    if (ambiente.appUrl) return ambiente.appUrl
    const url = new URL(c.req.url)
    return url.hostname === "localhost" || url.hostname === "127.0.0.1" ? url.origin : null
  }

  /** O que a sessão diz do espaço (e se a pessoa é de lá). */
  const doEspaco = async (c: Context, espaco: string): Promise<IaDoEspacoNoBanco | Response> => {
    const { data, error } = await banco(c).rpc("ia_do_espaco", { p_espaco: espaco })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return data as IaDoEspacoNoBanco
  }

  app.get("/api/espacos/:espaco/ia", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    if (!espaco.success) return c.json({ erro: "nao_encontrado" }, 404)
    const d = await doEspaco(c, espaco.data)
    if (d instanceof Response) return d
    const db = banco(c)
    const [estado, diretas] = await Promise.all([estadoDaIaDoEspaco(ambiente, db, espaco.data), db.rpc("chaves_diretas_do_espaco", { p_espaco: espaco.data })])
    if (diretas.error) console.error("ia: chaves diretas", diretas.error.message)
    const pronta = estado.ia
    return c.json({
      ligada: !!pronta,
      // espaco (OpenRouter do espaço) · anthropic · openai · plataforma (a reserva) · nulo: desligada
      origem: pronta?.origem ?? null,
      motivo: estado.motivo,
      // O modelo que responde agora: o escolhido, ou o do fornecedor da única chave direta.
      modelo: pronta?.modelo ?? d.modelo ?? ambiente.ia.modeloPadrao,
      escolhido: d.modelo,
      padrao: ambiente.ia.modeloPadrao,
      modelos: MODELOS.map(({ id, nome, fornecedor, imagem, nota, direto }) => ({ id, nome, fornecedor, imagem, nota, provedor: direto?.provedor ?? null })),
      gerencia: d.gerencia,
      chave: d.chave,
      diretas: (diretas.data ?? []) as { provedor: ProvedorDireto; final: string | null; em: string; por: string | null }[],
      reserva: estado.reserva,
      plataforma: !!ambiente.ia.chavePadrao,
      // Guardar a chave do espaço pede a chave de cifrar (CHAVE_DOS_TOKENS) no servidor.
      podeConectar: !!cofre,
    })
  })

  app.put("/api/espacos/:espaco/ia/modelo", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    if (!espaco.success) return c.json({ erro: "nao_encontrado" }, 404)
    const p = EscolhaDoModelo.safeParse(await c.req.json().catch(() => null))
    if (!p.success || (p.data.modelo !== null && !MODELOS.some((m) => m.id === p.data.modelo))) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("escolher_modelo_da_ia", { p_espaco: espaco.data, p_modelo: p.data.modelo })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })

  app.post("/api/espacos/:espaco/ia/conectar", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    if (!espaco.success) return c.json({ erro: "nao_encontrado" }, 404)
    if (!cofre) return c.json({ erro: "ia_sem_configuracao" }, 503)
    const d = await doEspaco(c, espaco.data)
    if (d instanceof Response) return d
    if (!d.gerencia) return c.json({ erro: "sem_permissao" }, 403)
    const base = origem(c)
    const quem = pessoa(c)
    if (!base || !quem) return c.json({ erro: "ia_sem_configuracao" }, 503)
    const verificador = randomBytes(32).toString("base64url")
    const desafio = createHash("sha256").update(verificador).digest("base64url")
    const estado: EstadoDaIa = { espaco: espaco.data, pessoa: quem, verificador, origem: base, expira: Date.now() + 10 * 60_000 }
    const p = new URLSearchParams({
      callback_url: `${base}/api/ia/openrouter/retorno`,
      code_challenge: desafio,
      code_challenge_method: "S256",
      state: cofre.cifrar(JSON.stringify(estado)),
      key_label: "The Growth",
    })
    return c.json({ url: `${ambiente.ia.urlDeLogin}?${p}` })
  })

  // Volta do login no OpenRouter, no navegador (sem a sessão do app no cabeçalho): a API só devolve o código e o estado
  // para a tela, que chama /trocar com a sessão. Nada é guardado aqui.
  app.get("/api/ia/openrouter/retorno", (c) => {
    const codigo = c.req.query("code")
    const estado = c.req.query("state")
    if (!codigo) return c.redirect("/integrations?categoria=ia&ia=negado", 302)
    const p = new URLSearchParams({ categoria: "ia", ia: "trocar", code: codigo, state: estado ?? "" })
    return c.redirect(`/integrations?${p}`, 302)
  })

  app.post("/api/espacos/:espaco/ia/trocar", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    if (!espaco.success) return c.json({ erro: "nao_encontrado" }, 404)
    if (!cofre) return c.json({ erro: "ia_sem_configuracao" }, 503)
    const p = Troca.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    let estado: EstadoDaIa
    try {
      estado = JSON.parse(cofre.decifrar(p.data.state)) as EstadoDaIa
    } catch {
      return c.json({ erro: "login_vencido" }, 400)
    }
    // O login vale para quem o começou e para o espaço dele, por 10 minutos.
    if (estado?.espaco !== espaco.data || estado.pessoa !== pessoa(c) || !estado.verificador || estado.expira < Date.now()) return c.json({ erro: "login_vencido" }, 400)
    try {
      const r = await fetch(`${ambiente.ia.url}/auth/keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: p.data.code, code_verifier: estado.verificador, code_challenge_method: "S256" }),
      })
      const json = (await r.json().catch(() => null)) as { key?: string } | null
      if (!r.ok || !json?.key) {
        console.error("openrouter: troca do código", r.status)
        return c.json({ erro: "login_vencido" }, 400)
      }
      const { error } = await banco(c).rpc("guardar_chave_da_ia", { p_espaco: espaco.data, p_cifrado: cofre.cifrar(json.key, contextoDaChaveDaIa(espaco.data)), p_origem: "oauth" })
      if (error) {
        const e = erroDoBanco(error)
        return c.json({ erro: e.erro }, e.status)
      }
      return c.json({ ok: true })
    } catch (e) {
      console.error("openrouter: troca", e)
      return c.json({ erro: "ia_indisponivel" }, 502)
    }
  })

  app.put("/api/espacos/:espaco/ia/chave", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    if (!espaco.success) return c.json({ erro: "nao_encontrado" }, 404)
    if (!cofre) return c.json({ erro: "ia_sem_configuracao" }, 503)
    const p = ChaveColada.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const d = await doEspaco(c, espaco.data)
    if (d instanceof Response) return d
    if (!d.gerencia) return c.json({ erro: "sem_permissao" }, 403)
    // Confere a chave antes de guardar: o OpenRouter responde 401 a uma chave inválida ou revogada.
    try {
      const r = await fetch(`${ambiente.ia.url}/key`, { headers: { Authorization: `Bearer ${p.data.chave}` } })
      if (r.status === 401 || r.status === 403) return c.json({ erro: "chave_invalida" }, 400)
      if (!r.ok) return c.json({ erro: "ia_indisponivel" }, 502)
    } catch {
      return c.json({ erro: "ia_indisponivel" }, 502)
    }
    const { error } = await banco(c).rpc("guardar_chave_da_ia", { p_espaco: espaco.data, p_cifrado: cofre.cifrar(p.data.chave, contextoDaChaveDaIa(espaco.data)), p_origem: "colada" })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })

  app.delete("/api/espacos/:espaco/ia/chave", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    if (!espaco.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("remover_chave_da_ia", { p_espaco: espaco.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })

  // Chave direta da Anthropic ou da OpenAI (PD-130): a pessoa cola a chave da conta dela no fornecedor. Conferida lá antes
  // de guardar; cifrada e presa ao espaço e ao fornecedor. O final (4 caracteres) fica à vista para reconhecer a chave.
  const provedorDe = (c: Context): ProvedorDireto | null => {
    const p = c.req.param("provedor")
    return PROVEDORES_DIRETOS.includes(p as ProvedorDireto) ? (p as ProvedorDireto) : null
  }

  app.put("/api/espacos/:espaco/ia/chave/:provedor", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    const provedor = provedorDe(c)
    if (!espaco.success || !provedor) return c.json({ erro: "nao_encontrado" }, 404)
    if (!cofre) return c.json({ erro: "ia_sem_configuracao" }, 503)
    const p = ChaveColada.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const d = await doEspaco(c, espaco.data)
    if (d instanceof Response) return d
    if (!d.gerencia) return c.json({ erro: "sem_permissao" }, 403)
    try {
      const [url, init] = CONFERIR_CHAVE[provedor](p.data.chave)
      const r = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) })
      if (r.status === 401 || r.status === 403) return c.json({ erro: "chave_invalida" }, 400)
      if (!r.ok) return c.json({ erro: "ia_indisponivel" }, 502)
    } catch {
      return c.json({ erro: "ia_indisponivel" }, 502)
    }
    const final = p.data.chave.slice(-4)
    const { error } = await banco(c).rpc("guardar_chave_direta_da_ia", {
      p_espaco: espaco.data,
      p_provedor: provedor,
      p_cifrado: cofre.cifrar(p.data.chave, contextoDaChaveDaIa(espaco.data, provedor)),
      p_final: /^[A-Za-z0-9_-]{4}$/.test(final) ? final : null,
    })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })

  app.delete("/api/espacos/:espaco/ia/chave/:provedor", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    const provedor = provedorDe(c)
    if (!espaco.success || !provedor) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("remover_chave_direta_da_ia", { p_espaco: espaco.data, p_provedor: provedor })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })
}
