import { Plug } from "lucide-react"
import { Link } from "react-router"

import { useConnections } from "@/app/use-connections"
import { Button } from "@/components/ui/button"
import { missingSources, type SourceId } from "@/lib/sources"
import { cn } from "@/lib/utils"
import { period } from "@/mocks/seed"

/**
 * Estado "sem conexão" de uma tela (PD-030): quando uma fonte de que a tela depende está fora do ar,
 * uma faixa tracejada diz qual, até quando há dado e leva a Integrações. Os dados abaixo continuam
 * (são os últimos recebidos), mas a faixa impede que sejam lidos como de hoje. Nada renderiza com
 * todas as fontes ativas.
 */
export function SourceGap({ sources, className }: { sources: SourceId[]; className?: string }) {
  const { connections } = useConnections()
  const faltam = missingSources(connections, sources)
  if (faltam.length === 0) return null
  const nomes = faltam.map((c) => c.name).join(" e ")
  return (
    <div role="status" className={cn("flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-2.5 text-sm", className)}>
      <span className="flex min-w-0 items-center gap-2">
        <Plug aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span>
          <span className="font-medium">
            {nomes} {faltam.length === 1 ? "desconectada" : "desconectadas"}.
          </span>{" "}
          <span className="text-muted-foreground">Os dados abaixo param em {period.dataUntil} e não atualizam até reconectar.</span>
        </span>
      </span>
      <Button variant="outline" size="xs" nativeButton={false} render={<Link to="/integrations" />}>
        Conectar {faltam.length === 1 ? faltam[0].name : "fontes"}
      </Button>
    </div>
  )
}
