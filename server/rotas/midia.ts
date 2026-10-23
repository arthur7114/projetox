import type { Mastra } from "@mastra/core"
import { createAuthMiddleware } from "@mastra/hono"
import type { Context } from "hono"
import { z } from "zod"

import type { Ambiente } from "../ambiente.js"
import { bancoDaPessoa, erroDoBanco, tokenDaRequisicao } from "../banco.js"
import { somarDias } from "../fontes/meta.js"
import { chamadaLegivel } from "../fontes/chamadas.js"
import type { AppDaApi } from "../tipos.js"
import { miniaturasDe } from "../fontes/miniaturas.js"

// Métricas da Meta Ads para as telas da empresa real (fase 3 do ADR-002 · PD-081), lidas com a sessão da pessoa (o
// banco confere se ela é da empresa). A API devolve somas; taxas (CPA, ROAS, CTR, CPM) a tela calcula das somas, com
// as mesmas fórmulas dos exemplos.
//
//   GET /api/empresas/:id/midia?de&ate&comparar[&campanha][&status]   dias do período e do de comparação + campanhas
//   GET /api/empresas/:id/midia/entidades?nivel&de&ate&comparar[&pai][&id]   conjuntos e anúncios (ou uma entidade)
//   GET /api/empresas/:id/midia/anuncios?de&ate[&campanha]      os anúncios com o texto e a miniatura do criativo (até 20)
//
// `status` (ativas · outras) troca os dias pelos das campanhas daquele status: o gráfico do Desempenho segue o filtro.
// Os dois filtros não andam juntos: `status` é da conta inteira e `campanha` é uma só (a combinação é recusada).

const Id = z.uuid()
const Dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const Periodo = z.object({
  de: Dia,
  ate: Dia,
  comparar: z.enum(["anterior", "ano", "nenhum"]).default("anterior"),
  campanha: z.string().max(40).optional(),
  status: z.enum(["ativas", "outras"]).optional(),
})
const DaMidia = Periodo.refine((q) => !(q.status && q.campanha), { message: "status ou campanha, não os dois" })
const Anuncios = Periodo.pick({ de: true, ate: true, campanha: true })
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

  const dias = async (c: Context, empresa: string, de: string, ate: string, campanha?: string, status?: "ativas" | "outras") => {
    const { data, error } = status
      ? await banco(c).rpc("midia_dias_por_status", { p_empresa: empresa, p_de: de, p_ate: ate, p_ativas: status === "ativas" })
      : await banco(c).rpc("midia_dias_da_empresa", { p_empresa: empresa, p_de: de, p_ate: ate, p_campanha: campanha ?? null })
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

  /**
   * O resultado de cada campanha pelo tipo dela (PD-213 · L-022): quando o tipo conta outro evento que não o da conta
   * (a captação numa conta que vende, ou o tráfego, que não busca resultado), a linha leva o dela; o total não muda.
   * A leitura que falha (banco sem a função nova) deixa as linhas como antes.
   */
  const ACAO_DO_EVENTO = { compra: "omni_purchase", lead: "lead", conversa: "onsite_conversion.messaging_conversation_started_7d" } as const
  type Proprio = { tipo: string; evento: "compra" | "lead" | "conversa" | "nenhum"; n: number | null }
  const resultadosProprios = async (c: Context, empresa: string, de: string, ate: string): Promise<Map<string, Proprio>> => {
    const db = banco(c)
    const [linhas, regras] = await Promise.all([
      db.rpc("midia_do_dashboard_com_acoes", { p_empresa: empresa, p_nivel: "campanha", p_de: de, p_ate: ate, p_nome: null, p_ativas: false, p_tipo: null }),
      db.rpc("resultados_por_tipo", { p_empresa: empresa }),
    ])
    const out = new Map<string, Proprio>()
    if (linhas.error || regras.error || !regras.data) return out
    const { conta, tipos } = regras.data as { conta: string; tipos: Record<string, string> }
    for (const l of (linhas.data ?? []) as { id: string; tipo: string | null; acoes: Record<string, number | string> | null }[]) {
      const evento = l.tipo ? tipos[l.tipo] : undefined
      if (!l.tipo || !evento || evento === "conta" || evento === conta) continue
      const n = evento === "nenhum" ? null : Number(l.acoes?.[ACAO_DO_EVENTO[evento as keyof typeof ACAO_DO_EVENTO]] ?? 0) || 0
      out.set(l.id, { tipo: l.tipo, evento: evento as Proprio["evento"], n })
    }
    return out
  }

  const responderErro = (c: Context, e: unknown) => {
    if (e && typeof e === "object" && "message" in e && "code" in e) {
      const x = erroDoBanco(e as Parameters<typeof erroDoBanco>[0])
      return c.json({ erro: x.erro }, x.status)
    }
    throw e
  }

  app.get("/api/empresas/:empresa/midia", autenticado, async (c) => {
    const p = ler(c, DaMidia)
    if (!p) return c.json({ erro: "dados_invalidos" }, 400)
    const { empresa, q } = p
    const comp = periodoDeComparacao(q.de, q.ate, q.comparar)
    try {
      const [atual, anterior, campanhas, campanhasAntes, proprios] = await Promise.all([
        dias(c, empresa, q.de, q.ate, q.campanha, q.status),
        comp ? dias(c, empresa, comp.de, comp.ate, q.campanha, q.status) : Promise.resolve([]),
        entidades(c, empresa, q.de, q.ate, "campanha", undefined, q.campanha),
        comp ? entidades(c, empresa, comp.de, comp.ate, "campanha", undefined, q.campanha) : Promise.resolve(null),
        resultadosProprios(c, empresa, q.de, q.ate).catch(() => new Map<string, Proprio>()),
      ])
      const linhas = comComparacao(campanhas, campanhasAntes).map((l) => (proprios.has(l.id) ? { ...l, resultadoProprio: proprios.get(l.id)! } : l))
      return c.json({ periodo: { de: q.de, ate: q.ate }, comparacao: comp, dias: atual, diasComparacao: anterior, campanhas: linhas })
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

  /** Os anúncios do período, do maior investimento ao menor, com título, texto e chamada do criativo (contrato 02.3). */
  app.get("/api/empresas/:empresa/midia/anuncios", autenticado, async (c) => {
    const p = ler(c, Anuncios)
    if (!p) return c.json({ erro: "dados_invalidos" }, 400)
    const { empresa, q } = p
    // A RPC devolve as somas em JSON, com `cliquesNoLink` no lugar de `cliques_no_link`.
    type Anuncio = Omit<LinhaDoBanco, "cliques_no_link"> & {
      id: string
      nome: string
      status: string | null
      conjunto: string | null
      criativo: { titulo?: string; texto?: string; chamada?: string } | null
      cliquesNoLink: string | number
    }
    const criativo = (x: Anuncio["criativo"]) => {
      const out = { titulo: x?.titulo || null, texto: x?.texto || null, chamada: chamadaLegivel(x?.chamada) }
      return out.titulo || out.texto || out.chamada ? out : null
    }
    const { data, error } = await banco(c).rpc("anuncios_da_empresa", { p_empresa: empresa, p_de: q.de, p_ate: q.ate, p_campanha: q.campanha ?? null })
    if (error) return responderErro(c, error)
    const linhas = (data ?? []) as Anuncio[]
    // A miniatura copiada para o Storage (PD-107); sem ela, o cartão mostra o quadro neutro.
    const miniaturas = await miniaturasDe(banco(c), empresa, linhas.map((a) => a.id))
    const anuncios = linhas.map((a) => ({
      id: a.id,
      nome: a.nome,
      status: a.status,
      conjunto: a.conjunto,
      criativo: criativo(a.criativo),
      miniatura: miniaturas[a.id]?.url ?? null,
      formato: miniaturas[a.id]?.formato ?? null,
      atual: somas({ ...a, cliques_no_link: a.cliquesNoLink }),
    }))
    return c.json({ anuncios })
  })
}
