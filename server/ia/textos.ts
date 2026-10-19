// Datas e números em português para o que a IA lê e escreve (PD-023). A tela formata o dela; aqui é o que vai ao modelo
// e às fontes da resposta ("Meta Ads · Loja Teste Principal · 24–30 set").

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]

export const hojeEmBrasilia = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })

export function diaCurto(dia: string): string {
  return `${Number(dia.slice(8, 10))} ${MESES[Number(dia.slice(5, 7)) - 1]}`
}

/** "1–30 set" · "25 ago–23 set" · "1 out". */
export function faixa(de: string, ate: string): string {
  if (de === ate) return diaCurto(de)
  if (de.slice(0, 7) === ate.slice(0, 7)) return `${Number(de.slice(8, 10))}–${diaCurto(ate)}`
  return `${diaCurto(de)}–${diaCurto(ate)}`
}

/** "14:05 de 1 out" (hora de Brasília). */
export function horaEDia(instante: string | null | undefined): string | null {
  if (!instante) return null
  const d = new Date(instante)
  const hora = d.toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })
  return `${hora} de ${diaCurto(d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }))}`
}

export type Vocabulario = "venda" | "lead" | "conversa"

/** Como a empresa chama o resultado e o custo dele (PD-048). */
export const nomes = (v: Vocabulario) =>
  v === "lead"
    ? { resultado: "leads", custo: "cpl", Resultado: "Leads", Custo: "CPL" }
    : v === "conversa"
      ? { resultado: "conversas", custo: "custo_por_conversa", Resultado: "Conversas", Custo: "Custo por conversa" }
      : { resultado: "conversoes", custo: "cpa", Resultado: "Conversões", Custo: "CPA" }

/** Métricas da IA (as mesmas fórmulas das telas): o custo por resultado, ROAS, CTR, CPM e CPC, com 2 casas. */
export type Somas = { investimento: number; impressoes: number; cliques: number; cliquesNoLink: number; resultado: number; valor: number }

const r2 = (n: number) => Math.round(n * 100) / 100

export function comMetricas(s: Somas, v: Vocabulario): Record<string, number | null> {
  const n = nomes(v)
  return {
    investimento: r2(s.investimento),
    [n.resultado]: r2(s.resultado),
    [n.custo]: s.resultado > 0 ? r2(s.investimento / s.resultado) : null,
    ...(v === "venda" ? { receita: r2(s.valor), roas: s.investimento > 0 ? r2(s.valor / s.investimento) : null } : {}),
    impressoes: s.impressoes,
    cliques: s.cliques,
    ctr: s.impressoes > 0 ? r2((s.cliques / s.impressoes) * 100) : null,
    cpm: s.impressoes > 0 ? r2((s.investimento / s.impressoes) * 1000) : null,
    cpc: s.cliques > 0 ? r2(s.investimento / s.cliques) : null,
  }
}

export function somar(linhas: Somas[]): Somas {
  return linhas.reduce<Somas>(
    (t, l) => ({
      investimento: t.investimento + l.investimento,
      impressoes: t.impressoes + l.impressoes,
      cliques: t.cliques + l.cliques,
      cliquesNoLink: t.cliquesNoLink + l.cliquesNoLink,
      resultado: t.resultado + l.resultado,
      valor: t.valor + l.valor,
    }),
    { investimento: 0, impressoes: 0, cliques: 0, cliquesNoLink: 0, resultado: 0, valor: 0 },
  )
}

/** Variação em % de cada métrica numérica entre dois conjuntos de métricas (nulo sem base). */
export function variacoes(atual: Record<string, number | null>, antes: Record<string, number | null>): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const [k, v] of Object.entries(atual)) {
    const b = antes[k]
    out[k] = v === null || b === null || b === undefined || b === 0 ? null : Math.round(((v - b) / b) * 1000) / 10
  }
  return out
}

/** Regras de voz para tudo que a IA escreve (PD-046 · PD-023). */
export const VOZ = [
  "Escreva em português do Brasil, frases curtas e diretas.",
  "Não use travessão (—) nem cadeias de pontos médios; use vírgula, ponto ou dois-pontos.",
  "Siglas do mercado ficam como são (CPA, CPL, ROAS, CTR, CPM, CPC); nenhum outro termo em inglês.",
  'Valores em reais com "R$ " e vírgula decimal ("R$ 1.820", "R$ 45,98"); percentuais com sinal ("+60%", "−23%").',
  "Nunca invente número: use só os que vieram das ferramentas ou do contexto. Hipótese nunca é causa: diga que pode, que é provável.",
].join("\n")
