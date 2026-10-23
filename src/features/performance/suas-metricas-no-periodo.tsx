import { Link } from "react-router"

import { unidadeDoWidget } from "@shared/widgets/esquema"
import { WidgetCartao } from "@/components/widgets/widget"
import { useMetricasDaEmpresa, useValoresDasMetricas } from "@/lib/conta/metricas-da-empresa"
import type { Comparar } from "@/lib/conta/periodo"

// As métricas suas no Desempenho (PD-213): o valor de cada uma no período do topo, com a variação contra a comparação,
// no mesmo cartão de números da biblioteca (PD-104). Só aparece quando a empresa tem métrica sua; quem cria é o
// Administrador em Dados da empresa › Métricas. O número vem do servidor, pela mesma conta dos dashboards e das metas.

export function SuasMetricasNoPeriodo({
  empresa,
  de,
  ate,
  comparar,
  rotuloComparacao,
  moeda,
}: {
  empresa: string
  de: string
  ate: string
  comparar: Comparar
  rotuloComparacao: string | null
  moeda: string
}) {
  const { dados: lista } = useMetricasDaEmpresa(empresa)
  const tem = !!lista?.metricas.length
  const { dados, erro } = useValoresDasMetricas(empresa, de, ate, comparar, tem)
  if (!tem || (!dados && !erro)) return null
  const itens = (dados?.metricas ?? []).map((m) => ({
    rotulo: m.nome,
    valor: m.atual,
    unidade: unidadeDoWidget(m.unidade),
    melhor: m.maiorMelhor ? ("maior" as const) : ("menor" as const),
    ...(rotuloComparacao ? { anterior: m.anterior } : {}),
  }))
  if (!itens.length) return null
  return (
    <WidgetCartao
      w={{
        tipo: "numeros",
        titulo: "Suas métricas",
        largura: 12,
        moeda,
        fonte: "Meta Ads",
        ...(rotuloComparacao ? { comparacao: { rotulo: rotuloComparacao } } : {}),
        dados: { itens },
      }}
      acoes={
        <Link to="/data?aba=metricas" className="text-xs font-medium text-link underline-offset-4 hover:underline">
          Gerenciar métricas
        </Link>
      }
    />
  )
}
