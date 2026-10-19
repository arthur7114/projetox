import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import type { AppDaApi } from "../tipos.js"

// A empresa e o contexto dela (Configurações › Contexto da empresa): o que os agentes do Marketing OS leem sobre o negócio.
// Quem é da empresa lê; só o Administrador edita (o banco confere e grava o evento).
//
//   GET /api/empresas/:id/contexto     { nome, segmento, site, descricao, publico, ofertas, canais, objetivos,
//                                        vocabulario, administrador }
//   PUT /api/empresas/:id/contexto     os mesmos campos (menos administrador), todos opcionais; campo ausente mantém
//                                      o valor e texto vazio apaga → o contexto salvo

const Id = z.uuid()
/** Texto opcional com o limite da coluna; `null` ou vazio apaga. */
const texto = (max: number) => z.string().trim().max(max).nullable().optional()
const Edicao = z
  .object({
    // Vazio: o banco responde nome_obrigatorio.
    nome: z.string().trim().max(80).optional(),
    vocabulario: z.enum(["venda", "lead", "conversa", "automatico"]).optional(),
    segmento: texto(120),
    site: texto(200),
    descricao: texto(2000),
    publico: texto(1000),
    ofertas: texto(2000),
    canais: texto(500),
    objetivos: texto(1000),
  })
  .strict()

export function rotasDaEmpresa(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))

  app.get("/api/empresas/:empresa/contexto", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("contexto_da_empresa", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    if (!data) return c.json({ erro: "nao_encontrado" }, 404)
    return c.json(data)
  })

  app.put("/api/empresas/:empresa/contexto", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const edicao = Edicao.safeParse(await c.req.json().catch(() => null))
    if (!empresa.success || !edicao.success) return c.json({ erro: "dados_invalidos" }, 400)
    // Só as chaves que vieram: o banco mantém o resto.
    const dados = Object.fromEntries(Object.entries(edicao.data).filter(([, v]) => v !== undefined))
    const { data, error } = await banco(c).rpc("salvar_empresa", { p_empresa: empresa.data, p_dados: dados })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json(data)
  })
}
