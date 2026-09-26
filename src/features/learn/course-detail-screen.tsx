import { Award, Check, ChevronRight, Download, Lock, RotateCcw } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { courseSeconds, findCourse, fmtCourseDuration, lessonPosition } from "@/mocks/learn"
import { assets } from "@/mocks/misc"

import { CertificateDialog } from "./components/certificate-dialog"
import { CourseProgress } from "./components/course-progress"
import { MaterialMeta } from "./components/material-meta"
import { LessonList } from "./components/lesson-list"
import { downloadPlaybook, STATUS_LABEL, useCourseState } from "./learn-lib"
import { useClearLastChange } from "./use-clear-last-change"

// 09.1 Formação (screen-contracts.md › 09.1 · PD-035): módulos e aulas, progresso, certificado,
// playbooks da formação. Continuar leva à próxima aula não concluída, não à primeira. Sem rótulo acima do
// h1: a categoria vai para a linha de meta, e aulas e duração ficam na meta do Conteúdo (uma vez só).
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
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{c.title}</h1>
        <p className="max-w-[70ch] text-sm text-muted-foreground">{c.description}</p>
        <p className="text-sm">
          {c.category} · {c.level}, com {c.instructor}
        </p>
        <StatusNote message={lastChange} />
      </header>

      <div className="@container">
        <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-6 @4xl:col-span-8">
            <Panel title="Conteúdo" titleId="conteudo" meta={`${s.total} aulas · ${fmtCourseDuration(courseSeconds(c))}`}>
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

            {/* Sem material próprio a seção some, em vez de um vazio que repete o título. Os arquivos são material
                das etapas de um playbook (PD-050): a linha aponta a etapa que usa cada um. */}
            {playbooks.length > 0 && (
              <Panel flat title="Materiais desta formação" titleId="playbooks-formacao">
                <ul className="divide-y divide-border/70">
                  {playbooks.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                      <span className="flex min-w-0 flex-col">
                        <span className="font-medium">{a.title}</span>
                        <MaterialMeta id={a.id} format={a.format} />
                      </span>
                      <span className="flex items-center gap-1">
                        <Button variant="outline" size="xs" onClick={() => { downloadPlaybook(a); markDownloaded(a.id) }} aria-label={`Baixar ${a.title}`}>
                          <Download data-icon="inline-start" />
                          {downloadedOf(a.id) ? "Baixar de novo" : "Baixar"}
                        </Button>
                        {a.agent && (
                          <Link to={`/agents/${a.agent}?material=${a.id}`} aria-label={`Aplicar ${a.title} com um agente do Marketing OS`} className={cn(buttonVariants({ variant: "ghost", size: "xs" }))}>
                            Aplicar com agente
                          </Link>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-4 @4xl:col-span-4">
            {/* Progresso e certificado num cartão só: o certificado é o fim do mesmo progresso. */}
            <Card size="sm" role="region" aria-labelledby="seu-progresso">
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 id="seu-progresso" className="font-heading text-base font-semibold tracking-tight">
                    Seu progresso
                  </h2>
                  <span className="text-xs text-muted-foreground">{STATUS_LABEL[s.status]}</span>
                </div>
                {/* Barra só em formação começada: "0 de 8 aulas" não diz nada que "não iniciada" já não diga. */}
                {s.status !== "nao-iniciada" && <CourseProgress done={s.done} total={s.total} label={c.title} barClassName="w-full" className="w-full" />}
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
                  <Link to={s.cta.to} className={cn(buttonVariants({ size: "sm" }))}>
                    {s.status === "nao-iniciada" ? "Começar formação" : "Continuar formação"}
                  </Link>
                )}
                <Separator className="my-1" />
                <div className="flex flex-col gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                    {s.completedAt ? <Award aria-hidden className="size-4 text-emerald-700" /> : <Lock aria-hidden className="size-4 text-muted-foreground" />}
                    Certificado
                  </h3>
                  {s.completedAt ? (
                    <>
                      <p className="text-sm text-muted-foreground">Emitido em {s.completedAt}.</p>
                      <Button size="sm" variant="outline" onClick={() => setCert(true)}>
                        Ver certificado
                      </Button>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Liberado ao concluir as {s.total} aulas. {restantes === 1 ? "Falta 1." : `Faltam ${restantes}.`}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {s.completedAt && <CertificateDialog course={c} completedAt={s.completedAt} open={cert} onOpenChange={setCert} />}
    </div>
  )
}
