// Monitor de GEO em Beta (PD-087, exceção): dados de exemplo para a pessoa conhecer a área enquanto o monitoramento não
// está ligado. Marca fictícia ("Sua marca"), concorrentes "Marca A/B/C" e sites terminados em ".exemplo"; nenhuma IA
// foi consultada. A tela diz isso na faixa do topo.

export const VOCE = "Sua marca"
export const MARCAS = [VOCE, "Marca A", "Marca B", "Marca C"] as const
export type Marca = (typeof MARCAS)[number]

export const IAS = ["ChatGPT", "Gemini", "Perplexity", "Google com IA"] as const
export type Ia = (typeof IAS)[number]

/** Por que cada marca é lembrada nas respostas de exemplo. */
const MOTIVO: Record<Marca, string> = {
  [VOCE]: "qualidade e troca fácil",
  "Marca A": "preço e entrega rápida",
  "Marca B": "variedade e promoções",
  "Marca C": "atendimento",
}

export type Resultado = {
  /** As marcas na ordem em que a resposta cita. */
  marcas: Marca[]
  /** Os sites que a resposta cita como fonte. */
  fontes: string[]
}
export type Consulta = { id: string; pergunta: string; tema: string; resultados: Record<Ia, Resultado> }

const r = (marcas: Marca[], fontes: string[]): Resultado => ({ marcas, fontes })

export const consultas: Consulta[] = [
  {
    id: "q1",
    pergunta: "Qual a melhor loja online para comprar com troca fácil?",
    tema: "troca e devolução",
    resultados: {
      ChatGPT: r([VOCE, "Marca A", "Marca C"], ["guia-de-compras.exemplo", "forum-de-consumidores.exemplo"]),
      Gemini: r(["Marca A", VOCE], ["guia-de-compras.exemplo"]),
      Perplexity: r([VOCE, "Marca C"], ["forum-de-consumidores.exemplo", "sualoja.exemplo"]),
      "Google com IA": r(["Marca A", "Marca B", VOCE], ["comparador.exemplo"]),
    },
  },
  {
    id: "q2",
    pergunta: "Onde comprar com frete grátis e entrega rápida?",
    tema: "frete e entrega",
    resultados: {
      ChatGPT: r(["Marca A", "Marca B"], ["comparador.exemplo"]),
      Gemini: r(["Marca A", "Marca C"], ["revista-do-setor.exemplo"]),
      Perplexity: r(["Marca A", "Marca B", VOCE], ["comparador.exemplo", "cupons.exemplo"]),
      "Google com IA": r(["Marca A"], ["comparador.exemplo"]),
    },
  },
  {
    id: "q3",
    pergunta: "Quais marcas têm as melhores promoções neste mês?",
    tema: "promoções",
    resultados: {
      ChatGPT: r(["Marca B", "Marca A"], ["cupons.exemplo"]),
      Gemini: r(["Marca B"], ["cupons.exemplo"]),
      Perplexity: r(["Marca B", "Marca A", "Marca C"], ["cupons.exemplo", "forum-de-consumidores.exemplo"]),
      "Google com IA": r(["Marca B", VOCE], ["cupons.exemplo"]),
    },
  },
  {
    id: "q4",
    pergunta: "Qual marca tem o melhor atendimento ao cliente?",
    tema: "atendimento",
    resultados: {
      ChatGPT: r(["Marca C", VOCE], ["reclamacoes.exemplo", "forum-de-consumidores.exemplo"]),
      Gemini: r(["Marca C", VOCE, "Marca A"], ["reclamacoes.exemplo"]),
      Perplexity: r(["Marca C"], ["reclamacoes.exemplo"]),
      "Google com IA": r([VOCE, "Marca C"], ["reclamacoes.exemplo", "sualoja.exemplo"]),
    },
  },
  {
    id: "q5",
    pergunta: "Vale a pena comprar da Sua marca?",
    tema: "reputação da marca",
    resultados: {
      ChatGPT: r([VOCE], ["sualoja.exemplo", "reclamacoes.exemplo"]),
      Gemini: r([VOCE, "Marca A"], ["reclamacoes.exemplo"]),
      Perplexity: r([VOCE], ["sualoja.exemplo", "forum-de-consumidores.exemplo"]),
      "Google com IA": r([VOCE], ["sualoja.exemplo"]),
    },
  },
  {
    id: "q6",
    pergunta: "Quais lojas parcelam sem juros em mais vezes?",
    tema: "parcelamento",
    resultados: {
      ChatGPT: r(["Marca C", "Marca B"], ["comparador.exemplo"]),
      Gemini: r(["Marca C", "Marca A", VOCE], ["comparador.exemplo", "revista-do-setor.exemplo"]),
      Perplexity: r(["Marca C", "Marca B"], ["comparador.exemplo"]),
      "Google com IA": r(["Marca C"], ["comparador.exemplo"]),
    },
  },
  {
    id: "q7",
    pergunta: "Qual a diferença entre a Marca A e a Sua marca?",
    tema: "comparação direta",
    resultados: {
      ChatGPT: r(["Marca A", VOCE], ["comparador.exemplo", "guia-de-compras.exemplo"]),
      Gemini: r([VOCE, "Marca A"], ["guia-de-compras.exemplo"]),
      Perplexity: r(["Marca A", VOCE], ["comparador.exemplo", "forum-de-consumidores.exemplo"]),
      "Google com IA": r(["Marca A", VOCE], ["comparador.exemplo"]),
    },
  },
  {
    id: "q8",
    pergunta: "Quais são as marcas mais confiáveis do setor?",
    tema: "confiança",
    resultados: {
      ChatGPT: r(["Marca A", "Marca C", "Marca B"], ["revista-do-setor.exemplo", "reclamacoes.exemplo"]),
      Gemini: r(["Marca A", "Marca B"], ["revista-do-setor.exemplo"]),
      Perplexity: r(["Marca C", "Marca A", VOCE], ["revista-do-setor.exemplo", "reclamacoes.exemplo"]),
      "Google com IA": r(["Marca A", "Marca C"], ["revista-do-setor.exemplo"]),
    },
  },
]

/** Os sites que as respostas citam: que tipo de site é e se a sua marca aparece nele. */
export const SITES: Record<string, { tipo: string; voceAparece: boolean }> = {
  "comparador.exemplo": { tipo: "Comparador de preços", voceAparece: false },
  "guia-de-compras.exemplo": { tipo: "Guia de compras", voceAparece: true },
  "forum-de-consumidores.exemplo": { tipo: "Fórum de consumidores", voceAparece: true },
  "reclamacoes.exemplo": { tipo: "Reputação e reclamações", voceAparece: true },
  "revista-do-setor.exemplo": { tipo: "Revista do setor", voceAparece: false },
  "cupons.exemplo": { tipo: "Site de cupons", voceAparece: false },
  "sualoja.exemplo": { tipo: "Seu site", voceAparece: true },
}

/** Quantas respostas citam cada site, do mais citado ao menos. */
export function sitesCitados() {
  const vezes = new Map<string, number>()
  for (const c of consultas) for (const ia of IAS) for (const f of c.resultados[ia].fontes) vezes.set(f, (vezes.get(f) ?? 0) + 1)
  return [...vezes.entries()].map(([dominio, n]) => ({ dominio, vezes: n, ...(SITES[dominio] ?? { tipo: "Outro", voceAparece: false }) })).sort((a, b) => b.vezes - a.vezes)
}

/** A posição da sua marca na resposta (1 = a primeira citada); nula quando não aparece. */
export const posicao = (res: Resultado): number | null => {
  const i = res.marcas.indexOf(VOCE)
  return i < 0 ? null : i + 1
}

const juntar = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs.at(-1)}`)

/** O trecho da resposta, montado das marcas citadas (a área é de exemplo: nenhuma IA foi consultada). */
export function trecho(c: Consulta, ia: Ia): string {
  const res = c.resultados[ia]
  const [primeira] = res.marcas
  const partes = [
    `Para ${c.tema}, ${juntar(res.marcas)} ${res.marcas.length > 1 ? "aparecem entre as opções mais lembradas" : "é a opção mais lembrada"}.`,
    `${primeira} se destaca por ${MOTIVO[primeira]}.`,
  ]
  if (primeira !== VOCE && res.marcas.includes(VOCE)) partes.push(`${VOCE} é citada por ${MOTIVO[VOCE]}.`)
  return partes.join(" ")
}

/** Presença da sua marca numa IA: % das respostas das consultas monitoradas que a citam. */
export const presencaNa = (ia: Ia) => Math.round((100 * consultas.filter((c) => posicao(c.resultados[ia]) !== null).length) / consultas.length)

/** Presença de cada IA nas últimas 8 semanas; a última é a de hoje, contada das consultas acima. */
export const SEMANAS = ["8 sem", "7 sem", "6 sem", "5 sem", "4 sem", "3 sem", "2 sem", "Esta"] as const
const ANTES: Record<Ia, number[]> = {
  ChatGPT: [38, 38, 44, 44, 50, 50, 50],
  Gemini: [44, 50, 50, 56, 56, 63, 63],
  Perplexity: [31, 38, 38, 44, 50, 50, 56],
  "Google com IA": [25, 25, 31, 31, 38, 44, 50],
}
export const evolucao: ({ semana: string } & Record<Ia, number>)[] = SEMANAS.map((semana, i) => ({
  semana,
  ...(Object.fromEntries(IAS.map((ia) => [ia, i < 7 ? ANTES[ia][i] : presencaNa(ia)])) as Record<Ia, number>),
}))

export type Recomendacao = { id: string; titulo: string; porque: string }

export const recomendacoes: Recomendacao[] = [
  {
    id: "r1",
    titulo: "Página comparando frete e prazo de entrega",
    porque: "Nas perguntas sobre frete, as IAs citam um comparador que não traz a sua marca. Uma página clara com prazos e regras de frete grátis dá o que citar.",
  },
  {
    id: "r2",
    titulo: "Perguntas frequentes sobre parcelamento",
    porque: "Marca C aparece em todas as respostas sobre parcelamento e a sua marca em uma só. Uma página de perguntas frequentes com as condições, em texto, ajuda as IAs a responder.",
  },
  {
    id: "r3",
    titulo: "Presença em guias e fóruns do setor",
    porque: "Guias de compra e fóruns de consumidores são as fontes mais citadas. Estar neles (com avaliações e respostas) pesa mais que o próprio site.",
  },
]
