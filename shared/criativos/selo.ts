import type { Selo, Tom } from "../widgets/esquema.js"

// O selo do criativo (PD-153): verde, amarelo, vermelho ou cinza ("ainda não tenho conclusões sobre isso"). É o único
// lugar das regras: a tela da campanha, a grade de criativos do chat e as ferramentas da IA chamam `avaliarCriativos`.
// Quando o documento de regras do William chegar, troque REGRAS (e, se preciso, `avaliarCriativos`) aqui, e nada mais.
//
// Regras provisórias (reunião de 19/10):
//   1. cinza  pouco tempo no ar (menos de `diasMinimos` desde o primeiro dia com investimento) ou pouco investimento
//             (menos de `participacaoMinima` do investimento da campanha, menos de `investimentoMinimo` na moeda da
//             conta, ou, sem resultado nenhum, menos que um custo por resultado médio da campanha)
//   2. o resto se compara dentro da campanha, no custo por resultado do vocabulário da conta (CPA, CPL ou custo por
//      conversa): até `verdeAte` da média da campanha é verde, a partir de `vermelhoDesde` é vermelho, entre os dois é
//      amarelo; com investimento suficiente e nenhum resultado, vermelho
//   3. com menos de `minimoParaComparar` criativos avaliáveis, ou a campanha sem resultado no período, tudo cinza

export const REGRAS = {
  diasMinimos: 3,
  participacaoMinima: 0.05,
  investimentoMinimo: 20,
  verdeAte: 0.85,
  vermelhoDesde: 1.2,
  minimoParaComparar: 2,
} as const

/** O que a regra precisa de cada criativo: o período inteiro somado e o primeiro dia com investimento. */
export type CriativoParaAvaliar = {
  id: string
  investimento: number
  resultado: number
  /** AAAA-MM-DD; nulo quando não se sabe (a regra de tempo não se aplica). */
  inicio?: string | null
}

export type Avaliacao = Selo & { motivo: string }

/** Os nomes do vocabulário da conta: "conversas" e "custo por conversa", "leads" e "CPL", "conversões" e "CPA". */
export type NomesDoResultado = { resultado: string; custo: string }

/** Os nomes pelo vocabulário da empresa (PD-048 · PD-097). */
export const nomesDoResultado = (vocabulario: "venda" | "lead" | "conversa"): NomesDoResultado =>
  vocabulario === "lead" ? { resultado: "leads", custo: "CPL" } : vocabulario === "conversa" ? { resultado: "conversas", custo: "custo por conversa" } : { resultado: "conversões", custo: "CPA" }

const TEXTO: Record<Tom, string> = { bom: "Melhor que a média", atencao: "Na média", ruim: "Pior que a média", neutro: "Ainda sem conclusão" }
const SEM_CONCLUSAO = "Ainda não tenho conclusões sobre isso"

const diasDesde = (inicio: string, ate: string) => Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) / 86_400_000) + 1
const pct = (r: number) => `${Math.round(Math.abs(r - 1) * 100)}%`

/**
 * O selo de cada criativo de uma campanha (todos os anúncios dela com dado no período, para a média ser a da campanha).
 * `ate` é o último dia do período (para o tempo no ar). Devolve um selo para cada id.
 */
export function avaliarCriativos(criativos: CriativoParaAvaliar[], ate: string, nomes: NomesDoResultado): Map<string, Avaliacao> {
  const out = new Map<string, Avaliacao>()
  const cinza = (id: string, porque: string) => out.set(id, { tom: "neutro", texto: TEXTO.neutro, motivo: `${SEM_CONCLUSAO}: ${porque}.` })
  const investimento = criativos.reduce((t, c) => t + Math.max(0, c.investimento), 0)
  const resultado = criativos.reduce((t, c) => t + Math.max(0, c.resultado), 0)
  const media = resultado > 0 ? investimento / resultado : null

  const avaliaveis: CriativoParaAvaliar[] = []
  for (const c of criativos) {
    const dias = c.inicio ? diasDesde(c.inicio, ate) : null
    if (dias !== null && dias < REGRAS.diasMinimos) cinza(c.id, dias <= 1 ? "entrou no ar agora" : `está no ar há ${dias} dias`)
    else if (c.investimento < REGRAS.investimentoMinimo || (investimento > 0 && c.investimento < investimento * REGRAS.participacaoMinima)) cinza(c.id, "investiu pouco no período")
    else if (c.resultado <= 0 && media !== null && c.investimento < media) cinza(c.id, `investiu menos que um ${nomes.custo} médio da campanha`)
    else avaliaveis.push(c)
  }
  if (media === null) {
    for (const c of avaliaveis) cinza(c.id, `a campanha ainda não tem ${nomes.resultado} no período`)
    return out
  }
  if (avaliaveis.length < REGRAS.minimoParaComparar) {
    for (const c of avaliaveis) cinza(c.id, "não há outro criativo da campanha com dado suficiente para comparar")
    return out
  }
  for (const c of avaliaveis) {
    if (c.resultado <= 0) {
      out.set(c.id, { tom: "ruim", texto: TEXTO.ruim, motivo: `Investiu sem nenhum resultado (${nomes.resultado}) no período.` })
      continue
    }
    const r = c.investimento / c.resultado / media
    if (r <= REGRAS.verdeAte) out.set(c.id, { tom: "bom", texto: TEXTO.bom, motivo: `${maiuscula(nomes.custo)} ${pct(r)} abaixo da média da campanha.` })
    else if (r >= REGRAS.vermelhoDesde) out.set(c.id, { tom: "ruim", texto: TEXTO.ruim, motivo: `${maiuscula(nomes.custo)} ${pct(r)} acima da média da campanha.` })
    else out.set(c.id, { tom: "atencao", texto: TEXTO.atencao, motivo: `${maiuscula(nomes.custo)} perto da média da campanha.` })
  }
  return out
}

const maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** Avalia por campanha quando a lista mistura campanhas (a grade de criativos da conta inteira, no chat). */
export function avaliarPorCampanha(criativos: (CriativoParaAvaliar & { campanha: string | null })[], ate: string, nomes: NomesDoResultado): Map<string, Avaliacao> {
  const grupos = new Map<string, CriativoParaAvaliar[]>()
  for (const c of criativos) {
    const k = c.campanha ?? "?"
    grupos.set(k, [...(grupos.get(k) ?? []), c])
  }
  const out = new Map<string, Avaliacao>()
  for (const g of grupos.values()) for (const [id, a] of avaliarCriativos(g, ate, nomes)) out.set(id, a)
  return out
}
