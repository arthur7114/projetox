import type { Melhor, Tom, Unidade, WidgetDo } from "./esquema.js"

// Contas e formatos da biblioteca de widgets (PD-104), puros e iguais no servidor e na tela: o número que a IA cita no
// texto sai igual ao do cartão. As fórmulas da meta seguem a de Metas e do Início (PD-047 · PD-054).

const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 })
const moedas = new Map<string, [Intl.NumberFormat, Intl.NumberFormat]>()

function moeda(codigo: string): [Intl.NumberFormat, Intl.NumberFormat] {
  const pronto = moedas.get(codigo)
  if (pronto) return pronto
  const par: [Intl.NumberFormat, Intl.NumberFormat] = [
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: codigo, maximumFractionDigits: 0 }),
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: codigo, minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  ]
  moedas.set(codigo, par)
  return par
}

/** "R$ 12.300" · "R$ 7,57" (abaixo de 100, com centavos) · "310" · "3,2x" · "1,4%". "—" sem valor. */
export function formatar(unidade: Unidade | undefined, v: number | null | undefined, codigoDaMoeda = "BRL"): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—"
  switch (unidade) {
    case "brl": {
      const [cheio, centavos] = moeda(codigoDaMoeda)
      return (Math.abs(v) < 100 && v !== 0 ? centavos : cheio).format(v)
    }
    case "int":
      return inteiro.format(Math.round(v))
    case "x":
      return `${v.toFixed(1).replace(".", ",")}x`
    case "pct":
      return `${v.toFixed(1).replace(".", ",")}%`
    default:
      return decimal.format(v)
  }
}

/** Eixo de gráfico, curto: 0 · 450 · 1,4k · 12k · 2,5mi · 3,2x · 1,4%. Dinheiro sem o símbolo (o título diz a moeda). */
export function formatarEixo(unidade: Unidade | undefined, v: number): string {
  if (unidade === "x") return `${v.toFixed(1).replace(".", ",")}x`
  // A partir de 10%, e no número inteiro, o eixo fica sem casa decimal: "100,0%" não cabe na coluna de 44 px.
  if (unidade === "pct") return Math.abs(v) >= 10 || Number.isInteger(v) ? `${Math.round(v)}%` : `${v.toFixed(1).replace(".", ",")}%`
  const a = Math.abs(v)
  if (a < 1000) return a < 10 && unidade === "num" ? decimal.format(v) : inteiro.format(Math.round(v))
  if (a < 1_000_000) {
    const k = v / 1000
    return `${(Math.abs(k) < 10 ? k.toFixed(1).replace(/\.0$/, "") : String(Math.round(k))).replace(".", ",")}k`
  }
  const mi = v / 1_000_000
  return `${(Math.abs(mi) < 10 ? mi.toFixed(1).replace(/\.0$/, "") : String(Math.round(mi))).replace(".", ",")}mi`
}

/** A variação em % contra a comparação, com o tom pelo sentido da métrica. Sem base (zero ou sem valor), nada. */
export function variacao(atual: number | null | undefined, anterior: number | null | undefined, melhor: Melhor = "maior"): { pct: number; texto: string; tom: Tom } | null {
  if (atual === null || atual === undefined || anterior === null || anterior === undefined || anterior === 0) return null
  const pct = (atual / anterior - 1) * 100
  const r = Math.round(pct)
  if (r === 0) return { pct, texto: "0%", tom: "neutro" }
  const texto = `${pct > 0 ? "+" : "−"}${Math.abs(r)}%`
  if (melhor === "neutro") return { pct, texto, tom: "neutro" }
  return { pct, texto, tom: (melhor === "maior" ? pct > 0 : pct < 0) ? "bom" : "ruim" }
}

export type PassoDaCascata = { rotulo: string; valor: number; inicio: number; fim: number; tipo: "total" | "sobe" | "desce" }

/**
 * Os passos da cascata da meta (notas/c-v4-00-11.md, o exemplo do William: atual 200, meta 300, MTD −100, tendência
 * 280, previsão −20):
 *   Atual      o que o mês tem até agora
 *   Meta       o alvo do mês, como subtotal
 *   MTD        quanto falta (ou sobra) hoje para estar no ritmo da meta: atual − meta × dia ÷ dias do mês
 *   Tendência  onde o mês fecha no ritmo atual: atual ÷ dia × dias do mês
 *   Previsão   a diferença entre a tendência e a meta no fim do mês
 * Nas métricas de custo (melhor "menor") a leitura é a mesma; só a cor da previsão inverte.
 */
export function cascataDaMeta(d: WidgetDo<"cascata_meta">["dados"]): { passos: PassoDaCascata[]; esperadoHoje: number; tendencia: number; mtd: number; previsao: number; tom: Tom } {
  const esperadoHoje = (d.meta * d.diaDoMes) / d.diasNoMes
  const tendencia = d.tendencia ?? (d.diaDoMes > 0 ? (d.atual / d.diaDoMes) * d.diasNoMes : d.atual)
  const mtd = d.atual - esperadoHoje
  const previsao = tendencia - d.meta
  const melhor = d.melhor ?? "maior"
  const tom: Tom = melhor === "neutro" || Math.round(previsao) === 0 ? "neutro" : (melhor === "maior" ? previsao > 0 : previsao < 0) ? "bom" : "ruim"
  const passos: PassoDaCascata[] = [
    { rotulo: "Atual", valor: d.atual, inicio: 0, fim: d.atual, tipo: "total" },
    { rotulo: "Meta", valor: d.meta, inicio: 0, fim: d.meta, tipo: "total" },
    // O degrau do MTD vai de onde o mês deveria estar hoje até onde está: vermelho quando falta, verde quando sobra.
    { rotulo: "MTD", valor: mtd, inicio: esperadoHoje, fim: d.atual, tipo: mtd >= 0 ? "sobe" : "desce" },
    { rotulo: "Tendência", valor: tendencia, inicio: 0, fim: tendencia, tipo: "total" },
    { rotulo: "Previsão", valor: previsao, inicio: d.meta, fim: d.meta + previsao, tipo: previsao >= 0 ? "sobe" : "desce" },
  ]
  return { passos, esperadoHoje, tendencia, mtd, previsao, tom }
}

/** Os passos de uma cascata genérica: cada passo parte de onde o anterior terminou; total volta ao zero. */
export function passosDaCascata(d: WidgetDo<"cascata">["dados"]): PassoDaCascata[] {
  let acumulado = 0
  return d.passos.map((p) => {
    if (p.total) {
      acumulado = p.valor
      return { rotulo: p.rotulo, valor: p.valor, inicio: 0, fim: p.valor, tipo: "total" }
    }
    const inicio = acumulado
    acumulado += p.valor
    return { rotulo: p.rotulo, valor: p.valor, inicio, fim: acumulado, tipo: p.valor >= 0 ? "sobe" : "desce" }
  })
}

/** O ritmo da meta por dia: a linha reta do zero à meta e a projeção do acumulado até o fim do mês. */
export function ritmoDaMeta(d: WidgetDo<"ritmo_meta">["dados"]): { dia: number; acumulado: number | null; ideal: number; projecao: number | null }[] {
  const ultimo = d.acumulado.reduce<number>((u, v, i) => (v !== null ? i : u), -1)
  const ritmo = ultimo >= 0 ? (d.acumulado[ultimo] ?? 0) / (ultimo + 1) : 0
  return Array.from({ length: d.diasNoMes }, (_, i) => ({
    dia: i + 1,
    acumulado: i <= ultimo ? (d.acumulado[i] ?? null) : null,
    ideal: (d.meta * (i + 1)) / d.diasNoMes,
    projecao: ultimo >= 0 && i >= ultimo ? ritmo * (i + 1) : null,
  }))
}

/** Taxa de passagem entre duas etapas do funil, em %. */
export const passagem = (de: number, para: number) => (de > 0 ? (para / de) * 100 : null)

/** O tom de um item contra a meta (progresso): no ritmo, perto, ou longe. `ritmo` é a fração do mês decorrida. */
export function tomDaMeta(atual: number | null, meta: number, melhor: Melhor = "maior", ritmo?: number): Tom {
  if (atual === null || melhor === "neutro") return "neutro"
  const alvo = ritmo !== undefined ? meta * ritmo : meta
  if (alvo <= 0) return "neutro"
  const razao = atual / alvo
  if (melhor === "maior") return razao >= 1 ? "bom" : razao >= 0.85 ? "atencao" : "ruim"
  return razao <= 1 ? "bom" : razao <= 1.15 ? "atencao" : "ruim"
}

/** "2026-10-03" → "3 out". Outro texto volta como veio. */
export function rotuloDaCategoria(c: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(c)
  if (!m) return c
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
  return `${Number(m[3])} ${meses[Number(m[2]) - 1] ?? ""}`.trim()
}
