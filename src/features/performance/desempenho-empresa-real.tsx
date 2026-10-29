import { ChevronDown } from "lucide-react"
import { useState } from "react"
import { useSearchParams } from "react-router"

import { EstadoVazio } from "@/components/domain/estado-vazio"
import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { GraficoPorDia } from "@/components/domain/grafico-por-dia"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { EmpresaSemFonte, FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button } from "@/components/ui/button"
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
import { ControleSegmentado } from "@/features/performance/components/controle-segmentado"
import { FaixaDeMetricas, TabelaDeMidia } from "@/features/performance/components/midia-real"
import { MelhoresCriativos } from "@/features/performance/criativos/melhores-criativos"
import { pedemAcao, resumoDoPeriodo, statusDaMeta } from "@/features/performance/midia-real-textos"
import { SuasMetricasNoPeriodo } from "@/features/performance/suas-metricas-no-periodo"
import { colunasDisponiveis, metricasDaVisao, VISOES, visaoDoEndereco, type IdDaVisao } from "@/features/performance/visoes"
import { useAchadosReais, useFilhosDaMidia, useMetasReais, useMidia, type IdDaMeta } from "@/lib/conta/dados"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { decorridoDoMes, deltaDe, fechadosDoMes, formatar, metricas, somar, valorDe, type IdDaMetrica } from "@/lib/conta/metricas"
import { noPeriodo } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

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
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6" aria-busy>
      <CabecalhoDaPagina caminho={CAMINHO} titulo="Desempenho" />
      <EsqueletoDosNumeros />
    </div>
  )
}

/** Desempenho é um dos Dashboards (PD-044): o caminho de volta. */
const CAMINHO = [{ rotulo: "Dashboards", para: "/dashboards" }]

/** O esqueleto com a geometria da tela: a faixa de seis cartões, o gráfico e a tabela. */
function EsqueletoDosNumeros() {
  return (
    <>
      <div className="@container">
        <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @5xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[6.5rem] rounded-xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-80 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
    </>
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

  const custo = defs.cpl
  const marcadas = new Set((achados?.achados ?? []).filter((a) => a.nivel === "campanha" && a.grupo === "action" && a.estado !== "resolvido" && a.estado !== "adiado").map((a) => a.entidadeId))
  const resumo = dados && campanhas.length
    ? [
        resumoDoPeriodo({
          investimento: formatar("brl", atual.investimento, moeda),
          resultado: atual.resultado,
          rotuloDoResultado: defs.leads.rotulo,
          custo: formatar(custo.unidade, valorDe("cpl", atual), moeda),
          rotuloDoCusto: custo.rotulo,
          deltaDoCusto: anterior ? (deltaDe(custo, valorDe("cpl", atual), valorDe("cpl", anterior))?.texto ?? null) : null,
          comparacao: comparando ? rotuloComparacao : null,
        }),
        pedemAcao(campanhas.filter((c) => marcadas.has(c.id)).length),
      ]
        .filter(Boolean)
        .join(" ")
    : null

  useAskScreenContext("Desempenho", [
    `Meta Ads · ${conexao.contaNome ?? ""} · ${periodo.rotulo}`,
    `Visão: ${VISOES.find((v) => v.id === visao)?.rotulo}`,
    ...(filtro !== "todas" ? [`Filtro: ${FILTROS[filtro].toLowerCase()}`] : []),
    ...daVisao.faixa.map((id) => `${defs[id].rotulo} ${formatar(defs[id].unidade, valorDe(id, atual), moeda)}`),
  ])

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <CabecalhoDaPagina
        caminho={CAMINHO}
        titulo="Desempenho"
        resumo={
          <>
            {resumo && (
              <>
                {resumo}
                <br />
              </>
            )}
            <span className={cn(TIPO.meta, "text-muted-foreground")}>
              Meta Ads · {conexao.contaNome} · {frescorDaFonte(conexao)}
            </span>
          </>
        }
        abas={
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b">
          <ControleSegmentado forma="sublinhado" opcoes={VISOES} valor={visao} aoMudar={trocarVisao} rotulo="Visão" className="-mb-px" />
          <div className="flex flex-wrap items-center gap-2 pb-2">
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
        }
      />

      <FaixaDaFonte empresa={empresa} conexao={conexao} />

      {!dados && erro ? (
        <FalhaDeLeitura oque="os números da Meta Ads" erro={erro} tentar={recarregar} />
      ) : !dados ? (
        <EsqueletoDosNumeros />
      ) : dados.campanhas.length === 0 ? (
        <EstadoVazio forma="tabela" className="bg-card shadow-e1" titulo="Nenhuma campanha com investimento">
          A Meta Ads não registrou gasto {noPeriodo(periodo)}. Troque o período no topo para ver as campanhas de antes.
        </EstadoVazio>
      ) : (
        <>
          <FaixaDeMetricas ids={daVisao.faixa} defs={defs} atual={atual} anterior={anterior} moeda={moeda} comparacao={comparando ? rotuloComparacao : null} metas={alvos} fracaoDoMes={comMeta ? decorridoDoMes().fracao : undefined} fechado={comMeta ? { atual: somar((dados?.dias ?? []).filter((d) => d.dia < fechadosDoMes().hoje)), fracao: fechadosDoMes().fracao } : undefined} />
          {/* As métricas suas (PD-213): a conta toda no período, com o filtro de cada uma; não seguem o filtro de status. */}
          <SuasMetricasNoPeriodo empresa={empresa.id} de={periodo.de} ate={periodo.ate} comparar={comparar} rotuloComparacao={comparando ? rotuloComparacao : null} moeda={moeda} />
          {campanhas.length === 0 ? (
            <EstadoVazio
              forma="tabela"
              className="bg-card shadow-e1"
              titulo={filtro === "ativas" ? "Nenhuma campanha ativa" : "Todas estão ativas"}
              acao={
                <Button variant="outline" size="sm" onClick={() => setFiltro("todas")}>
                  Ver todas
                </Button>
              }
            >
              {filtro === "ativas" ? `Nenhuma campanha ativa ${noPeriodo(periodo)}.` : `Todas as campanhas com investimento ${noPeriodo(periodo)} estão ativas.`}
            </EstadoVazio>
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
