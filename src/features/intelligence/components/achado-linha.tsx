import type { ReactNode } from "react"
import { Link } from "react-router"

import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { dadoDoAchado, desde, ROTULO_DA_SEVERIDADE } from "@/features/intelligence/achado-texto"
import type { Achado } from "@/lib/conta/dados"
import type { Vocabulario } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"

/**
 * Um achado da empresa real numa lista (Início · Achados · rail da campanha): marca de severidade, título que leva ao
 * detalhe, entidade e desde quando, e a linha de dado (PD-016). `acoes` fica à direita (o "⋯" da triagem).
 */
export function AchadoLinha({ a, vocabulario, moeda, acoes, nota, className }: { a: Achado; vocabulario: Vocabulario; moeda: string; acoes?: ReactNode; nota?: ReactNode; className?: string }) {
  return (
    <li className={cn("flex items-start gap-3 py-3 first:pt-0 last:pb-0", className)}>
      <SeverityMark severity={a.severidade} className="mt-0.5 size-5 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Link to={`/intelligence/${a.id}`} className="w-fit font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          {a.titulo}
        </Link>
        <span className="text-xs text-muted-foreground">
          <span className="sr-only">Severidade {ROTULO_DA_SEVERIDADE[a.severidade].toLowerCase()}. </span>
          {a.entidade} · {desde(a)}
        </span>
        <span className="text-xs text-muted-foreground">dado: {dadoDoAchado(a, vocabulario, moeda)}</span>
        {nota}
      </div>
      {acoes && <div className="shrink-0">{acoes}</div>}
    </li>
  )
}
