import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import { waitUntil } from "@vercel/functions"
import type { Context } from "hono"
import { z } from "zod"

import { acharServico } from "../../src/content/servicos.js"
import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { enviarPedidoDeServico } from "../email.js"
import type { AppDaApi } from "../tipos.js"

// Serviços (PD-094): o "Solicitar" grava o pedido no banco, por empresa, e avisa o time da The Growth por e-mail
// (EMAIL_DOS_PEDIDOS; sem ele, o pedido fica só no banco). O catálogo de serviços é conteúdo do produto
// (src/content/servicos.ts, o mesmo que a tela lê): o servidor confere o id nele e tira dele o nome do e-mail; o banco
// guarda o id.
//
//   GET  /api/empresas/:id/servicos/pedidos   os pedidos da empresa, com o andamento
//   POST /api/empresas/:id/servicos/pedidos   { servico, necessidade, contato? } um pedido em análise por serviço

const Id = z.uuid()
const Pedido = z.object({
  servico: z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/),
  necessidade: z.string().trim().min(1).max(2000),
  contato: z.string().trim().max(200).optional(),
})

type PedidoGravado = { id: string; empresa: string; pessoa: string | null; email: string | null; necessidade: string; contato: string | null }

export function rotasDosServicos(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))

  const erro = (c: Context, e: Parameters<typeof erroDoBanco>[0]) => {
    const x = erroDoBanco(e)
    return c.json({ erro: x.erro }, x.status)
  }

  app.get("/api/empresas/:empresa/servicos/pedidos", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("pedidos_de_servico_da_empresa", { p_empresa: empresa.data })
    if (error) return erro(c, error)
    return c.json({ pedidos: data ?? [] })
  })

  app.post("/api/empresas/:empresa/servicos/pedidos", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const p = Pedido.safeParse(await c.req.json().catch(() => null))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const servico = acharServico(p.data.servico)
    if (!servico) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("pedir_servico", {
      p_empresa: empresa.data,
      p_servico: p.data.servico,
      p_necessidade: p.data.necessidade,
      p_contato: p.data.contato ?? null,
    })
    if (error) return erro(c, error)
    const pedido = data as PedidoGravado
    // O aviso ao time é melhor esforço: o pedido já está no banco.
    if (ambiente.emailDosPedidos) {
      waitUntil(
        enviarPedidoDeServico(ambiente, {
          para: ambiente.emailDosPedidos,
          pedido: pedido.id,
          empresa: pedido.empresa,
          servico: servico.nome,
          pessoa: pedido.pessoa,
          email: pedido.email,
          necessidade: pedido.necessidade,
          contato: pedido.contato,
        }),
      )
    }
    return c.json({ pedido: data }, 201)
  })
}
