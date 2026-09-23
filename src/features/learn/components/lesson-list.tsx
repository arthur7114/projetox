import { CheckCircle2, Circle, PlayCircle } from "lucide-react"
import { Link } from "react-router"

import { useLearn } from "@/app/use-learn"
import { fmtClock, type Course } from "@/mocks/learn"
import { cn } from "@/lib/utils"

import { lessonHref } from "../learn-lib"

/**
 * Conteúdo da formação por módulo. Usado no detalhe (09.1) e no trilho do player (09.2): cada aula é
 * link para o player, com estado por forma e texto (concluída · próxima · a fazer), não só cor.
 */
export function LessonList({ course: c, currentId, nextId, compact }: { course: Course; currentId?: string; nextId?: string | null; compact?: boolean }) {
  const { isDone } = useLearn()
  // Numeração contínua na formação (aula 6 é a 6ª, não a 3ª do módulo 2).
  const offset = c.modules.map((_, i) => c.modules.slice(0, i).reduce((a, m) => a + m.lessons.length, 0))
  return (
    <ol className="flex flex-col gap-4">
      {c.modules.map((m, mi) => (
        <li key={m.title} className="flex flex-col gap-1">
          {/* Título do grupo em caixa de frase: caixa alta fica para cabeçalho de coluna (PD-046 · eyebrow). */}
          <h3 className="text-xs font-medium text-muted-foreground">
            Módulo {mi + 1} · {m.title}
          </h3>
          <ol className="flex flex-col">
            {m.lessons.map((x, li) => {
              const n = offset[mi] + li + 1
              const done = isDone(c.id, x.id)
              const current = x.id === currentId
              const next = !done && x.id === nextId
              const Icon = done ? CheckCircle2 : next || current ? PlayCircle : Circle
              const state = done ? "concluída" : current ? "em reprodução" : next ? "próxima" : "a fazer"
              return (
                <li key={x.id}>
                  <Link
                    to={lessonHref(c, x)}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "-mx-2 grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-2 rounded-xl px-2 py-2 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                      current && "bg-accent"
                    )}
                  >
                    <Icon aria-hidden className={cn("mt-0.5 size-4", done ? "text-emerald-700" : next || current ? "text-brand-cobalt" : "text-brand-slate")} />
                    <span className="flex min-w-0 flex-col">
                      <span className={cn("leading-snug", current && "font-medium")}>
                        <span className="text-muted-foreground tabular-nums">{n}.</span> {x.title}
                      </span>
                      {!compact && <span className="line-clamp-1 text-xs text-muted-foreground">{x.summary}</span>}
                      <span className="sr-only">· {state}</span>
                    </span>
                    <span className="flex flex-col items-end text-xs text-muted-foreground tabular-nums">
                      {fmtClock(x.seconds)}
                      {next && !current && <span className="font-medium text-brand-cobalt">próxima</span>}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>
        </li>
      ))}
    </ol>
  )
}
