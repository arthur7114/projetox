import { Award, Check, ChevronRight, Download, Lock, RotateCcw } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { courseSeconds, findCourse, fmtCourseDuration, lessonPosition } from "@/mocks/learn"
import { assets } from "@/mocks/misc"

import { CategoryIcon } from "./components/category-icon"
import { CertificateDialog } from "./components/certificate-dialog"
import { CourseProgress } from "./components/course-progress"
import { LessonList } from "./components/lesson-list"
import { downloadPlaybook, STATUS_LABEL, useCourseState } from "./learn-lib"
import { useClearLastChange } from "./use-clear-last-change"

// 09.1 Formação (screen-contracts.md › 09.1 · PD-035): módulos e aulas, progresso, certificado,
// playbooks da formação. Continuar leva à próxima aula não concluída, não à primeira.
export function CourseDetailScreen() {
  const { courseId } = useParams()
  const c = findCourse(courseId)
  useAskScreenContext("Formações", c ? [`Formação: ${c.title}`, c.category] : ["Formação não encontrada"])
  if (!c)
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Formação não encontrada</h1>
        <Link to="/learn" className="text-sm font-medium underline">
          Voltar para Formações
        </Link>
      </div>
    )
  return <CourseDetail key={c.id} courseId={c.id} />
}

function CourseDetail({ courseId }: { courseId: string }) {
  const c = findCourse(courseId)!
  const s = useCourseState(c)
  const { restart, lastChange, markDownloaded, downloadedOf } = useLearn()
  const [cert, setCert] = useState(false)
  useClearLastChange()
  const playbooks = assets.filter((a) => a.relatedCourse === c.id)
  const pos = s.next ? lessonPosition(c, s.next.id) : null
  const restantes = s.total - s.done

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/learn" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Formações
          </Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="truncate text-foreground">
            {c.title}
          </span>
        </nav>
        <span className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          <CategoryIcon category={c.category} className="size-3.5" />
          {c.category}
        </span>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{c.title}</h1>
        <p className="max-w-[70ch] text-sm text-muted-foreground">{c.description}</p>
        <p className="text-sm">
          {s.total} aulas · {fmtCourseDuration(courseSeconds(c))} · {c.level} · com {c.instructor}
        </p>
        <StatusNote message={lastChange} />
      </header>

      <div className="@container">
        <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-6 @4xl:col-span-8">
            <Panel title="Conteúdo" titleId="conteudo" meta={`${c.modules.length} ${c.modules.length === 1 ? "módulo" : "módulos"} · ${s.total} aulas`}>
              <LessonList course={c} nextId={s.next?.id} />
            </Panel>

            <Panel flat title="O que você vai aprender" titleId="aprender">
              <ul className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {c.outcomes.map((o) => (
                  <li key={o} className="flex items-start gap-2">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                    {o}
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel flat title="Playbooks desta formação" titleId="playbooks-formacao">
              {playbooks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Esta formação não tem playbook próprio.{" "}
                  <Link to="/playbooks" className="font-medium text-foreground underline underline-offset-4">
                    Ver todos os playbooks
                  </Link>
                </p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {playbooks.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                      <span className="flex min-w-0 flex-col">
                        <span className="font-medium">{a.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {a.category} · {a.format}
                        </span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Button variant="outline" size="xs" onClick={() => { downloadPlaybook(a); markDownloaded(a.id) }} aria-label={`Baixar ${a.title}`}>
                          <Download data-icon="inline-start" />
                          {downloadedOf(a.id) ? "Baixar de novo" : "Baixar"}
                        </Button>
                        {a.agent && (
                          <Button variant="ghost" size="xs" nativeButton={false} render={<Link to={`/agents/${a.agent}?material=${a.id}`} />} aria-label={`Aplicar ${a.title} com um agente do Marketing OS`}>
                            Aplicar com agente
                          </Button>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="flex min-w-0 flex-col gap-4 @4xl:col-span-4">
            <Card size="sm" role="region" aria-labelledby="seu-progresso">
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 id="seu-progresso" className="font-heading text-base font-semibold tracking-tight">
                    Seu progresso
                  </h2>
                  <span className="text-xs text-muted-foreground">{STATUS_LABEL[s.status]}</span>
                </div>
                <CourseProgress done={s.done} total={s.total} label={c.title} barClassName="w-full" className="w-full" />
                {s.next && pos && (
                  <p className="text-sm">
                    <span className="text-muted-foreground">{s.status === "nao-iniciada" ? "Primeira aula" : "Próxima aula"} · {pos.number} de {pos.total}</span>
                    <br />
                    {s.next.title}
                  </p>
                )}
                {s.status === "concluida" ? (
                  <Button size="sm" variant="outline" onClick={() => restart(c.id)}>
                    <RotateCcw data-icon="inline-start" />
                    Refazer formação
                  </Button>
                ) : (
                  <Button size="sm" nativeButton={false} render={<Link to={s.cta.to} />}>
                    {s.status === "nao-iniciada" ? "Começar formação" : "Continuar formação"}
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card size="sm" role="region" aria-labelledby="certificado">
              <CardContent className="flex flex-col gap-2">
                <h2 id="certificado" className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
                  {s.completedAt ? <Award aria-hidden className="size-4 text-brand-cobalt" /> : <Lock aria-hidden className="size-4 text-muted-foreground" />}
                  Certificado
                </h2>
                {s.completedAt ? (
                  <>
                    <p className="text-sm text-muted-foreground">Emitido em {s.completedAt}.</p>
                    <Button size="sm" variant="outline" onClick={() => setCert(true)}>
                      Ver certificado
                    </Button>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Liberado ao concluir as {s.total} aulas · {restantes === 1 ? "falta 1 aula" : `faltam ${restantes} aulas`}.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {s.completedAt && <CertificateDialog course={c} completedAt={s.completedAt} open={cert} onOpenChange={setCert} />}
    </div>
  )
}
