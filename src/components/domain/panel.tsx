import type { ReactNode } from "react"

import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

/**
 * Seção do painel. Com cartão (padrão) é a unidade de leitura sobre o canvas Cloud; `flat` deixa
 * a seção direto no canvas, com o mesmo título — para conteúdo secundário, para a página não virar
 * uma pilha de caixas iguais (PD-024). Com título vira região nomeada.
 */
export function Panel({
  title,
  titleId,
  meta,
  children,
  className,
  contentClassName,
  flat = false,
}: {
  title?: ReactNode
  titleId?: string
  meta?: ReactNode
  children: ReactNode
  className?: string
  contentClassName?: string
  flat?: boolean
}) {
  const head = title && (
    <div className={cn("flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1", !flat && "px-(--card-spacing)")}>
      <h2 id={titleId} className="font-heading text-base font-semibold tracking-tight">
        {title}
      </h2>
      {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
    </div>
  )
  if (flat) {
    return (
      <section aria-labelledby={title && titleId ? titleId : undefined} className={cn("flex min-w-0 flex-col gap-3", className)}>
        {head}
        <div className={contentClassName}>{children}</div>
      </section>
    )
  }
  return (
    <Card role={title && titleId ? "region" : undefined} aria-labelledby={title && titleId ? titleId : undefined} className={cn("min-w-0 gap-3", className)}>
      {head}
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  )
}
