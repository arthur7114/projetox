import { CalendarClock } from "lucide-react"

import { useAskContext } from "@/components/shell/ask-context"
import { useComparison } from "@/components/shell/use-comparison"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { period } from "@/mocks/seed"

const PERIODS_WITH_DATA = [period.label]
const GAP = "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-2.5 text-sm"

/**
 * Período ou comparação sem dado (PD-033). O seletor do header oferecia quatro períodos e nenhum número
 * mudava — um controle falso (critique geral · 2026-09-22). Escolher um período que o seed não responde
 * mostra esta faixa e um caminho de volta. Com `comparison`, a tela que mostra variação também avisa
 * quando a comparação escolhida não tem dado (o Δ some pelo `useComparison`). Sem lacuna, nada renderiza.
 */
export function PeriodGap({ comparison = false, className }: { comparison?: boolean; className?: string }) {
  const { header, setHeader } = useAskContext()
  const { semDado } = useComparison()
  const semPeriodo = !PERIODS_WITH_DATA.includes(header.period)
  if (!semPeriodo && !(comparison && semDado)) return null
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {semPeriodo && (
        <div role="status" className={GAP}>
          <span className="flex min-w-0 items-center gap-2">
            <CalendarClock aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <span>
              <span className="font-medium">Sem dado para {header.period}.</span>{" "}
              <span className="text-muted-foreground">Os números abaixo são de {period.label}.</span>
            </span>
          </span>
          <Button variant="outline" size="xs" onClick={() => setHeader({ period: period.label })}>
            Voltar para {period.label}
          </Button>
        </div>
      )}
      {comparison && semDado && (
        <div role="status" className={GAP}>
          <span className="flex min-w-0 items-center gap-2">
            <CalendarClock aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <span>
              <span className="font-medium">Sem dado do mesmo período de 2025.</span>{" "}
              <span className="text-muted-foreground">Os números abaixo aparecem sem variação.</span>
            </span>
          </span>
          <Button variant="outline" size="xs" onClick={() => setHeader({ comparison: "vs período anterior" })}>
            Comparar com o período anterior
          </Button>
        </div>
      )}
    </div>
  )
}
