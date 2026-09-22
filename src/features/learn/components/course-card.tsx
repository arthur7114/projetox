import { Check } from "lucide-react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { courseSeconds, fmtCourseDuration, type Course } from "@/mocks/learn"

import { courseHref, useCourseState } from "../learn-lib"
import { CategoryIcon } from "./category-icon"
import { CourseProgress } from "./course-progress"

/**
 * Card de formação (PRD v2 § 4: nome · descrição · categoria · aulas · duração · nível · progresso ·
 * começar/continuar). O cartão inteiro abre a formação (link estendido, DESIGN.md); o botão abre a
 * aula direto e fica acima do `after:` do link.
 */
export function CourseCard({ course: c }: { course: Course }) {
  const s = useCourseState(c)
  return (
    <Card size="sm" className="relative h-full gap-0 py-0 transition-shadow hover:shadow-md">
      <div className="flex h-20 items-start justify-between bg-muted/80 px-4 py-3">
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{c.category}</span>
        <CategoryIcon category={c.category} className="size-7 text-brand-navy/70" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-heading text-base leading-snug font-semibold tracking-tight">
          <Link to={courseHref(c)} className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring">
            {c.title}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
        <p className="text-xs text-muted-foreground">
          {s.total} aulas · {fmtCourseDuration(courseSeconds(c))} · {c.level}
        </p>
        {s.status === "em-andamento" && s.next && (
          <p className="line-clamp-1 text-xs">
            <span className="text-muted-foreground">Próxima: </span>
            {s.next.title}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          {s.status === "concluida" ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <Check aria-hidden className="size-3.5" />
              Concluída{s.completedAt ? ` · ${s.completedAt.replace(/ \d{4}$/, "")}` : ""}
            </span>
          ) : (
            <CourseProgress done={s.done} total={s.total} label={c.title} />
          )}
          <Button variant={s.status === "em-andamento" ? "default" : "outline"} size="xs" className="relative z-10" nativeButton={false} render={<Link to={s.cta.to} />} aria-label={`${s.cta.label}: ${c.title}`}>
            {s.cta.label}
          </Button>
        </div>
      </div>
    </Card>
  )
}
