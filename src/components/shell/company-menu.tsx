import { ChevronDown, Plus, Settings2 } from "lucide-react"
import { useMemo } from "react"
import { Link, useLocation } from "react-router"

import { useConta } from "@/app/use-conta"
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
import { PERFIL_LABEL } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"
import { COMPANIES, activeCompany, activeCompanyId, empresaAbertaId, empresaReal, pathForSwitch, switchCompany, type CompanyId } from "@/mocks/companies"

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
    // Com uma empresa real aberta a fila viva não é de exemplo nenhum (PD-078): os dois leem o que ficou guardado.
    for (const c of COMPANIES) out[c.id] = c.id === activeCompanyId && !empresaReal ? summarize(allItems, statusOf, isRuleActive, goals) : storedSummary(c.id)
    return out
  }, [allItems, statusOf, isRuleActive, goals])
  const conta = useConta()
  // Com login (PD-078): as empresas da pessoa, por espaço de trabalho, e os exemplos embaixo.
  const espacos = conta.modo === "dentro" ? (conta.eu?.espacos ?? (empresaReal ? [empresaReal.espaco] : [])) : null
  const nomeAberto = empresaReal?.nome ?? activeCompany.name

  const exemplos = COMPANIES.map((c) => {
    const r = resumo[c.id]
    return (
      <DropdownMenuRadioItem key={c.id} value={c.id} closeOnClick className="items-start py-2">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-medium">{c.name}</span>
          <span className="truncate text-xs text-muted-foreground">{espacos ? `Exemplo · ${c.segment.split(" · ")[0]}` : c.segment}</span>
          <span className={cn("text-xs", r.needsAction > 0 ? "text-foreground" : "text-muted-foreground")}>{summaryLine(r)}</span>
        </span>
      </DropdownMenuRadioItem>
    )
  })

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={`Empresa: ${nomeAberto}. Trocar de empresa`} className={cn("max-w-[14rem]", className)} />}>
        <span className="truncate">{nomeAberto}</span>
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[min(20rem,calc(100vw-1.5rem))]">
        <DropdownMenuRadioGroup
          value={empresaAbertaId}
          onValueChange={(v) => {
            if (v !== empresaAbertaId) switchCompany(v as string, pathForSwitch(pathname, search))
          }}
        >
          {espacos ? (
            <>
              {espacos.length === 0 ? (
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Empresas do espaço de trabalho</DropdownMenuLabel>
                  <DropdownMenuItem render={<Link to="/onboarding" />}>
                    <Plus aria-hidden />
                    Criar a sua empresa
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              ) : (
                espacos.map((espaco) => (
                  <DropdownMenuGroup key={espaco.id}>
                    <DropdownMenuLabel>{espacos.length > 1 ? espaco.nome : "Empresas do espaço de trabalho"}</DropdownMenuLabel>
                    {espaco.empresas.map((e) => (
                      <DropdownMenuRadioItem key={e.id} value={e.id} closeOnClick className="items-start py-2">
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="truncate font-medium">{e.nome}</span>
                          <span className="truncate text-xs text-muted-foreground">{[e.segmento, PERFIL_LABEL[e.perfil]].filter(Boolean).join(" · ")}</span>
                        </span>
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuGroup>
                ))
              )}
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>Exemplos</DropdownMenuLabel>
                {exemplos}
              </DropdownMenuGroup>
            </>
          ) : (
            <DropdownMenuGroup>
              <DropdownMenuLabel>Empresas do espaço de trabalho</DropdownMenuLabel>
              {exemplos}
            </DropdownMenuGroup>
          )}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to="/settings?secao=workspace" />}>
          <Settings2 aria-hidden />
          Gerenciar empresas
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
