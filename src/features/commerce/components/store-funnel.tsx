import { Panel } from "@/components/domain/panel"
import { useComparison } from "@/components/shell/use-comparison"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"
import { funnelDiagnosis, storeFunnel, type FunnelStepKey, type Product } from "@/mocks/commerce"

// Etapas do funil da loja com os nomes de PD-051 (Q38 B).
const LABEL: Record<FunnelStepKey, string> = { sessions: "Sessões", addToCart: "Carrinho", checkout: "Pagamento", orders: "Pedidos" }

/**
 * Funil da loja no Explorador do E-commerce (Q38 B · PD-051): Sessões → Carrinho → Pagamento → Pedidos,
 * somado sobre os produtos do filtro, com a régua e o desenho do funil do produto (`funnelDiagnosis`): cada etapa
 * sobre a anterior, contra o período anterior quando todo produto do recorte tem o histórico por etapa, e destaque
 * na maior queda a partir de −20%. Sem histórico, um recorte compara com a média do e-commerce; a loja inteira não
 * tem com o que se comparar. Sessões e pedidos são os da linha de total da tabela.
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
    </Panel>
  )
}
