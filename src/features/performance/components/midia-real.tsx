import { getCoreRowModel, getExpandedRowModel, getSortedRowModel, useReactTable, type ColumnDef, type ExpandedState, type SortingState } from "@tanstack/react-table"
import { AlertTriangle, ChevronDown, ChevronRight } from "lucide-react"
import { useMemo, useState } from "react"
import { Link } from "react-router"

import { DataTable, SortHeader } from "@/components/domain/data-table"
import { MetricaCard } from "@/components/domain/metrica-card"
import { StatusBadge } from "@/components/domain/status-badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { statusDaMeta } from "@/features/performance/midia-real-textos"
import type { Achado, IdDaMeta, LinhaDeMidia, Somas } from "@/lib/conta/dados"
import { deltaDe, formatar, lerMeta, somar, valorDe, type DefinicaoDaMetrica, type IdDaMetrica } from "@/lib/conta/metricas"
import { cn } from "@/lib/utils"

// Peças do Desempenho e do detalhe da campanha na empresa real (fase 3 · contratos 02 e 02.3 · Q83 A).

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
}) {
  return (
    <div className="@container" role="group" aria-label="Métricas do período">
      <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @5xl:grid-cols-6">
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
              meta={alvo !== undefined && fracaoDoMes !== undefined ? lerMeta(def, alvo, v, fracaoDoMes, moeda) : null}
            />
          )
        })}
      </div>
    </div>
  )
}

type Linha = {
  id: string
  nome: string
  nivel: "campanha" | "conjunto" | "anuncio"
  status: string | null
  atual: Somas
  anterior: Somas | null
  achado?: { id: string; titulo: string }
  filhos?: Linha[]
}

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

/** Campanhas com os conjuntos e os anúncios por baixo, montados pelos `pai` da API. No detalhe da campanha, o topo
 *  são os conjuntos e só há anúncios por baixo. */
function arvore(campanhas: LinhaDeMidia[], conjuntos: LinhaDeMidia[], anuncios: LinhaDeMidia[], achados: Achado[], topo: "campanha" | "conjunto"): Linha[] {
  const marcas = achadosPorCampanha(achados)
  const ads = new Map<string, Linha[]>()
  for (const a of anuncios) {
    const l: Linha = { id: `a:${a.id}`, nome: a.nome, nivel: "anuncio", status: a.status, atual: a.atual, anterior: a.anterior }
    ads.set(a.pai ?? "", [...(ads.get(a.pai ?? "") ?? []), l])
  }
  const sets = new Map<string, Linha[]>()
  for (const s of conjuntos) {
    const l: Linha = { id: `s:${s.id}`, nome: s.nome, nivel: "conjunto", status: s.status, atual: s.atual, anterior: s.anterior, filhos: ads.get(s.id) }
    sets.set(s.pai ?? "", [...(sets.get(s.pai ?? "") ?? []), l])
  }
  if (topo === "conjunto") return campanhas.map((c) => ({ id: `s:${c.id}`, nome: c.nome, nivel: "conjunto", status: c.status, atual: c.atual, anterior: c.anterior, filhos: ads.get(c.id) }))
  return campanhas.map((c) => ({ id: c.id, nome: c.nome, nivel: "campanha", status: c.status, atual: c.atual, anterior: c.anterior, achado: marcas.get(c.id), filhos: sets.get(c.id) }))
}

const ROTULO_DOS_FILHOS = { campanha: "conjuntos de anúncios", conjunto: "anúncios", anuncio: "" } as const

/**
 * Tabela por campanha (ou, no detalhe, por conjunto), ordenável, com os níveis abaixo inline (PD-015: sem rota abaixo
 * da campanha). Custo ordena do menor para o maior; o resto, do maior para o menor.
 */
export function TabelaDeMidia({
  campanhas,
  conjuntos,
  anuncios,
  achados,
  ids,
  defs,
  moeda,
  rotulo,
  primeiraColuna,
  topo = "campanha",
}: {
  campanhas: LinhaDeMidia[]
  conjuntos: LinhaDeMidia[]
  anuncios: LinhaDeMidia[]
  achados: Achado[]
  ids: IdDaMetrica[]
  defs: Record<IdDaMetrica, DefinicaoDaMetrica>
  moeda: string
  rotulo: string
  primeiraColuna: string
  /** "conjunto" no detalhe da campanha: `campanhas` são os conjuntos dela, e `anuncios` vão por baixo. */
  topo?: "campanha" | "conjunto"
}) {
  const linhas = useMemo(() => arvore(campanhas, conjuntos, anuncios, achados, topo), [campanhas, conjuntos, anuncios, achados, topo])
  const [sorting, setSorting] = useState<SortingState>([{ id: "spend", desc: true }])
  const [expanded, setExpanded] = useState<ExpandedState>({})

  const columns = useMemo<ColumnDef<Linha>[]>(() => {
    const nome: ColumnDef<Linha> = {
      id: "name",
      header: () => <span>{primeiraColuna}</span>,
      cell: ({ row }) => {
        const r = row.original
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
              <Link to={`/performance/campaigns/${encodeURIComponent(r.id)}`} title={r.nome} className="-my-1 max-w-[40ch] truncate rounded-sm py-1 font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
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
      cell: ({ row }) => <StatusBadge status={statusDaMeta(row.original.status).rotulo} />,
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
      cell: ({ row }) => <span className="block text-right tabular-nums">{formatar(defs[id].unidade, valorDe(id, row.original.atual), moeda)}</span>,
    }))
    return [nome, status, ...nums]
  }, [ids, defs, moeda, primeiraColuna])

  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const table = useReactTable({
    data: linhas,
    columns,
    state: { sorting, expanded },
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    getRowId: (r) => r.id,
    getSubRows: (r) => r.filhos,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  })

  const total = somar(campanhas.map((c) => c.atual))
  return (
    <DataTable
      table={table}
      label={rotulo}
      numericColumnIds={ids}
      sortableColumnIds={ids}
      footer={[`Total · ${campanhas.length} ${campanhas.length === 1 ? primeiraColuna.toLowerCase() : `${primeiraColuna.toLowerCase()}s`}`, "", ...ids.map((id) => formatar(defs[id].unidade, valorDe(id, total), moeda))]}
    />
  )
}
