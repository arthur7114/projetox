import { cn } from "@/lib/utils"

/** Barra de progresso de formação ("5 de 8 aulas"), com nome acessível próprio. Só para formação começada. */
export function CourseProgress({ done, total, label, className, barClassName, tone = "light" }: { done: number; total: number; label: string; className?: string; barClassName?: string; tone?: "light" | "navy" }) {
  const pct = total ? Math.round((100 * done) / total) : 0
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progresso de ${label}`}
        aria-valuetext={`${done} de ${total} aulas`}
        className={cn("h-1.5 w-20 overflow-hidden rounded-full", tone === "navy" ? "bg-white/15" : "border border-brand-slate/50 bg-background", barClassName)}
      >
        <span className={cn("block h-full rounded-full", tone === "navy" ? "bg-brand-aqua" : "bg-brand-cobalt")} style={{ width: `${pct}%` }} />
      </span>
      <span aria-hidden className={cn("text-xs whitespace-nowrap tabular-nums", tone === "navy" ? "text-white/70" : "text-muted-foreground")}>
        {done} de {total} aulas
      </span>
    </span>
  )
}
