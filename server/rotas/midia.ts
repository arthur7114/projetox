import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { somarDias } from "../fontes/meta.js"
import type { AppDaApi } from "../tipos.js"

// Métricas da Meta Ads para as telas da empresa real (fase 3 do ADR-002 · PD-081), lidas com a sessão da pessoa (o
// banco confere se ela é da empresa). A API devolve somas; taxas (CPA, ROAS, CTR, CPM) a tela calcula das somas, com
// as mesmas fórmulas dos exemplos.
//
//   GET /api/empresas/:id/midia?de&ate&comparar[&campanha]     dias do período e do de comparação + campanhas
//   GET /api/empresas/:id/midia/entidades?nivel&de&ate&comparar[&pai][&id]   conjuntos e anúncios (ou uma entidade)

const Id = z.uuid()
const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const Periodo = z.object({
  de: Dia,
  ate: Dia,
  comparar: z.enum(["anterior", "ano", "nenhum"]).default("anterior"),
  campanha: z.string().max(40).optional(),
})
const Entidades = Periodo.extend({ nivel: z.enum(["campanha", "conjunto", "anuncio"]), pai: z.string().max(40).optional(), id: z.string().max(40).optional() })

export type LinhaDoBanco = { investimento: string | number; impressoes: string | number; cliques: string | number; cliques_no_link: string | number; resultado: string | number; valor: string | number }
export type Somas = { investimento: number; impressoes: number; cliques: number; cliquesNoLink: number; resultado: number; valor: number }

export const somas = (l: LinhaDoBanco): Somas => ({
  investimento: Number(l.investimento),
  impressoes: Number(l.impressoes),
  cliques: Number(l.cliques),
  cliquesNoLink: Number(l.cliques_no_link),
  resultado: Number(l.resultado),
  valor: Number(l.valor),
})

/** Dias entre duas datas, contando as duas. */
export const diasEntre = (de: string, ate: string) => Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000) + 1

/** Período de comparação (PD-033): o anterior do mesmo tamanho, ou as mesmas datas um ano antes. */
export function periodoDeComparacao(de: string, ate: string, comparar: "anterior" | "ano" | "nenhum"): { de: string; ate: string } | null {
  if (comparar === "nenhum") return null
  if (comparar === "ano") {
    const menosUmAno = (d: string) => {
      const x = new Date(`${d}T00:00:00Z`)
      x.setUTCFullYear(x.getUTCFullYear() - 1)
      return x.toISOString().slice(0, 10)
    }
    return { de: menosUmAno(de), ate: menosUmAno(ate) }
  }
  const n = diasEntre(de, ate)
  return { de: somarDias(de, -n), ate: somarDias(de, -1) }
}

export function rotasDaMidia(app: AppDaApi, mastra: Mastra, ambiente: Ambiente) {
  const autenticado = createAuthMiddleware({ mastra })
  const banco = (c: Context) => bancoDaPessoa(ambiente, tokenDaRequisicao(c.req.header("Authorization")))

  /** Empresa e período válidos: até 400 dias, com o fim depois do começo. */
  const ler = <T extends z.ZodType>(c: Context, esquema: T): { empresa: string; q: z.infer<T> } | null => {
    const empresa = Id.safeParse(c.req.param("empresa"))
    const q = esquema.safeParse(c.req.query())
    if (!empresa.success || !q.success) return null
    const { de, ate } = q.data as { de: string; ate: string }
    const n = diasEntre(de, ate)
    if (!(n >= 1 && n <= 400)) return null
    return { empresa: empresa.data, q: q.data }
  }

  const dias = async (c: Context, empresa: string, de: string, ate: string, campanha?: string) => {
    const { data, error } = await banco(c).rpc("midia_dias_da_empresa", { p_empresa: empresa, p_de: de, p_ate: ate, p_campanha: campanha ?? null })
    if (error) throw error
    return ((data ?? []) as (LinhaDoBanco & { dia: string })[]).map((l) => ({ dia: l.dia, ...somas(l) }))
  }

  type Entidade = LinhaDoBanco & { id: string; nome: string; pai: string | null; status: string | null; objetivo: string | null; orcamento_diario: string | number | null }
  const entidades = async (c: Context, empresa: string, de: string, ate: string, nivel: string, pai?: string, id?: string) => {
    const { data, error } = await banco(c).rpc("midia_por_entidade", { p_empresa: empresa, p_de: de, p_ate: ate, p_nivel: nivel, p_pai: pai ?? null, p_id: id ?? null })
    if (error) throw error
    return (data ?? []) as Entidade[]
  }

  /** Linhas do período com a soma do de comparação ao lado (`anterior` nulo sem comparação; zerado sem dia nele). */
  const comComparacao = (atuais: Entidade[], anteriores: Entidade[] | null) => {
    const antes = new Map((anteriores ?? []).map((l) => [l.id, somas(l)]))
    return atuais.map((l) => ({
      id: l.id,
      nome: l.nome,
      pai: l.pai,
      status: l.status,
      objetivo: l.objetivo,
      orcamentoDiario: l.orcamento_diario === null ? null : Number(l.orcamento_diario),
      atual: somas(l),
      anterior: anteriores ? (antes.get(l.id) ?? somas({ investimento: 0, impressoes: 0, cliques: 0, cliques_no_link: 0, resultado: 0, valor: 0 })) : null,
    }))
  }

  const responderErro = (c: Context, e: unknown) => {
    if (e && typeof e === "object" && "message" in e && "code" in e) {
      const x = erroDoBanco(e as Parameters<typeof erroDoBanco>[0])
      return c.json({ erro: x.erro }, x.status)
    }
    throw e
  }

  app.get("/api/empresas/:empresa/midia", autenticado, async (c) => {
    const p = ler(c, Periodo)
    if (!p) return c.json({ erro: "dados_invalidos" }, 400)
    const { empresa, q } = p
    const comp = periodoDeComparacao(q.de, q.ate, q.comparar)
    try {
      const [atual, anterior, campanhas, campanhasAntes] = await Promise.all([
        dias(c, empresa, q.de, q.ate, q.campanha),
        comp ? dias(c, empresa, comp.de, comp.ate, q.campanha) : Promise.resolve([]),
        entidades(c, empresa, q.de, q.ate, "campanha", undefined, q.campanha),
        comp ? entidades(c, empresa, comp.de, comp.ate, "campanha", undefined, q.campanha) : Promise.resolve(null),
      ])
      return c.json({ periodo: { de: q.de, ate: q.ate }, comparacao: comp, dias: atual, diasComparacao: anterior, campanhas: comComparacao(campanhas, campanhasAntes) })
    } catch (e) {
      return responderErro(c, e)
    }
  })

  app.get("/api/empresas/:empresa/midia/entidades", autenticado, async (c) => {
    const p = ler(c, Entidades)
    if (!p) return c.json({ erro: "dados_invalidos" }, 400)
    const { empresa, q } = p
    const comp = periodoDeComparacao(q.de, q.ate, q.comparar)
    try {
      const [atuais, antes] = await Promise.all([
        entidades(c, empresa, q.de, q.ate, q.nivel, q.pai, q.id),
        comp ? entidades(c, empresa, comp.de, comp.ate, q.nivel, q.pai, q.id) : Promise.resolve(null),
      ])
      return c.json({ comparacao: comp, linhas: comComparacao(atuais, antes) })
    } catch (e) {
      return responderErro(c, e)
    }
  })
}
