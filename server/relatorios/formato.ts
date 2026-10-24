import { somarDias } from "../fontes/meta.js"
import { nomes, type Somas, type Vocabulario } from "../ia/textos.js"
import { periodoDeComparacao } from "../rotas/midia.js"
import type { TipoDoPeriodo } from "./tipos.js"

// Números e datas do relatório em português (PD-023), com as mesmas fórmulas e rótulos das telas da empresa real
// (src/lib/conta/metricas.ts · src/lib/goal-status.ts): o relatório diz o que a tela de Metas diria naquele dia.

const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 })
const moedas = new Map<string, [Intl.NumberFormat, Intl.NumberFormat]>()

function formatosDaMoeda(codigo: string): [Intl.NumberFormat, Intl.NumberFormat] {
  const pronto = moedas.get(codigo)
  if (pronto) return pronto
  let par: [Intl.NumberFormat, Intl.NumberFormat]
  try {
    par = [
      new Intl.NumberFormat("pt-BR", { style: "currency", currency: codigo, maximumFractionDigits: 0 }),
      new Intl.NumberFormat("pt-BR", { style: "currency", currency: codigo, minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    ]
  } catch {
    par = formatosDaMoeda("BRL")
  }
  moedas.set(codigo, par)
  return par
}

export type Unidade = "brl" | "int" | "x" | "pct"

/** "R$ 12.300" · "R$ 39,70" (centavos abaixo de 100) · "310" · "3,2x" · "1,4%". `—` sem valor. */
export function formatar(unidade: Unidade, v: number | null, moeda = "BRL"): string {
  if (v === null || !Number.isFinite(v)) return "—"
  if (unidade === "brl") {
    const [cheio, centavos] = formatosDaMoeda(moeda)
    return (Math.abs(v) < 100 && v !== 0 ? centavos : cheio).format(v)
  }
  if (unidade === "int") return inteiro.format(Math.round(v))
  if (unidade === "x") return `${v.toFixed(1).replace(".", ",")}x`
  return `${v.toFixed(1).replace(".", ",")}%`
}

export type IdDaMetrica = "spend" | "leads" | "cpl" | "roas" | "ctr" | "cpm" | "cpc"
export type Definicao = { id: IdDaMetrica; rotulo: string; unidade: Unidade; maiorMelhor: boolean; cumulativa: boolean }

/** As métricas no vocabulário da empresa (PD-048): conversões e CPA para quem vende, leads e CPL para quem capta. */
export function metricas(v: Vocabulario): Record<IdDaMetrica, Definicao> {
  return {
    spend: { id: "spend", rotulo: "Investimento", unidade: "brl", maiorMelhor: false, cumulativa: true },
    leads: { id: "leads", rotulo: nomes(v).Resultado, unidade: "int", maiorMelhor: true, cumulativa: true },
    cpl: { id: "cpl", rotulo: nomes(v).Custo, unidade: "brl", maiorMelhor: false, cumulativa: false },
    roas: { id: "roas", rotulo: "ROAS", unidade: "x", maiorMelhor: true, cumulativa: false },
    ctr: { id: "ctr", rotulo: "CTR", unidade: "pct", maiorMelhor: true, cumulativa: false },
    cpm: { id: "cpm", rotulo: "CPM", unidade: "brl", maiorMelhor: false, cumulativa: false },
    cpc: { id: "cpc", rotulo: "CPC", unidade: "brl", maiorMelhor: false, cumulativa: false },
  }
}

/** As métricas que aceitam meta (PD-054): ROAS só para quem vende. */
export const metricasComMeta = (v: Vocabulario): IdDaMetrica[] => (v === "venda" ? ["spend", "leads", "cpl", "roas", "ctr", "cpm"] : ["spend", "leads", "cpl", "ctr", "cpm"])

export const VAZIO: Somas = { investimento: 0, impressoes: 0, cliques: 0, cliquesNoLink: 0, resultado: 0, valor: 0 }

/** Valor da métrica; `null` quando a conta não fecha (CPA sem conversão, CTR sem impressão). */
export function valorDe(id: IdDaMetrica, s: Somas): number | null {
  switch (id) {
    case "spend":
      return s.investimento
    case "leads":
      return s.resultado
    case "cpl":
      return s.resultado > 0 ? s.investimento / s.resultado : null
    // Venda sem valor de compra (o pixel não manda o valor) não é ROAS zero: é receita que a conta não mede (L-003).
    case "roas":
      return s.investimento > 0 && !(s.resultado > 0 && s.valor === 0) ? s.valor / s.investimento : null
    case "ctr":
      return s.impressoes > 0 ? (s.cliques / s.impressoes) * 100 : null
    case "cpm":
      return s.impressoes > 0 ? (s.investimento / s.impressoes) * 1000 : null
    case "cpc":
      return s.cliques > 0 ? s.investimento / s.cliques : null
  }
}

/** Δ em % contra a comparação, com o tom pelo sentido da métrica ("+12%" · "−8%"). Sem base, sem Δ. */
export function variacao(def: Definicao, atual: number | null, antes: number | null): { texto: string; tom: "bom" | "ruim" | "neutro" } | null {
  if (atual === null || antes === null || antes === 0) return null
  const d = (atual / antes - 1) * 100
  const r = Math.round(d)
  if (r === 0) return { texto: "0%", tom: "neutro" }
  const texto = `${d > 0 ? "+" : "−"}${Math.abs(r)}%`
  // Investimento não é bom nem ruim por subir ou cair: quem diz isso é o ritmo do orçamento.
  if (def.id === "spend") return { texto, tom: "neutro" }
  return { texto, tom: (def.maiorMelhor ? d > 0 : d < 0) ? "bom" : "ruim" }
}

// ─── Metas (a mesma leitura de Metas e do Início · PD-047 · PD-054) ─────────────────────────────────────────

type Status = "on-track" | "at-risk" | "below"

function status(valor: number, alvo: number, maiorMelhor: boolean): Status {
  if (maiorMelhor ? valor >= alvo : valor <= alvo) return "on-track"
  return (maiorMelhor ? valor >= alvo * 0.95 : valor <= alvo * 1.05) ? "at-risk" : "below"
}

const ROTULOS: Record<"maior" | "menor" | "maiorRitmo" | "menorRitmo", Record<Status, string>> = {
  maior: { "on-track": "no alvo", "at-risk": "quase no alvo", below: "abaixo da meta" },
  menor: { "on-track": "dentro do teto", "at-risk": "no limite", below: "acima do teto" },
  maiorRitmo: { "on-track": "no ritmo", "at-risk": "ritmo apertado", below: "abaixo do ritmo" },
  menorRitmo: { "on-track": "dentro do ritmo", "at-risk": "no limite do ritmo", below: "acima do ritmo" },
}

export type LeituraDaMeta = { rotulo: string; alvo: string; projecao: string | null; status: Status }

/** Cumulativa pelo ritmo (alvo proporcional à fração do mês) com a projeção; taxa direto contra o alvo. */
export function lerMeta(def: Definicao, alvo: number, atual: number | null, fracao: number, moeda: string): LeituraDaMeta | null {
  if (atual === null) return null
  const efetivo = def.cumulativa ? alvo * fracao : alvo
  const s = status(atual, efetivo, def.maiorMelhor)
  const chave = def.cumulativa ? (def.maiorMelhor ? "maiorRitmo" : "menorRitmo") : def.maiorMelhor ? "maior" : "menor"
  return {
    status: s,
    rotulo: ROTULOS[chave][s],
    alvo: `${def.id === "spend" ? "orçamento" : "meta"} ${formatar(def.unidade, alvo, moeda)}`,
    projecao: def.cumulativa && fracao > 0 && fracao < 1 ? `projeção ${formatar(def.unidade, atual / fracao, moeda)}` : null,
  }
}

// ─── Datas ───────────────────────────────────────────────────────────────────────────────────────────────────

const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]

export const inicioDoMes = (dia: string) => `${dia.slice(0, 8)}01`
export const diasNoMes = (dia: string) => new Date(Date.UTC(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)), 0)).getUTCDate()
export const ultimoDoMes = (dia: string) => `${dia.slice(0, 8)}${String(diasNoMes(dia)).padStart(2, "0")}`
export const nomeDoMes = (dia: string) => MESES_LONGOS[Number(dia.slice(5, 7)) - 1]

/**
 * O período de comparação do relatório: mês contra o mês anterior (o mesmo trecho, no mês corrente); os outros contra
 * o período do mesmo tamanho logo antes (PD-033).
 */
export function comparacaoDoPeriodo(tipo: TipoDoPeriodo, de: string, ate: string): { de: string; ate: string } {
  if ((tipo === "mes_atual" || tipo === "mes_anterior") && de === inicioDoMes(de) && de.slice(0, 7) === ate.slice(0, 7)) {
    const deAntes = inicioDoMes(somarDias(de, -1))
    if (ate === ultimoDoMes(ate)) return { de: deAntes, ate: ultimoDoMes(deAntes) }
    const dia = Math.min(Number(ate.slice(8, 10)), diasNoMes(deAntes))
    return { de: deAntes, ate: `${deAntes.slice(0, 8)}${String(dia).padStart(2, "0")}` }
  }
  return periodoDeComparacao(de, ate, "anterior")!
}

/** "Alta" · "média" · "para saber" (os nomes da fila de Achados). */
export const SEVERIDADE: Record<string, string> = { high: "alta", medium: "média", info: "para saber", opportunity: "oportunidade" }

/** Fecha a frase sem dobrar o ponto. */
export const ponto = (s: string) => (/[.!?…]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`)

/** "a, b e c". */
export const juntar = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`)

/** Primeira letra minúscula, menos em sigla ("Investimento" → "investimento"; "CPA" fica). */
export const minuscula = (s: string) => {
  const primeira = s.split(" ")[0]
  return primeira === primeira.toUpperCase() ? s : s.charAt(0).toLowerCase() + s.slice(1)
}
