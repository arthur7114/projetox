import { ChevronRight } from "lucide-react"
import { Link } from "react-router"

import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { empresaAberta, vocab } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

/** O que cada aba mostra quando houver loja (contrato 03 · PD-075). */
const COM_LOJA = [
  { aba: "Visão geral", o_que: "receita, pedidos, ticket médio e conversão por dia, por produto, categoria ou canal." },
  { aba: "Produtos", o_que: "o que mais vende, o que parou de vender e o que esgotou ainda recebendo visita." },
  { aba: "Clientes", o_que: "a base com compra, a recompra e quem parou de comprar." },
  { aba: "Auditoria", o_que: "vitrine, eventos de compra e pixel da Meta conferidos; cada problema vira um achado." },
]

/** As lojas que a área vai ler (PD-095): nenhuma tem conector ainda. */
const LOJAS = ["Shopify", "Nuvemshop"]

/**
 * E-commerce sem loja (contrato 03 · PD-040 · PD-095): nenhuma loja tem conector ainda, então todas as abas e o detalhe
 * do produto mostram este estado, sem número de exemplo. Texto no canvas, sem moldura nem ícone em quadrado (o tracejado
 * é só para lacuna de dado · PD-046): o que a área mostra quando houver loja, as lojas "em breve" e para onde ir agora.
 */
export function SemLoja() {
  const nome = empresaAberta?.nome ?? "empresa"
  useAskScreenContext("E-commerce", ["Loja: nenhuma conectada", "Shopify e Nuvemshop: em breve"])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <header className="flex flex-col gap-1">
        {/* E-commerce saiu do menu (PD-065): é um dos Dashboards, com o caminho de volta no topo. */}
        <nav aria-label="Caminho" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/dashboards" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Dashboards
          </Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-foreground">
            E-commerce
          </span>
        </nav>
        <h1 className="font-display text-2xl font-semibold">E-commerce</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Nenhuma loja conectada.</span> Com uma loja conectada, receita, pedidos e produtos da {nome} aparecem aqui, ao lado da mídia.{" "}
          {vocab.feminino ? "As" : "Os"} {vocab.resultados} da {nome} estão em Desempenho.
        </p>
      </header>

      <div className="flex max-w-3xl flex-col gap-8">
        <Panel flat title="Com a loja conectada" titleId="com-loja">
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm marker:text-muted-foreground">
            {COM_LOJA.map((l) => (
              <li key={l.aba}>
                <span className="font-medium">{l.aba}:</span> {l.o_que}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel flat title="Lojas" titleId="lojas">
          <ul className="flex max-w-md flex-col divide-y divide-border/70 text-sm">
            {LOJAS.map((l) => (
              <li key={l} className="flex items-baseline justify-between gap-4 py-2 first:pt-0 last:pb-0">
                <span className="font-medium">{l}</span>
                <span className="text-xs text-muted-foreground">Em breve</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel flat title="Enquanto isso" titleId="enquanto-isso">
          <div className="flex flex-wrap gap-2">
            <Link to="/performance" className={cn(buttonVariants({ size: "sm" }))}>
              Ver Desempenho
            </Link>
            <Link to="/integrations?categoria=ecommerce" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              Abrir Integrações
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  )
}
