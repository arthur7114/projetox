import { Panel } from "@/components/domain/panel"
import { useComparison } from "@/components/shell/use-comparison"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CATEGORIES, funnelDiagnosis, products as todos, storeFunnel, type FunnelStepKey, type Product } from "@/mocks/commerce"

// Etapas do funil da loja com os nomes de PD-051 (Q38 B).
const LABEL: Record<FunnelStepKey, string> = { sessions: "Sessões", addToCart: "Carrinho", checkout: "Pagamento", orders: "Pedidos" }

/**
 * Funil da loja no Explorador do E-commerce (Q38 B · PD-051): Sessões → Carrinho → Pagamento → Pedidos,
 * somado sobre os produtos do filtro, com a régua e o desenho do funil do produto (`funnelDiagnosis`): cada etapa
 * sobre a anterior, contra o período anterior (o da loja inteira, ou a soma do histórico dos produtos do recorte), e
 * destaque na maior queda a partir de −20%. Sem histórico, um recorte compara com a média do e-commerce. Sessões e
 * pedidos são os da linha de total da tabela.
 */
export function StoreFunnel({ products, recorte }: { products: Product[]; recorte: boolean }) {
  // "Sem comparação" no cabeçalho esconde o Δ (PD-033): o destaque que vem dele sai junto.
  const { comparando } = useComparison()
  const agregado = storeFunnel(products)
  const anterior = comparando ? agregado.prevFunnel : undefined
  const { steps, weakest } = funnelDiagnosis({ funnel: agregado.funnel, prevFunnel: anterior })
  // Na loja inteira a média do e-commerce é o próprio funil: essa régua só vale para um recorte.
  const destaque = weakest && (weakest.basis === "anterior" || recorte) ? weakest : null
  const meta = destaque
    ? `Taxa sobre a etapa anterior · ${destaque.basis === "anterior" ? "maior queda" : "mais abaixo da média do e-commerce"}: ${LABEL[destaque.key]} ${fmt.delta(destaque.pct)}`
    : anterior
      ? "Taxa sobre a etapa anterior · nenhuma etapa caiu 20% ou mais"
      : recorte
        ? "Taxa sobre a etapa anterior · nenhuma etapa 20% abaixo do e-commerce"
        : comparando
          ? "Taxa sobre a etapa anterior · sem comparação por etapa"
          : "Taxa sobre a etapa anterior"
  return (
    <Panel title="Funil da loja" titleId="funil-loja" meta={meta}>
      <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4" data-slot="funnel">
        {steps.map((s) => {
          const fraca = destaque?.key === s.key
          return (
            <li key={s.key} className={cn("flex flex-col gap-0.5 border-t pt-2", fraca ? "border-destructive" : "border-border")}>
              <span className="text-xs text-muted-foreground">{LABEL[s.key]}</span>
              <span className="text-lg font-semibold tracking-tight tabular-nums">{fmt.int(s.value)}</span>
              <span className={cn("text-xs tabular-nums", fraca ? "text-destructive" : "text-muted-foreground")}>
                {s.rate === null ? "início do funil" : fmt.pct(s.rate * 100, 1)}
                {s.vsPrev !== null && <span className={cn(fraca && destaque?.basis === "anterior" && "font-medium")}> · {fmt.delta(s.vsPrev)} vs anterior</span>}
              </span>
              {recorte && s.storeRate !== null && <span className="text-xs text-muted-foreground tabular-nums">e-commerce {fmt.pct(s.storeRate * 100, 1)}</span>}
            </li>
          )
        })}
      </ol>
      {/* Por categoria (item 24 · PD-075): só na loja inteira; num recorte, o funil acima já é o da categoria. */}
      {!recorte && <PorCategoria comparando={comparando} />}
    </Panel>
  )
}

const ETAPAS: Exclude<FunnelStepKey, "sessions">[] = ["addToCart", "checkout", "orders"]

/** Uma linha por categoria: taxa de cada etapa sobre a anterior, com o Δ e o destaque na queda de 20% ou mais. */
function PorCategoria({ comparando }: { comparando: boolean }) {
  const linhas = CATEGORIES.map((c) => {
    const lista = todos.filter((p) => p.category === c)
    const agregado = storeFunnel(lista)
    const d = funnelDiagnosis({ funnel: agregado.funnel, prevFunnel: comparando ? agregado.prevFunnel : undefined })
    return { categoria: c, sessoes: agregado.funnel.sessions, pedidos: agregado.funnel.orders, ...d }
  }).filter((l) => l.sessoes > 0)
  return (
    <div className="mt-5 -mx-(--card-spacing) overflow-x-auto border-t">
      <Table aria-label="Funil por categoria" className="text-sm">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col" className="h-9 pl-(--card-spacing) text-xs">Por categoria</TableHead>
            <TableHead scope="col" className="h-9 text-right text-xs max-sm:hidden">Sessões</TableHead>
            {ETAPAS.map((k) => (
              <TableHead key={k} scope="col" className="h-9 text-right text-xs">{LABEL[k]}</TableHead>
            ))}
            <TableHead scope="col" className="h-9 pr-(--card-spacing) text-right text-xs">Conversão</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {linhas.map((l) => {
            const fraca = l.weakest?.basis === "anterior" ? l.weakest.key : null
            return (
              <TableRow key={l.categoria}>
                <TableCell className="pl-(--card-spacing) font-medium">{l.categoria}</TableCell>
                <TableCell className="text-right tabular-nums max-sm:hidden">{fmt.int(l.sessoes)}</TableCell>
                {ETAPAS.map((k) => {
                  const st = l.steps.find((x) => x.key === k)
                  const destaque = fraca === k
                  return (
                    <TableCell key={k} className={cn("text-right tabular-nums", destaque && "text-destructive")}>
                      {st?.rate === null || st?.rate === undefined ? "—" : fmt.pct(st.rate * 100, 1)}
                      {st?.vsPrev !== null && st?.vsPrev !== undefined && <span className={cn("ml-1 text-xs", destaque ? "font-medium" : "text-muted-foreground")}>{fmt.delta(st.vsPrev)}</span>}
                    </TableCell>
                  )
                })}
                <TableCell className="pr-(--card-spacing) text-right tabular-nums">{fmt.pct((l.pedidos / l.sessoes) * 100, 1)}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
