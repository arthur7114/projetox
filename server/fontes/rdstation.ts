import { createHash } from "node:crypto"

import { diaNoFuso, esperar, numero, pedirJson, Somador, type Conector, type LinhaDeFonte } from "./conector.js"
import { ErroDaFonte } from "./meta.js"

// RD Station CRM (PD-125), pela API v1 com o token da conta (RD Station CRM › Perfil › Token da instância): sem app e sem
// variável, quem é Administrador cola o token em Integrações. O token não vence; trocado ou apagado no RD, a API responde
// 401 e a fonte pede Reconectar. A conta é o token (o RD não diz o nome da conta): o id é um resumo do token, que não
// o revela, e o nome são os funis. Só leitura: negociações, etapas e funis.

const API = "https://crm.rdstation.com/api/v1"
const FUSO = "America/Sao_Paulo"

type Negociacao = {
  id: string
  amount_total?: number | string | null
  win?: boolean | null
  closed_at?: string | null
  created_at?: string | null
  deal_stage?: { id?: string; name?: string } | null
}
type Funil = { id: string; name: string; deal_stages?: { id: string; name: string; order?: number }[] }

const url = (token: string, caminho: string, params: Record<string, string> = {}) => `${API}${caminho}?${new URLSearchParams({ ...params, token })}`

/** As negociações de um filtro, todas as páginas (até 200 por página). */
async function negociacoes(token: string, params: Record<string, string>): Promise<Negociacao[]> {
  const out: Negociacao[] = []
  for (let pagina = 1; pagina <= 200; pagina++) {
    const r = await pedirJson<{ deals?: Negociacao[]; has_more?: boolean }>("RD Station CRM", url(token, "/deals", { ...params, limit: "200", page: String(pagina) }))
    out.push(...(r.deals ?? []))
    if (!r.has_more || !r.deals?.length) break
    await esperar(300)
  }
  return out
}

/** Confere o token e devolve a conta: o id (resumo do token) e o nome (os funis). */
export async function contaDoRd(token: string): Promise<{ id: string; nome: string }> {
  const funis = await pedirJson<Funil[]>("RD Station CRM", url(token, "/deal_pipelines"))
  if (!Array.isArray(funis)) throw new ErroDaFonte("o RD Station CRM não reconheceu o token", "expirada")
  const nomes = funis.map((f) => f.name).filter(Boolean)
  const nome = nomes.length === 0 ? "RD Station CRM" : nomes.length === 1 ? `Funil ${nomes[0]}` : `Funis ${nomes.slice(0, 2).join(", ")}${nomes.length > 2 ? ` e mais ${nomes.length - 2}` : ""}`
  return { id: `rd:${createHash("sha256").update(token).digest("hex").slice(0, 16)}`, nome: nome.slice(0, 120) }
}

/**
 * Por dia: negociações criadas (e o valor), ganhas e perdidas (e o valor ganho), pela data de criação e de fechamento.
 * Retrato de hoje: as abertas por etapa (quantidade e valor), na ordem do funil.
 */
export function conectorDoRd(): Conector {
  return {
    fonte: "rd_station_crm",
    acesso: async (t) => t,
    recortes: ["total"],
    async dias(token, conta, de, ate) {
      const fuso = conta.fuso ?? FUSO
      const s = new Somador()
      const periodo = { start_date: de, end_date: ate }
      for (const n of await negociacoes(token, { ...periodo, created_at_period: "true" })) {
        if (!n.created_at) continue
        const dia = diaNoFuso(n.created_at, fuso)
        if (dia >= de && dia <= ate) s.somar("total", "", dia, { negocios: 1, valorCriado: numero(n.amount_total) })
      }
      for (const n of await negociacoes(token, { ...periodo, closed_at_period: "true" })) {
        if (!n.closed_at || n.win === null || n.win === undefined) continue
        const dia = diaNoFuso(n.closed_at, fuso)
        if (dia < de || dia > ate) continue
        s.somar("total", "", dia, n.win ? { ganhos: 1, valorGanho: numero(n.amount_total) } : { perdidos: 1 })
      }
      return s.lista()
    },
    retrato: {
      recorte: "etapa",
      async ler(token, _conta, hoje): Promise<LinhaDeFonte[]> {
        const funis = await pedirJson<Funil[]>("RD Station CRM", url(token, "/deal_pipelines"))
        const ordem = new Map<string, number>()
        let i = 0
        for (const f of funis ?? []) for (const e of [...(f.deal_stages ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) ordem.set(e.name, i++)
        const s = new Somador()
        // Em andamento: sem ganho nem perda (`win=null`); o filtro da API e a conferência aqui.
        for (const n of await negociacoes(token, { win: "null" })) {
          if (n.win !== null && n.win !== undefined) continue
          if (n.closed_at) continue
          const etapa = n.deal_stage?.name ?? "Sem etapa"
          s.somar("etapa", etapa, hoje, { abertos: 1, valorAberto: numero(n.amount_total) })
        }
        return s.lista().map((l) => ({ ...l, valores: { ...l.valores, ordem: ordem.get(l.chave ?? "") ?? 999 } }))
      },
    },
  }
}
