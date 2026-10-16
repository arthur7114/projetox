import { ChevronDown } from "lucide-react"
import { useState } from "react"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { EmpresaSemFonte, FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { GraficoPorDia } from "@/components/domain/grafico-por-dia"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { FaixaDeMetricas, TabelaDeMidia } from "@/features/performance/components/midia-real"
import { statusDaMeta } from "@/features/performance/midia-real-textos"
import { useAchadosReais, useEntidades, useMetasReais, useMidia, type IdDaMeta } from "@/lib/conta/dados"
import { decorridoDoMes, formatar, metricas, metricasDaFaixa, somar, valorDe } from "@/lib/conta/metricas"
import { noPeriodo } from "@/lib/conta/periodo"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// 02 Desempenho na empresa real (fase 3 · Q83 A · PD-083): a Meta Ads de verdade, no período e na comparação do topo.
// Métricas, gráfico por dia, campanhas → conjuntos → anúncios e filtro por status. Sem preset nem dimensão Plataforma:
// a empresa tem uma fonte só.

type FiltroDeStatus = "todas" | "ativas" | "outras"
const FILTROS: Record<FiltroDeStatus, string> = { todas: "Todas", ativas: "Ativas", outras: "Pausadas e encerradas" }

export function DesempenhoDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return <Carregando />
  if (!temDado(conexao)) return <EmpresaSemFonte empresa={empresa} />
  return <Desempenho empresa={empresa} conexao={conexao} />
}

function Carregando() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <h1 className="font-display text-2xl font-semibold">Desempenho</h1>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

function Desempenho({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao }) {
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  const { dados } = useMidia(empresa.id, periodo.de, periodo.ate, comparar)
  const conjuntos = useEntidades(empresa.id, "conjunto", periodo.de, periodo.ate, comparar)
  const anuncios = useEntidades(empresa.id, "anuncio", periodo.de, periodo.ate, comparar)
  const { dados: metas } = useMetasReais(empresa.id)
  const { dados: achados } = useAchadosReais(empresa.id)
  const [filtro, setFiltro] = useState<FiltroDeStatus>("todas")
  const defs = metricas(empresa.vocabulario)
  const ids = metricasDaFaixa(empresa.vocabulario)
  const moeda = conexao.moeda ?? "BRL"
  const comparando = comparar !== "nenhum"

  const campanhas = (dados?.campanhas ?? []).filter((c) => filtro === "todas" || (filtro === "ativas") === statusDaMeta(c.status).ativa)
  const visiveis = new Set(campanhas.map((c) => c.id))
  // Sem filtro, a conta inteira pelos dias (inclui o que só rodou no período de comparação); com filtro, as campanhas.
  const atual = filtro === "todas" ? somar(dados?.dias ?? []) : somar(campanhas.map((c) => c.atual))
  const anterior = !comparando ? null : filtro === "todas" ? somar(dados?.diasComparacao ?? []) : somar(campanhas.map((c) => c.anterior ?? c.atual))
  // Toda meta é do mês corrente (PD-054): a faixa só lê a meta quando o período é o mês.
  const doMes = periodo.id === "mes"
  const alvos = doMes ? Object.fromEntries((metas?.metas ?? []).map((m) => [m.metrica, m.alvo])) as Partial<Record<IdDaMeta, number>> : undefined

  useAskScreenContext("Desempenho", [
    `Meta Ads · ${conexao.contaNome ?? ""} · ${periodo.rotulo}`,
    ...ids.map((id) => `${defs[id].rotulo} ${formatar(defs[id].unidade, valorDe(id, atual), moeda)}`),
  ])

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Desempenho</h1>
          <p className="text-sm text-muted-foreground">
            Meta Ads · {conexao.contaNome} · {frescorDaFonte(conexao)}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" aria-label={`Status: ${FILTROS[filtro]}`} />}>
            Status: {FILTROS[filtro]}
            <ChevronDown data-icon="inline-end" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={filtro} onValueChange={(v) => setFiltro(v as FiltroDeStatus)}>
              {(Object.keys(FILTROS) as FiltroDeStatus[]).map((f) => (
                <DropdownMenuRadioItem key={f} value={f} closeOnClick>
                  {FILTROS[f]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <FaixaDaFonte empresa={empresa} conexao={conexao} />

      {!dados ? (
        <>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </>
      ) : dados.campanhas.length === 0 ? (
        <p className="rounded-xl border bg-card px-4 py-6 text-sm text-muted-foreground">Nenhuma campanha com investimento {noPeriodo(periodo)}.</p>
      ) : (
        <>
          <FaixaDeMetricas ids={ids} defs={defs} atual={atual} anterior={anterior} moeda={moeda} comparacao={comparando ? rotuloComparacao : null} metas={alvos} fracaoDoMes={doMes ? decorridoDoMes().fracao : undefined} />
          {/* O gráfico segue o filtro só quando ele é "Todas": a série por dia vem da conta inteira. */}
          {filtro === "todas" && (
            <GraficoPorDia
              dias={dados.dias}
              diasComparacao={dados.diasComparacao}
              metricas={(["spend", "leads", "cpl", ...(empresa.vocabulario === "venda" ? (["roas"] as const) : (["ctr"] as const))] as const).map((id) => defs[id])}
              moeda={moeda}
              comparando={comparando}
              metas={alvos}
              rotuloDoPeriodo={periodo.rotulo}
            />
          )}
          {campanhas.length === 0 ? (
            <p className="rounded-xl border bg-card px-4 py-6 text-sm text-muted-foreground">Nenhuma campanha {filtro === "ativas" ? "ativa" : "pausada ou encerrada"} no período.</p>
          ) : (
            <TabelaDeMidia
              campanhas={campanhas}
              conjuntos={(conjuntos.dados?.linhas ?? []).filter((s) => visiveis.has(s.pai ?? ""))}
              anuncios={anuncios.dados?.linhas ?? []}
              achados={achados?.achados ?? []}
              ids={ids.filter((id) => id !== "cpm" && id !== "cpc")}
              defs={defs}
              moeda={moeda}
              rotulo={`Campanhas da Meta Ads em ${periodo.rotulo}`}
              primeiraColuna="Campanha"
            />
          )}
        </>
      )}
    </div>
  )
}
