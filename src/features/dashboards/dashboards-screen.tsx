import { BarChart3, Contact, LayoutDashboard, ShoppingBag, Users, type LucideIcon } from "lucide-react"
import { Link } from "react-router"

import { useConnections } from "@/app/use-connections"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { gapTitle, missingSources, type SourceId } from "@/lib/sources"
import { activeCompany } from "@/mocks/companies"
import { metricMeta, period } from "@/mocks/performance"

type Dashboard = {
  id: string
  /** Tipo do PRD (Marketing · Geração de demanda · E-commerce · Vendas). */
  title: string
  icon: LucideIcon
  description: string
  sources: SourceId[]
  /** Onde abre: um dos exploradores, com a visão certa. Sem destino = ainda não existe. */
  to?: string
  opens?: string
}

const SOURCE_NAME: Record<SourceId, string> = { meta: "Meta Ads", google: "Google Ads", ga4: "GA4", shopify: "Shopify", nuvemshop: "Nuvemshop" }

// Dashboards predefinidos (PRD › Inteligência 2.1 · PD-044). Não são telas novas: cada um abre um dos
// exploradores guiados (PD-003 · PD-017) já na visão do assunto. Vendas depende de CRM, que ainda não existe.
const DASHBOARDS: Dashboard[] = [
  { id: "marketing", title: "Marketing", icon: BarChart3, description: "Investimento, resultado e custo por plataforma, campanha, conjunto e anúncio.", sources: ["meta", "google"], to: "/performance", opens: "Desempenho · Visão geral" },
  { id: "demanda", title: "Geração de demanda", icon: Users, description: `${metricMeta.conversions.label} e investimento por plataforma: de onde vem a demanda e quanto ela custa.`, sources: ["meta", "google"], to: "/performance?visao=aquisicao", opens: "Desempenho · Aquisição" },
  { id: "ecommerce", title: "E-commerce", icon: ShoppingBag, description: "Receita, pedidos, ticket médio e conversão por produto e canal.", sources: ["shopify", "ga4"], to: "/commerce", opens: "E-commerce · Visão geral" },
  { id: "vendas", title: "Vendas", icon: Contact, description: "Funil comercial: leads que viram oportunidade e venda, lido do CRM.", sources: [] },
]

// Dashboards (PRD › 2.1 · PD-044): central do submenu Inteligência. Predefinidos por área com a data do
// dado e o estado das fontes; personalizados e "Criar dashboard" ficam em breve (sem construtor na V1 · PD-003).
export function DashboardsScreen() {
  const { connections } = useConnections()
  const loja = connections.find((c) => c.domain === "E-commerce" && c.status !== "Desconectada")
  const prontos = DASHBOARDS.filter((d) => d.to && (d.id !== "ecommerce" || activeCompany.hasStore))
  useAskScreenContext("Dashboards", [`${prontos.length} dashboards predefinidos prontos`, ...prontos.map((d) => `${d.title}: abre ${d.opens}`), "Personalizados: em breve"])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Dashboards</h1>
        <p className="text-sm text-muted-foreground">
          Inteligência · {prontos.length} prontos para a {activeCompany.name} · dados até {period.dataUntil}
        </p>
      </header>

      <section aria-labelledby="predefinidos" className="flex flex-col gap-3">
        <h2 id="predefinidos" className="font-heading text-base font-semibold tracking-tight">
          Predefinidos
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {DASHBOARDS.map((d) => {
            const faltam = missingSources(connections, d.sources)
            // Empresa sem loja (PD-040): o dashboard de E-commerce não tem o que abrir até uma loja chegar.
            const semLoja = d.id === "ecommerce" && !activeCompany.hasStore
            return (
              <li key={d.id}>
                <Card className="h-full">
                  <CardContent className="flex h-full flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <span className="inline-flex size-8 items-center justify-center rounded-xl bg-muted text-foreground">
                          <d.icon aria-hidden className="size-4" />
                        </span>
                        <span className="font-heading text-base font-semibold tracking-tight">{d.title}</span>
                      </span>
                      {!d.to && (
                        <Badge variant="outline" className="font-normal">
                          Em breve
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{d.description}</p>
                    <p className="mt-auto text-xs text-muted-foreground">
                      {!d.to ? (
                        <>Precisa da integração de CRM.{activeCompany.hasStore && " Os pedidos da loja estão em E-commerce."}</>
                      ) : semLoja ? (
                        loja ? `${loja.name} em primeira sincronização · os números chegam quando ela terminar` : `Nenhuma loja conectada na ${activeCompany.name}`
                      ) : (
                        <>
                          {d.sources.map((s) => SOURCE_NAME[s]).join(" · ")} · dados até {period.dataUntil}
                          {faltam.length > 0 && <span className="block text-destructive">{gapTitle(faltam)}</span>}
                        </>
                      )}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      {!d.to ? (
                        <Button variant="outline" size="sm" nativeButton={false} render={<Link to="/crm" />}>
                          Ver CRM
                        </Button>
                      ) : semLoja && !loja ? (
                        <Button variant="outline" size="sm" nativeButton={false} render={<Link to="/integrations?categoria=ecommerce" />}>
                          Conectar loja
                        </Button>
                      ) : (
                        <>
                          <Button size="sm" nativeButton={false} render={<Link to={d.to} />} aria-label={`Abrir ${d.title}: ${d.opens}`}>
                            Abrir
                          </Button>
                          <span className="text-xs text-muted-foreground">{d.opens}</span>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
      </section>

      <Panel title="Personalizados" titleId="personalizados" meta="0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex max-w-prose items-start gap-2 text-sm text-muted-foreground">
            <LayoutDashboard aria-hidden className="mt-0.5 size-4 shrink-0" />
            Os dashboards que você montar, com os indicadores e gráficos que escolher, aparecem aqui.
          </p>
          <Button variant="outline" size="sm" disabled aria-describedby="criar-em-breve">
            Criar dashboard
          </Button>
        </div>
        <p id="criar-em-breve" className="mt-2 text-xs text-muted-foreground">
          Em breve: montar um dashboard próprio ainda não entra nesta versão.
        </p>
      </Panel>
    </div>
  )
}
