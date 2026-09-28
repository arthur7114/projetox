import { getCoreRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState } from "@tanstack/react-table"
import { useMemo, useState, type ReactNode } from "react"
import { Link } from "react-router"

import { DataTable, SortHeader } from "@/components/domain/data-table"
import { Panel } from "@/components/domain/panel"
import { StatusBadge } from "@/components/domain/status-badge"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { useComparison } from "@/components/shell/use-comparison"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CommerceNoStore } from "@/features/commerce/commerce-screen"
import { CommerceHeader } from "@/features/commerce/components/commerce-header"
import { fmt, parseDelta } from "@/lib/format"
import { abandono, findProduct, products, stockGaps, type Product } from "@/mocks/commerce"
import { activeCompany } from "@/mocks/companies"
import { items } from "@/mocks/intelligence"

type Lista = "vendidos" | "abandonados"
type Linha = Product & { carrinhos: number; abandonados: number; taxa: number }

const tone = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const

// 03 E-commerce › Produtos (screen-contracts.md › 03 · PD-075 · Q68 A): mais vendidos e mais abandonados numa
// tabela só, com a lista escolhida em cima, e o que está sem estoque e continua recebendo visita.
export function ProductsTabScreen() {
  return activeCompany.hasStore ? <Produtos /> : <CommerceNoStore />
}

function Produtos() {
  const [lista, setLista] = useState<Lista>("vendidos")
  const linhas = useMemo<Linha[]>(() => products.map((p) => ({ ...p, ...abandono(p) })), [])
  const carrinhos = linhas.reduce((a, l) => a + l.carrinhos, 0)
  const abandonados = linhas.reduce((a, l) => a + l.abandonados, 0)
  const pior = [...linhas].sort((a, b) => b.abandonados - a.abandonados)[0]
  useAskScreenContext("E-commerce › Produtos", [
    `Lista: ${lista === "vendidos" ? "mais vendidos" : "mais abandonados"}`,
    `Carrinhos sem pedido: ${fmt.int(abandonados)} de ${fmt.int(carrinhos)} (${fmt.pct((100 * abandonados) / (carrinhos || 1), 0)})`,
    ...(pior ? [`Mais abandonado: ${pior.name} (${fmt.int(pior.abandonados)})`] : []),
    ...stockGaps.map((g) => `Sem estoque: ${findProduct(g.productId)?.name} · ${g.oque.toLowerCase()} desde ${g.desde} · ${fmt.int(g.visitas)} visitas`),
  ])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <CommerceHeader />
      {stockGaps.length > 0 && <SemEstoque />}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={lista} onValueChange={(v) => setLista(v as Lista)}>
            <TabsList aria-label="Lista de produtos">
              <TabsTrigger value="vendidos">Mais vendidos</TabsTrigger>
              <TabsTrigger value="abandonados">Mais abandonados</TabsTrigger>
            </TabsList>
          </Tabs>
          <p className="text-xs text-muted-foreground">
            {lista === "vendidos"
              ? "Por unidades vendidas no período."
              : `Foi ao carrinho e não comprou: ${fmt.int(abandonados)} de ${fmt.int(carrinhos)} carrinhos.`}
          </p>
        </div>
        <Tabela key={lista} lista={lista} linhas={linhas} />
      </div>
    </div>
  )
}

/** Esgotado que continua recebendo visita (Q68 A): status da loja com as sessões do GA4. */
function SemEstoque() {
  return (
    <Panel title="Sem estoque, com visita" titleId="sem-estoque" meta="Status da Shopify e sessões do GA4">
      <ul className="-mx-2 flex flex-col divide-y divide-border/70">
        {stockGaps.map((g) => {
          const p = findProduct(g.productId)
          if (!p) return null
          const achado = items.find((i) => i.entity.to === `/commerce/products/${p.id}` && i.detection.ruleId === "C7")
          return (
            <li key={g.productId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-2 py-3">
              <span className="flex min-w-0 flex-col gap-0.5">
                <Link to={`/commerce/products/${p.id}`} className="text-sm font-semibold tracking-tight underline-offset-2 hover:underline">
                  {p.name}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {g.oque} desde {g.desde}
                  {g.emDestaque && <>, ainda na vitrine {g.emDestaque}</>}
                </span>
              </span>
              <span className="flex items-baseline gap-3 text-sm">
                <span className="tabular-nums">
                  <span className="font-semibold">{fmt.int(g.visitas)}</span> <span className="text-muted-foreground">visitas sem poder ir ao carrinho</span>
                </span>
                {achado && (
                  <Link to={`/intelligence/${achado.id}`} className="text-xs font-medium text-primary underline-offset-4 hover:underline">
                    Ver achado
                  </Link>
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

function Tabela({ lista, linhas }: { lista: Lista; linhas: Linha[] }) {
  const { comparando } = useComparison()
  const [sorting, setSorting] = useState<SortingState>([{ id: lista === "vendidos" ? "units" : "abandonados", desc: true }])
  const numeros = lista === "vendidos" ? ["units", "orders", "revenue", ...(comparando ? ["delta"] : [])] : ["carrinhos", "abandonados", "taxa", "orders"]
  const columns = useMemo<ColumnDef<Linha>[]>(() => {
    const sort = (label: string): ColumnDef<Linha>["header"] =>
      ({ column }) => (
        <div className="flex justify-end">
          <SortHeader label={label} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() !== "desc")} />
        </div>
      )
    const num = (id: keyof Linha | "delta", label: string, render: (l: Linha) => ReactNode, accessor?: (l: Linha) => number): ColumnDef<Linha> => ({
      id,
      accessorFn: accessor ?? ((l) => l[id as keyof Linha] as number),
      header: sort(label),
      cell: ({ row }) => <span className="block text-right tabular-nums">{render(row.original)}</span>,
    })
    const nome: ColumnDef<Linha> = {
      id: "name",
      accessorFn: (l) => l.name,
      header: () => <span>Produto</span>,
      cell: ({ row }) => (
        <span className="flex min-w-0 flex-col">
          <Link to={`/commerce/products/${row.original.id}`} className="truncate font-medium underline-offset-2 hover:underline">
            {row.original.name}
          </Link>
          <span className="truncate text-xs text-muted-foreground">{row.original.category}</span>
        </span>
      ),
    }
    const status: ColumnDef<Linha> = { id: "status", header: () => <span>Status</span>, cell: ({ row }) => <StatusBadge status={row.original.status} /> }
    if (lista === "vendidos")
      return [
        nome,
        status,
        num("units", "Unidades", (l) => fmt.int(l.units)),
        num("orders", "Pedidos", (l) => fmt.int(l.orders)),
        num("revenue", "Receita", (l) => fmt.brl(l.revenue)),
        ...(comparando ? [num("delta", "Receita vs anterior", (l) => <span className={tone[l.deltaTone]}>{l.delta}</span>, (l) => parseDelta(l.delta))] : []),
      ]
    return [
      nome,
      status,
      num("carrinhos", "Carrinhos", (l) => fmt.int(l.carrinhos)),
      num("abandonados", "Sem pedido", (l) => fmt.int(l.abandonados)),
      num("taxa", "Taxa de abandono", (l) => fmt.pct(l.taxa * 100, 0)),
      num("orders", "Pedidos", (l) => fmt.int(l.orders)),
    ]
  }, [lista, comparando])
  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const table = useReactTable({ data: linhas, columns, state: { sorting }, onSortingChange: setSorting, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel() })
  const soma = (f: (l: Linha) => number) => linhas.reduce((a, l) => a + f(l), 0)
  const carrinhos = soma((l) => l.carrinhos)
  const footer =
    lista === "vendidos"
      ? [`Total · ${linhas.length} produtos`, "", fmt.int(soma((l) => l.units)), fmt.int(soma((l) => l.orders)), fmt.brl(soma((l) => l.revenue)), ...(comparando ? [""] : [])]
      : [`Total · ${linhas.length} produtos`, "", fmt.int(carrinhos), fmt.int(soma((l) => l.abandonados)), fmt.pct((100 * soma((l) => l.abandonados)) / (carrinhos || 1), 0), fmt.int(soma((l) => l.orders))]
  return (
    <div className="min-w-0">
      <DataTable table={table} label={lista === "vendidos" ? "Produtos mais vendidos" : "Produtos mais abandonados"} numericColumnIds={numeros} sortableColumnIds={numeros} footer={footer} />
    </div>
  )
}
