import { getCoreRowModel, getExpandedRowModel, getSortedRowModel, useReactTable, type ColumnDef, type ExpandedState, type SortingState } from "@tanstack/react-table"
import { AlertTriangle, ChevronDown, ChevronRight } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router"

import { DataTable, SortHeader } from "@/components/domain/data-table"
import { MetricaCard } from "@/components/domain/metrica-card"
import { StatusBadge } from "@/components/domain/status-badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { statusDaMeta } from "@/features/performance/midia-real-textos"
import { rotuloDoTipo } from "@/lib/conta/dashboards"
import type { Achado, FilhosDaMidia, IdDaMeta, LinhaDeMidia, Somas } from "@/lib/conta/dados"
import { deltaDe, formatar, lerMeta, semBaseDaComparacao, somar, VAZIO, valorDe, type DefinicaoDaMetrica, type IdDaMetrica } from "@/lib/conta/metricas"
import { cn } from "@/lib/utils"

// Peças do Desempenho e do detalhe da campanha na empresa real (fase 3 · contratos 02 e 02.3 · Q83 A).

/** Uma linha só no desktop, com 4, 5 ou 6 cartões. */
const COLUNAS_DA_FAIXA: Record<number, string> = { 4: "@5xl:grid-cols-4", 5: "@5xl:grid-cols-5", 6: "@5xl:grid-cols-6" }

/** Faixa de métricas: valor, Δ contra a comparação do topo e, no mês corrente, a meta lida pelo ritmo. */
export function FaixaDeMetricas({
  ids,
  defs,
  atual,
  anterior,
  moeda,
  comparacao,
  metas,
  fracaoDoMes,
  fechado,
}: {
  ids: IdDaMetrica[]
  defs: Record<IdDaMetrica, DefinicaoDaMetrica>
  atual: Somas
  anterior: Somas | null
  moeda: string
  comparacao: string | null
  /** Alvos do mês; só quando o período é o mês corrente (toda meta é do mês · PD-054). */
  metas?: Partial<Record<IdDaMeta, number>>
  fracaoDoMes?: number
  /** O mês até ontem e a fração dos dias fechados: o ritmo e a projeção da meta saem deles (L-008). */
  fechado?: { atual: Somas; fracao: number }
}) {
  return (
    <div className="@container" role="group" aria-label="Métricas do período">
      <div className={cn("grid grid-cols-2 gap-3 @2xl:grid-cols-3", COLUNAS_DA_FAIXA[ids.length] ?? "@5xl:grid-cols-6")}>
        {ids.map((id) => {
          const def = defs[id]
          const v = valorDe(id, atual)
          const alvo = metas?.[id as IdDaMeta]
          return (
            <MetricaCard
              key={id}
              rotulo={def.rotulo}
              valor={formatar(def.unidade, v, moeda)}
              comparacao={comparacao}
              delta={anterior ? deltaDe(def, v, valorDe(id, anterior)) : null}
              semBase={anterior ? semBaseDaComparacao(def, v, valorDe(id, anterior), comparacao) : null}
              meta={alvo !== undefined && fracaoDoMes !== undefined ? lerMeta(def, alvo, v, fracaoDoMes, moeda, fechado ? { atual: valorDe(id, fechado.atual), fracao: fechado.fracao } : undefined) : null}
            />
          )
        })}
      </div>
    </div>
  )
}

type Nivel = "campanha" | "conjunto" | "anuncio"

type Linha = {
  /** Único na árvore: "c:", "s:" ou "a:" antes do id da Meta; "x:" no aviso de carregamento. */
  id: string
  nome: string
  nivel: Nivel | "aviso"
  status: string | null
  atual: Somas
  anterior: Somas | null
  achado?: { id: string; titulo: string }
  /** A campanha da linha (no anúncio, leva ao detalhe do criativo na página da campanha · PD-154). */
  campanha?: string
  filhos?: Linha[]
  /** O resultado da campanha pelo tipo dela, quando difere do da conta (PD-213 · L-022). */
  proprio?: LinhaDeMidia["resultadoProprio"]
}

/** As métricas que leem o resultado da conta: na campanha de outro tipo, ficam "—" e a nota diz o dela. */
const DO_RESULTADO = new Set<IdDaMetrica>(["leads", "cpl", "taxa"])
const EVENTO: Record<"compra" | "lead" | "conversa", [string, string]> = { compra: ["compra", "compras"], lead: ["lead", "leads"], conversa: ["conversa", "conversas"] }

/** A nota da célula: "12 leads", "R$ 8,00 por lead" ou "otimiza tráfego". */
function notaDoProprio(id: IdDaMetrica, p: NonNullable<Linha["proprio"]>, atual: Somas, moeda: string): string | null {
  if (p.evento === "nenhum") return id === "leads" ? `otimiza ${(rotuloDoTipo(p.tipo) ?? p.tipo).toLowerCase()}` : null
  const [um, varios] = EVENTO[p.evento]
  const n = p.n ?? 0
  if (id === "leads") return `${formatar("int", n)} ${n === 1 ? um : varios}`
  if (id === "cpl") return n > 0 ? `${formatar("brl", atual.investimento / n, moeda)} por ${um}` : null
  return null
}

const PREFIXO: Record<Nivel, string> = { campanha: "c", conjunto: "s", anuncio: "a" }
const NIVEL_DO_FILHO: Record<Nivel, "conjunto" | "anuncio" | null> = { campanha: "conjunto", conjunto: "anuncio", anuncio: null }
const ROTULO_DOS_FILHOS = { campanha: "conjuntos de anúncios", conjunto: "anúncios", anuncio: "" } as const
const NENHUM = { conjunto: "Nenhum conjunto com investimento no período.", anuncio: "Nenhum anúncio com investimento no período." } as const

/** O achado de ação mais grave de cada campanha (o ⚠ da tabela leva a ele · contrato 02). */
function achadosPorCampanha(achados: Achado[]): Map<string, { id: string; titulo: string }> {
  const ordem = { high: 0, medium: 1, info: 2, opportunity: 3 }
  const out = new Map<string, { id: string; titulo: string; s: number }>()
  for (const a of achados) {
    if (a.nivel !== "campanha" || a.grupo !== "action" || a.estado === "resolvido" || a.estado === "adiado") continue
    const atual = out.get(a.entidadeId)
    if (!atual || ordem[a.severidade] < atual.s) out.set(a.entidadeId, { id: a.id, titulo: a.titulo, s: ordem[a.severidade] })
  }
  return new Map([...out].map(([k, v]) => [k, { id: v.id, titulo: v.titulo }]))
}

const aviso = (pai: string, nome: string): Linha => ({ id: `x:${pai}`, nome, nivel: "aviso", status: null, atual: VAZIO, anterior: null })

/**
 * A árvore da tabela: o topo vem pronto; os níveis de baixo entram quando chegam da API (só depois de a linha abrir).
 * Enquanto carregam, uma linha de aviso no lugar deles.
 */
function arvore(topo: LinhaDeMidia[], nivel: Nivel, filhos: FilhosDaMidia, marcas: Map<string, { id: string; titulo: string }>): Linha[] {
  const montar = (l: LinhaDeMidia, n: Nivel, campanhaDoPai?: string): Linha => {
    const id = `${PREFIXO[n]}:${l.id}`
    const campanha = n === "campanha" ? l.id : n === "conjunto" ? (l.pai ?? campanhaDoPai) : campanhaDoPai
    const nivelDoFilho = NIVEL_DO_FILHO[n]
    const f = nivelDoFilho ? filhos[`${nivelDoFilho}:${l.id}`] : undefined
    const sub =
      !nivelDoFilho || f === undefined
        ? undefined
        : f === "carregando"
          ? [aviso(id, `Carregando ${ROTULO_DOS_FILHOS[n]}…`)]
          : f === "erro"
            ? [aviso(id, `Não foi possível carregar os ${ROTULO_DOS_FILHOS[n]}. Feche e abra a linha de novo.`)]
            : f.length === 0
              ? [aviso(id, NENHUM[nivelDoFilho])]
              : f.map((x) => montar(x, nivelDoFilho, campanha))
    return {
      id,
      nome: l.nome,
      nivel: n,
      status: l.status,
      atual: l.atual,
      anterior: l.anterior,
      achado: n === "campanha" ? marcas.get(l.id) : undefined,
      campanha,
      filhos: sub,
      ...(n === "campanha" && l.resultadoProprio ? { proprio: l.resultadoProprio } : {}),
    }
  }
  return topo.map((l) => montar(l, nivel))
}

/**
 * Tabela por campanha (ou, no detalhe, por conjunto), ordenável, com os níveis abaixo inline (PD-015: sem rota abaixo
 * da campanha). Conjuntos e anúncios são lidos só quando a linha abre (`pedir`). Custo ordena do menor para o maior;
 * o resto, do maior para o menor.
 */
export function TabelaDeMidia({
  linhas,
  filhos,
  pedir,
  achados,
  ids,
  defs,
  moeda,
  rotulo,
  primeiraColuna,
  topo = "campanha",
  expanded: expandedControlado,
  onExpandedChange,
}: {
  linhas: LinhaDeMidia[]
  filhos: FilhosDaMidia
  pedir: (nivel: "conjunto" | "anuncio", pai: string) => void
  achados: Achado[]
  ids: IdDaMetrica[]
  defs: Record<IdDaMetrica, DefinicaoDaMetrica>
  moeda: string
  rotulo: string
  primeiraColuna: string
  /** "conjunto" no detalhe da campanha: as linhas são os conjuntos dela, e os anúncios vão por baixo. */
  topo?: "campanha" | "conjunto"
  /** As linhas abertas, quando a tela precisa saber (o conjunto aberto filtra os criativos · PD-154). */
  expanded?: ExpandedState
  onExpandedChange?: (e: ExpandedState) => void
}) {
  const marcas = useMemo(() => achadosPorCampanha(achados), [achados])
  const dados = useMemo(() => arvore(linhas, topo, filhos, marcas), [linhas, topo, filhos, marcas])
  const [sorting, setSorting] = useState<SortingState>([{ id: "spend", desc: true }])
  const [expandedLocal, setExpandedLocal] = useState<ExpandedState>({})
  const expanded = expandedControlado ?? expandedLocal
  const setExpanded = (up: ExpandedState | ((e: ExpandedState) => ExpandedState)) => {
    const novo = typeof up === "function" ? up(expanded) : up
    if (onExpandedChange) onExpandedChange(novo)
    else setExpandedLocal(novo)
  }

  // Linha aberta (também depois de trocar o período): pede os filhos dela; `pedir` não repete o que já leu.
  useEffect(() => {
    if (expanded === true) return
    for (const [id, aberta] of Object.entries(expanded)) {
      if (!aberta) continue
      const [prefixo, ...resto] = id.split(":")
      const pai = resto.join(":")
      if (prefixo === "c") pedir("conjunto", pai)
      else if (prefixo === "s") pedir("anuncio", pai)
    }
  }, [expanded, pedir])

  const columns = useMemo<ColumnDef<Linha>[]>(() => {
    const nome: ColumnDef<Linha> = {
      id: "name",
      header: () => <span>{primeiraColuna}</span>,
      cell: ({ row }) => {
        const r = row.original
        if (r.nivel === "aviso")
          return (
            <span role="status" className="block text-xs text-muted-foreground" style={{ paddingLeft: row.depth * 20 + 28 }}>
              {r.nome}
            </span>
          )
        return (
          <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: row.depth * 20 }}>
            {row.getCanExpand() ? (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={row.getToggleExpandedHandler()}
                aria-expanded={row.getIsExpanded()}
                aria-label={row.getIsExpanded() ? `Recolher ${r.nome}` : `Expandir ${r.nome} (${ROTULO_DOS_FILHOS[r.nivel]})`}
                className="-ml-1 text-muted-foreground"
              >
                {row.getIsExpanded() ? <ChevronDown /> : <ChevronRight />}
              </Button>
            ) : (
              <span className="size-6 shrink-0" aria-hidden />
            )}
            {r.nivel === "campanha" ? (
              <Link to={`/performance/campaigns/${encodeURIComponent(r.id.slice(2))}`} title={r.nome} className="-my-1 max-w-[40ch] truncate rounded-sm py-1 font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                {r.nome}
              </Link>
            ) : r.nivel === "anuncio" && r.campanha ? (
              <Link
                to={`/performance/campaigns/${encodeURIComponent(r.campanha)}?criativo=${encodeURIComponent(r.id.slice(2))}`}
                title={`Abrir o criativo ${r.nome}`}
                className="-my-1 max-w-[40ch] truncate rounded-sm py-1 text-foreground/80 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {r.nome}
              </Link>
            ) : (
              <span title={r.nome} className={cn("max-w-[40ch] truncate", r.nivel === "anuncio" ? "text-foreground/80" : "font-medium")}>
                {r.nome}
              </span>
            )}
            {r.achado && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Link
                      to={`/intelligence/${r.achado.id}`}
                      aria-label={`Investigar: ${r.achado.titulo}`}
                      className="ml-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  }
                >
                  <AlertTriangle aria-hidden className="size-3.5 text-destructive" />
                </TooltipTrigger>
                <TooltipContent>Investigar: {r.achado.titulo}</TooltipContent>
              </Tooltip>
            )}
            {row.getIsExpanded() && <span className="ml-2 shrink-0 text-xs text-muted-foreground">{ROTULO_DOS_FILHOS[r.nivel]}</span>}
          </div>
        )
      },
    }
    const status: ColumnDef<Linha> = {
      id: "status",
      header: () => <span>Status</span>,
      cell: ({ row }) => (row.original.nivel === "aviso" ? null : <StatusBadge status={statusDaMeta(row.original.status).rotulo} />),
    }
    const nums: ColumnDef<Linha>[] = ids.map((id) => ({
      id,
      accessorFn: (r) => valorDe(id, r.atual) ?? Number.NEGATIVE_INFINITY,
      sortDescFirst: defs[id].maiorMelhor || id === "spend",
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortHeader label={defs[id].rotulo} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "desc" ? false : column.getIsSorted() === "asc" ? true : !(defs[id].maiorMelhor || id === "spend"))} />
        </div>
      ),
      cell: ({ row }) => {
        const r = row.original
        if (r.nivel === "aviso") return null
        // A campanha de um tipo com outro resultado (PD-213 · L-022): "—" no que lê o resultado da conta, e o dela na nota.
        if (r.proprio && DO_RESULTADO.has(id)) {
          const nota = notaDoProprio(id, r.proprio, r.atual, moeda)
          return (
            <span className="flex flex-col items-end tabular-nums">
              <span className="text-muted-foreground">—</span>
              {nota && <span className="text-xs text-muted-foreground">{nota}</span>}
            </span>
          )
        }
        return <span className="block text-right tabular-nums">{formatar(defs[id].unidade, valorDe(id, r.atual), moeda)}</span>
      },
    }))
    return [nome, status, ...nums]
  }, [ids, defs, moeda, primeiraColuna])

  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const table = useReactTable({
    data: dados,
    columns,
    state: { sorting, expanded },
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    getRowId: (r) => r.id,
    getSubRows: (r) => r.filhos,
    getRowCanExpand: (row) => row.original.nivel === "campanha" || row.original.nivel === "conjunto",
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  })

  const total = somar(linhas.map((c) => c.atual))
  const plural = primeiraColuna === "Conjunto" ? "conjuntos" : `${primeiraColuna.toLowerCase()}s`
  return (
    <DataTable
      table={table}
      label={rotulo}
      numericColumnIds={ids}
      sortableColumnIds={ids}
      footer={[`Total · ${linhas.length} ${linhas.length === 1 ? primeiraColuna.toLowerCase() : plural}`, "", ...ids.map((id) => formatar(defs[id].unidade, valorDe(id, total), moeda))]}
    />
  )
}
