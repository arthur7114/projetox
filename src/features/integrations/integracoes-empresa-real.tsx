import { useAskScreenContext } from "@/components/shell/ask-context"
import { Card, CardContent } from "@/components/ui/card"
import type { EmpresaReal } from "@/mocks/companies"

// Integrações numa empresa real (PD-078): as fontes da V1 aparecem com "Em breve" até a conexão de verdade, que
// começa pela Meta Ads (PD-060 · ADR-002, fase 2). Nenhuma linha finge conta ou sincronização.

const LIST = "grid grid-cols-1 divide-y divide-border/70 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:gap-x-6"
const ROW = "grid grid-cols-1 gap-1 py-3 first:pt-0 last:pb-0 sm:col-span-3 sm:grid-cols-subgrid sm:items-center sm:gap-x-6"

const FONTES = [
  { nome: "Meta Ads", categoria: "Mídia", o_que: "campanhas, conjuntos, anúncios e investimento" },
  { nome: "Google Ads", categoria: "Mídia", o_que: "campanhas, grupos de anúncios e investimento" },
  { nome: "GA4", categoria: "Analytics", o_que: "sessões, funil do site e conversões" },
  { nome: "Loja", categoria: "E-commerce · adicional", o_que: "pedidos, receita e produtos" },
  { nome: "CRM", categoria: "adicional", o_que: "leads, reuniões e vendas por campanha" },
]

export function IntegracoesDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  useAskScreenContext("Integrações", ["Nenhuma fonte conectada"])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Integrações</h1>
        <p className="text-sm text-muted-foreground">Nenhuma fonte conectada na {empresa.nome}.</p>
      </header>
      <Card>
        <CardContent>
          <ul className={LIST}>
            {FONTES.map((f) => (
              <li key={f.nome} className={ROW}>
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{f.nome}</span>
                  <span className="text-xs text-muted-foreground">{f.categoria}</span>
                </span>
                <span className="text-xs text-muted-foreground">{f.o_que}</span>
                <span className="text-xs text-muted-foreground sm:justify-self-end">Em breve</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
