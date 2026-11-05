import { cascataDaMeta, formatar, passagem, rotuloDaCategoria, variacao } from "./calculos.js"
import type { Unidade, Widget } from "./esquema.js"

// O widget em uma ou duas frases (PD-104): o texto que o leitor de tela anuncia no lugar do gráfico, o que vai para a
// IA quando ela mostra um widget (para falar do mesmo número) e o que o "Copiar" da conversa leva.

const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })

export function resumoDoWidget(w: Widget): string {
  const m = w.moeda ?? "BRL"
  const f = (u: Unidade | undefined, v: number | null | undefined) => formatar(u ?? w.unidade, v, m)
  const cmp = w.comparacao?.rotulo
  switch (w.tipo) {
    case "numero": {
      const v = variacao(w.dados.valor, w.dados.anterior, w.dados.melhor)
      return `${w.titulo}: ${f(w.unidade, w.dados.valor)}${v && cmp ? ` (${v.texto} ${cmp})` : ""}${w.dados.meta ? `, meta ${f(w.unidade, w.dados.meta)}` : ""}.`
    }
    case "numeros":
      return `${w.titulo}: ${w.dados.itens.map((i) => `${i.rotulo} ${f(i.unidade, i.valor)}`).join("; ")}.`
    case "linha":
    case "area":
    case "area_empilhada":
    case "barras":
    case "barras_agrupadas":
    case "barras_empilhadas": {
      const n = w.dados.categorias.length
      const ultima = w.dados.categorias[n - 1]
      const series = w.dados.series.map((s) => `${s.rotulo} ${f(s.unidade, s.valores[n - 1] ?? null)}`)
      const marcos = w.dados.marcos?.map((m) => `${m.rotulo} em ${rotuloDaCategoria(m.categoria)}`) ?? []
      return `${w.titulo}, ${n} pontos. Em ${rotuloDaCategoria(ultima)}: ${lista.format(series)}.${marcos.length ? ` Marcos: ${lista.format(marcos)}.` : ""}`
    }
    case "combinado": {
      const n = w.dados.categorias.length
      return `${w.titulo}: ${lista.format([...w.dados.barras, ...w.dados.linhas].map((s) => s.rotulo))} em ${n} pontos.`
    }
    case "barras_horizontais":
      return `${w.titulo}: ${w.dados.itens.slice(0, 5).map((i) => `${i.rotulo} ${f(w.unidade, i.valor)}`).join("; ")}.`
    case "rosca":
    case "pizza": {
      const total = w.dados.fatias.reduce((a, x) => a + x.valor, 0)
      return `${w.titulo}: ${w.dados.fatias
        .slice(0, 5)
        .map((x) => `${x.rotulo} ${total > 0 ? Math.round((100 * x.valor) / total) : 0}%`)
        .join("; ")}.`
    }
    case "funil":
      return `${w.titulo}: ${w.dados.etapas
        .map((e, i) => {
          const p = i > 0 ? passagem(w.dados.etapas[i - 1].valor, e.valor) : null
          return `${e.rotulo} ${f(w.unidade ?? "int", e.valor)}${p !== null ? ` (${formatar("pct", p)})` : ""}`
        })
        .join(" → ")}.`
    case "cascata_meta": {
      const c = cascataDaMeta(w.dados)
      return `${w.titulo}: até hoje ${f(w.unidade, w.dados.atual)}, esperado hoje ${f(w.unidade, c.esperadoHoje)} (${c.mtd >= 0 ? "à frente em" : "faltam"} ${f(w.unidade, Math.abs(c.mtd))}), meta do mês ${f(w.unidade, w.dados.meta)}, projeção ${f(w.unidade, c.tendencia)} (${c.previsao >= 0 ? "+" : "−"}${f(w.unidade, Math.abs(c.previsao))} da meta).`
    }
    case "cascata":
      return `${w.titulo}: ${w.dados.passos.map((p) => `${p.rotulo} ${f(w.unidade, p.valor)}`).join(", ")}.`
    case "progresso_meta":
      return `${w.titulo}: ${w.dados.itens.map((i) => `${i.rotulo} ${f(i.unidade, i.atual)} de ${f(i.unidade, i.meta)}`).join("; ")}.`
    case "medidor":
      return `${w.titulo}: ${f(w.unidade, w.dados.valor)} de ${f(w.unidade, w.dados.maximo)}${w.dados.meta ? `, meta ${f(w.unidade, w.dados.meta)}` : ""}.`
    case "ritmo_meta": {
      const ultimo = [...w.dados.acumulado].reverse().find((v) => v !== null) ?? null
      return `${w.titulo}: acumulado ${f(w.unidade, ultimo)} para a meta de ${f(w.unidade, w.dados.meta)}.`
    }
    case "mapa_de_calor":
      return `${w.titulo}: ${w.dados.linhas.length} linhas por ${w.dados.colunas.length} colunas.`
    case "dispersao":
      return `${w.titulo}: ${w.dados.pontos.length} pontos, ${w.dados.eixoX.rotulo} por ${w.dados.eixoY.rotulo}.`
    case "ranking":
      return `${w.titulo}: ${w.dados.itens.slice(0, 5).map((i, n) => `${n + 1}º ${i.rotulo} ${f(w.unidade, i.valor)}`).join("; ")}.`
    case "tabela":
      return `${w.titulo}: tabela com ${w.dados.linhas.length} linhas (${lista.format(w.dados.colunas.map((c) => c.rotulo))}).`
    case "grade_criativos":
      return `${w.titulo}: ${w.dados.criativos
        .map((c) => `${c.nome}${c.metricas[0] ? ` (${c.metricas[0].rotulo} ${f(c.metricas[0].unidade, c.metricas[0].valor)})` : ""}`)
        .join("; ")}.`
    case "criativo":
      return `${w.titulo}: ${w.dados.nome}, ${w.dados.metricas.map((x) => `${x.rotulo} ${f(x.unidade, x.valor)}`).join(", ")}.`
    case "comparacao":
      return `${w.titulo}: ${w.dados.itens.map((i) => `${i.titulo} (${i.metricas.map((x) => `${x.rotulo} ${f(x.unidade, x.valor)}`).join(", ")})`).join(" vs ")}.`
    case "antes_depois":
      return `${w.titulo}: ${w.dados.itens.map((i) => `${i.rotulo} de ${f(i.unidade, i.antes)} para ${f(i.unidade, i.depois)}`).join("; ")}.`
    case "leitura_ia":
      return w.dados.texto
    case "insights":
      return `${w.titulo}: ${w.dados.itens.map((i) => i.titulo).join("; ")}.`
    case "lista":
      return `${w.titulo}: ${w.dados.itens.map((i) => `${i.rotulo} ${typeof i.valor === "string" ? i.valor : f(i.unidade, i.valor)}`).join("; ")}.`
    case "sparkline": {
      const ultimo = [...w.dados.valores].reverse().find((v) => v !== null) ?? null
      return `${w.titulo}: ${f(w.unidade, w.dados.valor ?? ultimo)}.`
    }
  }
}
