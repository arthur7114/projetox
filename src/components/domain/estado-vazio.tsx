import type { ReactNode } from "react"

import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { cn } from "@/lib/utils"

/** A forma do conteúdo que vai aparecer ali: o vazio guarda o lugar da tela em vez de virar uma caixa genérica. */
export type FormaDoVazio = "tabela" | "grade" | "grafico" | "lista"

/** O contorno do que vai aparecer, parado e apagado (sem brilho: não está carregando), sumindo para baixo. */
function Contorno({ forma }: { forma: FormaDoVazio }) {
  // Some para baixo e abre uma clareira no meio, onde a mensagem fica legível.
  const mascara =
    "[mask-image:linear-gradient(to_bottom,#000_10%,transparent_90%),radial-gradient(ellipse_55%_45%_at_50%_55%,transparent_35%,#000_85%)] [mask-composite:intersect]"
  if (forma === "grade")
    return (
      <div aria-hidden className={cn("absolute inset-0 -z-10 grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-4", mascara)}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3">
            <div className="aspect-[4/5] rounded-lg bg-muted" />
            <div className="h-2.5 w-2/3 rounded bg-muted" />
            <div className="h-2.5 w-1/3 rounded bg-muted" />
          </div>
        ))}
      </div>
    )
  if (forma === "grafico")
    return (
      <div aria-hidden className={cn("absolute inset-0 -z-10 flex flex-col justify-between px-4 py-6", mascara)}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-px w-full bg-chart-grid" />
        ))}
      </div>
    )
  return (
    <div aria-hidden className={cn("absolute inset-0 -z-10 flex flex-col", mascara)}>
      {forma === "tabela" && <div className="h-8 w-full bg-muted/50" />}
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="flex h-9 items-center gap-6 border-b border-border/50 px-4">
          <div className="h-2.5 w-1/4 rounded bg-muted" />
          {forma === "tabela" ? (
            <>
              <div className="ml-auto h-2.5 w-12 rounded bg-muted" />
              <div className="h-2.5 w-12 rounded bg-muted" />
              <div className="h-2.5 w-12 rounded bg-muted" />
            </>
          ) : (
            <div className="h-2.5 w-1/3 rounded bg-muted/70" />
          )}
        </div>
      ))}
    </div>
  )
}

/**
 * O estado vazio (direção visual › 3.9 · PD-162): título 16/600, uma frase de 14 em meta até 48ch e uma ação primária; a
 * única ilustração são as três barras da marca em névoa, 40px (nunca robô nem desenho genérico). Com `forma`, o
 * contorno apagado do que vai aparecer guarda a geometria da tela atrás da mensagem. Três casos: primeira vez (o que
 * vai aparecer e a ação que leva lá), filtro sem resultado (limpar o filtro) e sem fonte, que é o `SourceGap` tracejado
 * (PD-030), não este. O vazio não repete o título da tela.
 */
export function EstadoVazio({
  titulo,
  children,
  acao,
  forma,
  nivel = 2,
  className,
}: {
  titulo: string
  /** A frase: o que vai aparecer aqui ou por que está vazio. */
  children?: ReactNode
  /** Uma ação, a primária (ou "Limpar filtro" em outline). */
  acao?: ReactNode
  forma?: FormaDoVazio
  nivel?: 2 | 3
  className?: string
}) {
  const Titulo = nivel === 3 ? "h3" : "h2"
  return (
    <div data-slot="estado-vazio" className={cn("relative isolate overflow-hidden rounded-xl", forma && "min-h-72", className)}>
      {forma && <Contorno forma={forma} />}
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <BarrasDaMarca modo="parado" className="size-10" />
        <div className="flex flex-col items-center gap-1">
          <Titulo className="text-base/6 font-semibold tracking-[-0.01em]">{titulo}</Titulo>
          {children && <p className="max-w-[48ch] text-sm text-muted-foreground">{children}</p>}
        </div>
        {acao && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{acao}</div>}
      </div>
    </div>
  )
}
