import { ChevronLeft } from "lucide-react"
import { Link, useParams } from "react-router"

import { GraficoPorDia } from "@/components/domain/grafico-por-dia"
import { Panel } from "@/components/domain/panel"
import { StatusBadge } from "@/components/domain/status-badge"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { EmpresaSemFonte, FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { emOrdem } from "@/features/intelligence/achado-texto"
import { AchadoLinha } from "@/features/intelligence/components/achado-linha"
import { FaixaDeMetricas, TabelaDeMidia } from "@/features/performance/components/midia-real"
import { objetivoDaMeta, statusDaMeta } from "@/features/performance/midia-real-textos"
import { useAchadosReais, useEntidades, useMidia } from "@/lib/conta/dados"
import { formatar, metricas, metricasDaFaixa } from "@/lib/conta/metricas"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// 02.3 Detalhe da campanha na empresa real (fase 3 · Q83 A · PD-083): cabeçalho (status · objetivo · orçamento por
// dia), métricas da campanha, gráfico por dia, os achados dela e os conjuntos → anúncios.

export function CampanhaDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return <Skeleton className="h-64 w-full" />
  if (!temDado(conexao)) return <EmpresaSemFonte empresa={empresa} />
  return <Campanha empresa={empresa} conexao={conexao} />
}

function Campanha({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao }) {
  const { campaignId = "" } = useParams()
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  const info = useEntidades(empresa.id, "campanha", periodo.de, periodo.ate, comparar, { id: campaignId })
  const { dados } = useMidia(empresa.id, periodo.de, periodo.ate, comparar, campaignId)
  const conjuntos = useEntidades(empresa.id, "conjunto", periodo.de, periodo.ate, comparar, { pai: campaignId })
  const anuncios = useEntidades(empresa.id, "anuncio", periodo.de, periodo.ate, comparar)
  const { dados: achados } = useAchadosReais(empresa.id)
  const defs = metricas(empresa.vocabulario)
  const ids = metricasDaFaixa(empresa.vocabulario)
  const moeda = conexao.moeda ?? "BRL"
  const comparando = comparar !== "nenhum"
  const c = info.dados?.linhas[0]
  const daCampanha = emOrdem((achados?.achados ?? []).filter((a) => a.nivel === "campanha" && a.entidadeId === campaignId && a.estado !== "resolvido"))
  const idsDosConjuntos = new Set((conjuntos.dados?.linhas ?? []).map((s) => s.id))

  useAskScreenContext("Campanha", c ? [`${c.nome} · Meta Ads · ${periodo.rotulo}`, ...daCampanha.map((a) => `Achado: ${a.titulo}`)] : [])

  if (info.dados && !c)
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="font-display text-2xl font-semibold">Campanha não encontrada</h1>
        <p className="text-sm text-muted-foreground">Ela pode ser de outra conta ou ter saído da Meta Ads.</p>
        <Link to="/performance" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          Voltar ao Desempenho
        </Link>
      </div>
    )
  if (!c) return <Skeleton className="h-64 w-full" />

  const status = statusDaMeta(c.status)
  const objetivo = objetivoDaMeta(c.objetivo)
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link to="/performance" className="flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          <ChevronLeft aria-hidden className="size-4" />
          Desempenho
        </Link>
        <h1 className="font-display text-2xl font-semibold break-words">{c.nome}</h1>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <StatusBadge status={status.rotulo} />
          {objetivo && <span>Objetivo: {objetivo}</span>}
          {c.orcamentoDiario !== null && <span>Orçamento: {formatar("brl", c.orcamentoDiario, moeda)} por dia</span>}
          <span>Meta Ads · {frescorDaFonte(conexao)}</span>
        </p>
      </header>

      <FaixaDaFonte empresa={empresa} conexao={conexao} />
      <FaixaDeMetricas ids={ids} defs={defs} atual={c.atual} anterior={comparando ? c.anterior : null} moeda={moeda} comparacao={comparando ? rotuloComparacao : null} />

      <div className="grid gap-4 lg:grid-cols-12">
        {dados ? (
          <GraficoPorDia
            className="lg:col-span-8"
            dias={dados.dias}
            diasComparacao={dados.diasComparacao}
            metricas={(["spend", "leads", "cpl", empresa.vocabulario === "venda" ? "roas" : "ctr"] as const).map((id) => defs[id])}
            moeda={moeda}
            comparando={comparando}
            rotuloDoPeriodo={periodo.rotulo}
          />
        ) : (
          <Skeleton className="h-72 lg:col-span-8" />
        )}
        <Panel title="Achados da campanha" titleId="achados-da-campanha" className="lg:col-span-4" meta={daCampanha.length ? String(daCampanha.length) : undefined}>
          {daCampanha.length ? (
            <ul className="flex flex-col divide-y divide-border/70">
              {daCampanha.map((a) => (
                <AchadoLinha key={a.id} a={a} vocabulario={empresa.vocabulario} moeda={moeda} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nada fora do esperado nesta campanha.</p>
          )}
        </Panel>
      </div>

      {conjuntos.dados && conjuntos.dados.linhas.length > 0 && (
        <TabelaDeMidia
          campanhas={conjuntos.dados.linhas}
          conjuntos={[]}
          anuncios={(anuncios.dados?.linhas ?? []).filter((a) => idsDosConjuntos.has(a.pai ?? ""))}
          achados={[]}
          ids={ids.filter((id) => id !== "cpm" && id !== "cpc")}
          defs={defs}
          moeda={moeda}
          rotulo={`Conjuntos de anúncios de ${c.nome}`}
          primeiraColuna="Conjunto"
          topo="conjunto"
        />
      )}
    </div>
  )
}
