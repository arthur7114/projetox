import { MoreHorizontal, Sparkles } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"

import { useConnections } from "@/app/use-connections"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { formatCommerce } from "@/features/commerce/format-commerce"
import { useDashboards } from "@/features/dashboards/use-dashboards"
import { formatMetric } from "@/features/performance/format-metric"
import { crmOf, gapTitle, missingSources, type SourceId } from "@/lib/sources"
import { cn } from "@/lib/utils"
import { aggregateProducts, products } from "@/mocks/commerce"
import { activeCompany, vocab } from "@/mocks/companies"
import { CUSTO_DASHBOARD, creditos } from "@/mocks/credits"
import { crmFunnel } from "@/mocks/crm"
import { builtInDashboards } from "@/mocks/dashboards"
import { PLATFORMS, aggregate, campaigns, period } from "@/mocks/performance"
import { kpis } from "@/mocks/seed"

type Dashboard = {
  id: string
  /** Tipo do PRD (Marketing · Mídia paga · Geração de demanda · E-commerce). */
  title: string
  description: string
  /** Para quem serve (PD-070). */
  forWhom: string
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
      forWhom: "Para quem acompanha a verba da mídia",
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
      forWhom: "Para quem opera as campanhas no dia a dia",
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
      forWhom: "Para quem responde pela geração de demanda",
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
      forWhom: "Para quem cuida da loja",
      sources: ["shopify", "ga4"],
      to: "/commerce",
      opens: "E-commerce (Visão geral)",
      numbers: [
        { value: formatCommerce("revenue", loja.revenue), label: "receita" },
        { value: formatCommerce("orders", loja.orders), label: "pedidos" },
      ],
    })
  // Predefinidos novos (PD-070), montados com as peças da biblioteca: abrem o Dashboard (16.1).
  const numeros: Record<string, { value: string; label: string }[]> = {
    "meta-vs-google": PLATFORMS.map((p) => ({ value: formatMetric("spend", aggregate(campaigns.filter((c) => c.platform === p)).spend), label: p })),
    "pago-organico": [kpiLabel("sessions"), kpiLabel("followers")],
    "campanhas-vendem": [{ value: formatMetric("roas", midia.roas), label: "ROAS" }, { value: formatMetric("conversions", midia.conversions), label: vocab.resultados }],
    "campanhas-convertem": [{ value: formatMetric("conversions", midia.conversions), label: vocab.resultados }, { value: formatMetric("cpl", midia.cpl), label: vocab.custo }],
    criativos: [{ value: formatMetric("ctr", midia.ctr), label: "CTR" }, kpiLabel("frequency")],
    produtos: [{ value: formatCommerce("revenue", loja.revenue), label: "receita" }, { value: String(products.length), label: "produtos" }],
    vendas: [{ value: kpiLabel("vendas").value, label: "vendas" }, { value: kpiLabel("custoVenda").value, label: "por venda" }],
  }
  const fontesDe: Record<string, SourceId[]> = { "pago-organico": ["ga4", "meta", "google"], produtos: ["shopify", "ga4"], vendas: ["rdcrm", "meta", "google"] }
  for (const d of builtInDashboards())
    lista.push({ id: d.id, title: d.title, description: d.description, forWhom: d.forWhom ?? "", sources: fontesDe[d.id] ?? ["meta", "google"], to: `/dashboards/${d.id}`, opens: d.title, numbers: numeros[d.id] ?? [] })
  return lista
}

/** Número de um KPI do Início para a linha do dashboard ("48.300 seguidores"). */
function kpiLabel(id: string) {
  const k = kpis.find((x) => x.id === id)
  return { value: k?.value ?? "—", label: (k?.label ?? id).toLowerCase() }
}

const LINK = "rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"

// Dashboards (PRD › 2.1 · PD-070 · contrato 16): central do submenu Inteligência. Os predefinidos dizem o que mostram e
// para quem servem; os quatro de antes abrem os exploradores, os novos abrem o Dashboard (16.1). Personalizados são os
// que a pessoa pediu à IA (16.2). O que precisa de conector que a empresa não tem fica na linha "Também" (PD-074).
export function DashboardsScreen() {
  const { connections } = useConnections()
  const { custom, remove, restore } = useDashboards()
  const navigate = useNavigate()
  const [nota, setNota] = useState<{ texto: string; desfazer?: () => void } | null>(null)
  const criarRef = useRef<HTMLAnchorElement>(null)
  const prontos = predefinidos()
  const lojaNova = activeCompany.hasStore ? undefined : connections.find((c) => c.domain === "E-commerce" && c.status !== "Desconectada")
  const crm = crmOf(connections)
  const semLoja = activeCompany.hasStore ? [] : [`E-commerce: ${lojaNova ? gapTitle([lojaNova]) : "sem loja conectada"}`]
  useAskScreenContext("Dashboards", [`Predefinidos: ${prontos.length}`, ...prontos.map((d) => `${d.title}: ${d.description}`), ...semLoja, ...(crmFunnel ? [] : ["Vendas: precisa de CRM (adicional)"]), `Personalizados: ${custom.length}`, `Criar dashboard: ${creditos(CUSTO_DASHBOARD)} por dashboard gerado`])

  useEffect(() => {
    if (!nota) return
    const t = setTimeout(() => setNota(null), nota.desfazer ? 8000 : 4000)
    return () => clearTimeout(t)
  }, [nota])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Dashboards</h1>
          <p className="text-sm text-muted-foreground">Dados até {period.dataUntil}</p>
        </div>
        <Link to="/dashboards/novo" ref={criarRef} className={cn(buttonVariants({ size: "sm" }))}>
          <Sparkles data-icon="inline-start" />
          Criar dashboard
        </Link>
        <StatusNote message={nota?.texto ?? null} action={nota?.desfazer ? { label: "Desfazer", onClick: nota.desfazer } : null} focusAfterAction={criarRef} />
      </header>

      <div className="flex flex-col gap-6">
        <Panel title="Predefinidos" titleId="predefinidos">
          <ul className="-mx-3 flex flex-col divide-y divide-border/70">
            {prontos.map((d) => {
              const faltam = missingSources(connections, d.sources)
              return (
                <li key={d.id}>
                  {/* A linha inteira é o link (PD-046): nome e o que mostra, para quem, fontes, os números e "Abrir". */}
                  <Link
                    to={d.to}
                    className="group grid grid-cols-1 gap-x-8 gap-y-2 rounded-xl px-3 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-heading text-base font-semibold tracking-tight">{d.title}</span>
                      <span className="text-sm text-muted-foreground">{d.description}</span>
                      <span className="text-xs text-muted-foreground">
                        {d.forWhom} · {listaDeFontes(d.sources)}
                      </span>
                      {faltam.length > 0 && <span className="text-xs text-destructive">{gapTitle(faltam)}</span>}
                    </span>
                    <span className="flex gap-6">
                      {d.numbers.map((n, i) => (
                        <span key={n.label} className={cn("flex flex-col", i === 0 ? "w-24" : "w-20")}>
                          <span className="text-sm font-semibold tabular-nums">{n.value}</span>
                          <span className="truncate text-xs text-muted-foreground">{n.label}</span>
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

        <Panel title={custom.length ? `Personalizados · ${custom.length}` : "Personalizados"} titleId="personalizados">
          {custom.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Descreva o que quer ver e a IA monta. {creditos(CUSTO_DASHBOARD)} por dashboard gerado.{" "}
              <Link to="/dashboards/novo" className={LINK}>
                Criar dashboard
              </Link>
            </p>
          ) : (
            <ul className="-mx-3 flex flex-col divide-y divide-border/70">
              {custom.map((d, index) => (
                <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-xl px-3 py-3 hover:bg-muted/60">
                  <Link to={`/dashboards/${d.id}`} className="flex min-w-0 flex-col gap-0.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="font-heading text-base font-semibold tracking-tight">{d.title}</span>
                    <span className="truncate text-sm text-muted-foreground">“{d.prompt ?? d.description}”</span>
                    <span className="text-xs text-muted-foreground">
                      {d.widgets.length} {d.widgets.length === 1 ? "peça" : "peças"} · criado em {d.createdAt ?? "21 set"}
                    </span>
                  </Link>
                  <span className="flex items-center gap-1">
                    <Link to={`/dashboards/${d.id}`} className={cn(buttonVariants({ variant: "ghost", size: "xs" }))}>
                      Abrir
                    </Link>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label={`Mais ações para ${d.title}`} />}>
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => navigate(`/dashboards/novo?de=${d.id}`)}>Pedir mudança</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(`/reports?novo=1&dashboard=${encodeURIComponent(d.id)}`)}>Enviar como relatório</DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => {
                            remove(d.id)
                            setNota({ texto: `“${d.title}” excluído.`, desfazer: () => (restore(d, index), setNota(null)) })
                          }}
                        >
                          Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* O que precisa de conector: uma linha, sem cartão próprio (PD-046 · PD-074). */}
        {(!activeCompany.hasStore || !crmFunnel) && (
          <p className="px-1 text-xs text-muted-foreground">
            Também:{" "}
            {!activeCompany.hasStore && (
              <>
                {lojaNova ? (
                  <>E-commerce, {gapTitle([lojaNova])}</>
                ) : (
                  <>
                    E-commerce e Produtos precisam de loja, adicional (
                    <Link to="/integrations?categoria=ecommerce" className={LINK}>
                      Conectar loja
                    </Link>
                    )
                  </>
                )}
                {!crmFunnel && " · "}
              </>
            )}
            {!crmFunnel && (
              <>
                {crm ? (
                  <>Vendas, {gapTitle([crm])}</>
                ) : (
                  <>
                    Vendas precisa de CRM, adicional (
                    <Link to="/integrations?categoria=crm" className={LINK}>
                      Conectar CRM
                    </Link>
                    )
                  </>
                )}
              </>
            )}
          </p>
        )}
      </div>
    </div>
  )
}
