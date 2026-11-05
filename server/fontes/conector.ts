import { ErroDaFonte, type TipoDeFalha } from "./meta.js"

// O formato comum das fontes novas (PD-126): GA4, Search Console, Nuvemshop, RD Station CRM e HubSpot. Cada conector
// lê uma janela de dias e devolve linhas de `fonte_dias` (recorte, chave, dia e valores somáveis); a fila, a janela, a
// rodada e a falha são as da Meta Ads (server/fontes/sincronizar.ts). Só leitura: nada aqui escreve na fonte.

export type IdDaFonte = "meta_ads" | "ga4" | "search_console" | "nuvemshop" | "rd_station_crm" | "hubspot" | "google_ads" | "shopify"
export type FonteNova = Exclude<IdDaFonte, "meta_ads">
export const FONTES_NOVAS: readonly FonteNova[] = ["ga4", "search_console", "nuvemshop", "rd_station_crm", "hubspot"]

export type Recorte = "total" | "canal" | "campanha" | "consulta" | "pagina" | "produto" | "etapa"
export type Valores = Record<string, number>
export type LinhaDeFonte = { recorte: Recorte; chave?: string; dia: string; valores: Valores }

/** A conta que a pessoa escolhe (propriedade do GA4, site do Search Console), como a lista do conectar mostra. */
export type ContaDaFonte = { id: string; nome: string; detalhe: string | null; moeda: string; fuso: string; disponivel: boolean; motivo: string | null }

/** A conexão como o job a vê. */
export type ContaNaFila = { conta_id: string; moeda: string | null; fuso: string | null }

export type Conector = {
  fonte: FonteNova
  /** O token guardado → o de usar agora (o Google e o HubSpot trocam o de renovação pelo de acesso a cada rodada). */
  acesso(guardado: string): Promise<string>
  /** Os recortes que `dias` grava: a janela limpa estes antes de gravar. */
  recortes: Recorte[]
  /** As linhas de `de` a `ate` (datas no fuso da conta). `hoje`, para o conector decidir até onde vai o detalhe. */
  dias(token: string, conta: ContaNaFila, de: string, ate: string, hoje: string): Promise<LinhaDeFonte[]>
  /** O retrato de hoje (as etapas do funil do CRM), na primeira sincronização e na revisão diária. */
  retrato?: { recorte: Recorte; ler(token: string, conta: ContaNaFila, hoje: string): Promise<LinhaDeFonte[]> }
}

/** Status HTTP → o que a conexão faz (PD-055): 401 pede Reconectar; 403, Reconectar (falta permissão); 429, esperar. */
export function tipoDoStatus(status: number): TipoDeFalha {
  if (status === 401) return "expirada"
  if (status === 403) return "permissao"
  if (status === 429) return "limite"
  return "outro"
}

/** JSON de uma chamada à fonte, com o erro classificado; `nome` entra na mensagem guardada na falha. */
export async function pedirJson<T>(nome: string, url: string, init?: RequestInit & { tempoMs?: number }): Promise<T> {
  let r: Response
  try {
    r = await fetch(url, { ...init, signal: AbortSignal.timeout(init?.tempoMs ?? 30_000) })
  } catch (e) {
    throw new ErroDaFonte(`sem conexão com ${nome}: ${String(e)}`, "outro")
  }
  const texto = await r.text()
  let json: unknown
  try {
    json = texto ? JSON.parse(texto) : null
  } catch {
    json = null
  }
  if (!r.ok) {
    const m = mensagemDoErro(json) ?? texto.slice(0, 200)
    throw new ErroDaFonte(`${nome} respondeu ${r.status}${m ? `: ${m}` : ""}`, tipoDoStatus(r.status), r.status)
  }
  return json as T
}

function mensagemDoErro(json: unknown): string | null {
  if (!json || typeof json !== "object") return null
  const j = json as { error?: unknown; message?: unknown; error_description?: unknown; errors?: unknown }
  if (typeof j.error === "object" && j.error && typeof (j.error as { message?: unknown }).message === "string") return (j.error as { message: string }).message
  for (const v of [j.error_description, j.message, j.error, j.errors]) if (typeof v === "string") return v
  return null
}

/** "AAAA-MM-DD" de um instante no fuso dado. */
export function diaNoFuso(instante: string | number | Date, fuso: string | null): string {
  const d = new Date(instante)
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: fuso ?? "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d)
  } catch {
    return d.toISOString().slice(0, 10)
  }
}

/** Soma linhas com o mesmo recorte, chave e dia (a fonte manda uma por pedido, por negócio…). */
export class Somador {
  private readonly linhas = new Map<string, LinhaDeFonte>()
  somar(recorte: Recorte, chave: string, dia: string, valores: Valores) {
    const k = `${recorte}\u0000${chave}\u0000${dia}`
    const atual = this.linhas.get(k)
    if (!atual) {
      this.linhas.set(k, { recorte, chave, dia, valores: { ...valores } })
      return
    }
    for (const [m, v] of Object.entries(valores)) atual.valores[m] = (atual.valores[m] ?? 0) + v
  }
  lista(): LinhaDeFonte[] {
    return [...this.linhas.values()]
  }
}

/** Número de um texto da fonte ("129.90", null); o que não é número vira 0. */
export const numero = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}

/** Espera entre chamadas (o limite por segundo do HubSpot e da Nuvemshop). */
export const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))
