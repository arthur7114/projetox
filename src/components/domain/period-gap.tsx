import { CalendarClock } from "lucide-react"

import { PERIODS_WITH_DATA, useAskContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { period } from "@/mocks/seed"

/**
 * Período sem dado (PD-033). O seletor do header oferecia quatro períodos e nenhum número mudava —
 * um controle falso (critique geral · 2026-09-22). Agora, escolher um período que o protótipo não
 * responde mostra esta faixa e um caminho de volta; o período do seed não renderiza nada.
 */
export function PeriodGap({ className }: { className?: string }) {
  const { header, setHeader } = useAskContext()
  if (PERIODS_WITH_DATA.includes(header.period)) return null
  return (
    <div role="status" className={cn("flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-2.5 text-sm", className)}>
      <span className="flex min-w-0 items-center gap-2">
        <CalendarClock aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span>
          <span className="font-medium">Sem dado para {header.period}.</span>{" "}
          <span className="text-muted-foreground">Os números abaixo são de {period.label}, o único período com dado neste protótipo.</span>
        </span>
      </span>
      <Button variant="outline" size="xs" onClick={() => setHeader({ period: period.label })}>
        Voltar para {period.label}
      </Button>
    </div>
  )
}
