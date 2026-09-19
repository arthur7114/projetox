import { ArrowRight } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

// Cabeçalho de seção da Home: título curto, meta à direita, link opcional.
export function SectionHeader({
  title,
  meta,
  action,
  emphasis = false,
}: {
  title: string
  meta?: ReactNode
  action?: { label: string; to: string }
  emphasis?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2
        className={
          emphasis
            ? "text-lg font-semibold tracking-tight"
            : "text-sm font-medium text-muted-foreground"
        }
      >
        {title}
      </h2>
      <div className="flex items-baseline gap-3 text-xs text-muted-foreground">
        {meta}
        {action && (
          <Link to={action.to} className="inline-flex items-center gap-1 font-medium text-foreground hover:underline">
            {action.label}
            <ArrowRight aria-hidden className="size-3" />
          </Link>
        )}
      </div>
    </div>
  )
}
