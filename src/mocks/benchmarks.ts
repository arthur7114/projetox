// Benchmark de metas (PD-071 · Q60 C): sugestão pelo próprio histórico quando a fonte tem mês fechado; referência do
// segmento quando não tem. Só métricas de conversão e custo: nunca investimento, orçamento, receita ou volume.
// A referência do segmento é estimativa de mercado (base de agosto de 2026) e a tela diz isso.

import { activeCompanyId, type CompanyId } from "@/mocks/companies"
import { kpis } from "@/mocks/seed"

export type Sugestao = {
  valor: number
  origem: "historico" | "segmento"
  /** Faixa do segmento (p25–p75) e a mediana, quando a origem é o segmento ou como referência ao lado do histórico. */
  segmento?: { faixa: [number, number]; mediana: number; nome: string }
  /** Uma frase de onde vem: "pelo seu histórico (agosto, com 5% de melhora)". */
  nota: string
}

/** Métricas que aceitam benchmark, pelo id do KPI do Início. */
export const BENCHMARK_KPIS = ["cvr", "cpl", "ctr", "cpm", "roas", "custoReuniao", "custoVenda", "taxaLeadVenda"] as const
type BenchKpi = (typeof BENCHMARK_KPIS)[number]

const SEGMENTO: Record<CompanyId, { nome: string; faixas: Partial<Record<BenchKpi, [number, number, number]>> }> = {
  norte: { nome: "Vestuário", faixas: { cvr: [1.2, 2.5, 1.7], cpl: [35, 70, 50], ctr: [0.9, 1.8, 1.3], cpm: [20, 40, 28], roas: [3, 6, 4.2] } },
  aurora: { nome: "Odontologia", faixas: { cvr: [2.5, 6, 3.8], cpl: [25, 60, 38], ctr: [0.8, 2, 1.3], cpm: [15, 35, 22], custoReuniao: [90, 200, 130], custoVenda: [300, 700, 450], taxaLeadVenda: [5, 12, 8] } },
}

/** Maior é melhor? (custo: menor.) */
const MAIOR: Record<BenchKpi, boolean> = { cvr: true, cpl: false, ctr: true, cpm: false, roas: true, custoReuniao: false, custoVenda: false, taxaLeadVenda: true }
/**
 * Sem mês fechado: o funil de vendas ainda está fechando o de agosto (avaliação de fim de mês vira tratamento em
 * setembro), então a sugestão vem do segmento.
 */
const SEM_HISTORICO = new Set<BenchKpi>(["custoReuniao", "custoVenda", "taxaLeadVenda"])

const numero = (s: string) => Number(s.replace(/pp$/, "").replace(/[R$\s%x]/g, "").replace(/\./g, "").replace(",", "."))
const arred = (v: number, casas: number) => Math.round(v * 10 ** casas) / 10 ** casas

/** Sugestão para a métrica (id do KPI); `null` quando a métrica não aceita benchmark ou a empresa não a tem. */
export function sugestaoPara(kpi: string): Sugestao | null {
  if (!(BENCHMARK_KPIS as readonly string[]).includes(kpi)) return null
  const k = kpis.find((x) => x.id === kpi)
  if (!k) return null
  const id = kpi as BenchKpi
  const seg = SEGMENTO[activeCompanyId]
  const f = seg.faixas[id]
  const segmento = f ? { faixa: [f[0], f[1]] as [number, number], mediana: f[2], nome: seg.nome } : undefined
  const casas = id === "cvr" || id === "ctr" || id === "roas" || id === "taxaLeadVenda" ? 1 : 0
  if (SEM_HISTORICO.has(id) || !k.delta) return segmento ? { valor: segmento.mediana, origem: "segmento", segmento, nota: `referência do segmento ${seg.nome}` } : null
  // Agosto = o valor de hoje desfeito da variação vs período anterior; a sugestão melhora 5% no sentido da métrica.
  const atual = numero(k.value)
  const pp = k.delta.endsWith("pp")
  const d = numero(k.delta.replace("−", "-").replace("+", ""))
  const agosto = pp ? atual - d : atual / (1 + d / 100)
  const valor = arred(agosto * (MAIOR[id] ? 1.05 : 0.95), casas)
  return { valor, origem: "historico", segmento, nota: "pelo seu histórico (agosto, com 5% de melhora)" }
}

export const segmentoAtual = SEGMENTO[activeCompanyId].nome
