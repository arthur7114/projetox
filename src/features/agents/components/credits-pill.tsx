import { Coins } from "lucide-react"
import { Link } from "react-router"

import { useAgents } from "@/app/use-agents"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { findAgent } from "@/mocks/agents"
import { PLANO } from "@/mocks/team"
import { cn } from "@/lib/utils"

/** Saldo de créditos de IA do plano da conta (PRD § 22 · PD-053 · PD-057): franquia, consumo por agente e saldo baixo. */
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
            <span className="text-xs text-muted-foreground">Plano {PLANO.nome}, com as duas empresas.</span>
            {low && <span className="text-xs text-amber-800">Saldo baixo: as próximas entregas podem não caber no mês.</span>}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Consumo no mês</span>
            <ul className="flex flex-col gap-0.5">
              {byAgent.map(([name, n]) => (
                <li key={name} className="flex justify-between gap-3 text-[13px]">
                  <span className="truncate">{name}</span>
                  <span className="text-muted-foreground tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link to="/settings?secao=billing" className="self-start rounded-sm text-xs font-medium underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Solicitar créditos adicionais
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}
