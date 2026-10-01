import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { hojeNoFuso } from "../fontes/sincronizar.js"
import type { AppDaApi } from "../tipos.js"

// Metas, regras e achados da empresa real (fase 3 · PD-083). Administrador e Membro criam metas, ligam regras e
// fazem a triagem (Q81 A); o banco confere que a pessoa é da empresa e roda a detecção a cada mudança.
//
//   GET    /api/empresas/:id/metas                metas do mês e regras desligadas
//   POST   /api/empresas/:id/metas                { metrica, alvo } (mês corrente, horário de Brasília)
//   DELETE /api/empresas/:id/metas/:metrica
//   PUT    /api/empresas/:id/regras/:regra        { ligada }
//   GET    /api/empresas/:id/achados
//   POST   /api/achados/:id/triagem               { acao, texto?, criterio? }

const Id = z.uuid()
const Metrica = z.enum(["spend", "leads", "cpl", "roas", "ctr", "cpm"])
const Regra = z.enum(["G1", "G2", "G3", "D1", "D2", "D3", "B1", "B2", "Q1", "Q2", "Q3"])
const NovaMeta = z.object({ metrica: Metrica, alvo: z.number().positive().max(1e10) })
const Ligar = z.object({ ligada: z.boolean() })
const Triagem = z.object({
  acao: z.enum(["visto", "adiar", "resolver", "reabrir", "decidir"]),
  texto: z.string().trim().max(300).optional(),
  criterio: z.string().trim().max(300).optional(),
})

/** Primeiro dia do mês corrente em Brasília (PD-054: toda meta é do mês corrente). */
const mesCorrente = () => `${hojeNoFuso("America/Sao_Paulo").slice(0, 8)}01`

export function rotasDasMetas(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const corpo = async (c: Context) => c.req.json().catch(() => null)
  const chamar = async (c: Context, funcao: string, args: Record<string, unknown>, status: 200 | 201 = 200) => {
    const { data, error } = await banco(c).rpc(funcao, args)
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json(data ?? { ok: true }, status)
  }

  app.get("/api/empresas/:empresa/metas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    return chamar(c, "metas_da_empresa", { p_empresa: empresa.data, p_mes: mesCorrente() })
  })

  app.post("/api/empresas/:empresa/metas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const meta = NovaMeta.safeParse(await corpo(c))
    if (!empresa.success || !meta.success) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "salvar_meta", { p_empresa: empresa.data, p_metrica: meta.data.metrica, p_mes: mesCorrente(), p_alvo: meta.data.alvo }, 201)
  })

  app.delete("/api/empresas/:empresa/metas/:metrica", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const metrica = Metrica.safeParse(c.req.param("metrica"))
    if (!empresa.success || !metrica.success) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "excluir_meta", { p_empresa: empresa.data, p_metrica: metrica.data, p_mes: mesCorrente() })
  })

  app.put("/api/empresas/:empresa/regras/:regra", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const regra = Regra.safeParse(c.req.param("regra"))
    const ligar = Ligar.safeParse(await corpo(c))
    if (!empresa.success || !regra.success || !ligar.success) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "ligar_regra", { p_empresa: empresa.data, p_regra: regra.data, p_ligada: ligar.data.ligada })
  })

  app.get("/api/empresas/:empresa/achados", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("achados_da_empresa", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ achados: data ?? [] })
  })

  app.post("/api/achados/:achado/triagem", autenticado, async (c) => {
    const achado = Id.safeParse(c.req.param("achado"))
    const t = Triagem.safeParse(await corpo(c))
    if (!achado.success || !t.success) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "triar_achado", { p_achado: achado.data, p_acao: t.data.acao, p_texto: t.data.texto ?? null, p_criterio: t.data.criterio ?? null })
  })
}
