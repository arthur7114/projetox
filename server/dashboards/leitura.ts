import { formatar as formatarValor, rotuloDaCategoria, variacao } from "../../shared/widgets/calculos.js"
import type { Melhor, Unidade as UnidadeDoWidget } from "../../shared/widgets/esquema.js"
import type { DadosDaPeca } from "./dados.js"
import type { Peca, Unidade } from "./pecas.js"

// A leitura curta do dashboard (PD-146) e o dashboard em texto para a IA do link. As duas saem do dado que as peças já
// calcularam para o período: a leitura é montada no servidor, sem IA (sempre igual ao que o dashboard mostra, sem custo
// para quem compartilhou), e o texto é o único dado que a IA do link recebe (ela não consulta o banco).

type Coluna = { metrica: string; rotulo: string; unidade: Unidade; maiorMelhor: boolean }
type Linha = { id: string; nome: string; atual: Record<string, number | null | undefined>; anterior: Record<string, number | null | undefined> | null }

/** Volume de entrega e investimento não são bons nem ruins por subir. */
const NEUTRAS = new Set(["investimento", "impressoes", "cliques", "cliques_no_link"])
const ENTIDADES = new Set(["campanha", "conjunto", "anuncio", "canal", "campanha_site", "consulta", "pagina", "produto", "etapa"])

const unidade = (u: Unidade): UnidadeDoWidget => (u === "dec" ? "num" : u)
const melhorDe = (c: Coluna): Melhor => (NEUTRAS.has(c.metrica) ? "neutro" : c.maiorMelhor ? "maior" : "menor")
const minuscula = (s: string) => (s.split(" ")[0] === s.split(" ")[0].toUpperCase() ? s : s.charAt(0).toLowerCase() + s.slice(1))
const lista = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`)

function porPeca(pecas: Peca[], dados: DadosDaPeca[]) {
  const porId = new Map(dados.map((d) => [d.id, d]))
  return pecas.map((p) => ({ p, d: porId.get(p.id) })).filter((x): x is { p: Peca; d: Exclude<DadosDaPeca, { erro: "sem_dado" }> } => !!x.d && !("erro" in x.d))
}

/**
 * A leitura do período em até três frases, com até três destaques: os totais (com o que mais mudou contra o período
 * anterior), quem puxou o resultado e o melhor dia. Sem peça com número, nula (a página não inventa leitura).
 */
export function leituraDoDashboard(pecas: Peca[], dados: DadosDaPeca[], moeda: string): { texto: string; destaques: string[] } | null {
  const f = (c: Coluna, v: number | null | undefined) => formatarValor(unidade(c.unidade), v ?? null, moeda)
  const frases: string[] = []
  const destaques: string[] = []
  const lidas = porPeca(pecas, dados)

  const nums = lidas.find((x) => x.d.tipo === "numeros")
  if (nums && nums.d.tipo === "numeros") {
    const cols = nums.d.colunas as Coluna[]
    const atual = nums.d.atual as Record<string, number | null>
    const anterior = nums.d.anterior as Record<string, number | null> | null
    const partes = cols.slice(0, 4).filter((c) => atual[c.metrica] !== null && atual[c.metrica] !== undefined).map((c) => `${minuscula(c.rotulo)} ${f(c, atual[c.metrica])}`)
    if (partes.length) frases.push(`${lista(partes).charAt(0).toUpperCase()}${lista(partes).slice(1)} no período.`)
    if (anterior) {
      const mudaram = cols
        .filter((c) => melhorDe(c) !== "neutro")
        .map((c) => ({ c, v: variacao(atual[c.metrica], anterior[c.metrica], melhorDe(c)) }))
        .filter((x): x is { c: Coluna; v: NonNullable<ReturnType<typeof variacao>> } => !!x.v && x.v.texto !== "0%")
        .sort((a, b) => Math.abs(b.v.pct) - Math.abs(a.v.pct))
        .slice(0, 2)
      if (mudaram.length) {
        frases.push(`${lista(mudaram.map((x, i) => `${i ? minuscula(x.c.rotulo) : x.c.rotulo} ${x.v.texto}`))} contra o período anterior.`)
        for (const x of mudaram) destaques.push(`${x.c.rotulo} ${x.v.texto} vs período anterior`)
      }
    }
  }

  const ent = lidas.find((x) => (x.d.tipo === "barras" || x.d.tipo === "tabela") && ENTIDADES.has(x.p.dimensao ?? "") && x.d.linhas.length > 0)
  if (ent && (ent.d.tipo === "barras" || ent.d.tipo === "tabela")) {
    const c = ent.d.colunas[0] as Coluna
    const linhas = ent.d.linhas as Linha[]
    const primeira = linhas[0]
    const v = primeira?.atual[c.metrica]
    if (primeira && v !== null && v !== undefined) {
      const volume = c.maiorMelhor && (c.unidade === "int" || c.unidade === "brl")
      const total = linhas.reduce((t, l) => t + (Number(l.atual[c.metrica]) || 0), 0)
      if (volume && total > 0 && ent.d.total <= linhas.length) {
        const parte = Math.round((100 * v) / total)
        frases.push(`${primeira.nome} puxou ${parte}% de ${minuscula(c.rotulo)} (${f(c, v)}).`)
        destaques.push(`${primeira.nome}: ${parte}% de ${minuscula(c.rotulo)}`)
      } else if (volume) {
        frases.push(`${primeira.nome} lidera em ${minuscula(c.rotulo)}, com ${f(c, v)}.`)
        destaques.push(`${primeira.nome} lidera em ${minuscula(c.rotulo)}`)
      } else if (c.maiorMelhor === false && !NEUTRAS.has(c.metrica)) {
        const ordem = ent.p.ordem ?? "asc"
        frases.push(`${ordem === "asc" ? "O menor" : "O maior"} ${minuscula(c.rotulo)} é de ${primeira.nome} (${f(c, v)}).`)
      } else {
        frases.push(`${primeira.nome} tem o maior ${minuscula(c.rotulo)} (${f(c, v)}).`)
      }
    }
  }

  const ser = lidas.find((x) => x.d.tipo === "serie" && x.d.pontos.length > 1)
  if (ser && ser.d.tipo === "serie" && frases.length < 3) {
    const c = ser.d.colunas.find((x) => x.maiorMelhor && x.unidade === "int" && !NEUTRAS.has(x.metrica)) as Coluna | undefined
    if (c) {
      const melhor = ser.d.pontos.reduce<{ dia: string; v: number } | null>((m, p) => {
        const v = p.atual[c.metrica as keyof typeof p.atual] as number | null | undefined
        return v !== null && v !== undefined && (!m || v > m.v) ? { dia: p.dia, v } : m
      }, null)
      if (melhor && melhor.v > 0) frases.push(`O melhor dia foi ${rotuloDaCategoria(melhor.dia)}, com ${f(c, melhor.v)} de ${minuscula(c.rotulo)}.`)
    }
  }

  if (!frases.length) return null
  return { texto: frases.slice(0, 3).join(" "), destaques: destaques.slice(0, 3) }
}

/** O dashboard em texto (o dado das peças no período), para a IA do link responder só com o que ele mostra. */
export function dashboardEmTexto(pecas: Peca[], dados: DadosDaPeca[], moeda: string): string {
  const f = (c: Coluna, v: number | null | undefined) => formatarValor(unidade(c.unidade), v ?? null, moeda)
  return porPeca(pecas, dados)
    .map(({ p, d }) => {
      const cols = d.colunas as Coluna[]
      if (d.tipo === "numeros") {
        const a = d.atual as Record<string, number | null>
        const b = d.anterior as Record<string, number | null> | null
        return `${p.titulo}: ${cols.map((c) => `${c.rotulo} ${f(c, a[c.metrica])}${b ? ` (período anterior ${f(c, b[c.metrica])})` : ""}`).join("; ")}.`
      }
      if (d.tipo === "serie") {
        const pontos = d.pontos.slice(-31)
        return `${p.titulo}, por dia: ${pontos.map((x) => `${rotuloDaCategoria(x.dia)} ${cols.map((c) => f(c, (x.atual as Record<string, number | null>)[c.metrica])).join(" / ")}`).join("; ")}.`
      }
      const linhas = (d.linhas as Linha[]).slice(0, 10)
      const nome = (l: Linha) => (p.dimensao === "dia" ? rotuloDaCategoria(l.nome) : l.nome)
      return `${p.titulo}: ${linhas.map((l) => `${nome(l)} (${cols.map((c) => `${c.rotulo} ${f(c, l.atual[c.metrica])}`).join(", ")})`).join("; ")}${d.total > linhas.length ? `; mais ${d.total - linhas.length} linhas` : ""}.`
    })
    .join("\n")
}
