import { getCoreRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState } from "@tanstack/react-table"
import { useMemo, useState } from "react"
import { Link } from "react-router"

import { formatar, rotuloDaCategoria } from "@shared/widgets/calculos"
import type { Tom, WidgetDo } from "@shared/widgets/esquema"
import { Selo } from "@/components/widgets/cartoes"
import { DataTable, SortHeader } from "@/components/domain/data-table"
import { Miniatura } from "@/components/widgets/miniatura"
import type { ContextoDoWidget } from "@/components/widgets/estilo"
import { cn } from "@/lib/utils"

type Linha = WidgetDo<"tabela">["dados"]["linhas"][number]
const TONS = new Set(["bom", "atencao", "ruim", "neutro"])

/**
 * A tabela das telas (`DataTable`, TanStack) dentro do cartão do widget: sem a moldura dela, de borda a borda. A primeira
 * coluna é o nome (com a miniatura do criativo e o link, quando há); as outras ordenam ao clicar. No celular, cada linha
 * vira o nome e os números embaixo.
 */
const EMBUTIDA = cn(
  "-mx-(--card-spacing) [&>[data-slot=card]]:rounded-none [&>[data-slot=card]]:bg-transparent [&>[data-slot=card]]:shadow-none [&>[data-slot=card]]:ring-0",
  "[&_li]:px-(--card-spacing) [&_td:first-child]:pl-(--card-spacing) [&_td:last-child]:pr-(--card-spacing) [&_th:first-child]:pl-(--card-spacing) [&_th:last-child]:pr-(--card-spacing)",
)

export function Tabela({ w, cx }: { w: WidgetDo<"tabela">; cx: ContextoDoWidget }) {
  const [ordem, setOrdem] = useState<SortingState>([])
  const [primeira, ...resto] = w.dados.colunas
  const comMiniatura = w.dados.linhas.some((l) => l.miniatura !== undefined)
  const colunas = useMemo<ColumnDef<Linha>[]>(() => {
    const texto = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? rotuloDaCategoria(v) : v === null || v === undefined ? "—" : String(v))
    const nome: ColumnDef<Linha> = {
      id: primeira.id,
      header: () => <span>{primeira.rotulo}</span>,
      cell: ({ row }) => {
        const l = row.original
        const rotulo = texto(l.celulas[primeira.id])
        return (
          <span className="flex max-w-80 items-center gap-2">
            {comMiniatura && <Miniatura src={l.miniatura} alt={rotulo} formato={l.formato} className="size-10" />}
            {l.link && !cx.somenteLeitura ? (
              <Link to={l.link} className="truncate font-medium underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none">
                {rotulo}
              </Link>
            ) : (
              <span className="truncate font-medium">{rotulo}</span>
            )}
          </span>
        )
      },
    }
    const numeros: ColumnDef<Linha>[] = resto.map((c) => {
      const numerica = c.unidade !== "texto" && c.unidade !== "selo"
      return {
        id: c.id,
        accessorFn: (l) => {
          const v = l.celulas[c.id]
          return typeof v === "number" ? v : numerica ? Number.NEGATIVE_INFINITY : String(v ?? "")
        },
        sortDescFirst: numerica,
        header: ({ column }) => (
          // Coluna de número: a seta da ordenação vai antes do rótulo, para o rótulo terminar na mesma borda dos números
          // (typeui, números tabulares); com a seta depois, o rótulo ficava 16 px antes da coluna.
          <div className={cn("flex", numerica && "justify-end [&_button]:flex-row-reverse")}>
            <SortHeader label={c.rotulo} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "desc" ? false : column.getIsSorted() === "asc" ? true : numerica)} />
          </div>
        ),
        cell: ({ row }) => {
          const v = row.original.celulas[c.id]
          if (c.unidade === "selo") {
            const [tom, ...resto] = typeof v === "string" ? v.split(":") : []
            return TONS.has(tom) && resto.length ? <Selo tom={tom as Tom} texto={resto.join(":")} /> : <span className="text-muted-foreground">—</span>
          }
          return <span className={cn("block", numerica && "text-right tabular-nums")}>{typeof v === "number" && c.unidade !== "texto" ? formatar(c.unidade, v, cx.moeda) : texto(v)}</span>
        },
      }
    })
    return [nome, ...numeros]
  }, [primeira, resto, comMiniatura, cx.moeda, cx.somenteLeitura])

  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const tabela = useReactTable({
    data: w.dados.linhas,
    columns: colunas,
    state: { sorting: ordem },
    onSortingChange: setOrdem,
    getRowId: (l, i) => l.id ?? String(i),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  if (!w.dados.linhas.length) return <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma linha no período.</p>
  const numericas = resto.filter((c) => c.unidade !== "texto" && c.unidade !== "selo").map((c) => c.id)
  return (
    <div className={EMBUTIDA}>
      <DataTable table={tabela} label={w.titulo} firstColumnId={primeira.id} numericColumnIds={numericas} sortableColumnIds={resto.map((c) => c.id)} />
    </div>
  )
}
