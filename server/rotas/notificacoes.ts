import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import type { AppDaApi } from "../tipos.js"

// O sino do header (PD-093): as notificações da pessoa, geradas no banco por quem sabe do fato (achado novo de Precisa
// de ação, falha de conexão, saldo baixo ou esgotado, convite aceito, relatório pronto), e as preferências dela.
//
//   GET /api/notificacoes?empresa=&limite=         { itens, naoLidas } da empresa aberta e as sem empresa
//   POST /api/notificacoes/lidas                   { ids?, empresa? } sem ids, todas as que a pessoa vê → { marcadas }
//   GET /api/notificacoes/preferencias             { preferencias: [{ tipo, noApp, porEmail }] }
//   PUT /api/notificacoes/preferencias             { tipo, noApp?, porEmail? } → { preferencias }
//
// "No aplicativo" desligado tira o tipo do sino (o banco filtra). O envio por e-mail ainda não existe: a preferência
// fica guardada para quando existir.

const Id = z.uuid()
const Lidas = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(200).optional(),
  empresa: Id.optional(),
})
const Tipo = z.enum(["achado", "conexao", "creditos", "convite", "relatorio", "resumo"])
const Preferencia = z
  .object({ tipo: Tipo, noApp: z.boolean().optional(), porEmail: z.boolean().optional() })
  .refine((p) => p.noApp !== undefined || p.porEmail !== undefined)

export function rotasDasNotificacoes(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const corpo = async (c: Context) => c.req.json().catch(() => null)

  app.get("/api/notificacoes", autenticado, async (c) => {
    const empresaParam = c.req.query("empresa")
    const empresa = empresaParam ? Id.safeParse(empresaParam) : null
    if (empresa && !empresa.success) return c.json({ erro: "dados_invalidos" }, 400)
    const limite = Math.min(Math.max(Number(c.req.query("limite")) || 30, 1), 100)
    const db = banco(c)
    const p_empresa = empresa?.data ?? null
    const [lista, contagem] = await Promise.all([
      db.rpc("notificacoes_da_pessoa", { p_empresa, p_limite: limite }),
      db.rpc("contar_nao_lidas", { p_empresa }),
    ])
    const error = lista.error ?? contagem.error
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ itens: lista.data ?? [], naoLidas: (contagem.data as number | null) ?? 0 })
  })

  app.post("/api/notificacoes/lidas", autenticado, async (c) => {
    const p = Lidas.safeParse((await corpo(c)) ?? {})
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("marcar_notificacoes_lidas", { p_ids: p.data.ids ?? null, p_empresa: p.data.empresa ?? null })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ marcadas: (data as number | null) ?? 0 })
  })

  app.get("/api/notificacoes/preferencias", autenticado, async (c) => {
    const { data, error } = await banco(c).rpc("preferencias_de_notificacao")
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ preferencias: data ?? [] })
  })

  app.put("/api/notificacoes/preferencias", autenticado, async (c) => {
    const p = Preferencia.safeParse(await corpo(c))
    if (!p.success) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const salvar = await db.rpc("salvar_preferencia", { p_tipo: p.data.tipo, p_no_app: p.data.noApp ?? null, p_por_email: p.data.porEmail ?? null })
    const lidas = salvar.error ? salvar : await db.rpc("preferencias_de_notificacao")
    if (lidas.error) {
      const e = erroDoBanco(lidas.error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ preferencias: lidas.data ?? [] })
  })
}
