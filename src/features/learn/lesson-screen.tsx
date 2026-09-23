import { Check, ChevronLeft, ChevronRight, Download, SkipForward } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { findCourse, fmtClock, lessonPosition } from "@/mocks/learn"
import { assets } from "@/mocks/misc"

import { CertificateDialog } from "./components/certificate-dialog"
import { CourseProgress } from "./components/course-progress"
import { LessonList } from "./components/lesson-list"
import { LessonPlayer } from "./components/lesson-player"
import { courseHref, downloadPlaybook, downloadText, lessonHref, slug, useCourseState } from "./learn-lib"
import { useClearLastChange } from "./use-clear-last-change"

// 09.2 Aula (screen-contracts.md › 09.2 · PD-035): player, conteúdo da formação ao lado, sobre ·
// materiais · anotações. Chegar ao fim do vídeo conclui a aula; "Marcar como concluída" faz o mesmo.
export function LessonScreen() {
  const { courseId, lessonId } = useParams()
  const c = findCourse(courseId)
  const pos = c && lessonId ? lessonPosition(c, lessonId) : null
  useAskScreenContext("Formações", c && pos?.lesson ? [`Formação: ${c.title}`, `Aula ${pos.number}: ${pos.lesson.title}`] : ["Aula não encontrada"])
  if (!c || !pos?.lesson)
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Aula não encontrada</h1>
        <Link to={c ? courseHref(c) : "/learn"} className="text-sm font-medium underline">
          {c ? `Voltar para ${c.title}` : "Voltar para Formações"}
        </Link>
      </div>
    )
  // Remonta por aula: player, rascunho da anotação e aba voltam ao início.
  return <LessonView key={pos.lesson.id} courseId={c.id} lessonId={pos.lesson.id} />
}

function LessonView({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const c = findCourse(courseId)!
  const pos = lessonPosition(c, lessonId)
  const x = pos.lesson
  const s = useCourseState(c)
  const { isDone, complete, lastChange, noteOf, saveNote, markDownloaded, downloadedOf } = useLearn()
  const [cert, setCert] = useState(false)
  const [draft, setDraft] = useState(() => noteOf(x.id))
  useClearLastChange()
  const done = isDone(c.id, x.id)
  const playbooks = assets.filter((a) => a.relatedCourse === c.id)
  const noteDirty = draft !== noteOf(x.id)

  // Depois do fim: a próxima na ordem; na última, o certificado — ou a aula que ficou para trás.
  const pendente = s.next && s.next.id !== x.id ? s.next : null
  const end = pos.next
    ? { title: `A seguir: ${pos.next.title}`, action: <Button size="sm" className="bg-white text-brand-navy hover:bg-white/90" nativeButton={false} render={<Link to={lessonHref(c, pos.next)} />}><SkipForward data-icon="inline-start" />Próxima aula</Button> }
    : s.completedAt
      ? { title: "Formação concluída", action: <Button size="sm" className="bg-white text-brand-navy hover:bg-white/90" onClick={() => setCert(true)}>Ver certificado</Button> }
      : pendente
        ? { title: `Falta concluir: ${pendente.title}`, action: <Button size="sm" className="bg-white text-brand-navy hover:bg-white/90" nativeButton={false} render={<Link to={lessonHref(c, pendente)} />}>Ir para a aula pendente</Button> }
        : { title: "Última aula da formação", action: null }

  const slides = () => {
    downloadText(`slides-${slug(x.title)}.md`, [`# ${x.title}`, "", `${c.title} · aula ${pos.number} de ${pos.total}`, "", x.summary, "", "Os slides em PDF entram com o backend."])
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
        <Link to="/learn" className="shrink-0 rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          Formações
        </Link>
        <ChevronRight aria-hidden className="size-3 shrink-0" />
        <Link to={courseHref(c)} className="truncate rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          {c.title}
        </Link>
        <ChevronRight aria-hidden className="size-3 shrink-0" />
        <span aria-current="page" className="shrink-0 text-foreground">
          Aula {pos.number}
        </span>
      </nav>

      <div className="@container">
        <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-4 @4xl:col-span-8">
            <LessonPlayer course={c} lesson={x} number={pos.number} moduleLabel={`Módulo ${pos.moduleIndex + 1} · ${pos.module.title}`} endTitle={end.title} endAction={end.action} onEnded={() => complete(c.id, x.id)} />

            <header className="flex flex-col gap-1">
              <p className="text-xs text-muted-foreground">
                Aula {pos.number} de {pos.total} · Módulo {pos.moduleIndex + 1} · {pos.module.title} · {fmtClock(x.seconds)}
              </p>
              <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">{x.title}</h1>
            </header>

            <div className="relative flex flex-wrap items-center gap-2">
              {done ? (
                <span className="inline-flex h-7 items-center gap-1.5 text-sm font-medium text-emerald-700">
                  <Check aria-hidden className="size-4" />
                  Aula concluída
                </span>
              ) : (
                <Button size="sm" variant="outline" onClick={() => complete(c.id, x.id)}>
                  <Check data-icon="inline-start" />
                  Marcar como concluída
                </Button>
              )}
              <span className="ml-auto flex items-center gap-2">
                {pos.prev && (
                  <Button size="sm" variant="ghost" nativeButton={false} render={<Link to={lessonHref(c, pos.prev)} />} aria-label={`Aula anterior: ${pos.prev.title}`}>
                    <ChevronLeft data-icon="inline-start" />
                    Anterior
                  </Button>
                )}
                {pos.next ? (
                  <Button size="sm" variant={done ? "default" : "outline"} nativeButton={false} render={<Link to={lessonHref(c, pos.next)} />} aria-label={`Próxima aula: ${pos.next.title}`}>
                    Próxima aula
                    <ChevronRight data-icon="inline-end" />
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" nativeButton={false} render={<Link to={courseHref(c)} />}>
                    Voltar à formação
                  </Button>
                )}
              </span>
              <StatusNote message={lastChange} />
            </div>

            <Tabs defaultValue="sobre">
              <TabsList>
                <TabsTrigger value="sobre">Sobre a aula</TabsTrigger>
                <TabsTrigger value="materiais">Materiais</TabsTrigger>
                <TabsTrigger value="anotacoes">Anotações{noteOf(x.id).trim() ? " · 1" : ""}</TabsTrigger>
              </TabsList>
              <TabsContent value="sobre" className="flex flex-col gap-3 pt-4 text-sm">
                <p className="max-w-[70ch]">{x.summary}</p>
                <p className="text-muted-foreground">
                  Com {c.instructor} · {c.category} · {c.level}
                </p>
              </TabsContent>
              <TabsContent value="materiais" className="pt-4">
                <ul className="divide-y divide-border/70 text-sm">
                  <li className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium">Slides da aula</span>
                      <span className="text-xs text-muted-foreground">PDF · aula {pos.number}</span>
                    </span>
                    <Button variant="outline" size="xs" onClick={slides} aria-label={`Baixar slides de ${x.title}`}>
                      <Download data-icon="inline-start" />
                      Baixar
                    </Button>
                  </li>
                  {playbooks.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                      <span className="flex min-w-0 flex-col">
                        <span className="font-medium">{a.title}</span>
                        <span className="text-xs text-muted-foreground">
                          Playbook · {a.category} · {a.format}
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
              </TabsContent>
              <TabsContent value="anotacoes" className="pt-4">
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    saveNote(x.id, draft)
                  }}
                >
                  <label htmlFor="nota" className="text-sm text-muted-foreground">
                    Suas anotações desta aula. Só você vê.
                  </label>
                  <Textarea id="nota" value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} placeholder="Ex.: testar orçamento na campanha na conta de inverno" />
                  <div className="flex items-center gap-3">
                    <Button type="submit" size="sm" disabled={!noteDirty}>
                      Salvar anotação
                    </Button>
                    {noteDirty && <span className="text-xs text-muted-foreground">alterações não salvas</span>}
                  </div>
                </form>
              </TabsContent>
            </Tabs>
          </div>

          <aside className="min-w-0 @4xl:col-span-4" aria-labelledby="conteudo-formacao">
            <Panel
              title={
                <Link to={courseHref(c)} id="conteudo-formacao" className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                  {c.title}
                </Link>
              }
              className="@4xl:sticky @4xl:top-4"
            >
              <div className="flex flex-col gap-4">
                <CourseProgress done={s.done} total={s.total} label={c.title} className="w-full" barClassName="w-full" />
                <LessonList course={c} currentId={x.id} nextId={s.next?.id} compact />
              </div>
            </Panel>
          </aside>
        </div>
      </div>

      {s.completedAt && <CertificateDialog course={c} completedAt={s.completedAt} open={cert} onOpenChange={setCert} />}
    </div>
  )
}
