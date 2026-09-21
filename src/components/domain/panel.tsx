import type { ReactNode } from "react"

import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

/**
 * Cartão de painel (Início · Desempenho · E-commerce): Card do Rhea com cabeçalho opcional de
 * título quieto + meta à direita. É a unidade de leitura sobre o canvas Cloud. Com título vira
 * região nomeada (`role="region"` + `aria-labelledby`), o equivalente de um <section> com h2.
 */
export function Panel({
  title,
  titleId,
  meta,
  children,
  className,
  contentClassName,
}: {
  title?: ReactNode
  titleId?: string
  meta?: ReactNode
  children: ReactNode
  className?: string
  contentClassName?: string
}) {
  return (
    <Card role={title && titleId ? "region" : undefined} aria-labelledby={title && titleId ? titleId : undefined} className={cn("min-w-0 gap-3", className)}>
      {title && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-(--card-spacing)">
          <h2 id={titleId} className="text-sm font-medium text-muted-foreground">
            {title}
          </h2>
          {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
        </div>
      )}
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  )
}
