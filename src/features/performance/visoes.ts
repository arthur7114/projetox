import type { IdDaMetrica } from "@/lib/conta/metricas"
import type { Vocabulario } from "@/lib/conta/tipos"

// Visões do Desempenho (contrato 02 · PD-044): o mesmo dado da Meta Ads com as métricas de uma pergunta. `?visao=`
// abre uma delas (os Dashboards predefinidos e os cartões do Início chegam por aqui); `?metrica=` abre o gráfico nela.
//
//   Visão geral   investimento, resultado, custo por resultado, ROAS (quem vende), CTR, CPM
//   Mídia         o que acontece antes do clique: investimento, impressões, cliques, CTR, CPM, CPC
//   Aquisição     do clique ao resultado: investimento, cliques no link, resultados, taxa de conversão, custo

export type IdDaVisao = "geral" | "midia" | "aquisicao"

export const VISOES: { id: IdDaVisao; rotulo: string }[] = [
  { id: "geral", rotulo: "Visão geral" },
  { id: "midia", rotulo: "Mídia" },
  { id: "aquisicao", rotulo: "Aquisição" },
]

/** A visão do endereço; "visao-geral" é o nome antigo dos links. */
export function visaoDoEndereco(v: string | null): IdDaVisao {
  return v === "midia" || v === "aquisicao" ? v : "geral"
}

export type MetricasDaVisao = {
  /** Os cartões do topo, na ordem. */
  faixa: IdDaMetrica[]
  /** As colunas da tabela ao abrir a visão (a pessoa pode pôr e tirar). */
  tabela: IdDaMetrica[]
  /** A métrica em que o gráfico abre (ele alterna entre as da faixa). */
  grafico: IdDaMetrica
}

export function metricasDaVisao(visao: IdDaVisao, vocabulario: Vocabulario): MetricasDaVisao {
  const venda = vocabulario === "venda"
  switch (visao) {
    case "midia":
      return {
        faixa: ["spend", "impressions", "clicks", "ctr", "cpm", "cpc"],
        tabela: ["spend", "impressions", "clicks", "ctr", "cpm", "cpc"],
        grafico: "cpm",
      }
    case "aquisicao":
      return {
        faixa: venda ? ["spend", "linkClicks", "leads", "taxa", "cpl", "receita"] : ["spend", "linkClicks", "leads", "taxa", "cpl"],
        tabela: venda ? ["spend", "linkClicks", "leads", "taxa", "cpl", "receita"] : ["spend", "linkClicks", "leads", "taxa", "cpl"],
        grafico: "leads",
      }
    default:
      return {
        faixa: venda ? ["spend", "leads", "cpl", "roas", "ctr", "cpm"] : ["spend", "leads", "cpl", "ctr", "cpm", "cpc"],
        tabela: venda ? ["spend", "leads", "cpl", "roas", "ctr"] : ["spend", "leads", "cpl", "ctr"],
        grafico: "spend",
      }
  }
}

/** Todas as colunas que a tabela aceita, na ordem do funil. ROAS e receita só para quem vende (PD-048). */
export const colunasDisponiveis = (vocabulario: Vocabulario): IdDaMetrica[] =>
  vocabulario === "venda"
    ? ["spend", "impressions", "clicks", "linkClicks", "ctr", "cpm", "cpc", "leads", "taxa", "cpl", "receita", "roas"]
    : ["spend", "impressions", "clicks", "linkClicks", "ctr", "cpm", "cpc", "leads", "taxa", "cpl"]

/** A visão que mostra a métrica no gráfico (o cartão do Início leva a ela). */
export function visaoDaMetrica(id: IdDaMetrica): IdDaVisao {
  if (id === "impressions" || id === "clicks" || id === "ctr" || id === "cpm" || id === "cpc") return "midia"
  if (id === "linkClicks" || id === "taxa" || id === "receita") return "aquisicao"
  return "geral"
}

/** O endereço do Desempenho aberto numa métrica: a visão dela e o gráfico nela. */
export const desempenhoDaMetrica = (id: IdDaMetrica) => {
  const visao = visaoDaMetrica(id)
  return `/performance?${new URLSearchParams({ ...(visao !== "geral" ? { visao } : {}), metrica: id }).toString()}`
}
