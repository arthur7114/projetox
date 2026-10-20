// A recomendação enquanto a pessoa escreve (PD-145): os modelos prontos que respondem ao que ela digitou, pelo título,
// pela descrição, por para quem servem e pelas perguntas que cada um responde. Sem IA e sem rede: roda a cada tecla.
// Serve aos Dashboards (os predefinidos) e aos Relatórios (os modelos de relatório).

const PARADAS = new Set(["a", "o", "as", "os", "de", "da", "do", "das", "dos", "e", "em", "no", "na", "nos", "nas", "um", "uma", "por", "para", "com", "que", "qual", "quais", "quanto", "quantos", "quantas", "como", "meu", "minha", "meus", "minhas", "eu", "estou", "esta", "está", "foi", "ver", "quero", "saber", "mostrar", "me", "se", "mais", "menos"])

export const semAcento = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")

/** As palavras que contam: sem acento, sem as vazias, com o singular simples ("campanhas" → "campanha"). */
export function palavras(texto: string): string[] {
  return semAcento(texto)
    .split(/[^a-z0-9]+/)
    .filter((p) => p.length > 1 && !PARADAS.has(p))
    .map((p) => (p.length > 4 && p.endsWith("s") ? p.slice(0, -1) : p))
}

export type Recomendavel = { id: string; titulo: string; descricao: string; paraQuem?: string; perguntas?: string[] }

/** Os modelos que mais respondem ao texto, do mais próximo ao menos; só os que têm alguma palavra em comum. */
export function recomendar<T extends Recomendavel>(texto: string, modelos: T[], quantos = 3): T[] {
  const busca = [...new Set(palavras(texto))]
  if (!busca.length) return []
  const pontos = (m: T) => {
    const campos: [string[], number][] = [
      [palavras((m.perguntas ?? []).join(" ")), 3],
      [palavras(m.titulo), 3],
      [palavras(m.descricao), 1],
      [palavras(m.paraQuem ?? ""), 1],
    ]
    let total = 0
    for (const p of busca) for (const [ps, peso] of campos) if (ps.some((x) => x === p || (p.length >= 4 && x.startsWith(p)) || (x.length >= 4 && p.startsWith(x)))) total += peso
    return total
  }
  return modelos
    .map((m, i) => ({ m, i, n: pontos(m) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, quantos)
    .map((x) => x.m)
}
