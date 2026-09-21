import { ArrowRight } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

// Cabeçalho de seção da Home: título curto, meta à direita, link opcional.
// `id` nomeia a <section aria-labelledby> que a envolve.
export function SectionHeader({
  id,
  title,
  meta,
  action,
  emphasis = false,
}: {
  id: string
  title: string
  meta?: ReactNode
  action?: { label: string; to: string }
  emphasis?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2
        id={id}
        className={
          emphasis
            ? "text-lg font-semibold tracking-tight"
            : "font-sans text-sm font-medium text-muted-foreground"
        }
      >
        {title}
      </h2>
      <div className="flex items-baseline gap-3 text-xs text-muted-foreground">
        {meta}
        {action && (
          <Link
            to={action.to}
            className="-my-1 inline-flex min-h-6 items-center gap-1 rounded-md px-1 font-medium text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {action.label}
            <ArrowRight aria-hidden className="size-3" />
          </Link>
        )}
      </div>
    </div>
  )
}
