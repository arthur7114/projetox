import { Building2, ChevronDown, Settings2 } from "lucide-react"
import { useMemo } from "react"
import { Link, useLocation } from "react-router"

import { useGoals } from "@/app/use-goals"
import { useTriage } from "@/app/use-triage"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { storedSummary, summarize, summaryLine, type CompanySummary } from "@/lib/company-summary"
import { cn } from "@/lib/utils"
import { COMPANIES, activeCompany, activeCompanyId, pathForSwitch, switchCompany, type CompanyId } from "@/mocks/companies"

/**
 * Seletor de empresa com resumo (PD-041). Cada empresa diz quanto precisa de ação e quantas metas estão
 * fora, para a agência saber por onde começar sem abrir uma por uma. A empresa ativa lê a fila viva; a
 * outra, o que ficou guardado para ela neste navegador — a mesma conta nas duas (lib/company-summary.ts).
 * Trocar recarrega no mesmo módulo; um detalhe volta à lista (PD-042).
 */
export function CompanyMenu({ className }: { className?: string }) {
  const { allItems, statusOf } = useTriage()
  const { goals, isRuleActive } = useGoals()
  const { pathname, search } = useLocation()
  const resumo = useMemo(() => {
    const out = {} as Record<CompanyId, CompanySummary>
    for (const c of COMPANIES) out[c.id] = c.id === activeCompanyId ? summarize(allItems, statusOf, isRuleActive, goals) : storedSummary(c.id)
    return out
  }, [allItems, statusOf, isRuleActive, goals])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={`Empresa: ${activeCompany.name}. Trocar de empresa`} className={cn("max-w-[14rem]", className)} />}>
        <span className="truncate">{activeCompany.name}</span>
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[min(20rem,calc(100vw-1.5rem))]">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Empresas do espaço de trabalho</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={activeCompanyId}
            onValueChange={(v) => {
              if (v !== activeCompanyId) switchCompany(v as CompanyId, pathForSwitch(pathname, search))
            }}
          >
            {COMPANIES.map((c) => {
              const s = resumo[c.id]
              return (
                <DropdownMenuRadioItem key={c.id} value={c.id} closeOnClick className="items-start py-2">
                  <Building2 aria-hidden className="mt-0.5 text-muted-foreground" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate font-medium">{c.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{c.segment}</span>
                    <span className={cn("text-xs", s.needsAction > 0 ? "text-foreground" : "text-muted-foreground")}>{summaryLine(s)}</span>
                  </span>
                </DropdownMenuRadioItem>
              )
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to="/settings?secao=workspace" />}>
          <Settings2 aria-hidden />
          Gerenciar empresas
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
