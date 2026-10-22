import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import type { AppDaApi } from "../tipos.js"

// Conta: quem está logado, primeiro acesso e convites (ADR-002 › fase 1). Cada rota chama uma função do banco
// com a sessão da pessoa; perfil, limite do plano e isolamento entre empresas ficam lá, testados em
// scripts/db-test. O token do convite vai no corpo, não na URL, para não cair em log de acesso.

const PrimeiroAcesso = z.object({
  nomeEmpresa: z.string().trim().min(1).max(80),
  segmento: z.string().trim().max(120).optional(),
  vocabulario: z.enum(["venda", "lead", "conversa"]).default("venda"),
})

const Exclusao = z.object({ email: z.string().trim().max(254), comEspacos: z.boolean().default(false) })

const Convite = z.object({ token: z.string().min(16).max(128) })

export function rotasDaConta(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const publico = createAuthMiddleware({ mastra, requiresAuth: false })

  // Pessoa, espaços e empresas com o perfil em cada uma (o seletor de empresa e as permissões da tela).
  app.get("/api/eu", autenticado, async (c) => {
    const banco = bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
    const { data, error } = await banco.rpc("eu")
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json(data)
  })

  // Primeiro acesso sem convite: cria o espaço e a primeira empresa, com a pessoa como Administrador.
  app.post("/api/espacos", autenticado, async (c) => {
    const corpo = PrimeiroAcesso.safeParse(await c.req.json().catch(() => null))
    if (!corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const banco = bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
    const { data, error } = await banco.rpc("criar_espaco", {
      p_nome_empresa: corpo.data.nomeEmpresa,
      p_segmento: corpo.data.segmento ?? null,
      p_vocabulario: corpo.data.vocabulario,
    })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ empresa: data as string }, 201)
  })

  // O que a tela de aceitar convite mostra antes do login: empresa, quem convidou, perfil, e-mail e estado.
  app.post("/api/convites/ver", publico, async (c) => {
    const corpo = Convite.safeParse(await c.req.json().catch(() => null))
    if (!corpo.success) return c.json({ erro: "convite_invalido" }, 404)
    const { data, error } = await bancoDaPessoa(ambiente).rpc("ver_convite", { p_token: corpo.data.token })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    const convite = (data as unknown[] | null)?.[0]
    if (!convite) return c.json({ erro: "convite_invalido" }, 404)
    return c.json(convite)
  })

  app.post("/api/convites/aceitar", autenticado, async (c) => {
    const corpo = Convite.safeParse(await c.req.json().catch(() => null))
    if (!corpo.success) return c.json({ erro: "convite_invalido" }, 404)
    const banco = bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
    const { data, error } = await banco.rpc("aceitar_convite", { p_token: corpo.data.token })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ empresa: data as string })
  })

  // Excluir a conta (PD-099): a prévia diz que espaços caem junto; a exclusão confere o e-mail digitado, apaga a pessoa
  // e os dados pessoais no banco (`excluir_conta`, com a conta do Auth) e o navegador encerra a sessão.
  app.get("/api/conta/exclusao", autenticado, async (c) => {
    const banco = bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
    const { data, error } = await banco.rpc("conta_previa_exclusao")
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ espacos: data })
  })

  app.post("/api/conta/excluir", autenticado, async (c) => {
    const corpo = Exclusao.safeParse(await c.req.json().catch(() => null))
    if (!corpo.success) return c.json({ erro: "dados_invalidos" }, 400)
    const banco = bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
    const { error } = await banco.rpc("excluir_conta", { p_email: corpo.data.email, p_com_espacos: corpo.data.comEspacos })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ ok: true })
  })
}
