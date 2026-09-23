import { Coins } from "lucide-react"

import { useAgents } from "@/app/use-agents"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { findAgent } from "@/mocks/agents"
import { activeCompany } from "@/mocks/companies"
import { cn } from "@/lib/utils"

/** Saldo de créditos de IA (PRD § 22): franquia do plano, consumo por agente e histórico. Valores em hipótese. */
export function CreditsPill() {
  const { credits } = useAgents()
  const low = credits.balance < credits.franchise * 0.2
  const byAgent = Object.entries(
    credits.history.reduce<Record<string, number>>((acc, e) => {
      const k = e.agentId ? (findAgent(e.agentId)?.name ?? e.agentId) : (e.label ?? "Outros")
      acc[k] = (acc[k] ?? 0) + e.credits
      return acc
    }, {})
  ).sort((a, b) => b[1] - a[1])
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" size="sm" className={cn("tabular-nums", low && "border-amber-400 text-amber-800")} />}>
        <Coins data-icon="inline-start" />
        Créditos {credits.balance} de {credits.franchise}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <div className="flex flex-col gap-3 text-sm">
          <div className="flex flex-col gap-1">
            <span className="font-medium">
              {credits.balance} de {credits.franchise} créditos · renova {credits.renews}
            </span>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-primary" style={{ width: `${(100 * credits.balance) / credits.franchise}%` }} />
            </div>
            <span className="text-xs text-muted-foreground">
              Plano {activeCompany.plan} · franquia e consumo por agente são hipóteses do PRD, ainda em definição.
            </span>
            {low && <span className="text-xs text-amber-800">Saldo baixo: as próximas entregas podem não caber no mês.</span>}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Consumo no mês</span>
            <ul className="flex flex-col gap-0.5">
              {byAgent.map(([name, n]) => (
                <li key={name} className="flex justify-between gap-3 text-[13px]">
                  <span className="truncate">{name}</span>
                  <span className="text-muted-foreground tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
