import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { createHash, randomBytes } from "node:crypto"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, bancoDoJob, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { criarCofre } from "../fontes/cofre.js"
import { iaDoEspaco } from "../ia/configuracao.js"
import { MODELOS } from "../ia/modelo.js"
import type { AppDaApi } from "../tipos.js"

// A IA do espaço (PD-088 · ADR-003): Integrações › Inteligência artificial.
//
//   GET    /api/espacos/:id/ia                      ligada? de onde vem a chave, modelo, catálogo, quem gerencia
//   PUT    /api/espacos/:id/ia/modelo               { modelo | null } (só quem gerencia o espaço)
//   POST   /api/espacos/:id/ia/conectar             { url } do login no OpenRouter (OAuth com PKCE, sem app a cadastrar)
//   GET    /api/ia/openrouter/retorno               volta do login: troca o código pela chave, cifra e guarda → /integrations
//   PUT    /api/espacos/:id/ia/chave                { chave } colada: conferida no OpenRouter antes de guardar
//   DELETE /api/espacos/:id/ia/chave                desconecta a chave própria (volta à da plataforma, se houver)
//
// A chave nunca volta para o navegador. O estado do login leva o `code_verifier` cifrado (AES-256-GCM, CHAVE_DOS_TOKENS):
// o OpenRouter devolve o `state` como recebeu, e só a API lê o que está dentro.

const Id = z.uuid()
const EscolhaDoModelo = z.object({ modelo: z.string().max(80).nullable() })
const ChaveColada = z.object({ chave: z.string().trim().min(20).max(300) })

type EstadoDaIa = { espaco: string; pessoa: string; verificador: string; origem: string; expira: number }
type IaDoEspacoNoBanco = { modelo: string | null; gerencia: boolean; chave: { origem: string; em: string; por: string | null } | null }

export function rotasDaConfigDaIa(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const job = ambiente.fontes ? bancoDoJob(ambiente, ambiente.fontes.chaveSecreta) : null
  const cofre = ambiente.fontes ? criarCofre(ambiente.fontes.chaveDosTokens) : null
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
    const pronta = await iaDoEspaco(ambiente, job, espaco.data)
    return c.json({
      ligada: !!pronta,
      origem: pronta?.origem ?? null,
      modelo: d.modelo ?? ambiente.ia.modeloPadrao,
      escolhido: d.modelo,
      padrao: ambiente.ia.modeloPadrao,
      modelos: MODELOS.map(({ id, nome, fornecedor, imagem, nota }) => ({ id, nome, fornecedor, imagem, nota })),
      gerencia: d.gerencia,
      chave: d.chave,
      plataforma: !!ambiente.ia.chavePadrao,
      // Guardar a chave do espaço pede a chave secreta do banco e a de cifrar.
      podeConectar: !!job && !!cofre,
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
    if (!job || !cofre) return c.json({ erro: "ia_sem_configuracao" }, 503)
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

  // Volta do login no OpenRouter, no navegador (sem a sessão do app no cabeçalho): quem e qual espaço vêm do estado
  // cifrado, e o banco confere de novo que a pessoa gerencia o espaço. O redirecionamento é relativo: mesmo endereço.
  app.get("/api/ia/openrouter/retorno", async (c) => {
    const para = (q: string) => c.redirect(`/integrations?ia=${q}`, 302)
    if (!job || !cofre) return para("falhou")
    let estado: EstadoDaIa
    try {
      estado = JSON.parse(cofre.decifrar(c.req.query("state") ?? "")) as EstadoDaIa
    } catch {
      return para("falhou")
    }
    if (!estado?.espaco || !estado.pessoa || !estado.verificador || estado.expira < Date.now()) return para("falhou")
    const codigo = c.req.query("code")
    if (!codigo) return para("negado")
    try {
      const r = await fetch(`${ambiente.ia.url}/auth/keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codigo, code_verifier: estado.verificador, code_challenge_method: "S256" }),
      })
      const json = (await r.json().catch(() => null)) as { key?: string } | null
      if (!r.ok || !json?.key) {
        console.error("openrouter: troca do código", r.status)
        return para("falhou")
      }
      const { error } = await job.rpc("ia_guardar_chave", { p_espaco: estado.espaco, p_pessoa: estado.pessoa, p_cifrado: cofre.cifrar(json.key), p_origem: "oauth" })
      if (error) {
        console.error("openrouter: guardar", error.message)
        return para("falhou")
      }
      return para("conectada")
    } catch (e) {
      console.error("openrouter: retorno", e)
      return para("falhou")
    }
  })

  app.put("/api/espacos/:espaco/ia/chave", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    if (!espaco.success) return c.json({ erro: "nao_encontrado" }, 404)
    if (!job || !cofre) return c.json({ erro: "ia_sem_configuracao" }, 503)
    const p = ChaveColada.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const d = await doEspaco(c, espaco.data)
    if (d instanceof Response) return d
    if (!d.gerencia) return c.json({ erro: "sem_permissao" }, 403)
    const quem = pessoa(c)
    if (!quem) return c.json({ erro: "sem_sessao" }, 401)
    // Confere a chave antes de guardar: o OpenRouter responde 401 a uma chave inválida ou revogada.
    try {
      const r = await fetch(`${ambiente.ia.url}/key`, { headers: { Authorization: `Bearer ${p.data.chave}` } })
      if (r.status === 401 || r.status === 403) return c.json({ erro: "chave_invalida" }, 400)
      if (!r.ok) return c.json({ erro: "ia_indisponivel" }, 502)
    } catch {
      return c.json({ erro: "ia_indisponivel" }, 502)
    }
    const { error } = await job.rpc("ia_guardar_chave", { p_espaco: espaco.data, p_pessoa: quem, p_cifrado: cofre.cifrar(p.data.chave), p_origem: "colada" })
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
}
