import { ChevronDown, ChevronRight } from "lucide-react"
import { useState } from "react"
import { Link, useSearchParams } from "react-router"

import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { GraficoPorDia } from "@/components/domain/grafico-por-dia"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { EmpresaSemFonte, FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { FaixaDeMetricas, TabelaDeMidia } from "@/features/performance/components/midia-real"
import { MelhoresCriativos } from "@/features/performance/criativos/melhores-criativos"
import { statusDaMeta } from "@/features/performance/midia-real-textos"
import { colunasDisponiveis, metricasDaVisao, VISOES, visaoDoEndereco, type IdDaVisao } from "@/features/performance/visoes"
import { useAchadosReais, useFilhosDaMidia, useMetasReais, useMidia, type IdDaMeta } from "@/lib/conta/dados"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { decorridoDoMes, formatar, metricas, somar, valorDe, type IdDaMetrica } from "@/lib/conta/metricas"
import { noPeriodo } from "@/lib/conta/periodo"

// 02 Desempenho (contrato 02 · PD-083 · PD-087): a Meta Ads de verdade, no período e na comparação do topo. Três
// visões (Visão geral · Mídia · Aquisição, por `?visao=`), métricas, gráfico por dia (segue o filtro de status), e a
// tabela campanhas → conjuntos → anúncios com as colunas que a pessoa escolher (o anúncio abre o detalhe do criativo ·
// PD-154) e os melhores criativos da conta no histórico (PD-154). Conjuntos e anúncios só são lidos quando a linha abre.
// Sem dimensão Plataforma: a empresa tem uma fonte só.

type FiltroDeStatus = "todas" | "ativas" | "outras"
// "Não ativas": pausadas, em análise, com problema e encerradas (tudo o que a Meta Ads não está veiculando).
const FILTROS: Record<FiltroDeStatus, string> = { todas: "Todas", ativas: "Ativas", outras: "Não ativas" }

export function DesempenhoDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Desempenho" oque="as fontes da empresa" tentar={recarregar} /> : <Carregando />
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

/** O caminho de volta: Desempenho é um dos Dashboards (PD-044). */
function Trilha() {
  return (
    <nav aria-label="Trilha" className="flex items-center gap-1 text-xs text-muted-foreground">
      <Link to="/dashboards" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        Dashboards
      </Link>
      <ChevronRight aria-hidden className="size-3" />
      <span aria-current="page" className="text-foreground">
        Desempenho
      </span>
    </nav>
  )
}

function Desempenho({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao }) {
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  const [params, setParams] = useSearchParams()
  const visao = visaoDoEndereco(params.get("visao"))
  const [filtro, setFiltro] = useState<FiltroDeStatus>("todas")
  const { dados, erro, recarregar } = useMidia(empresa.id, periodo.de, periodo.ate, comparar, undefined, filtro === "todas" ? undefined : filtro)
  const { filhos, pedir } = useFilhosDaMidia(empresa.id, periodo.de, periodo.ate, comparar)
  const { dados: metas } = useMetasReais(empresa.id)
  const { dados: achados } = useAchadosReais(empresa.id)
  const defs = metricas(empresa.vocabulario)
  const daVisao = metricasDaVisao(visao, empresa.vocabulario)
  // As colunas escolhidas valem para a visão aberta; trocar de visão volta às colunas dela.
  const [escolha, setEscolha] = useState<{ visao: IdDaVisao; ids: IdDaMetrica[] } | null>(null)
  const disponiveis = colunasDisponiveis(empresa.vocabulario)
  const colunas = escolha?.visao === visao ? escolha.ids : daVisao.tabela
  const metricaPedida = params.get("metrica") as IdDaMetrica | null
  const moeda = conexao.moeda ?? "BRL"
  const comparando = comparar !== "nenhum"

  const campanhas = (dados?.campanhas ?? []).filter((c) => filtro === "todas" || (filtro === "ativas") === statusDaMeta(c.status).ativa)
  // Os dias já vêm do filtro (a conta inteira, ou só as campanhas do status): a faixa e o gráfico leem a mesma série.
  const atual = somar(dados?.dias ?? [])
  const anterior = comparando ? somar(dados?.diasComparacao ?? []) : null
  // Toda meta é do mês corrente e da conta inteira (PD-054): a faixa só lê a meta no mês e sem filtro.
  const comMeta = periodo.id === "mes" && filtro === "todas"
  const alvos = comMeta ? (Object.fromEntries((metas?.metas ?? []).map((m) => [m.metrica, m.alvo])) as Partial<Record<IdDaMeta, number>>) : undefined

  const trocarVisao = (v: IdDaVisao) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (v === "geral") n.delete("visao")
        else n.set("visao", v)
        n.delete("metrica")
        return n
      },
      { replace: true }
    )
  const alternarColuna = (id: IdDaMetrica, ligada: boolean) => {
    const proximas = ligada ? disponiveis.filter((d) => d === id || colunas.includes(d)) : colunas.filter((c) => c !== id)
    if (proximas.length > 0) setEscolha({ visao, ids: proximas })
  }

  useAskScreenContext("Desempenho", [
    `Meta Ads · ${conexao.contaNome ?? ""} · ${periodo.rotulo}`,
    `Visão: ${VISOES.find((v) => v.id === visao)?.rotulo}`,
    ...(filtro !== "todas" ? [`Filtro: ${FILTROS[filtro].toLowerCase()}`] : []),
    ...daVisao.faixa.map((id) => `${defs[id].rotulo} ${formatar(defs[id].unidade, valorDe(id, atual), moeda)}`),
  ])

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Trilha />
          <h1 className="font-display text-2xl font-semibold">Desempenho</h1>
          <p className="text-sm text-muted-foreground">
            Meta Ads · {conexao.contaNome} · {frescorDaFonte(conexao)}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <ButtonGroup aria-label="Visão">
            {VISOES.map((v) => (
              <Button key={v.id} variant={v.id === visao ? "secondary" : "outline"} size="sm" aria-pressed={v.id === visao} onClick={() => trocarVisao(v.id)}>
                {v.rotulo}
              </Button>
            ))}
          </ButtonGroup>
          <div className="flex flex-wrap items-center gap-2">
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
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" size="sm" aria-label={`Colunas da tabela: ${colunas.length}`} />}>
                Colunas
                <ChevronDown data-icon="inline-end" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-52">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Colunas da tabela</DropdownMenuLabel>
                  {disponiveis.map((id) => (
                    <DropdownMenuCheckboxItem key={id} checked={colunas.includes(id)} disabled={colunas.length === 1 && colunas.includes(id)} onCheckedChange={(v) => alternarColuna(id, Boolean(v))}>
                      {defs[id].rotulo}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <FaixaDaFonte empresa={empresa} conexao={conexao} />

      {!dados && erro ? (
        <FalhaDeLeitura oque="os números da Meta Ads" erro={erro} tentar={recarregar} />
      ) : !dados ? (
        <>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </>
      ) : dados.campanhas.length === 0 ? (
        <p className="rounded-xl border bg-card px-4 py-6 text-sm text-muted-foreground">Nenhuma campanha com investimento {noPeriodo(periodo)}.</p>
      ) : (
        <>
          <FaixaDeMetricas ids={daVisao.faixa} defs={defs} atual={atual} anterior={anterior} moeda={moeda} comparacao={comparando ? rotuloComparacao : null} metas={alvos} fracaoDoMes={comMeta ? decorridoDoMes().fracao : undefined} />
          {campanhas.length === 0 ? (
            <p className="rounded-xl border bg-card px-4 py-6 text-sm text-muted-foreground">
              {filtro === "ativas" ? `Nenhuma campanha ativa ${noPeriodo(periodo)}.` : `Todas as campanhas com investimento ${noPeriodo(periodo)} estão ativas.`}
            </p>
          ) : (
            <>
              <GraficoPorDia
                key={`${visao}-${metricaPedida ?? ""}`}
                dias={dados.dias}
                diasComparacao={dados.diasComparacao}
                metricas={daVisao.faixa.map((id) => defs[id])}
                inicial={metricaPedida && daVisao.faixa.includes(metricaPedida) ? metricaPedida : daVisao.grafico}
                moeda={moeda}
                comparando={comparando}
                metas={alvos}
                rotuloDoPeriodo={filtro === "todas" ? periodo.rotulo : `${periodo.rotulo}, ${FILTROS[filtro].toLowerCase()}`}
              />
              <TabelaDeMidia
                linhas={campanhas}
                filhos={filhos}
                pedir={pedir}
                achados={achados?.achados ?? []}
                ids={colunas}
                defs={defs}
                moeda={moeda}
                rotulo={`Campanhas da Meta Ads em ${periodo.rotulo}`}
                primeiraColuna="Campanha"
              />
              <MelhoresCriativos empresa={empresa.id} ate={periodo.ate} moeda={moeda} />
            </>
          )}
        </>
      )}
    </div>
  )
}
