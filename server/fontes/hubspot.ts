import type { ConfigDoApp } from "../ambiente.js"
import { diaNoFuso, esperar, numero, pedirJson, Somador, type Conector, type LinhaDeFonte } from "./conector.js"
import { ErroDaFonte } from "./meta.js"

// HubSpot (PD-125), por OAuth de app público: o token de acesso dura 30 min e sai do de renovação (o que fica guardado,
// cifrado) a cada rodada. A conta é o portal (`hub_id`), com o domínio como nome. Só leitura: negócios (criados,
// ganhos, perdidos e abertos por etapa) e contatos novos. A busca do HubSpot aceita 5 chamadas por segundo: as
// chamadas vão uma de cada vez, com pausa.

const AUTORIZAR = "https://app.hubspot.com/oauth/authorize"
const API = "https://api.hubapi.com"
const ESCOPOS = "oauth crm.objects.deals.read crm.objects.contacts.read"

type Objeto = { id: string; properties: Record<string, string | null> }
type Filtro = { propertyName: string; operator: string; value?: string; highValue?: string }

/** Início e fim de uma janela de dias em milissegundos (o HubSpot filtra datas assim), no fuso do portal. */
function limites(de: string, ate: string): { inicio: string; fim: string } {
  // A janela vai um dia a mais para cada lado; o dia certo sai do instante convertido para o fuso, depois.
  const inicio = Date.parse(`${de}T00:00:00Z`) - 86_400_000
  const fim = Date.parse(`${ate}T23:59:59Z`) + 86_400_000
  return { inicio: String(inicio), fim: String(fim) }
}

export function criarHubspot(cfg: ConfigDoApp) {
  const comToken = (t: string, init?: RequestInit): RequestInit => ({ ...init, headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${t}`, "Content-Type": "application/json" } })

  async function token(params: Record<string, string>) {
    try {
      return await pedirJson<{ access_token: string; refresh_token?: string; expires_in?: number }>("HubSpot", `${API}/oauth/v1/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: cfg.id, client_secret: cfg.segredo, ...params }),
      })
    } catch (e) {
      // Renovação revogada (o app foi desinstalado do portal): 400 BAD_REFRESH_TOKEN. Reconectar.
      if (e instanceof ErroDaFonte && e.codigo === 400) throw new ErroDaFonte(e.message, "expirada", 400)
      throw e
    }
  }

  /** Todos os resultados de uma busca (até 10 mil, o limite da busca do HubSpot). */
  async function buscar(t: string, objeto: "deals" | "contacts", filtros: Filtro[], propriedades: string[]): Promise<Objeto[]> {
    const out: Objeto[] = []
    let depois: string | undefined
    do {
      const r: { results?: Objeto[]; paging?: { next?: { after?: string } } } = await pedirJson(
        "HubSpot",
        `${API}/crm/v3/objects/${objeto}/search`,
        comToken(t, { method: "POST", body: JSON.stringify({ filterGroups: [{ filters: filtros }], properties: propriedades, limit: 200, ...(depois ? { after: depois } : {}) }) }),
      )
      out.push(...(r.results ?? []))
      depois = r.paging?.next?.after
      await esperar(250)
    } while (depois && out.length < 10_000)
    return out
  }

  return {
    urlDeLogin(retorno: string, estado: string): string {
      return `${AUTORIZAR}?${new URLSearchParams({ client_id: cfg.id, redirect_uri: retorno, scope: ESCOPOS, state: estado })}`
    },

    /** Código → token de renovação (o guardado) e o de acesso (para ler o portal agora). */
    async trocarCodigo(codigo: string, retorno: string): Promise<{ renovacao: string; acesso: string }> {
      const t = await token({ grant_type: "authorization_code", code: codigo, redirect_uri: retorno })
      if (!t.refresh_token) throw new ErroDaFonte("o HubSpot não mandou o token de renovação", "outro")
      return { renovacao: t.refresh_token, acesso: t.access_token }
    },

    async acesso(renovacao: string): Promise<string> {
      return (await token({ grant_type: "refresh_token", refresh_token: renovacao })).access_token
    },

    /** O portal do token: id, domínio, moeda e fuso. */
    async portal(acesso: string): Promise<{ id: string; nome: string; moeda: string; fuso: string }> {
      const info = await pedirJson<{ hub_id: number; hub_domain?: string }>("HubSpot", `${API}/oauth/v1/access-tokens/${encodeURIComponent(acesso)}`)
      const detalhe = await pedirJson<{ companyCurrency?: string; timeZone?: string }>("HubSpot", `${API}/account-info/v3/details`, comToken(acesso)).catch(() => null)
      return { id: String(info.hub_id), nome: info.hub_domain ?? `Portal ${info.hub_id}`, moeda: detalhe?.companyCurrency ?? "BRL", fuso: detalhe?.timeZone ?? "America/Sao_Paulo" }
    },

    /** Nome e ordem de cada etapa dos funis de negócio (o id da etapa vem cru no negócio). */
    async etapas(t: string): Promise<Map<string, { nome: string; ordem: number }>> {
      const r = await pedirJson<{ results?: { label: string; stages?: { id: string; label: string; displayOrder?: number }[] }[] }>("HubSpot", `${API}/crm/v3/pipelines/deals`, comToken(t)).catch(() => null)
      const out = new Map<string, { nome: string; ordem: number }>()
      let i = 0
      const varios = (r?.results?.length ?? 0) > 1
      for (const f of r?.results ?? [])
        for (const e of [...(f.stages ?? [])].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))) out.set(e.id, { nome: varios ? `${e.label} (${f.label})` : e.label, ordem: i++ })
      return out
    },

    buscar,
  }
}

export type ClienteDoHubspot = ReturnType<typeof criarHubspot>

/**
 * Por dia: negócios criados (e o valor), ganhos e perdidos (pela data de fechamento) e contatos novos. Retrato de hoje:
 * os negócios abertos por etapa (quantidade e valor), na ordem dos funis.
 */
export function conectorDoHubspot(h: ClienteDoHubspot): Conector {
  return {
    fonte: "hubspot",
    acesso: (r) => h.acesso(r),
    recortes: ["total"],
    async dias(t, conta, de, ate) {
      const fuso = conta.fuso ?? "America/Sao_Paulo"
      const { inicio, fim } = limites(de, ate)
      const s = new Somador()
      const dentro = (instante: string | null | undefined) => {
        if (!instante) return null
        const dia = diaNoFuso(instante, fuso)
        return dia >= de && dia <= ate ? dia : null
      }
      for (const n of await h.buscar(t, "deals", [{ propertyName: "createdate", operator: "BETWEEN", value: inicio, highValue: fim }], ["createdate", "amount"])) {
        const dia = dentro(n.properties.createdate)
        if (dia) s.somar("total", "", dia, { negocios: 1, valorCriado: numero(n.properties.amount) })
      }
      const fechados = await h.buscar(
        t,
        "deals",
        [
          { propertyName: "closedate", operator: "BETWEEN", value: inicio, highValue: fim },
          { propertyName: "hs_is_closed", operator: "EQ", value: "true" },
        ],
        ["closedate", "amount", "hs_is_closed_won"],
      )
      for (const n of fechados) {
        const dia = dentro(n.properties.closedate)
        if (!dia) continue
        s.somar("total", "", dia, n.properties.hs_is_closed_won === "true" ? { ganhos: 1, valorGanho: numero(n.properties.amount) } : { perdidos: 1 })
      }
      for (const c of await h.buscar(t, "contacts", [{ propertyName: "createdate", operator: "BETWEEN", value: inicio, highValue: fim }], ["createdate"])) {
        const dia = dentro(c.properties.createdate)
        if (dia) s.somar("total", "", dia, { contatosNovos: 1 })
      }
      return s.lista()
    },
    retrato: {
      recorte: "etapa",
      async ler(t, _conta, hoje): Promise<LinhaDeFonte[]> {
        const etapas = await h.etapas(t)
        const s = new Somador()
        for (const n of await h.buscar(t, "deals", [{ propertyName: "hs_is_closed", operator: "EQ", value: "false" }], ["dealstage", "amount"])) {
          const e = etapas.get(n.properties.dealstage ?? "")
          s.somar("etapa", e?.nome ?? "Sem etapa", hoje, { abertos: 1, valorAberto: numero(n.properties.amount), ordem: 0 })
        }
        const ordemDe = new Map([...etapas.values()].map((e) => [e.nome, e.ordem]))
        return s.lista().map((l) => ({ ...l, valores: { ...l.valores, ordem: ordemDe.get(l.chave ?? "") ?? 999 } }))
      },
    },
  }
}
