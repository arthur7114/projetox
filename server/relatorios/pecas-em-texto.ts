import type { DadosDaPeca } from "../dashboards/dados.js"

// A peça de dado do relatório em blocos (PD-211) em linhas de texto: o e-mail não desenha gráfico, e a IA que escreve os
// textos lê o dado assim. Números: cada métrica; barras e tabela: as primeiras linhas; série: o total do período.

function numero(unidade: string, v: number | null | undefined, moeda: string): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—"
  if (unidade === "brl") return new Intl.NumberFormat("pt-BR", { style: "currency", currency: moeda }).format(v)
  if (unidade === "pct") return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`
  if (unidade === "x") return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}x`
  if (unidade === "dec") return v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })
  return Math.round(v).toLocaleString("pt-BR")
}

export function pecaEmLinhas(dados: DadosDaPeca, moeda: string): string[] {
  if ("erro" in dados) return ["Sem dado no período."]
  if (!("colunas" in dados)) return []
  const cols = dados.colunas
  const v = (c: (typeof cols)[number], x: unknown) => numero(c.unidade, (x as Record<string, number | null | undefined>)[c.metrica], moeda)
  if (dados.tipo === "numeros") return cols.map((c) => `${c.rotulo}: ${v(c, dados.atual)}`)
  if (dados.tipo === "serie") {
    const somaveis = cols.filter((c) => c.unidade === "int" || c.unidade === "brl")
    return somaveis.length
      ? somaveis.map((c) => `${c.rotulo} no período: ${numero(c.unidade, dados.pontos.reduce((t, p) => t + (Number((p.atual as Record<string, number | null | undefined>)[c.metrica]) || 0), 0), moeda)}`)
      : [`${cols.map((c) => c.rotulo).join(" e ")} por dia, ${dados.pontos.length} dias.`]
  }
  if ("linhas" in dados) return dados.linhas.slice(0, 8).map((l) => `${l.nome}: ${cols.map((c) => `${c.rotulo} ${v(c, l.atual)}`).join(" · ")}`)
  return []
}
