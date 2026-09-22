import { Award, Check, Download, Search, X } from "lucide-react"
import { useState } from "react"
import { Link, useSearchParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CATEGORIES, courseSeconds, courses, findCourse, fmtCourseDuration, lessonCount, lessonsOf, type Category, type Course } from "@/mocks/learn"
import { assets } from "@/mocks/misc"

import { CertificateDialog } from "./components/certificate-dialog"
import { CourseCard } from "./components/course-card"
import { CourseProgress } from "./components/course-progress"
import { courseHref, downloadPlaybook, useCourseState } from "./learn-lib"
import { useClearLastChange } from "./use-clear-last-change"

// Uma régua só para a lista de playbooks: com o grid no <li> cada linha tinha colunas em posições
// diferentes e nada se lia como coluna (critique 09/10 · 2026-09-21).
const ROW = "grid grid-cols-1 gap-2 py-3 text-sm first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1.6fr)_10rem_7rem_9rem] sm:items-center sm:gap-6"
const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
const matches = (c: Course, q: string) => !q || [c.title, c.description, c.instructor, ...lessonsOf(c).map((x) => x.title)].some((t) => norm(t).includes(norm(q)))

// 09/10 Aprender (screen-contracts.md › 09/10 · PD-007 · PD-018 · PD-023 · PD-028 · PD-035): Formações · Playbooks.
export function LearnScreen() {
  const { doneOf, completedAtOf, lastChange } = useLearn()
  const [params, setParams] = useSearchParams()
  const aba = params.get("aba") === "playbooks" ? "playbooks" : "formacoes"
  useClearLastChange()

  const done = courses.reduce((a, c) => a + doneOf(c.id), 0)
  const total = courses.reduce((a, c) => a + lessonCount(c), 0)
  const certs = courses.filter((c) => completedAtOf(c.id)).length
  const atual = courses.find((c) => doneOf(c.id) > 0 && doneOf(c.id) < lessonCount(c))
  useAskScreenContext("Aprender", [atual ? `Formação em andamento: ${atual.title}` : "Nenhuma formação em andamento", `${done}/${total} aulas concluídas`])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Aprender</h1>
        <p className="text-sm text-muted-foreground">
          {done}/{total} aulas concluídas · {certs} {certs === 1 ? "certificado" : "certificados"} · {assets.length} playbooks
        </p>
      </header>

      <StatusNote inline message={lastChange} />

      <Tabs
        value={aba}
        onValueChange={(v) =>
          setParams(
            (p) => {
              const n = new URLSearchParams(p)
              if (String(v) === "playbooks") n.set("aba", "playbooks")
              else n.delete("aba")
              return n
            },
            { replace: true }
          )
        }
      >
        <TabsList>
          <TabsTrigger value="formacoes">Formações</TabsTrigger>
          <TabsTrigger value="playbooks">Playbooks</TabsTrigger>
        </TabsList>

        <TabsContent value="formacoes" className="pt-4">
          <Catalog />
        </TabsContent>

        <TabsContent value="playbooks" className="flex flex-col gap-1 pt-4">
          <Playbooks />
        </TabsContent>
      </Tabs>
    </div>
  )
}

/** PRD v2 § 4: busca · categorias · em andamento · destaque · progresso por categoria · certificados · concluídas. */
function Catalog() {
  const { doneOf, completedAtOf } = useLearn()
  const [params, setParams] = useSearchParams()
  const q = params.get("q") ?? ""
  const catParam = params.get("categoria")
  const categoria = (CATEGORIES as readonly string[]).includes(catParam ?? "") ? (catParam as Category) : null
  const [cert, setCert] = useState<string | null>(null)
  const certCourse = findCourse(cert ?? undefined)

  const setParam = (k: string, v: string | null) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (v) n.set(k, v)
        else n.delete(k)
        return n
      },
      { replace: true }
    )

  const status = (c: Course) => (doneOf(c.id) === 0 ? 1 : doneOf(c.id) >= lessonCount(c) ? 2 : 0)
  const filtrando = !!q || !!categoria
  const resultado = courses.filter((c) => (!categoria || c.category === categoria) && matches(c, q)).sort((a, b) => status(a) - status(b))
  const emAndamento = courses.filter((c) => status(c) === 0)
  const destaque = courses.find((c) => c.featured && status(c) !== 2)
  const explorar = courses.filter((c) => status(c) === 1 && c.id !== destaque?.id)
  const concluidas = courses.filter((c) => completedAtOf(c.id))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <InputGroup className="h-8 w-full bg-card lg:max-w-xs">
          <InputGroupAddon>
            <Search aria-hidden />
          </InputGroupAddon>
          <InputGroupInput type="search" value={q} onChange={(e) => setParam("q", e.target.value || null)} placeholder="Buscar formação ou aula" aria-label="Buscar formação ou aula" />
          {q && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" onClick={() => setParam("q", null)} aria-label="Limpar busca">
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <ExplorerSubNav label="Categoria">
          <button type="button" onClick={() => setParam("categoria", null)} aria-pressed={!categoria} className={!categoria ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
            Todas
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" onClick={() => setParam("categoria", c)} aria-pressed={categoria === c} className={categoria === c ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
              {c}
            </button>
          ))}
        </ExplorerSubNav>
      </div>

      {filtrando ? (
        <section aria-labelledby="resultado" className="flex flex-col gap-3">
          <h2 id="resultado" className="font-heading text-base font-semibold tracking-tight" aria-live="polite">
            {resultado.length} {resultado.length === 1 ? "formação" : "formações"}
            {categoria && ` em ${categoria}`}
            {q && ` para “${q}”`}
          </h2>
          {resultado.length === 0 ? (
            <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-brand-slate/60 bg-card/60 p-6 text-sm">
              <p>Nenhuma formação encontrada.</p>
              <Button variant="outline" size="xs" onClick={() => setParams((p) => { const n = new URLSearchParams(p); n.delete("q"); n.delete("categoria"); return n }, { replace: true })}>
                Limpar filtros
              </Button>
            </div>
          ) : (
            <ul className={GRID}>
              {resultado.map((c) => (
                <li key={c.id}>
                  <CourseCard course={c} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
          {emAndamento.length > 0 && (
            <section aria-labelledby="continuar" className="flex flex-col gap-3">
              <h2 id="continuar" className="font-heading text-base font-semibold tracking-tight">
                Continuar de onde parou
              </h2>
              <ul className={GRID}>
                {emAndamento.map((c) => (
                  <li key={c.id}>
                    <CourseCard course={c} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {destaque && <Featured course={destaque} />}

          {explorar.length > 0 && (
            <section aria-labelledby="explorar" className="flex flex-col gap-3">
              <h2 id="explorar" className="font-heading text-base font-semibold tracking-tight">
                Explorar formações
              </h2>
              <ul className={GRID}>
                {explorar.map((c) => (
                  <li key={c.id}>
                    <CourseCard course={c} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Panel title="Concluídas e certificados" titleId="certificados" meta={`${concluidas.length} de ${courses.length}`}>
              {concluidas.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma formação concluída ainda. O certificado sai ao concluir todas as aulas.</p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {concluidas.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                      <span className="flex min-w-0 flex-col">
                        <Link to={courseHref(c)} className="font-medium hover:underline">
                          {c.title}
                        </Link>
                        <span className="text-xs text-muted-foreground">
                          {c.category} · concluída em {completedAtOf(c.id)}
                        </span>
                      </span>
                      <Button variant="outline" size="xs" onClick={() => setCert(c.id)} aria-label={`Ver certificado: ${c.title}`}>
                        <Award data-icon="inline-start" />
                        Ver certificado
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Progresso por categoria" titleId="por-categoria">
              <ul className="divide-y divide-border/70">
                {CATEGORIES.map((cat) => {
                  const cs = courses.filter((c) => c.category === cat)
                  const d = cs.reduce((a, c) => a + doneOf(c.id), 0)
                  const t = cs.reduce((a, c) => a + lessonCount(c), 0)
                  return (
                    <li key={cat} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-2.5 text-sm first:pt-0 last:pb-0">
                      <button type="button" onClick={() => setParam("categoria", cat)} className="flex min-w-0 flex-col rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Filtrar por ${cat}`}>
                        <span className="font-medium">{cat}</span>
                        <span className="text-xs text-muted-foreground">
                          {cs.length} {cs.length === 1 ? "formação" : "formações"}
                        </span>
                      </button>
                      <CourseProgress done={d} total={t} label={cat} />
                    </li>
                  )
                })}
              </ul>
            </Panel>
          </div>
        </>
      )}

      {certCourse && completedAtOf(certCourse.id) && <CertificateDialog course={certCourse} completedAt={completedAtOf(certCourse.id)!} open={!!cert} onOpenChange={(v) => !v && setCert(null)} />}
    </div>
  )
}

/** Destaque editorial (não é recomendação personalizada: essa é V2 no PRD). Navy = cartão de destaque. */
function Featured({ course: c }: { course: Course }) {
  const s = useCourseState(c)
  return (
    <Card role="region" aria-labelledby="destaque" className="bg-brand-navy text-white ring-0 [--card-spacing:--spacing(6)]">
      <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <span className="text-[11px] font-medium tracking-wide text-white/70 uppercase">
            <span id="destaque">Destaque</span> · {c.category}
          </span>
          <h2 className="font-heading text-2xl leading-tight font-semibold tracking-tight">{c.title}</h2>
          <p className="max-w-[60ch] text-sm text-white/75">{c.description}</p>
          <p className="text-xs text-white/70">
            {s.total} aulas · {fmtCourseDuration(courseSeconds(c))} · {c.level} · com {c.instructor}
          </p>
          {s.status === "em-andamento" && <CourseProgress done={s.done} total={s.total} label={c.title} tone="navy" />}
          <div className="mt-1 flex flex-wrap gap-2">
            <Button size="sm" className="bg-white text-brand-navy hover:bg-white/90" nativeButton={false} render={<Link to={s.cta.to} />}>
              {s.status === "nao-iniciada" ? "Começar formação" : "Continuar formação"}
            </Button>
            <Button size="sm" variant="ghost" className="border border-white/20 bg-white/10 text-white hover:bg-white/15 hover:text-white" nativeButton={false} render={<Link to={courseHref(c)} />}>
              Ver conteúdo
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium tracking-wide text-white/70 uppercase">O que você vai aprender</span>
          <ul className="flex flex-col gap-2 text-sm text-white/85">
            {c.outcomes.map((o) => (
              <li key={o} className="flex items-start gap-2">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-aqua" />
                {o}
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}

function Playbooks() {
  const { downloadedOf, markDownloaded, downloadsOf } = useLearn()
  return (
    <Panel title="Playbooks · modelos, planilhas e checklists" titleId="playbooks">
      <ul className="divide-y divide-border/70">
        {assets.map((a) => {
          const curso = findCourse(a.relatedCourse)
          return (
            <li key={a.id} className={ROW}>
              <span className="flex min-w-0 flex-col">
                <span className="font-medium">{a.title}</span>
                <span className="text-xs text-muted-foreground">
                  {a.category} · {a.format} · {downloadsOf(a.id)} baixados
                </span>
              </span>
              <span className="text-xs text-muted-foreground">
                {curso ? (
                  <Link to={courseHref(curso)} className="hover:text-foreground hover:underline">
                    formação: {curso.title}
                  </Link>
                ) : (
                  "sem formação relacionada"
                )}
              </span>
              <Button variant="outline" size="xs" onClick={() => { downloadPlaybook(a); markDownloaded(a.id) }} aria-label={`Baixar ${a.title}`}>
                <Download data-icon="inline-start" />
                {downloadedOf(a.id) ? "Baixar de novo" : "Baixar"}
              </Button>
              {/* A capacidade recebe o playbook como contexto; antes abria um formulário vazio. */}
              {a.agent ? (
                <Button variant="ghost" size="xs" nativeButton={false} render={<Link to={`/agents/${a.agent}?material=${a.id}`} />} aria-label={`Aplicar ${a.title} com Agentes`}>
                  Aplicar com Agentes
                </Button>
              ) : (
                <span className="hidden sm:block" />
              )}
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
