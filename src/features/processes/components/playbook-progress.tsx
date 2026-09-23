import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

// Trilho de 6px com limite visível (WCAG 1.4.11), como a barra de Formações: o trilho do Rhea é `bg-muted` e
// some sobre o papel. O `Progress` desenha o próprio trilho, então o ajuste vai por seletor de descendente.
const BAR = "min-w-16 flex-1 gap-0 [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:border [&_[data-slot=progress-track]]:border-brand-slate/50 [&_[data-slot=progress-track]]:bg-background"

/** Progresso de playbook ("4 de 12 itens"), com nome acessível próprio. Só para playbook começado. */
export function PlaybookProgress({ done, total, label, className }: { done: number; total: number; label: string; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <Progress value={done} max={total} aria-label={`Progresso de ${label}`} aria-valuetext={`${done} de ${total} itens`} className={BAR} />
      <span aria-hidden className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
        {done} de {total} itens
      </span>
    </div>
  )
}
