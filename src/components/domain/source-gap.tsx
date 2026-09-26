import { Plug } from "lucide-react"
import { Link } from "react-router"

import { useConnections } from "@/app/use-connections"
import { buttonVariants } from "@/components/ui/button"
import { connectHref, connectLabel, gapTitle, inFirstSync, missingSources, type SourceId } from "@/lib/sources"
import { cn } from "@/lib/utils"
import { period } from "@/mocks/seed"

/**
 * Estado "sem conexão" de uma tela (PD-030): quando uma fonte de que a tela depende está fora do ar,
 * uma faixa tracejada diz qual, até quando há dado e leva ao conectar dela (PD-043). Os dados abaixo
 * continuam (são os últimos recebidos), mas a faixa impede que sejam lidos como de hoje. Em primeira
 * sincronização (conta trocada, Q33 A) a faixa diz que o número abaixo ainda é da conta anterior.
 * Nada renderiza com todas as fontes ativas.
 */
export function SourceGap({ sources, className }: { sources: SourceId[]; className?: string }) {
  const { connections, failureOf } = useConnections()
  const faltam = missingSources(connections, sources)
  if (faltam.length === 0) return null
  const sincronizando = faltam.every(inFirstSync)
  // Erro de sincronização tem nova tentativa marcada (PD-055): a frase diz quando, em vez de "até reconectar".
  const tentativa = faltam.every((c) => c.status === "Erro") ? faltam.map((c) => failureOf(c.id)?.nextAttempt).find(Boolean) : undefined
  return (
    <div role="status" className={cn("flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-2.5 text-sm", className)}>
      <span className="flex min-w-0 items-center gap-2">
        <Plug aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span>
          <span className="font-medium">{gapTitle(faltam)}.</span>{" "}
          <span className="text-muted-foreground">
            {sincronizando
              ? `Os dados abaixo são da conta anterior e param em ${period.dataUntil}; os da conta nova chegam quando a sincronização terminar.`
              : tentativa
                ? `Os dados abaixo param em ${period.dataUntil}. Nova tentativa às ${tentativa}.`
                : `Os dados abaixo param em ${period.dataUntil} e não atualizam até reconectar.`}
          </span>
        </span>
      </span>
      <Link to={connectHref(faltam)} className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
        {connectLabel(faltam)}
      </Link>
    </div>
  )
}
