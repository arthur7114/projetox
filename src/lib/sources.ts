import { activeCompany } from "@/mocks/companies"
import type { Connection } from "@/mocks/misc"

/**
 * De que fonte cada dado depende (PD-030). Uma fonte fora do ar ("Desconectada" · "Erro" ·
 * "Autorização expirada") faz o cartão, a faixa ou a linha que dependem dela virar chamada para
 * conectar, em vez de seguir mostrando o último número como se fosse de hoje.
 */
export type SourceId = "meta" | "google" | "ga4" | "shopify" | "nuvemshop" | "rdcrm" | "hubspot" | "pipedrive"

/** Conectores de CRM (PD-069): um por empresa; o que depende de CRM lê o que estiver conectado. */
export const CRM_SOURCES: SourceId[] = ["rdcrm", "hubspot", "pipedrive"]
/** O CRM da empresa: o conectado (ativo, sincronizando ou em falha) ou, sem nenhum, `undefined`. */
export const crmOf = (connections: Connection[]) => connections.find((c) => c.domain === "CRM" && c.status !== "Desconectada")

const MEDIA: SourceId[] = ["meta", "google"]
const STORE: SourceId[] = ["shopify"]

/** KPI do Início → fontes. */
export const KPI_SOURCES: Record<string, SourceId[]> = {
  revenue: STORE,
  orders: STORE,
  aov: STORE,
  newCustomers: STORE,
  // Na empresa sem loja a taxa de conversão é lead ÷ sessão do site: depende só do GA4 (PD-040).
  cvr: activeCompany.hasStore ? ["shopify", "ga4"] : ["ga4"],
  sessions: ["ga4"],
  spend: MEDIA,
  roas: MEDIA,
  cpl: MEDIA,
  leads: MEDIA,
  ctr: MEDIA,
  cpm: MEDIA,
  // Visão Marketing (PD-067): GA4 para o site; seguidores do Instagram pela conexão da Meta (Q66 A).
  pageviews: ["ga4"],
  sessionTime: ["ga4"],
  followers: ["meta"],
  impressions: MEDIA,
  frequency: ["meta"],
  // MQL lido do formulário do site (GA4) e o funil do CRM de exemplo (PD-069).
  mql: ["ga4"],
  reunioes: ["rdcrm"],
  vendas: ["rdcrm"],
  custoReuniao: ["rdcrm", ...MEDIA],
  custoVenda: ["rdcrm", ...MEDIA],
  taxaLeadVenda: ["rdcrm"],
}

/** Rótulo de fonte de um achado ("Meta Ads" · "Google Ads" · "E-commerce") → ids (PD-030). */
export function sourcesFromItem(label: string): SourceId[] {
  if (label === "E-commerce") return STORE
  return sourcesFromLabel(label)
}

/** Rótulo de fonte das metas ("Meta Ads · Google Ads" · "GA4 · Shopify" · "Nuvemshop") → ids. */
export function sourcesFromLabel(label: string): SourceId[] {
  const l = label.toLowerCase()
  const out: SourceId[] = []
  if (l.includes("meta")) out.push("meta")
  if (l.includes("google")) out.push("google")
  if (l.includes("ga4")) out.push("ga4")
  if (l.includes("shopify")) out.push("shopify")
  if (l.includes("nuvemshop")) out.push("nuvemshop")
  return out
}

/**
 * Fontes exigidas sem dado de hoje: fora do ar ("Desconectada" · "Erro" · "Autorização expirada") ou em
 * primeira sincronização ("Sincronizando": conectada, mas a conta ainda não trouxe histórico — Q33 A).
 */
export function missingSources(connections: Connection[], required: SourceId[]): Connection[] {
  return required.map((id) => connections.find((c) => c.id === id)).filter((c): c is Connection => !!c && c.status !== "Ativa")
}

/** Conectada agora, importando o histórico da conta: não há o que reconectar, só esperar (PD-043). */
export const inFirstSync = (c: Connection) => c.status === "Sincronizando"

const GAP: Record<Connection["status"], [string, string]> = {
  Ativa: ["ativa", "ativas"],
  Desconectada: ["desconectada", "desconectadas"],
  Erro: ["com erro de sincronização", "com erro de sincronização"],
  "Autorização expirada": ["com autorização expirada", "com autorização expirada"],
  Sincronizando: ["sincronizando", "sincronizando"],
}

/** O estado da lacuna, sem os nomes: "desconectada" · "desconectadas" · "sincronizando" · "sem dado novo" (estados diferentes). */
export function gapState(faltam: Connection[]): string {
  const status = faltam[0]?.status
  if (!status) return ""
  if (faltam.some((c) => c.status !== status)) return "sem dado novo"
  return GAP[status][faltam.length === 1 ? 0 : 1]
}

/** "Meta Ads desconectada" · "Meta Ads sincronizando" · "Meta Ads e GA4 sem dado novo". */
export function gapTitle(faltam: Connection[]): string {
  return faltam.length === 0 ? "" : `${faltam.map((c) => c.name).join(" e ")} ${gapState(faltam)}`
}

/** Artigo de cada fonte no começo da frase: "A Meta Ads pediu…" · "O Google Ads pediu…". */
const ARTIGO: Record<string, "A" | "O"> = { meta: "A", google: "O", ga4: "O", shopify: "A", nuvemshop: "A" }

/**
 * A falha em palavras simples, na linha de Integrações e no sino (Q43 B · PD-055): a autorização expirada diz até
 * quando há dado ("A Meta Ads pediu nova autorização. Os dados param em 19 set."); o erro de sincronização, a hora
 * da falha e a da próxima tentativa ("A última sincronização falhou às 07:40. Nova tentativa às 08:10."). Vazio
 * para a fonte que não está em falha.
 */
export function failureLine(c: Connection, f: { at: string; nextAttempt?: string } | null, dataUntil: string): string {
  if (c.status === "Autorização expirada") return `${ARTIGO[c.id] ?? "A"} ${c.name} pediu nova autorização. Os dados param em ${dataUntil}.`
  if (c.status !== "Erro") return ""
  const hora = f?.at.match(/\d{2}:\d{2}/)?.[0]
  const falhou = hora ? `A última sincronização falhou às ${hora}.` : "A última sincronização falhou."
  return f?.nextAttempt ? `${falhou} Nova tentativa às ${f.nextAttempt}.` : falhou
}

/** Até quando há dado. Fora do ar, o número para no último recebido; em primeira sincronização ainda não chegou. */
export function gapDetail(faltam: Connection[], dataUntil: string): string {
  return faltam.length > 0 && faltam.every(inFirstSync) ? "Importando o histórico da conta. Os números chegam ao fim da sincronização." : `Sem dado novo desde ${dataUntil}.`
}

/** Uma fonte abre o conectar dela (`?conectar=` · PD-043); várias, ou só primeira sincronização, levam à lista. */
export function connectHref(faltam: Connection[]): string {
  const conectaveis = faltam.filter((c) => !inFirstSync(c))
  return conectaveis.length === 1 ? `/integrations?conectar=${conectaveis[0].id}` : "/integrations"
}

/** "Conectar Meta Ads" · "Reconectar Meta Ads" · "Conectar fontes" · "Ver Integrações" (em primeira sincronização). */
export function connectLabel(faltam: Connection[]): string {
  const conectaveis = faltam.filter((c) => !inFirstSync(c))
  if (conectaveis.length === 0) return "Ver Integrações"
  if (conectaveis.length > 1) return "Conectar fontes"
  const c = conectaveis[0]
  return `${c.status === "Desconectada" ? "Conectar" : "Reconectar"} ${c.name}`
}
