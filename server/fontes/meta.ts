import type { ConfigDaMeta } from "../ambiente.js"
import { chamadaLegivel } from "./chamadas.js"

// Cliente da Graph API da Meta para a Meta Ads (ADR-002 › fase 2 · PD-060): login, contas de anúncios, campanhas,
// conjuntos e anúncios, e métricas por anúncio e dia (Insights). Só leitura: `ads_read`, e nada aqui publica, pausa
// ou altera (contrato 14). Desconectar não revoga na Meta: `DELETE /me/permissions` derrubaria todos os tokens da
// pessoa neste app, inclusive os das outras empresas que ela conectou.

export type TipoDeFalha = "expirada" | "limite" | "permissao" | "outro"

export class ErroDaFonte extends Error {
  readonly tipo: TipoDeFalha
  readonly codigo?: number
  readonly subcodigo?: number
  constructor(message: string, tipo: TipoDeFalha, codigo?: number, subcodigo?: number) {
    super(message)
    this.tipo = tipo
    this.codigo = codigo
    this.subcodigo = subcodigo
  }
}

export type ContaDeAnuncios = { id: string; nome: string; moeda: string; fuso: string; ativa: boolean; status: number }
/** O texto do anúncio (PD-085): título, texto e a chamada, que os agentes de criativos leem. */
export type Criativo = { titulo?: string; texto?: string; chamada?: string }
/** A imagem do criativo na Meta (PD-107): o endereço expira, por isso a sincronização copia para o Storage. */
export type ImagemDoCriativo = { criativo: string; origem: string; formato: "imagem" | "video" | "carrossel" }
export type Entidade = {
  nivel: "campanha" | "conjunto" | "anuncio"
  id: string
  pai?: string
  nome: string
  status?: string
  objetivo?: string
  orcamentoDiario?: string
  criativo?: Criativo
  imagem?: ImagemDoCriativo
  /** O formato do criativo, mesmo sem imagem (o quadro neutro diz qual é · PD-160). */
  formato?: ImagemDoCriativo["formato"]
  publico?: PublicoDoConjunto
}

/**
 * O público de um conjunto (PD-154), do `targeting` da Meta: idade, gênero, locais, os públicos personalizados (incluídos
 * e excluídos), os interesses e comportamentos e se o público Advantage+ está ligado. É o que permite contar em quantos
 * conjuntos cada público está ("XX/total") e quanto do investimento ele leva.
 */
export type PublicoDoConjunto = {
  idadeMin: number | null
  idadeMax: number | null
  generos: ("female" | "male")[]
  locais: string[]
  audiencias: { id: string; nome: string }[]
  excluidas: { id: string; nome: string }[]
  interesses: { id: string; nome: string }[]
  advantage: boolean
}

type Item = { id?: string | number; name?: string }
type TargetingDaMeta = {
  age_min?: number
  age_max?: number
  genders?: number[]
  geo_locations?: { countries?: string[]; regions?: Item[]; cities?: Item[]; location_types?: string[] }
  custom_audiences?: Item[]
  excluded_custom_audiences?: Item[]
  flexible_spec?: { interests?: Item[]; behaviors?: Item[] }[]
  interests?: Item[]
  behaviors?: Item[]
  targeting_automation?: { advantage_audience?: number }
}

export function publicoDe(t: TargetingDaMeta | undefined): PublicoDoConjunto | undefined {
  if (!t) return undefined
  const itens = (xs: Item[] | undefined) => (xs ?? []).filter((x) => x.id !== undefined).map((x) => ({ id: String(x.id), nome: String(x.name ?? x.id).slice(0, 200) })).slice(0, 50)
  const unicos = (xs: { id: string; nome: string }[]) => [...new Map(xs.map((x) => [x.id, x])).values()]
  const geo = t.geo_locations
  return {
    idadeMin: t.age_min ?? null,
    idadeMax: t.age_max ?? null,
    generos: (t.genders ?? []).map((g) => (g === 1 ? "male" : "female") as "female" | "male"),
    locais: [...(geo?.countries ?? []), ...itens(geo?.regions).map((x) => x.nome), ...itens(geo?.cities).map((x) => x.nome)].slice(0, 30),
    audiencias: itens(t.custom_audiences),
    excluidas: itens(t.excluded_custom_audiences),
    interesses: unicos([...itens(t.interests), ...itens(t.behaviors), ...(t.flexible_spec ?? []).flatMap((f) => [...itens(f.interests), ...itens(f.behaviors)])]).slice(0, 50),
    advantage: t.targeting_automation?.advantage_audience === 1,
  }
}

type ChamadaDaMeta = { type?: string }
type CriativoDaMeta = {
  id?: string
  image_url?: string
  thumbnail_url?: string
  video_id?: string
  title?: string
  body?: string
  call_to_action_type?: string
  object_story_spec?: {
    link_data?: { name?: string; message?: string; call_to_action?: ChamadaDaMeta; picture?: string; child_attachments?: { picture?: string; image_url?: string }[] }
    video_data?: { title?: string; message?: string; call_to_action?: ChamadaDaMeta; image_url?: string }
    photo_data?: { url?: string }
  }
}

/** Título, texto e chamada de um criativo (o formato antigo no topo; o de link e o de vídeo no `object_story_spec`). */
export function criativoDe(c: CriativoDaMeta | undefined): Criativo | undefined {
  if (!c) return undefined
  const link = c.object_story_spec?.link_data
  const video = c.object_story_spec?.video_data
  const chamada = c.call_to_action_type ?? link?.call_to_action?.type ?? video?.call_to_action?.type
  const out: Criativo = {
    titulo: (c.title ?? link?.name ?? video?.title)?.slice(0, 200),
    texto: (c.body ?? link?.message ?? video?.message)?.slice(0, 1000),
    chamada: chamadaLegivel(chamada) ?? undefined,
  }
  return out.titulo || out.texto || out.chamada ? out : undefined
}
/** O formato do criativo (vídeo, carrossel ou imagem), mesmo quando a Meta não dá a imagem. */
export function formatoDe(c: CriativoDaMeta | undefined): ImagemDoCriativo["formato"] | undefined {
  if (!c) return undefined
  const spec = c.object_story_spec
  if (c.video_id || spec?.video_data) return "video"
  if ((spec?.link_data?.child_attachments ?? []).length > 1) return "carrossel"
  return c.id || c.image_url || spec?.link_data || spec?.photo_data ? "imagem" : undefined
}

/**
 * A melhor imagem do criativo e o formato: a imagem cheia do anúncio de imagem, o quadro do vídeo, a primeira do
 * carrossel, a do link; por último a miniatura que a Meta gera. Sem nenhuma, nada (o cartão mostra o quadro neutro).
 */
export function imagemDe(c: CriativoDaMeta | undefined): ImagemDoCriativo | undefined {
  if (!c?.id) return undefined
  const spec = c.object_story_spec
  const filhos = spec?.link_data?.child_attachments ?? []
  const formato = formatoDe(c) ?? "imagem"
  const origem = c.image_url ?? spec?.video_data?.image_url ?? filhos[0]?.picture ?? filhos[0]?.image_url ?? spec?.link_data?.picture ?? spec?.photo_data?.url ?? c.thumbnail_url
  if (!origem || !/^https:\/\//.test(origem)) return undefined
  return { criativo: c.id, origem, formato }
}

export type LinhaDoDia = {
  /** Nomes como a métrica traz: campanha arquivada não vem na lista de campanhas, mas o gasto dela vem aqui. */
  nomes: { campanha?: string; conjunto?: string; anuncio?: string }
  campanha: string
  conjunto: string
  anuncio: string
  dia: string
  investimento: string
  impressoes: string
  cliques: string
  cliquesNoLink: string
  acoes: Record<string, number>
  valores: Record<string, number>
}

type RespostaDaGraph<T> = { data?: T[]; paging?: { next?: string }; error?: { message: string; code: number; error_subcode?: number; type?: string } }

/**
 * Código de erro da Graph API → o que a conexão faz (PD-055): token inválido ou revogado (190, 102) e falta de
 * permissão (10, 200 a 299) pedem Reconectar; limite de uso (4, 17, 32, 613, 80000 a 80014) e o resto tentam de novo.
 */
export function tipoDoErro(codigo?: number): TipoDeFalha {
  if (codigo === 190 || codigo === 102) return "expirada"
  if (codigo === 10 || codigo === 200 || (codigo !== undefined && codigo >= 200 && codigo <= 299)) return "permissao"
  if (codigo === 4 || codigo === 17 || codigo === 32 || codigo === 613 || (codigo !== undefined && codigo >= 80000 && codigo <= 80014)) return "limite"
  return "outro"
}

// Ações que a Meta repete de formas diferentes (a mesma compra em `purchase`, `omni_purchase` e
// `offsite_conversion.fb_pixel_purchase`): guardamos todas e a leitura escolhe uma, pelo vocabulário da empresa.
function objetivoDoConjunto(c: { optimization_goal?: string; promoted_object?: { custom_event_type?: string } }): string | undefined {
  if (!c.optimization_goal) return undefined
  const evento = c.promoted_object?.custom_event_type
  return evento ? `${c.optimization_goal}:${evento}` : c.optimization_goal
}

function porTipo(lista?: { action_type: string; value: string }[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const a of lista ?? []) out[a.action_type] = Number(a.value) || 0
  return out
}

// Orçamento vem na menor unidade da moeda: centavos no real e no dólar; iene, peso chileno, peso colombiano e won
// não têm centavos (developers.facebook.com › Marketing API › Currencies).
const SEM_CENTAVOS = new Set(["JPY", "CLP", "COP", "KRW"])

/** Soma um dia a "AAAA-MM-DD". */
export function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** O endereço com a metade do `limit`; sem `limit` ou já em 25, nada (não há o que reduzir). */
export function paginaMenor(url: string): string | null {
  const u = new URL(url)
  const limite = Number(u.searchParams.get("limit"))
  if (!limite || limite <= 25) return null
  u.searchParams.set("limit", String(Math.max(25, Math.floor(limite / 2))))
  return u.toString()
}

export function criarMeta(cfg: ConfigDaMeta) {
  const graph = `${cfg.graphUrl}/${cfg.versao}`

  async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
    let r: Response
    try {
      r = await fetch(url, init)
    } catch (e) {
      throw new ErroDaFonte(`sem conexão com a Meta: ${String(e)}`, "outro")
    }
    const json = (await r.json().catch(() => ({}))) as T & RespostaDaGraph<unknown>
    if (!r.ok || json.error) {
      const e = json.error
      throw new ErroDaFonte(e?.message ?? `Meta respondeu ${r.status}`, tipoDoErro(e?.code), e?.code, e?.error_subcode)
    }
    return json
  }

  /**
   * Todas as páginas de uma listagem (a Meta devolve `paging.next` com o cursor). "Please reduce the amount of data"
   * (código 1, ou 100 com o subcódigo 1487534) é a página pesada demais, comum nos anúncios com o criativo: a mesma
   * página de novo com a metade do `limit`, até 25; as seguintes já vêm com o limite menor no `next`.
   */
  async function todas<T>(url: string): Promise<T[]> {
    const out: T[] = []
    let proxima: string | undefined = url
    while (proxima) {
      let pagina: RespostaDaGraph<T>
      try {
        pagina = await pedir<RespostaDaGraph<T>>(proxima)
      } catch (e) {
        const menor = paginaMenor(proxima)
        if (menor && e instanceof ErroDaFonte && (e.codigo === 1 || e.subcodigo === 1487534)) {
          proxima = menor
          continue
        }
        throw e
      }
      out.push(...(pagina.data ?? []))
      proxima = pagina.paging?.next
    }
    return out
  }

  const comToken = (caminho: string, token: string, params: Record<string, string> = {}) => `${graph}${caminho}?${new URLSearchParams({ ...params, access_token: token })}`

  return {
    /** Login da Meta (Login para Empresas com `config_id`, ou o login com o escopo `ads_read`). */
    urlDeLogin(retorno: string, estado: string): string {
      const p = new URLSearchParams({ client_id: cfg.appId, redirect_uri: retorno, state: estado, response_type: "code" })
      if (cfg.configId) p.set("config_id", cfg.configId)
      else p.set("scope", "ads_read")
      return `${cfg.dialogUrl}/${cfg.versao}/dialog/oauth?${p}`
    },

    /** Código do retorno → token. O de curta duração vira o de longa (cerca de 60 dias); sem `expires_in`, não vence. */
    async trocarCodigo(codigo: string, retorno: string): Promise<{ token: string; expiraEm: Date | null }> {
      const curto = await pedir<{ access_token: string; expires_in?: number }>(
        `${graph}/oauth/access_token?${new URLSearchParams({ client_id: cfg.appId, client_secret: cfg.appSecret, redirect_uri: retorno, code: codigo })}`
      )
      const longo = await pedir<{ access_token: string; expires_in?: number }>(
        `${graph}/oauth/access_token?${new URLSearchParams({ grant_type: "fb_exchange_token", client_id: cfg.appId, client_secret: cfg.appSecret, fb_exchange_token: curto.access_token })}`
      ).catch(() => curto)
      return { token: longo.access_token, expiraEm: longo.expires_in ? new Date(Date.now() + longo.expires_in * 1000) : null }
    },

    /** Contas de anúncios que o login alcança. `account_status` 1 = ativa; as outras aparecem sem poder escolher. */
    async contas(token: string): Promise<ContaDeAnuncios[]> {
      const linhas = await todas<{ id: string; name: string; currency: string; timezone_name: string; account_status: number }>(
        comToken("/me/adaccounts", token, { fields: "id,name,currency,timezone_name,account_status", limit: "100" })
      )
      return linhas.map((l) => ({ id: l.id, nome: l.name, moeda: l.currency, fuso: l.timezone_name, ativa: l.account_status === 1, status: l.account_status }))
    },

    /** Campanhas, conjuntos e anúncios da conta (arquivados e excluídos não vêm; o nome deles vem nas métricas). */
    async entidades(token: string, conta: string, moeda: string | null): Promise<Entidade[]> {
      const divisor = moeda && SEM_CENTAVOS.has(moeda) ? 1 : 100
      const reais = (v?: string) => (v ? String(Number(v) / divisor) : undefined)
      const [campanhas, conjuntos, anuncios] = await Promise.all([
        todas<{ id: string; name: string; effective_status?: string; objective?: string; daily_budget?: string }>(comToken(`/${conta}/campaigns`, token, { fields: "id,name,effective_status,objective,daily_budget", limit: "500" })),
        todas<{ id: string; name: string; campaign_id: string; effective_status?: string; daily_budget?: string; optimization_goal?: string; promoted_object?: { custom_event_type?: string }; targeting?: TargetingDaMeta }>(
          comToken(`/${conta}/adsets`, token, { fields: "id,name,campaign_id,effective_status,daily_budget,optimization_goal,promoted_object,targeting", limit: "500" }),
        ),
        todas<{ id: string; name: string; adset_id: string; effective_status?: string; creative?: CriativoDaMeta }>(
          // Com a imagem cheia, o vídeo e a miniatura da Meta, a última opção (64 px) quando não há outra (PD-107).
          comToken(`/${conta}/ads`, token, { fields: "id,name,adset_id,effective_status,creative{id,title,body,call_to_action_type,object_story_spec,image_url,thumbnail_url,video_id}", limit: "200" }),
        ),
      ])
      return [
        ...campanhas.map((c): Entidade => ({ nivel: "campanha", id: c.id, nome: c.name, status: c.effective_status, objetivo: c.objective, orcamentoDiario: reais(c.daily_budget) })),
        // No conjunto, o objetivo é a meta de otimização, com o evento do pixel quando há ("OFFSITE_CONVERSIONS:PURCHASE"):
        // é o que decide o resultado da conta (PD-097 · `interno.vocabulario_da_conta`).
        ...conjuntos.map((c): Entidade => ({ nivel: "conjunto", id: c.id, pai: c.campaign_id, nome: c.name, status: c.effective_status, objetivo: objetivoDoConjunto(c), orcamentoDiario: reais(c.daily_budget), publico: publicoDe(c.targeting) })),
        ...anuncios.map((a): Entidade => ({ nivel: "anuncio", id: a.id, pai: a.adset_id, nome: a.name, status: a.effective_status, criativo: criativoDe(a.creative), imagem: imagemDe(a.creative), formato: formatoDe(a.creative) })),
      ]
    },

    /** Baixa a imagem de um criativo (o endereço que a Meta deu, que expira): os bytes e o tipo, até 2 MB. */
    async baixarImagem(origem: string): Promise<{ bytes: ArrayBuffer; tipo: string } | null> {
      try {
        const r = await fetch(origem, { signal: AbortSignal.timeout(8000) })
        const tipo = (r.headers.get("content-type") ?? "").split(";")[0].trim()
        if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(tipo)) return null
        const bytes = await r.arrayBuffer()
        return bytes.byteLength > 0 && bytes.byteLength <= 2 * 1024 * 1024 ? { bytes, tipo } : null
      } catch {
        return null
      }
    },

    /** Métricas por anúncio e dia, de `de` a `ate` (datas no fuso da conta, como a Meta devolve). */
    async dias(token: string, conta: string, de: string, ate: string): Promise<LinhaDoDia[]> {
      const linhas = await todas<{
        campaign_id: string
        adset_id: string
        ad_id: string
        campaign_name?: string
        adset_name?: string
        ad_name?: string
        date_start: string
        spend?: string
        impressions?: string
        clicks?: string
        inline_link_clicks?: string
        actions?: { action_type: string; value: string }[]
        action_values?: { action_type: string; value: string }[]
      } & DoVideo>(
        comToken(`/${conta}/insights`, token, {
          level: "ad",
          time_increment: "1",
          time_range: JSON.stringify({ since: de, until: ate }),
          fields: `campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,spend,impressions,clicks,inline_link_clicks,actions,action_values,${CAMPOS_DO_ALCANCE_E_VIDEO}`,
          limit: "500",
        })
      )
      return linhas.map((l) => ({
        nomes: { campanha: l.campaign_name, conjunto: l.adset_name, anuncio: l.ad_name },
        campanha: l.campaign_id,
        conjunto: l.adset_id,
        anuncio: l.ad_id,
        dia: l.date_start,
        investimento: l.spend ?? "0",
        impressoes: l.impressions ?? "0",
        cliques: l.clicks ?? "0",
        cliquesNoLink: l.inline_link_clicks ?? "0",
        acoes: { ...porTipo(l.actions), ...alcanceEVideo(l) },
        valores: porTipo(l.action_values),
      }))
    },

    /**
     * Idade e gênero por anúncio e dia (PD-154), de `de` a `ate`: investimento, impressões, cliques e as ações. A
     * sincronização pede só os últimos 30 dias de cada rodada (o recorte multiplica as linhas).
     */
    async publico(token: string, conta: string, de: string, ate: string): Promise<LinhaDoPublico[]> {
      const linhas = await todas<{
        campaign_id: string
        adset_id: string
        ad_id: string
        date_start: string
        age?: string
        gender?: string
        spend?: string
        impressions?: string
        clicks?: string
        actions?: { action_type: string; value: string }[]
      }>(
        comToken(`/${conta}/insights`, token, {
          level: "ad",
          time_increment: "1",
          breakdowns: "age,gender",
          time_range: JSON.stringify({ since: de, until: ate }),
          fields: "campaign_id,adset_id,ad_id,spend,impressions,clicks,actions",
          limit: "500",
        })
      )
      return linhas
        .filter((l) => l.age)
        .map((l) => ({
          campanha: l.campaign_id,
          conjunto: l.adset_id,
          anuncio: l.ad_id,
          dia: l.date_start,
          idade: l.age ?? "",
          genero: l.gender ?? "unknown",
          investimento: l.spend ?? "0",
          impressoes: l.impressions ?? "0",
          cliques: l.clicks ?? "0",
          acoes: porTipo(l.actions),
        }))
    },
  }
}

export type LinhaDoPublico = { campanha: string; conjunto: string; anuncio: string; dia: string; idade: string; genero: string; investimento: string; impressoes: string; cliques: string; acoes: Record<string, number> }

// O alcance e as retenções do vídeo (PD-154) vão nas ações cruas, com chaves próprias: `reach` (alcance do dia),
// `video_p25` a `video_p100` (quem assistiu até 25, 50, 75 e 100%) e `video_thruplay`. O alcance de dias diferentes não
// soma de verdade (a mesma pessoa conta em cada dia): a frequência que sai dele é a média por dia.
const CAMPOS_DO_ALCANCE_E_VIDEO = "reach,video_p25_watched_actions,video_p50_watched_actions,video_p75_watched_actions,video_p100_watched_actions,video_thruplay_watched_actions"
type ListaDaMeta = { action_type: string; value: string }[]
type DoVideo = { reach?: string; video_p25_watched_actions?: ListaDaMeta; video_p50_watched_actions?: ListaDaMeta; video_p75_watched_actions?: ListaDaMeta; video_p100_watched_actions?: ListaDaMeta; video_thruplay_watched_actions?: ListaDaMeta }

function alcanceEVideo(l: DoVideo): Record<string, number> {
  const out: Record<string, number> = {}
  const total = (x?: ListaDaMeta) => (x ?? []).reduce((t, a) => t + (Number(a.value) || 0), 0)
  if (l.reach && Number(l.reach) > 0) out.reach = Number(l.reach)
  const video: [string, ListaDaMeta | undefined][] = [
    ["video_p25", l.video_p25_watched_actions],
    ["video_p50", l.video_p50_watched_actions],
    ["video_p75", l.video_p75_watched_actions],
    ["video_p100", l.video_p100_watched_actions],
    ["video_thruplay", l.video_thruplay_watched_actions],
  ]
  for (const [k, x] of video) if (x?.length) out[k] = total(x)
  return out
}

export type ClienteDaMeta = ReturnType<typeof criarMeta>
