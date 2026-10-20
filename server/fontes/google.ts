import type { ConfigDoApp } from "../ambiente.js"
import { pedirJson, Somador, numero, type Conector, type ContaDaFonte, type LinhaDeFonte } from "./conector.js"
import { ErroDaFonte, somarDias } from "./meta.js"

// Google (PD-123): um cliente OAuth para o GA4 e o Search Console. Cada fonte pede só o escopo dela (o GA4,
// `analytics.readonly`; o Search Console, `webmasters.readonly`) e guarda o token de renovação, cifrado; o de acesso
// (1 h) sai dele a cada rodada. `access_type=offline` + `prompt=consent` garantem o token de renovação também na
// segunda vez. Em modo de teste do Google, a renovação vence em 7 dias: a fonte pede Reconectar (PD-055).

const AUTORIZAR = "https://accounts.google.com/o/oauth2/v2/auth"
const TOKEN = "https://oauth2.googleapis.com/token"
const ADMIN = "https://analyticsadmin.googleapis.com/v1beta"
const DADOS = "https://analyticsdata.googleapis.com/v1beta"
const BUSCA = "https://www.googleapis.com/webmasters/v3"

export const ESCOPO = { ga4: "https://www.googleapis.com/auth/analytics.readonly", search_console: "https://www.googleapis.com/auth/webmasters.readonly" } as const
export type FonteDoGoogle = keyof typeof ESCOPO

/** Os canais do GA4 (agrupamento padrão) em português (PD-023). O que não está aqui fica como veio. */
const CANAL: Record<string, string> = {
  "Organic Search": "Busca orgânica",
  "Paid Search": "Busca paga",
  "Organic Social": "Social orgânico",
  "Paid Social": "Social pago",
  Direct: "Direto",
  Referral: "Referência",
  Email: "E-mail",
  Unassigned: "Não atribuído",
  "Cross-network": "Várias redes",
  Display: "Display",
  "Organic Video": "Vídeo orgânico",
  "Paid Video": "Vídeo pago",
  "Organic Shopping": "Shopping orgânico",
  "Paid Shopping": "Shopping pago",
  "Paid Other": "Outros pagos",
  Affiliates: "Afiliados",
  SMS: "SMS",
  Audio: "Áudio",
  "Mobile Push Notifications": "Notificação no celular",
}
/** Os canais pagos (o dashboard Pago vs orgânico separa por aqui). */
export const CANAIS_PAGOS = new Set(["Busca paga", "Social pago", "Display", "Várias redes", "Vídeo pago", "Shopping pago", "Outros pagos", "Afiliados"])

/** Os valores especiais da campanha no GA4 em português. */
const CAMPANHA: Record<string, string> = { "(not set)": "(sem campanha)", "(direct)": "(direto)", "(organic)": "(orgânico)", "(referral)": "(referência)", "(data not available)": "(sem dado)" }

const diaDoGa4 = (v: string) => `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`

export function criarGoogle(cfg: ConfigDoApp) {
  async function token(params: Record<string, string>) {
    try {
      return await pedirJson<{ access_token: string; expires_in?: number; refresh_token?: string; scope?: string }>("Google", TOKEN, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: cfg.id, client_secret: cfg.segredo, ...params }),
      })
    } catch (e) {
      // `invalid_grant`: a renovação venceu ou foi revogada (400). Reconectar.
      if (e instanceof ErroDaFonte && e.codigo === 400 && /invalid_grant/.test(e.message)) throw new ErroDaFonte(e.message, "expirada", 400)
      throw e
    }
  }

  const comToken = (t: string, init?: RequestInit): RequestInit => ({ ...init, headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${t}` } })

  return {
    urlDeLogin(fonte: FonteDoGoogle, retorno: string, estado: string): string {
      const p = new URLSearchParams({
        client_id: cfg.id,
        redirect_uri: retorno,
        response_type: "code",
        scope: ESCOPO[fonte],
        access_type: "offline",
        prompt: "consent",
        include_granted_scopes: "true",
        state: estado,
      })
      return `${AUTORIZAR}?${p}`
    },

    /** Código do retorno → token de renovação (é o que fica guardado). Sem ele, a autorização não serve para a agenda. */
    async trocarCodigo(codigo: string, retorno: string, fonte: FonteDoGoogle): Promise<string> {
      const t = await token({ code: codigo, redirect_uri: retorno, grant_type: "authorization_code" })
      if (!t.refresh_token) throw new ErroDaFonte("o Google não mandou o token de renovação", "outro")
      if (t.scope && !t.scope.split(" ").includes(ESCOPO[fonte])) throw new ErroDaFonte("a permissão de leitura não foi marcada", "permissao")
      return t.refresh_token
    },

    async acesso(renovacao: string): Promise<string> {
      return (await token({ refresh_token: renovacao, grant_type: "refresh_token" })).access_token
    },

    /** Propriedades do GA4 que o login alcança, com o fuso e a moeda de cada uma. */
    async propriedades(t: string): Promise<ContaDaFonte[]> {
      const out: ContaDaFonte[] = []
      let pagina: string | undefined
      do {
        const r: { accountSummaries?: { displayName?: string; propertySummaries?: { property: string; displayName?: string }[] }[]; nextPageToken?: string } = await pedirJson(
          "GA4",
          `${ADMIN}/accountSummaries?${new URLSearchParams({ pageSize: "200", ...(pagina ? { pageToken: pagina } : {}) })}`,
          comToken(t),
        )
        for (const conta of r.accountSummaries ?? [])
          for (const p of conta.propertySummaries ?? []) {
            const id = p.property.replace(/^properties\//, "")
            out.push({ id, nome: p.displayName ?? id, detalhe: conta.displayName ? `conta ${conta.displayName}` : null, moeda: "BRL", fuso: "America/Sao_Paulo", disponivel: true, motivo: null })
          }
        pagina = r.nextPageToken
      } while (pagina && out.length < 1000)
      // Fuso e moeda de cada propriedade (até 50, em paralelo: a lista do conectar não passa disso na prática).
      await Promise.all(
        out.slice(0, 50).map(async (p) => {
          const d = await pedirJson<{ timeZone?: string; currencyCode?: string }>("GA4", `${ADMIN}/properties/${p.id}`, comToken(t)).catch(() => null)
          if (d?.timeZone) p.fuso = d.timeZone
          if (d?.currencyCode) p.moeda = d.currencyCode
        }),
      )
      return out
    },

    /** Sites do Search Console que o login lê (o não verificado aparece, sem poder escolher). */
    async sites(t: string): Promise<ContaDaFonte[]> {
      const r = await pedirJson<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>("Search Console", `${BUSCA}/sites`, comToken(t))
      return (r.siteEntry ?? [])
        .map((s) => {
          const dominio = s.siteUrl.startsWith("sc-domain:")
          const ok = s.permissionLevel !== "siteUnverifiedUser"
          return {
            id: s.siteUrl,
            nome: dominio ? s.siteUrl.slice("sc-domain:".length) : s.siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, ""),
            detalhe: dominio ? "propriedade de domínio" : "prefixo de URL",
            moeda: "BRL",
            // O Search Console conta o dia no horário do Pacífico.
            fuso: "America/Los_Angeles",
            disponivel: ok,
            motivo: ok ? null : "Site não verificado nesta conta do Google.",
          }
        })
        .sort((a, b) => a.nome.localeCompare(b.nome))
    },

    /** Relatório do GA4 (paginado pelo `offset`). */
    async relatorio(t: string, propriedade: string, de: string, ate: string, dimensoes: string[], metricas: string[]) {
      const linhas: { d: string[]; m: number[] }[] = []
      for (let offset = 0; offset < 250_000; ) {
        const r = await pedirJson<{ rows?: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }[]; rowCount?: number }>(
          "GA4",
          `${DADOS}/properties/${propriedade}:runReport`,
          comToken(t, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dateRanges: [{ startDate: de, endDate: ate }], dimensions: dimensoes.map((name) => ({ name })), metrics: metricas.map((name) => ({ name })), limit: 50_000, offset }),
          }),
        )
        for (const l of r.rows ?? []) linhas.push({ d: l.dimensionValues.map((x) => x.value), m: l.metricValues.map((x) => numero(x.value)) })
        offset += 50_000
        if (!r.rows?.length || (r.rowCount ?? 0) <= offset) break
      }
      return linhas
    },

    /** Consulta do Search Console (até 25 mil linhas por chamada, paginada pelo `startRow`). */
    async busca(t: string, site: string, de: string, ate: string, dimensoes: string[], maximo: number) {
      const linhas: { keys: string[]; clicks: number; impressions: number; position: number }[] = []
      for (let inicio = 0; inicio < maximo; inicio += 25_000) {
        const r = await pedirJson<{ rows?: { keys: string[]; clicks: number; impressions: number; position: number }[] }>(
          "Search Console",
          `${BUSCA}/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
          comToken(t, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ startDate: de, endDate: ate, dimensions: dimensoes, rowLimit: Math.min(25_000, maximo - inicio), startRow: inicio, dataState: "all" }),
          }),
        )
        linhas.push(...(r.rows ?? []))
        if ((r.rows?.length ?? 0) < 25_000) break
      }
      return linhas
    },
  }
}

export type ClienteDoGoogle = ReturnType<typeof criarGoogle>

/**
 * GA4: sessões, sessões engajadas, novos usuários, eventos-chave (as conversões), receita e transações, por canal e
 * dia, e por campanha e dia. Tudo somável: os usuários ativos não somam entre dias, então ficam de fora.
 */
export function conectorDoGa4(g: ClienteDoGoogle): Conector {
  const METRICAS = ["sessions", "engagedSessions", "newUsers", "keyEvents", "totalRevenue", "transactions"]
  const valores = (m: number[]) => ({ sessoes: m[0], sessoesEngajadas: m[1], novosUsuarios: m[2], conversoes: m[3], receita: m[4], transacoes: m[5] })
  return {
    fonte: "ga4",
    acesso: (r) => g.acesso(r),
    recortes: ["total", "canal", "campanha"],
    async dias(t, conta, de, ate) {
      const s = new Somador()
      for (const l of await g.relatorio(t, conta.conta_id, de, ate, ["date", "sessionDefaultChannelGroup"], METRICAS)) {
        const dia = diaDoGa4(l.d[0])
        const v = valores(l.m)
        s.somar("total", "", dia, v)
        s.somar("canal", CANAL[l.d[1]] ?? l.d[1], dia, v)
      }
      for (const l of await g.relatorio(t, conta.conta_id, de, ate, ["date", "sessionCampaignName"], ["sessions", "keyEvents", "totalRevenue"])) {
        s.somar("campanha", CAMPANHA[l.d[1]] ?? l.d[1], diaDoGa4(l.d[0]), { sessoes: l.m[0], conversoes: l.m[1], receita: l.m[2] })
      }
      return s.lista()
    },
  }
}

/** O detalhe por consulta e por página só nos últimos 90 dias (o total vai do histórico inteiro): o volume cresce rápido. */
const DIAS_COM_DETALHE = 90

/**
 * Search Console: cliques, impressões e a posição (ponderada pelas impressões, para somar) por dia, por consulta e por
 * página. O CTR e a posição média saem na leitura: cliques ÷ impressões e posição ponderada ÷ impressões.
 */
export function conectorDoSearchConsole(g: ClienteDoGoogle): Conector {
  const valores = (l: { clicks: number; impressions: number; position: number }) => ({ cliques: l.clicks, impressoes: l.impressions, posicaoPonderada: l.position * l.impressions })
  return {
    fonte: "search_console",
    acesso: (r) => g.acesso(r),
    recortes: ["total", "consulta", "pagina"],
    async dias(t, conta, de, ate, hoje) {
      const linhas: LinhaDeFonte[] = (await g.busca(t, conta.conta_id, de, ate, ["date"], 25_000)).map((l) => ({ recorte: "total", dia: l.keys[0], valores: valores(l) }))
      if (ate >= somarDias(hoje, -DIAS_COM_DETALHE)) {
        for (const [dimensao, recorte] of [["query", "consulta"], ["page", "pagina"]] as const)
          for (const l of await g.busca(t, conta.conta_id, de, ate, ["date", dimensao], 50_000)) linhas.push({ recorte, chave: l.keys[1], dia: l.keys[0], valores: valores(l) })
      }
      return linhas
    },
  }
}
