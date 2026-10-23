import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { TIPOS_DE_CAMPANHA } from "../dashboards/pecas.js"
import { hojeNoFuso } from "../fontes/sincronizar.js"
import type { Vocabulario } from "../ia/textos.js"
import { valoresDasMetas, valoresDasMetricas, type MetaPorRecorte, type MetricaPersonalizada } from "../metas/recorte.js"
import { diasEntre, periodoDeComparacao } from "./midia.js"
import type { AppDaApi } from "../tipos.js"
import { mesPedido } from "./metas.js"

// Métrica personalizada e meta por recorte (PD-213), com a sessão de quem é da empresa:
//
//   GET    /api/empresas/:id/metricas                 as métricas personalizadas (não arquivadas)
//   POST   /api/empresas/:id/metricas                 cria (só o Administrador)
//   PUT    /api/empresas/:id/metricas/:metrica        muda
//   DELETE /api/empresas/:id/metricas/:metrica        arquiva (as metas que a usam continuam)
//   GET    /api/empresas/:id/metricas/valores?de&ate&comparar   o valor de cada uma no período, com o da comparação
//   GET    /api/empresas/:id/resultado-por-tipo       o que cada tipo de campanha conta como resultado (L-022)
//   PUT    /api/empresas/:id/resultado-por-tipo       { tipo: evento } (só o Administrador)
//   GET    /api/empresas/:id/metas/recorte?mes=       as metas por recorte do mês, com o valor até ontem
//   POST   /api/empresas/:id/metas/recorte            { mes?, metrica | personalizada, recorte?, alvo }
//   DELETE /api/empresas/:id/metas/recorte/:meta
// O mês é o corrente ou o próximo (PD-205), como nas metas da conta toda.

const Id = z.uuid()
const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const Base = z.enum(["investimento", "resultados", "impressoes", "cliques", "cliques_no_link", "receita"])
const Metrica = z
  .object({
    nome: z.string().trim().min(1).max(60),
    a: Base,
    operacao: z.enum(["dividir", "subtrair"]).nullable().default(null),
    b: Base.nullable().default(null),
    unidade: z.enum(["int", "brl", "pct", "x"]),
    maiorMelhor: z.boolean().default(true),
    filtroTipo: z.enum(TIPOS_DE_CAMPANHA).nullable().default(null),
    filtroNome: z.string().trim().max(60).nullable().default(null),
  })
  .refine((m) => (m.operacao === null) === (m.b === null), { message: "a operação pede as duas métricas" })
const NovaMeta = z
  .object({
    mes: z.string().optional(),
    metrica: z.enum(["spend", "leads", "cpl", "roas", "ctr", "cpm"]).nullable().default(null),
    personalizada: Id.nullable().default(null),
    recorte: z.enum(TIPOS_DE_CAMPANHA).nullable().default(null),
    alvo: z.number().positive().max(1e10),
  })
  .refine((m) => (m.metrica === null) !== (m.personalizada === null), { message: "a métrica padrão ou a personalizada" })
  .refine((m) => m.personalizada !== null || m.recorte !== null, { message: "sem recorte, a meta é da conta toda" })

export function rotasDasMetricas(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))
  const chamar = async (c: Context, funcao: string, args: Record<string, unknown>, status: 200 | 201 = 200) => {
    const { data, error } = await banco(c).rpc(funcao, args)
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json(data ?? { ok: true }, status)
  }

  app.get("/api/empresas/:empresa/metricas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    const { data, error } = await banco(c).rpc("metricas_da_empresa", { p_empresa: empresa.data })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ metricas: data ?? [] })
  })

  app.post("/api/empresas/:empresa/metricas", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const m = Metrica.safeParse(await c.req.json().catch(() => null))
    if (!empresa.success || !m.success) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "salvar_metrica_da_empresa", { p_empresa: empresa.data, p_metrica: null, p_dados: m.data }, 201)
  })

  app.put("/api/empresas/:empresa/metricas/:metrica", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const id = Id.safeParse(c.req.param("metrica"))
    const m = Metrica.safeParse(await c.req.json().catch(() => null))
    if (!empresa.success || !id.success || !m.success) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "salvar_metrica_da_empresa", { p_empresa: empresa.data, p_metrica: id.data, p_dados: m.data })
  })

  app.delete("/api/empresas/:empresa/metricas/:metrica", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const id = Id.safeParse(c.req.param("metrica"))
    if (!empresa.success || !id.success) return c.json({ erro: "nao_encontrado" }, 404)
    return chamar(c, "arquivar_metrica_da_empresa", { p_empresa: empresa.data, p_metrica: id.data })
  })

  app.get("/api/empresas/:empresa/resultado-por-tipo", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    if (!empresa.success) return c.json({ erro: "nao_encontrado" }, 404)
    return chamar(c, "resultados_por_tipo", { p_empresa: empresa.data })
  })

  app.put("/api/empresas/:empresa/resultado-por-tipo", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const d = z.partialRecord(z.enum(TIPOS_DE_CAMPANHA), z.enum(["conta", "compra", "lead", "conversa", "nenhum"])).safeParse(await c.req.json().catch(() => null))
    if (!empresa.success || !d.success) return c.json({ erro: "dados_invalidos" }, 400)
    return chamar(c, "salvar_resultados_por_tipo", { p_empresa: empresa.data, p_dados: d.data })
  })

  app.get("/api/empresas/:empresa/metricas/valores", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const de = Dia.safeParse(c.req.query("de"))
    const ate = Dia.safeParse(c.req.query("ate"))
    const comparar = z.enum(["anterior", "ano", "nenhum"]).catch("anterior").parse(c.req.query("comparar") ?? "anterior")
    if (!empresa.success || !de.success || !ate.success || de.data > ate.data || diasEntre(de.data, ate.data) > 400) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const [lista, cx] = await Promise.all([db.rpc("metricas_da_empresa", { p_empresa: empresa.data }), db.rpc("contexto_da_pergunta", { p_empresa: empresa.data })])
    const falha = lista.error ?? cx.error
    if (falha) {
      const e = erroDoBanco(falha)
      return c.json({ erro: e.erro }, e.status)
    }
    const vocabulario = (cx.data as { empresa: { vocabulario: Vocabulario } }).empresa.vocabulario
    const comp = periodoDeComparacao(de.data, ate.data, comparar)
    try {
      return c.json({ metricas: await valoresDasMetricas(db, empresa.data, vocabulario, (lista.data ?? []) as MetricaPersonalizada[], { de: de.data, ate: ate.data }, comp) })
    } catch (e) {
      console.error("métricas suas: valor", e instanceof Error ? e.message : e)
      return c.json({ erro: "sem_dado" }, 502)
    }
  })

  app.get("/api/empresas/:empresa/metas/recorte", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const mes = mesPedido(c.req.query("mes"))
    if (!empresa.success || !mes) return c.json({ erro: "dados_invalidos" }, 400)
    const db = banco(c)
    const [metas, cx] = await Promise.all([db.rpc("metas_por_recorte_da_empresa", { p_empresa: empresa.data, p_mes: mes }), db.rpc("contexto_da_pergunta", { p_empresa: empresa.data })])
    const falha = metas.error ?? cx.error
    if (falha) {
      const e = erroDoBanco(falha)
      return c.json({ erro: e.erro }, e.status)
    }
    const vocabulario = (cx.data as { empresa: { vocabulario: Vocabulario } }).empresa.vocabulario
    const lista = (metas.data ?? []) as MetaPorRecorte[]
    try {
      return c.json({ mes, metas: await valoresDasMetas(db, empresa.data, vocabulario, lista, hojeNoFuso("America/Sao_Paulo")) })
    } catch (e) {
      // Sem o número (a leitura da mídia falhou), as metas aparecem com o alvo e o valor em branco.
      console.error("metas por recorte: valor", e instanceof Error ? e.message : e)
      return c.json({ mes, metas: lista.map((m) => ({ ...m, atual: null })), erroDoValor: true })
    }
  })

  app.post("/api/empresas/:empresa/metas/recorte", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const m = NovaMeta.safeParse(await c.req.json().catch(() => null))
    const mes = m.success ? mesPedido(m.data.mes) : null
    if (!empresa.success || !m.success || !mes) return c.json({ erro: "dados_invalidos" }, 400)
    const { data, error } = await banco(c).rpc("salvar_meta_por_recorte", {
      p_empresa: empresa.data,
      p_mes: mes,
      p_metrica: m.data.metrica,
      p_personalizada: m.data.personalizada,
      p_recorte: m.data.personalizada ? null : m.data.recorte,
      p_alvo: m.data.alvo,
    })
    if (error) {
      const e = erroDoBanco(error)
      return c.json({ erro: e.erro }, e.status)
    }
    return c.json({ id: data as string }, 201)
  })

  app.delete("/api/empresas/:empresa/metas/recorte/:meta", autenticado, async (c) => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const meta = Id.safeParse(c.req.param("meta"))
    if (!empresa.success || !meta.success) return c.json({ erro: "nao_encontrado" }, 404)
    return chamar(c, "excluir_meta_por_recorte", { p_empresa: empresa.data, p_meta: meta.data })
  })
}
