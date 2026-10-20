import type { Selo, Tom } from "../widgets/esquema.js"

// A avaliação do criativo e a saturação (PD-153), pelos requisitos do William de 20/10 (Dashboards de Criativos):
// "abaixo, na média, acima, sem avaliação", com tag nos cartões e na lista e cor na matriz, e destacar os criativos
// saturados. É o único lugar das regras: a tela da campanha, o detalhe, o histórico dos melhores, a grade de criativos
// do chat e a ferramenta `anuncios` dos agentes chamam `avaliarCriativos` e `saturacao`. Os limites (REGRAS) não vieram
// no documento: são o ponto de partida, para trocar aqui quando o William ajustar.
//
//   1. sem avaliação  pouco tempo no ar (menos de `diasMinimos` desde o primeiro dia com investimento) ou pouco
//                     investimento (menos de `investimentoMinimo` na moeda da conta, menos de `participacaoMinima` do
//                     investimento da campanha, ou, sem resultado nenhum, menos que um custo por resultado médio dela)
//   2. o resto se compara dentro da campanha, no custo por resultado do objetivo dela: até `acimaAte` da média é acima
//      da média, a partir de `abaixoDesde` é abaixo, entre os dois na média; investimento suficiente sem resultado é
//      abaixo da média
//   3. com menos de `minimoParaComparar` criativos avaliáveis, ou a campanha sem resultado no período, sem avaliação
//   saturação: a última semana contra a anterior, com impressões suficientes nas duas: CTR caindo `quedaDoCtr` ou mais
//   com a frequência (média por dia) subindo `altaDaFrequencia` ou mais; ou a frequência acima de `frequenciaAlta` por
//   dia com o CTR caindo

export const REGRAS = {
  diasMinimos: 3,
  participacaoMinima: 0.05,
  investimentoMinimo: 20,
  acimaAte: 0.85,
  abaixoDesde: 1.2,
  minimoParaComparar: 2,
  impressoesParaSaturacao: 1000,
  quedaDoCtr: 0.2,
  altaDaFrequencia: 0.1,
  frequenciaAlta: 3,
} as const

/** O que a regra precisa de cada criativo: o período somado e o primeiro dia com investimento. */
export type CriativoParaAvaliar = {
  id: string
  investimento: number
  resultado: number
  /** AAAA-MM-DD; nulo quando não se sabe (a regra de tempo não se aplica). */
  inicio?: string | null
}

export type Avaliacao = Selo & { motivo: string }

/** O resultado e o custo dele, como a tela chama ("compras" e "custo por compra"). */
export type NomesDoResultado = { resultado: string; custo: string }

export const TEXTO_DA_AVALIACAO: Record<Tom, string> = { bom: "Acima da média", atencao: "Na média", ruim: "Abaixo da média", neutro: "Sem avaliação" }
const SEM_CONCLUSAO = "Ainda não tenho conclusões sobre isso"

const diasDesde = (inicio: string, ate: string) => Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) / 86_400_000) + 1
const pct = (r: number) => `${Math.round(Math.abs(r - 1) * 100)}%`
const maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/**
 * A avaliação de cada criativo de uma campanha (todos os anúncios dela com dado no período, para a média ser a da
 * campanha). `ate` é o último dia do período (para o tempo no ar).
 */
export function avaliarCriativos(criativos: CriativoParaAvaliar[], ate: string, nomes: NomesDoResultado): Map<string, Avaliacao> {
  const out = new Map<string, Avaliacao>()
  const sem = (id: string, porque: string) => out.set(id, { tom: "neutro", texto: TEXTO_DA_AVALIACAO.neutro, motivo: `${SEM_CONCLUSAO}: ${porque}.` })
  const investimento = criativos.reduce((t, c) => t + Math.max(0, c.investimento), 0)
  const resultado = criativos.reduce((t, c) => t + Math.max(0, c.resultado), 0)
  const media = resultado > 0 ? investimento / resultado : null

  const avaliaveis: CriativoParaAvaliar[] = []
  for (const c of criativos) {
    const dias = c.inicio ? diasDesde(c.inicio, ate) : null
    if (dias !== null && dias < REGRAS.diasMinimos) sem(c.id, dias <= 1 ? "entrou no ar agora" : `está no ar há ${dias} dias`)
    else if (c.investimento < REGRAS.investimentoMinimo || (investimento > 0 && c.investimento < investimento * REGRAS.participacaoMinima)) sem(c.id, "investiu pouco no período")
    else if (c.resultado <= 0 && media !== null && c.investimento < media) sem(c.id, `investiu menos que um ${nomes.custo} médio da campanha`)
    else avaliaveis.push(c)
  }
  if (media === null) {
    for (const c of avaliaveis) sem(c.id, `a campanha ainda não tem ${nomes.resultado} no período`)
    return out
  }
  if (avaliaveis.length < REGRAS.minimoParaComparar) {
    for (const c of avaliaveis) sem(c.id, "não há outro criativo da campanha com dado suficiente para comparar")
    return out
  }
  for (const c of avaliaveis) {
    if (c.resultado <= 0) {
      out.set(c.id, { tom: "ruim", texto: TEXTO_DA_AVALIACAO.ruim, motivo: `Investiu sem nenhum resultado (${nomes.resultado}) no período.` })
      continue
    }
    const r = c.investimento / c.resultado / media
    if (r <= REGRAS.acimaAte) out.set(c.id, { tom: "bom", texto: TEXTO_DA_AVALIACAO.bom, motivo: `${maiuscula(nomes.custo)} ${pct(r)} abaixo da média da campanha.` })
    else if (r >= REGRAS.abaixoDesde) out.set(c.id, { tom: "ruim", texto: TEXTO_DA_AVALIACAO.ruim, motivo: `${maiuscula(nomes.custo)} ${pct(r)} acima da média da campanha.` })
    else out.set(c.id, { tom: "atencao", texto: TEXTO_DA_AVALIACAO.atencao, motivo: `${maiuscula(nomes.custo)} perto da média da campanha.` })
  }
  return out
}

/** Avalia por campanha quando a lista mistura campanhas (a grade da conta inteira, o histórico dos melhores). */
export function avaliarPorCampanha(criativos: (CriativoParaAvaliar & { campanha: string | null; nomes: NomesDoResultado })[], ate: string): Map<string, Avaliacao> {
  const grupos = new Map<string, typeof criativos>()
  for (const c of criativos) {
    const k = c.campanha ?? "?"
    grupos.set(k, [...(grupos.get(k) ?? []), c])
  }
  const out = new Map<string, Avaliacao>()
  for (const g of grupos.values()) for (const [id, a] of avaliarCriativos(g, ate, g[0].nomes)) out.set(id, a)
  return out
}

/** Um dia do criativo para a saturação: impressões, cliques e o alcance do dia (0 quando a Meta ainda não mandou). */
export type DiaParaSaturacao = { dia: string; impressoes: number; cliques: number; alcance: number }
export type Saturacao = { texto: string; motivo: string }

const umDecimal = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Saturando: a última semana (até `ate`) contra a anterior, pelas REGRAS acima. Nulo quando não satura ou falta dado. */
export function saturacao(dias: DiaParaSaturacao[], ate: string): Saturacao | null {
  const corte = (n: number) => {
    const d = new Date(`${ate}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() - n)
    return d.toISOString().slice(0, 10)
  }
  const soma = (de: string, a: string) =>
    dias.filter((d) => d.dia >= de && d.dia <= a).reduce((t, d) => ({ impressoes: t.impressoes + d.impressoes, cliques: t.cliques + d.cliques, alcance: t.alcance + d.alcance }), { impressoes: 0, cliques: 0, alcance: 0 })
  const agora = soma(corte(6), ate)
  const antes = soma(corte(13), corte(7))
  if (agora.impressoes < REGRAS.impressoesParaSaturacao || antes.impressoes < REGRAS.impressoesParaSaturacao || !agora.alcance || !antes.alcance) return null
  const ctr = agora.cliques / agora.impressoes
  const ctrAntes = antes.cliques / antes.impressoes
  const freq = agora.impressoes / agora.alcance
  const freqAntes = antes.impressoes / antes.alcance
  if (!(ctrAntes > 0) || ctr >= ctrAntes) return null
  const caiu = 1 - ctr / ctrAntes
  const subiu = freq / freqAntes - 1
  if ((caiu >= REGRAS.quedaDoCtr && subiu >= REGRAS.altaDaFrequencia) || freq >= REGRAS.frequenciaAlta) {
    return {
      texto: "Saturando",
      motivo: `CTR ${Math.round(caiu * 100)}% menor na última semana (${umDecimal(ctrAntes * 100)}% → ${umDecimal(ctr * 100)}%), com a frequência em ${umDecimal(freq)} por dia (era ${umDecimal(freqAntes)}).`,
    }
  }
  return null
}
