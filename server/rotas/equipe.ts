import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { enviarConvite } from "../email.js"
import type { AppDaApi } from "../tipos.js"

// Espaço, empresas, pessoas e convites (Configurações › Espaço de trabalho, Usuários e perfis e Plano · PD-053 · PD-078 ·
// PD-207).
// Perfil, limite do plano e isolamento ficam nas funções do banco; aqui, validação de entrada e o e-mail do convite.

const Id = z.uuid()
const Perfil = z.enum(["administrador", "membro"])
const NovoConvite = z.object({ email: z.string().trim().max(254), perfil: Perfil.default("membro") })
const NovaEmpresa = z.object({ nome: z.string().trim().min(1).max(80), segmento: z.string().trim().max(120).optional(), vocabulario: z.enum(["venda", "lead", "conversa"]).default("venda") })
const TrocaDePerfil = z.object({ perfil: Perfil })
// O nome do espaço de trabalho: obrigatório, até 80 caracteres, sem espaço nas pontas (PD-207).
const NomeDoEspaco = z.object({ nome: z.string().trim().min(1).max(80) })

type ConviteVisto = { empresa: string; convidado_por: string | null; perfil: "administrador" | "membro"; email: string }

export function rotasDaEquipe(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const corpo = async (c: Context) => c.req.json().catch(() => null)

  /** Endereço do app no link do e-mail (ver `enderecoDoApp` em ambiente.ts). */
  const origem = (c: Context): string | null => {
    if (ambiente.appUrl) return ambiente.appUrl
    const url = new URL(c.req.url)
    return url.hostname === "localhost" || url.hostname === "127.0.0.1" ? url.origin : null
  }

  /** Lê o convite pelo token recém-gerado e manda o e-mail; `false` se não saiu. */
  const mandar = async (c: Context, token: string): Promise<boolean> => {
    const base = origem(c)
    const { data } = await banco(c).rpc("ver_convite", { p_token: token })
    const visto = (data as ConviteVisto[] | null)?.[0]
    if (!base || !visto) return false
    return enviarConvite(ambiente, { para: visto.email, empresa: visto.empresa, convidadoPor: visto.convidado_por, perfil: visto.perfil, link: `${base}/convite/${token}` })
  }

  app.get("/api/empresas/:empresa/equipe", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("equipe", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json(data)
  })

  // Sem e-mail configurado o convite não é criado: um convite que não chega ocuparia vaga sem ninguém saber dele.
  app.post("/api/empresas/:empresa/convites", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const dados = NovoConvite.safeParse(await corpo(c))
    if (!empresa.success || !dados.success) return c.json({ erro: "dados_invalidos" }, 400)
    if (!ambiente.email || !origem(c)) return c.json({ erro: "email_sem_configuracao" }, 503)
    const { data, error } = await banco(c).rpc("convidar", { p_empresa: empresa.data, p_email: dados.data.email, p_perfil: dados.data.perfil })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    // Criado e não enviado: a linha aparece como pendente e "Reenviar" tenta de novo.
    if (!(await mandar(c, data as string))) return c.json({ erro: "email_nao_enviado" }, 502)
    return c.json({ ok: true }, 201)
  })

  app.post("/api/convites/:convite/reenviar", autenticado, async (c) => {
    const convite = Id.safeParse(c.req.param("convite"))
    if (!convite.success) return c.json({ erro: "nao_encontrado" }, 404)
    if (!ambiente.email || !origem(c)) return c.json({ erro: "email_sem_configuracao" }, 503)
    const { data, error } = await banco(c).rpc("reenviar_convite", { p_convite: convite.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    if (!(await mandar(c, data as string))) return c.json({ erro: "email_nao_enviado" }, 502)
    return c.json({ ok: true })
  })

  app.post("/api/convites/:convite/cancelar", autenticado, async (c) => {
    const convite = Id.safeParse(c.req.param("convite"))
    if (!convite.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("cancelar_convite", { p_convite: convite.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })

  app.patch("/api/empresas/:empresa/membros/:pessoa", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const pessoa = Id.safeParse(c.req.param("pessoa"))
    const dados = TrocaDePerfil.safeParse(await corpo(c))
    if (!empresa.success || !pessoa.success || !dados.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { error } = await banco(c).rpc("trocar_perfil", { p_empresa: empresa.data, p_pessoa: pessoa.data, p_perfil: dados.data.perfil })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })

  app.delete("/api/empresas/:empresa/membros/:pessoa", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const pessoa = Id.safeParse(c.req.param("pessoa"))
    if (!empresa.success || !pessoa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("remover_membro", { p_empresa: empresa.data, p_pessoa: pessoa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })

  // Sair da empresa (PD-102): qualquer pessoa, menos o último Administrador dela.
  app.post("/api/empresas/:empresa/sair", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { error } = await banco(c).rpc("sair_da_empresa", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })

  // Arquivar e desarquivar (PD-102): só quem gerencia o espaço; o banco confere, guarda 30 dias e libera a vaga.
  for (const [rota, funcao] of [["arquivar", "arquivar_empresa"], ["desarquivar", "desarquivar_empresa"]] as const) {
    app.post(`/api/empresas/:empresa/${rota}`, autenticado, async (c) => {
      const empresa = Id.safeParse(c.req.param("empresa"))
      if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
      const { error } = await banco(c).rpc(funcao, { p_empresa: empresa.data })
      if (error) {
        const e = erroDoBanco(error)
        return c.json({ erro: e.erro }, e.status)
      }
      return c.json({ ok: true })
    })
  }

  // Empresa nova no espaço: só quem gerencia o espaço (PD-078), até o limite do plano.
  app.post("/api/espacos/:espaco/empresas", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    const dados = NovaEmpresa.safeParse(await corpo(c))
    if (!espaco.success || !dados.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("criar_empresa", { p_espaco: espaco.data, p_nome: dados.data.nome, p_segmento: dados.data.segmento ?? null, p_vocabulario: dados.data.vocabulario })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ empresa: data as string }, 201)
  })

  // Renomear o espaço de trabalho: só quem gerencia o espaço, a mesma regra de quem cria empresa (PD-078 · PD-207).
  app.patch("/api/espacos/:espaco", autenticado, async (c) => {
    const espaco = Id.safeParse(c.req.param("espaco"))
    const dados = NomeDoEspaco.safeParse(await corpo(c))
    if (!espaco.success || !dados.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("renomear_espaco", { p_espaco: espaco.data, p_nome: dados.data.nome })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json(data as { id: string; nome: string })
  })
}
