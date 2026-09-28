import { ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import { Link, NavLink } from "react-router"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { PeriodGap } from "@/components/domain/period-gap"
import { SourceGap } from "@/components/domain/source-gap"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { period, store } from "@/mocks/commerce"

/** Abas do E-commerce (Q67 A · PD-075): a Visão geral é o Explorador de antes. */
const COMMERCE_TABS = [
  { to: "/commerce", label: "Visão geral", end: true },
  { to: "/commerce/produtos", label: "Produtos" },
  { to: "/commerce/clientes", label: "Clientes" },
  { to: "/commerce/auditoria", label: "Auditoria" },
] as const

/** Caminho de volta do E-commerce, que é um dos Dashboards (PD-065). */
export function CommerceBreadcrumb() {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
      <Link to="/dashboards" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        Dashboards
      </Link>
      <ChevronRight aria-hidden className="size-3" />
      <span aria-current="page" className="text-foreground">
        E-commerce
      </span>
    </nav>
  )
}

/**
 * Cabeçalho comum das quatro abas (contrato 03): caminho de volta, título, fontes, abas e as faixas de lacuna
 * (período e fonte). `children` é a barra de controles da Visão geral.
 */
export function CommerceHeader({ children, sources = ["shopify", "ga4"] }: { children?: ReactNode; sources?: ("shopify" | "ga4")[] }) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <CommerceBreadcrumb />
          <h1 className="font-heading text-3xl font-semibold tracking-tight">E-commerce</h1>
          <p className="text-sm text-muted-foreground">
            {store.connections.join(" e ")} · dados até {period.dataUntil}
          </p>
        </div>
        <ExplorerSubNav label="E-commerce">
          {COMMERCE_TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={"end" in t} className={({ isActive }) => (isActive ? SUBNAV_ACTIVE : SUBNAV_ITEM)}>
              {t.label}
            </NavLink>
          ))}
        </ExplorerSubNav>
      </div>
      <PeriodGap comparison />
      <SourceGap sources={sources} />
      {children}
    </header>
  )
}
