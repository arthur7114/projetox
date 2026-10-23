import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"
import { rotuloDoTipo, type TipoDeCampanha } from "@/lib/conta/dashboards"
import { vocabDe } from "@/lib/conta/empresa-aberta"
import type { Unidade } from "@/lib/conta/metricas"
import type { Comparar } from "@/lib/conta/periodo"
import type { Vocabulario } from "@/lib/conta/tipos"

// Métrica personalizada e meta por recorte (PD-213 · server/rotas/metricas.ts): a fórmula sobre as somas da Meta Ads,
// com o filtro por tipo de campanha e por nome, e a meta de uma métrica num tipo de campanha (ou de uma personalizada).
// O valor da meta vem calculado do servidor, pelo mesmo cálculo dos dashboards.

export type Base = "investimento" | "resultados" | "impressoes" | "cliques" | "cliques_no_link" | "receita"
export type UnidadeDaPersonalizada = Extract<Unidade, "int" | "brl" | "pct" | "x">
export type MetricaPersonalizada = {
  id: string
  nome: string
  a: Base
  operacao: "dividir" | "subtrair" | null
  b: Base | null
  unidade: UnidadeDaPersonalizada
  maiorMelhor: boolean
  filtroTipo: TipoDeCampanha | null
  filtroNome: string | null
  arquivada: boolean
  metas: number
}
export type NovaMetrica = Omit<MetricaPersonalizada, "id" | "arquivada" | "metas">

export type MetaDaConta = "spend" | "leads" | "cpl" | "roas" | "ctr" | "cpm"
export type MetaPorRecorte = {
  id: string
  mes: string
  metrica: MetaDaConta | null
  recorteTipo: TipoDeCampanha | null
  alvo: number
  personalizada: MetricaPersonalizada | null
  atual: number | null
  unidade: UnidadeDaPersonalizada
  maiorMelhor: boolean
  cumulativa: boolean
  fracao: number
  ate: string | null
}

export const BASES: Base[] = ["investimento", "resultados", "impressoes", "cliques", "cliques_no_link", "receita"]
export const UNIDADES: { id: UnidadeDaPersonalizada; rotulo: string }[] = [
  { id: "int", rotulo: "Número" },
  { id: "brl", rotulo: "Reais (R$)" },
  { id: "pct", rotulo: "Porcentagem (%)" },
  { id: "x", rotulo: "Vezes (x)" },
]

/** O nome de cada métrica de base no vocabulário da empresa (PD-048). */
export function rotuloDaBase(b: Base, v: Vocabulario): string {
  const r = vocabDe(v)
  return { investimento: "Investimento", resultados: r.resultado, impressoes: "Impressões", cliques: "Cliques", cliques_no_link: "Cliques no link", receita: "Receita atribuída" }[b]
}

/** A fórmula por escrito ("Investimento ÷ Cliques no link, das campanhas de Captação de leads com “implante”"). */
export function formulaEmTexto(m: Pick<MetricaPersonalizada, "a" | "operacao" | "b" | "unidade" | "filtroTipo" | "filtroNome">, v: Vocabulario): string {
  const conta = m.operacao && m.b ? `${rotuloDaBase(m.a, v)} ${m.operacao === "dividir" ? "÷" : "−"} ${rotuloDaBase(m.b, v)}${m.operacao === "dividir" && m.unidade === "pct" ? " × 100" : ""}` : rotuloDaBase(m.a, v)
  const de = [m.filtroTipo ? `das campanhas de ${rotuloDoTipo(m.filtroTipo)}` : null, m.filtroNome ? `com “${m.filtroNome}” no nome` : null].filter(Boolean).join(" ")
  return de ? `${conta}, ${de}.` : `${conta}.`
}

/** A unidade que a fórmula sugere: investimento ou receita sobre contagem é reais; contagem sobre contagem, %. */
export function unidadeSugerida(a: Base, operacao: MetricaPersonalizada["operacao"], b: Base | null): UnidadeDaPersonalizada {
  const dinheiro = (x: Base) => x === "investimento" || x === "receita"
  if (!operacao || !b) return dinheiro(a) ? "brl" : "int"
  if (operacao === "subtrair") return dinheiro(a) ? "brl" : "int"
  if (dinheiro(a) && dinheiro(b)) return "x"
  if (dinheiro(a)) return "brl"
  return "pct"
}

export const useMetricasDaEmpresa = (empresa: string) => useApi<{ metricas: MetricaPersonalizada[] }>(`/api/empresas/${empresa}/metricas`)

/** O valor de uma métrica sua num período, com o da comparação (o Desempenho · PD-213). */
export type ValorDaMetricaSua = { id: string; nome: string; unidade: UnidadeDaPersonalizada; maiorMelhor: boolean; atual: number | null; anterior: number | null }
export const useValoresDasMetricas = (empresa: string, de: string, ate: string, comparar: Comparar, ligado: boolean) =>
  useApi<{ metricas: ValorDaMetricaSua[] }>(ligado ? `/api/empresas/${empresa}/metricas/valores?de=${de}&ate=${ate}&comparar=${comparar}` : null)
export const salvarMetrica = (empresa: string, m: NovaMetrica, id?: string) =>
  chamarApi<MetricaPersonalizada>(`/api/empresas/${empresa}/metricas${id ? `/${id}` : ""}`, { method: id ? "PUT" : "POST", corpo: m })
export const arquivarMetrica = (empresa: string, id: string) => chamarApi<{ ok: true }>(`/api/empresas/${empresa}/metricas/${id}`, { method: "DELETE" })

export const useMetasPorRecorte = (empresa: string, mes: string) => useApi<{ mes: string; metas: MetaPorRecorte[]; erroDoValor?: boolean }>(`/api/empresas/${empresa}/metas/recorte?mes=${mes}`)
export const salvarMetaPorRecorte = (empresa: string, m: { mes: string; metrica?: MetaDaConta | null; personalizada?: string | null; recorte?: TipoDeCampanha | null; alvo: number }) =>
  chamarApi<{ id: string }>(`/api/empresas/${empresa}/metas/recorte`, { method: "POST", corpo: m })
export const excluirMetaPorRecorte = (empresa: string, id: string) => chamarApi<{ ok: true }>(`/api/empresas/${empresa}/metas/recorte/${id}`, { method: "DELETE" })

// ─── Resultado por tipo de campanha (PD-213 · L-022) ────────────────────────────────────────────────────────────

export type EventoDoTipo = "conta" | "compra" | "lead" | "conversa" | "nenhum"
export type ResultadosPorTipo = { conta: "compra" | "lead" | "conversa"; tipos: Record<TipoDeCampanha, EventoDoTipo>; escolhidos: TipoDeCampanha[] }
export const useResultadosPorTipo = (empresa: string) => useApi<ResultadosPorTipo>(`/api/empresas/${empresa}/resultado-por-tipo`)
export const salvarResultadosPorTipo = (empresa: string, dados: Partial<Record<TipoDeCampanha, EventoDoTipo>>) =>
  chamarApi<ResultadosPorTipo>(`/api/empresas/${empresa}/resultado-por-tipo`, { method: "PUT", corpo: dados })
