// O número dentro de um texto já formatado ("R$ 42.180,50", "1.284", "3,2x", "R$ 42,1 mil", "−12%"), para o número que
// rola (PD-163) animar só os algarismos e manter o resto: moeda, sinal, unidade e sufixo ficam onde estão.

export type NumeroNoTexto = {
  /** Tudo antes dos algarismos ("R$ ", "−", "+"). */
  antes: string
  /** O valor absoluto dos algarismos. */
  valor: number
  /** Casas decimais do texto original (",50" → 2). */
  casas: number
  /** O original agrupava o milhar com ponto ("1.284"); "2026" sozinho não agrupa. */
  agrupa: boolean
  /** Tudo depois ("x", "%", " mil", " conversas"). */
  depois: string
}

const ALGARISMOS = /(\d{1,3}(?:\.\d{3})+|\d+)(,\d+)?/

/** Lê o primeiro número do texto; sem algarismo ("—", "sem dado"), `null`. */
export function lerNumero(texto: string): NumeroNoTexto | null {
  const achado = ALGARISMOS.exec(texto)
  if (!achado) return null
  const [inteiro, decimais = ""] = [achado[1], achado[2]]
  const valor = Number(`${inteiro.replace(/\./g, "")}.${decimais.slice(1) || "0"}`)
  if (!Number.isFinite(valor)) return null
  return {
    antes: texto.slice(0, achado.index),
    valor,
    casas: decimais ? decimais.length - 1 : 0,
    agrupa: inteiro.includes("."),
    depois: texto.slice(achado.index + achado[0].length),
  }
}

/** Os algarismos de `v` no jeito do original, separados em inteiro e decimais (",50"). */
export function algarismos(n: NumeroNoTexto, v: number): { inteiro: string; decimais: string } {
  const texto = v.toLocaleString("pt-BR", { minimumFractionDigits: n.casas, maximumFractionDigits: n.casas, useGrouping: n.agrupa })
  const virgula = texto.lastIndexOf(",")
  return n.casas > 0 && virgula >= 0 ? { inteiro: texto.slice(0, virgula), decimais: texto.slice(virgula) } : { inteiro: texto, decimais: "" }
}
