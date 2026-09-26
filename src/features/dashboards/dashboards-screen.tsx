import { Link } from "react-router"

import { useConnections } from "@/app/use-connections"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { formatMetric } from "@/features/performance/format-metric"
import { gapTitle, missingSources, type SourceId } from "@/lib/sources"
import { cn } from "@/lib/utils"
import { aggregateProducts, products } from "@/mocks/commerce"
import { activeCompany, vocab } from "@/mocks/companies"
import { aggregate, campaigns, period } from "@/mocks/performance"

type Dashboard = {
  id: "marketing" | "midia" | "demanda" | "ecommerce"
  /** Tipo do PRD (Marketing · Mídia paga · Geração de demanda · E-commerce). */
  title: string
  description: string
  sources: SourceId[]
  /** Onde abre: um dos exploradores, já na visão do assunto. */
  to: string
  opens: string
  /** Dois números do próprio dashboard, do mesmo seed que ele abre. */
  numbers: { value: string; label: string }[]
}

const SOURCE_NAME: Record<SourceId, string> = { meta: "Meta Ads", google: "Google Ads", ga4: "GA4", shopify: "Shopify", nuvemshop: "Nuvemshop", rdcrm: "RD Station CRM", hubspot: "HubSpot", pipedrive: "Pipedrive" }
const listaDeFontes = (ids: SourceId[]) => ids.map((s) => SOURCE_NAME[s]).join(" e ")

// Dashboards predefinidos (PRD › Inteligência 2.1 e § 16 · PD-044). Não são telas novas: cada um abre um dos
// exploradores guiados (PD-003 · PD-017) já na visão do assunto. Os números da linha são os totais que o
// explorador mostra ao abrir. Sem receita (empresa sem loja) o ROAS não existe e o Marketing mostra o custo por
// resultado. O custo e o resultado usam o nome da empresa (Q35 A): CPA e conversões na Norte, CPL e leads na clínica.
function predefinidos(): Dashboard[] {
  const midia = aggregate(campaigns)
  const loja = aggregateProducts(products)
  const lista: Dashboard[] = [
    {
      id: "marketing",
      title: "Marketing",
      description: "Investimento, resultado e custo por plataforma e campanha.",
      sources: ["meta", "google"],
      to: "/performance",
      opens: "Desempenho (Visão geral)",
      numbers: [
        { value: formatMetric("spend", midia.spend), label: "investimento" },
        activeCompany.hasStore ? { value: formatMetric("roas", midia.roas), label: "ROAS" } : { value: formatMetric("cpl", midia.cpl), label: vocab.custo },
      ],
    },
    {
      // Mídia paga (PRD § 16 · Q36 A): o que acontece antes do clique, com os mesmos CTR e CPM do Início.
      id: "midia",
      title: "Mídia paga",
      description: "Impressões, cliques, CTR e CPM por campanha.",
      sources: ["meta", "google"],
      to: "/performance?visao=midia",
      opens: "Desempenho (Mídia)",
      numbers: [
        { value: formatMetric("ctr", midia.ctr), label: "CTR" },
        { value: formatMetric("cpm", midia.cpm), label: "CPM" },
      ],
    },
    {
      id: "demanda",
      title: "Geração de demanda",
      description: "De onde vem a demanda e quanto custa, por plataforma.",
      sources: ["meta", "google"],
      to: "/performance?visao=aquisicao",
      opens: "Desempenho (Aquisição)",
      numbers: [
        { value: formatMetric("conversions", midia.conversions), label: vocab.resultados },
        { value: formatMetric("cpl", midia.cpl), label: vocab.custo },
      ],
    },
  ]
  // Empresa sem loja (PD-040 · PD-046): o E-commerce não tem o que abrir e vai para a linha "Também".
  if (activeCompany.hasStore)
    lista.push({
      id: "ecommerce",
      title: "E-commerce",
      description: "Receita, pedidos, ticket médio e conversão por produto e canal.",
      sources: ["shopify", "ga4"],
      to: "/commerce",
      opens: "E-commerce (Visão geral)",
      numbers: [
        { value: formatCommerce("revenue", loja.revenue), label: "receita" },
        { value: formatCommerce("orders", loja.orders), label: "pedidos" },
      ],
    })
  return lista
}

const LINK = "rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"

// Dashboards (PRD › 2.1 · PD-044): central do submenu Inteligência. Uma linha por dashboard pronto, com o que
// ele mostra, as fontes e os números de hoje; o que ainda não existe fica numa linha quieta abaixo.
// Personalizados, "Criar dashboard" e o Dashboard com IA (PRD § 19 · Q45 A) seguem em breve (sem construtor na V1 · PD-003).
export function DashboardsScreen() {
  const { connections } = useConnections()
  const prontos = predefinidos()
  // Loja conectada numa empresa que não tinha: sincronizando (ou com erro), ainda sem número (Q33 A · PD-043).
  const lojaNova = activeCompany.hasStore ? undefined : connections.find((c) => c.domain === "E-commerce" && c.status !== "Desconectada")
  const semLoja = activeCompany.hasStore ? [] : [`E-commerce: ${lojaNova ? gapTitle([lojaNova]) : "sem loja conectada"}`]
  useAskScreenContext("Dashboards", [`Predefinidos: ${prontos.length}`, ...prontos.map((d) => `${d.title}: abre ${d.opens}`), ...semLoja, "Vendas: em breve, precisa de CRM", "Personalizados: em breve", "Dashboard com IA: em breve"])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Dashboards</h1>
        <p className="text-sm text-muted-foreground">Dados até {period.dataUntil}</p>
      </header>

      <div className="flex flex-col gap-3">
        <Panel title="Predefinidos" titleId="predefinidos">
          <ul className="-mx-3 flex flex-col divide-y divide-border/70">
            {prontos.map((d) => {
              const faltam = missingSources(connections, d.sources)
              return (
                <li key={d.id}>
                  {/* A linha inteira é o link (PD-046): nome e o que mostra, fontes, os números e "Abrir". */}
                  <Link
                    to={d.to}
                    className="group grid grid-cols-1 gap-x-8 gap-y-2 rounded-xl px-3 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-heading text-base font-semibold tracking-tight">{d.title}</span>
                      <span className="text-sm text-muted-foreground">{d.description}</span>
                      <span className="text-xs text-muted-foreground">{listaDeFontes(d.sources)}</span>
                      {/* Fonte fora do ar ou sincronizando (PD-030 · PD-043): os números são os últimos recebidos. */}
                      {faltam.length > 0 && <span className="text-xs text-destructive">{gapTitle(faltam)}</span>}
                    </span>
                    {/* Largura fixa por coluna: os números ficam alinhados de uma linha para a outra. */}
                    <span className="flex gap-6">
                      {d.numbers.map((n, i) => (
                        <span key={n.label} className={cn("flex flex-col", i === 0 ? "w-24" : "w-14")}>
                          <span className="text-sm font-semibold tabular-nums">{n.value}</span>
                          <span className="text-xs text-muted-foreground">{n.label}</span>
                        </span>
                      ))}
                    </span>
                    <span className="text-xs font-medium text-primary group-hover:underline">Abrir</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Panel>

        {/* O que ainda não abre: uma linha, sem cartão próprio (PD-046). O que chega depois vai numa lista em prosa
            com um "em breve" só; o "·" separa só o E-commerce sem loja (Q45 A). */}
        <p className="px-1 text-xs text-muted-foreground">
          Também:{" "}
          {!activeCompany.hasStore && (
            <>
              {lojaNova ? (
                <>E-commerce, {gapTitle([lojaNova])}</>
              ) : (
                <>
                  E-commerce, sem loja conectada (
                  <Link to="/integrations?categoria=ecommerce" className={LINK}>
                    Conectar loja
                  </Link>
                  )
                </>
              )}
              {" · "}
            </>
          )}
          Vendas (precisa de CRM), Personalizados e Dashboard com IA, em breve
        </p>
      </div>
    </div>
  )
}
