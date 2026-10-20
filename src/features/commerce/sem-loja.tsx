import { ChevronRight } from "lucide-react"
import { Link } from "react-router"

import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { useConexoes } from "@/features/integrations/conexoes-dados"
import { rotuloDoEstado } from "@/features/integrations/estado-da-fonte"
import { empresaAberta, vocab } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

/** O que cada aba mostra quando houver loja (contrato 03 · PD-075). */
const COM_LOJA = [
  { aba: "Visão geral", o_que: "receita, pedidos, ticket médio e conversão por dia, por produto, categoria ou canal." },
  { aba: "Produtos", o_que: "o que mais vende, o que parou de vender e o que esgotou ainda recebendo visita." },
  { aba: "Clientes", o_que: "a base com compra, a recompra e quem parou de comprar." },
  { aba: "Auditoria", o_que: "vitrine, eventos de compra e pixel da Meta conferidos; cada problema vira um achado." },
]

/**
 * E-commerce (contrato 03 · PD-040 · PD-095 · PD-124). As abas ainda não leem a loja: sem loja, este estado diz o que a
 * área vai mostrar, sem número de exemplo. Com a Nuvemshop conectada, os números da loja já estão nos dashboards
 * E-commerce e Produtos, e a tela leva para lá. Texto no canvas, sem moldura nem ícone em quadrado (PD-046).
 */
export function SemLoja() {
  const nome = empresaAberta?.nome ?? "empresa"
  const { dados } = useConexoes(empresaAberta?.id ?? "")
  const nuvemshop = empresaAberta ? dados?.conexoes.find((c) => c.fonte === "nuvemshop" && c.estado !== "desconectada") : undefined
  const temLoja = !!nuvemshop && nuvemshop.estado !== "autorizada"
  const nuvemshopReal = dados?.disponiveis.includes("nuvemshop") ?? false
  useAskScreenContext("E-commerce", temLoja ? [`Loja: Nuvemshop, ${nuvemshop.contaNome ?? ""}`.trim(), "Números da loja nos dashboards E-commerce e Produtos"] : ["Loja: nenhuma conectada", "Shopify: em breve"])
  const lojas = [
    { nome: "Nuvemshop", estado: nuvemshop ? `${rotuloDoEstado(nuvemshop)}${nuvemshop.contaNome ? ` · ${nuvemshop.contaNome}` : ""}` : nuvemshopReal ? "Disponível" : "Em breve" },
    { nome: "Shopify", estado: "Em breve" },
  ]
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
        {temLoja ? (
          <p className="max-w-prose text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Nuvemshop conectada.</span> Receita, pedidos, ticket médio e produtos da {nome} estão nos dashboards E-commerce e Produtos, no período que você escolher.
          </p>
        ) : (
          <p className="max-w-prose text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Nenhuma loja conectada.</span> Com uma loja conectada, receita, pedidos e produtos da {nome} aparecem aqui, ao lado da mídia.{" "}
            {vocab.feminino ? "As" : "Os"} {vocab.resultados} da {nome} estão em Desempenho.
          </p>
        )}
      </header>

      <div className="flex max-w-3xl flex-col gap-8">
        {temLoja ? (
          <Panel flat title="Os números da loja" titleId="numeros-da-loja">
            <div className="flex flex-wrap gap-2">
              <Link to="/dashboards/ecommerce" className={cn(buttonVariants({ size: "sm" }))}>
                Abrir o dashboard E-commerce
              </Link>
              <Link to="/dashboards/produtos" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                Produtos que mais vendem
              </Link>
            </div>
          </Panel>
        ) : (
          <Panel flat title="Com a loja conectada" titleId="com-loja">
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm marker:text-muted-foreground">
              {COM_LOJA.map((l) => (
                <li key={l.aba}>
                  <span className="font-medium">{l.aba}:</span> {l.o_que}
                </li>
              ))}
            </ul>
          </Panel>
        )}

        <Panel flat title="Lojas" titleId="lojas">
          <ul className="flex max-w-md flex-col divide-y divide-border/70 text-sm">
            {lojas.map((l) => (
              <li key={l.nome} className="flex items-baseline justify-between gap-4 py-2 first:pt-0 last:pb-0">
                <span className="font-medium">{l.nome}</span>
                <span className="text-xs text-muted-foreground">{l.estado}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {!temLoja && (
          <Panel flat title="Enquanto isso" titleId="enquanto-isso">
            <div className="flex flex-wrap gap-2">
              <Link to="/performance" className={cn(buttonVariants({ variant: nuvemshopReal ? "outline" : "default", size: "sm" }))}>
                Ver Desempenho
              </Link>
              <Link to="/integrations?categoria=ecommerce" className={cn(buttonVariants({ variant: nuvemshopReal ? "default" : "outline", size: "sm" }))}>
                {nuvemshopReal ? "Conectar a Nuvemshop" : "Abrir Integrações"}
              </Link>
            </div>
          </Panel>
        )}
      </div>
    </div>
  )
}
