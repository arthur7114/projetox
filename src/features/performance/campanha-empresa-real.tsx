import { ChevronDown, ChevronRight } from "lucide-react"
import type { ExpandedState } from "@tanstack/react-table"
import { useMemo, useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router"

import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { GraficoPorDia } from "@/components/domain/grafico-por-dia"
import { Panel } from "@/components/domain/panel"
import { StatusBadge } from "@/components/domain/status-badge"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { EmpresaSemFonte, FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button, buttonVariants } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { emOrdem } from "@/features/intelligence/achado-texto"
import { AchadoLinha } from "@/features/intelligence/components/achado-linha"
import { FaixaDeMetricas, TabelaDeMidia } from "@/features/performance/components/midia-real"
import { AGENTES_DA_MIDIA, objetivoDaMeta, resumoDoPeriodo, statusDaMeta } from "@/features/performance/midia-real-textos"
import { useAchadosReais, useEntidades, useFilhosDaMidia, useMidia } from "@/lib/conta/dados"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { deltaDe, formatar, metricas, metricasDaFaixa, valorDe } from "@/lib/conta/metricas"
import { noPeriodo } from "@/lib/conta/periodo"
import { reportLink } from "@/lib/report-link"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"
import { CriativosDaCampanha } from "@/features/performance/criativos/criativos-da-campanha"
import { DetalheDoCriativo } from "@/features/performance/criativos/detalhe-do-criativo"

// 02.3 Detalhe da campanha (contrato 02.3 · PD-083 · PD-087): cabeçalho (status · objetivo · orçamento por dia) com as
// ações (Perguntar à IA sobre ela · Pedir ao agente · Criar relatório), métricas, gráfico por dia, os achados dela, os
// conjuntos → anúncios (os anúncios só quando o conjunto abre) e os criativos (PD-152 a PD-155): prévia, selo, cartões
// ou lista, o conjunto aberto filtrando, e o detalhe do criativo por `?criativo=<id>`. Cada leitura tem carregando,
// vazio e falha (com "Tentar de novo"); id que a API recusa ou não acha é "Campanha não encontrada".

export function CampanhaDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Campanha" oque="as fontes da empresa" tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
  if (!temDado(conexao)) return <EmpresaSemFonte empresa={empresa} />
  return <Campanha empresa={empresa} conexao={conexao} />
}

function Campanha({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao }) {
  const { campaignId = "" } = useParams()
  const navigate = useNavigate()
  const [busca, setBusca] = useSearchParams()
  const criativoAberto = busca.get("criativo")
  const fecharCriativo = () =>
    setBusca(
      (b) => {
        const n = new URLSearchParams(b)
        n.delete("criativo")
        return n
      },
      { replace: true },
    )
  // Conjuntos abertos na tabela e o filtro dos criativos (PD-154 · PD-173): abrir um conjunto na tabela o põe no filtro,
  // fechar o tira; os chips do bloco de criativos mudam só o filtro (a tabela fica como está).
  const [abertos, setAbertos] = useState<ExpandedState>({})
  const [filtro, setFiltro] = useState<string[]>([])
  const abrirConjuntos = (novo: ExpandedState) => {
    const antes = conjuntosAbertos(abertos)
    const depois = conjuntosAbertos(novo)
    setFiltro((f) => [...f.filter((id) => !antes.has(id) || depois.has(id)), ...[...depois].filter((id) => !antes.has(id) && !f.includes(id))])
    setAbertos(novo)
  }
  const { setOpen } = useAskContext()
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  const info = useEntidades(empresa.id, "campanha", periodo.de, periodo.ate, comparar, { id: campaignId })
  const serie = useMidia(empresa.id, periodo.de, periodo.ate, comparar, campaignId)
  const conjuntos = useEntidades(empresa.id, "conjunto", periodo.de, periodo.ate, comparar, { pai: campaignId })
  const { filhos, pedir } = useFilhosDaMidia(empresa.id, periodo.de, periodo.ate, comparar)
  const lidos = useAchadosReais(empresa.id)
  const achados = lidos.dados
  const defs = metricas(empresa.vocabulario)
  const ids = metricasDaFaixa(empresa.vocabulario)
  const moeda = conexao.moeda ?? "BRL"
  const comparando = comparar !== "nenhum"
  const c = info.dados?.linhas[0]
  const nomesDosConjuntos = useMemo(() => (conjuntos.dados?.linhas ?? []).map((l) => ({ id: l.id, nome: l.nome })), [conjuntos.dados])
  const daCampanha = emOrdem((achados?.achados ?? []).filter((a) => a.nivel === "campanha" && a.entidadeId === campaignId && a.estado !== "resolvido"))

  useAskScreenContext(
    "Campanha",
    c ? [`${c.nome} · Meta Ads · ${periodo.rotulo}`, ...ids.map((id) => `${defs[id].rotulo} ${formatar(defs[id].unidade, valorDe(id, c.atual), moeda)}`), ...daCampanha.map((a) => `Achado: ${a.titulo}`)] : [],
    c ? { kind: "campaign", id: campaignId } : undefined
  )

  // A API recusa id fora do formato (dados_invalidos) e não acha o que não é da conta: as duas são "não encontrada".
  const naoEncontrada = (info.dados && !c) || info.erro === "dados_invalidos" || info.erro === "nao_encontrado"
  if (naoEncontrada)
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="font-display text-2xl font-semibold">Campanha não encontrada</h1>
        <p className="text-sm text-muted-foreground">Ela pode ser de outra conta ou ter saído da Meta Ads.</p>
        <Link to="/performance" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          Voltar ao Desempenho
        </Link>
      </div>
    )
  if (!c) return info.erro ? <TelaQueNaoCarregou titulo="Campanha" oque="a campanha" erro={info.erro} tentar={info.recarregar} /> : <Skeleton className="h-64 w-full" />

  const status = statusDaMeta(c.status)
  const objetivo = objetivoDaMeta(c.objetivo)
  const relatorio = reportLink({
    name: `${c.nome} · ${periodo.rotulo}`,
    scope: "Mídia · mensal",
    sections: ["Resumo executivo", "Indicadores vs meta", "Campanhas", "Precisa de ação", "Próximas ações"],
    entity: { kind: "campaign", id: campaignId },
  })
  const custo = defs.cpl
  const resumo = [
    resumoDoPeriodo({
      investimento: formatar("brl", c.atual.investimento, moeda),
      resultado: c.atual.resultado,
      rotuloDoResultado: defs.leads.rotulo,
      custo: formatar(custo.unidade, valorDe("cpl", c.atual), moeda),
      rotuloDoCusto: custo.rotulo,
      deltaDoCusto: comparando && c.anterior ? (deltaDe(custo, valorDe("cpl", c.atual), valorDe("cpl", c.anterior))?.texto ?? null) : null,
      comparacao: comparando ? rotuloComparacao : null,
    }),
    daCampanha.length === 1 ? "1 achado aberto." : daCampanha.length > 1 ? `${daCampanha.length} achados abertos.` : "",
  ]
    .filter(Boolean)
    .join(" ")
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <nav aria-label="Trilha" className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          <Link to="/performance" className="shrink-0 rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Desempenho
          </Link>
          <ChevronRight aria-hidden className="size-3 shrink-0" />
          <span aria-current="page" className="truncate text-foreground">
            {c.nome}
          </span>
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className={cn(TIPO.titulo, "break-words")}>{c.nome}</h1>
            <p className={cn(TIPO.corpo, "max-w-[80ch] text-ink-2")}>{resumo}</p>
            <p className={cn(TIPO.meta, "flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground")}>
              <StatusBadge status={status.rotulo} />
              {objetivo && <span>Objetivo: {objetivo}</span>}
              {c.orcamentoDiario !== null && <span>Orçamento: {formatar("brl", c.orcamentoDiario, moeda)} por dia</span>}
              <span>Meta Ads · {frescorDaFonte(conexao)}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Ações da campanha">
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
              Perguntar à IA
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
                Pedir ao agente
                <ChevronDown data-icon="inline-end" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {AGENTES_DA_MIDIA.map((a) => (
                  <DropdownMenuItem key={a.id} onClick={() => navigate(`/agents/${a.id}?campanha=${encodeURIComponent(campaignId)}`)}>
                    {a.nome}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Link to={relatorio} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              Criar relatório
            </Link>
          </div>
        </div>
      </header>

      <FaixaDaFonte empresa={empresa} conexao={conexao} />
      <FaixaDeMetricas ids={ids} defs={defs} atual={c.atual} anterior={comparando ? c.anterior : null} moeda={moeda} comparacao={comparando ? rotuloComparacao : null} />

      <div className="grid gap-4 lg:grid-cols-12">
        {serie.dados ? (
          <GraficoPorDia
            className="lg:col-span-8"
            dias={serie.dados.dias}
            diasComparacao={serie.dados.diasComparacao}
            metricas={ids.map((id) => defs[id])}
            moeda={moeda}
            comparando={comparando}
            rotuloDoPeriodo={periodo.rotulo}
          />
        ) : serie.erro ? (
          <FalhaDeLeitura className="self-start lg:col-span-8" oque="a série por dia" erro={serie.erro} tentar={serie.recarregar} />
        ) : (
          <Skeleton className="h-72 lg:col-span-8" />
        )}
        <Panel title="Achados da campanha" titleId="achados-da-campanha" className="lg:col-span-4" meta={daCampanha.length ? String(daCampanha.length) : undefined}>
          {!achados ? (
            lidos.erro ? <FalhaDeLeitura oque="os achados" erro={lidos.erro} tentar={lidos.recarregar} /> : <Skeleton className="h-16 w-full" />
          ) : daCampanha.length ? (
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

      {!conjuntos.dados ? (
        conjuntos.erro ? (
          <FalhaDeLeitura oque="os conjuntos de anúncios" erro={conjuntos.erro} tentar={conjuntos.recarregar} />
        ) : (
          <Skeleton className="h-40 w-full" />
        )
      ) : conjuntos.dados.linhas.length === 0 ? (
        <Panel title="Conjuntos de anúncios" titleId="conjuntos">
          <p className="text-sm text-muted-foreground">Nenhum conjunto com investimento {noPeriodo(periodo)}.</p>
        </Panel>
      ) : (
        <TabelaDeMidia
          linhas={conjuntos.dados.linhas}
          filhos={filhos}
          pedir={pedir}
          achados={[]}
          ids={ids.filter((id) => id !== "cpm" && id !== "cpc")}
          defs={defs}
          moeda={moeda}
          rotulo={`Conjuntos de anúncios de ${c.nome}`}
          primeiraColuna="Conjunto"
          topo="conjunto"
          expanded={abertos}
          onExpandedChange={abrirConjuntos}
        />
      )}

      <CriativosDaCampanha
        empresa={empresa.id}
        campanha={campaignId}
        nomeDaCampanha={c.nome}
        conjuntos={nomesDosConjuntos}
        filtro={filtro}
        mudarFiltro={setFiltro}
        moeda={moeda}
        periodo={periodo}
      />
      <DetalheDoCriativo
        empresa={empresa.id}
        anuncio={criativoAberto}
        campanha={campaignId}
        nomeDaCampanha={c.nome}
        periodo={periodo}
        moeda={moeda}
        fechar={fecharCriativo}
      />
    </div>
  )
}

/** Os conjuntos abertos na tabela (as linhas "s:<id>"). */
function conjuntosAbertos(e: ExpandedState): Set<string> {
  if (e === true) return new Set()
  return new Set(
    Object.entries(e)
      .filter(([id, aberto]) => aberto && id.startsWith("s:"))
      .map(([id]) => id.slice(2)),
  )
}
