import { Check, ChevronRight, Download, RotateCcw } from "lucide-react"
import { useEffect, useRef } from "react"
import { Link, useLocation, useNavigationType, useParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { usePlaybooks } from "@/app/use-playbooks"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { courseHref, downloadMaterial } from "@/features/learn/learn-lib"
import { useClearLastChange } from "@/features/learn/use-clear-last-change"
import { findAgent, type Agent } from "@/mocks/agents"
import { findCourse, type Course } from "@/mocks/learn"
import { assets, type Asset } from "@/mocks/misc"
import { findPlaybook, type Playbook, type PlaybookStep } from "@/mocks/playbooks"

import { PlaybookProgress } from "./components/playbook-progress"
import { metaLine, playbookState, useClearPlaybookNote, usePlaybookState, type PlaybookState } from "./playbook-lib"

/** O que o Perguntar à IA recebe do progresso: a contagem, ou o estado quando não há o que contar. */
const progressoAsk = (s: PlaybookState) => (s.status === "nao-iniciado" ? "não iniciado" : s.status === "concluido" ? `concluído${s.finishedAt ? ` em ${s.finishedAt}` : ""}` : `${s.done} de ${s.total} itens`)

// 10.1 Playbook (Q37 A · PD-050): o processo em etapas, com itens marcáveis e, por etapa, material, agente e tela
// da plataforma. O progresso é da empresa ativa. Cada etapa tem âncora (`#etapa-N`, a partir de 1): Continuar,
// o Início e o Perguntar à IA levam direto a ela.
export function PlaybookDetailScreen() {
  const { playbookId } = useParams()
  const p = findPlaybook(playbookId)
  const { progress } = usePlaybooks()
  useAskScreenContext("Playbooks", p ? [`Playbook: ${p.title}`, progressoAsk(playbookState(p, progress[p.id]))] : ["Playbook não encontrado"])
  if (!p)
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Playbook não encontrado</h1>
        <Link to="/playbooks" className="text-sm font-medium underline">
          Voltar para Playbooks
        </Link>
      </div>
    )
  return <PlaybookDetail key={p.id} playbook={p} />
}

/**
 * Leva à etapa da âncora: rola até ela e põe o foco no título, para o teclado seguir dali. Sem âncora a página abre
 * no topo (sem restauração de rolagem na shell, ela abria na altura em que o catálogo estava); no voltar do
 * navegador, quem restaura a posição é ele.
 */
function useStepAnchor() {
  const { hash, key } = useLocation()
  const tipo = useNavigationType()
  useEffect(() => {
    const n = /^#etapa-(\d+)$/.exec(hash)?.[1]
    const alvo = n ? document.getElementById(`etapa-${n}`) : null
    if (!alvo) {
      if (tipo !== "POP") window.scrollTo({ top: 0 })
      return
    }
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    alvo.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" })
    document.getElementById(`etapa-${n}-titulo`)?.focus({ preventScroll: true })
  }, [hash, key, tipo])
}

function PlaybookDetail({ playbook: p }: { playbook: Playbook }) {
  const s = usePlaybookState(p)
  const { toggle, restart, lastChange, undo, clearLastChange } = usePlaybooks()
  const learn = useLearn()
  useClearPlaybookNote()
  useClearLastChange()
  useStepAnchor()
  // Recomeçar tira o próprio botão da tela: o foco vai para Começar; o Desfazer devolve o foco ao Recomeçar.
  const primaryRef = useRef<HTMLAnchorElement>(null)
  const restartRef = useRef<HTMLButtonElement>(null)

  const cursos = p.courses.map((id) => findCourse(id)).filter((c): c is Course => !!c)
  const agentes = p.agents.map((id) => findAgent(id)).filter((a): a is Agent => !!a)

  // Um aviso por vez: o do playbook (marcar, recomeçar) ou o do material baixado, que é de Formações.
  const onToggle = (itemId: string) => {
    learn.clearLastChange()
    toggle(p.id, itemId)
  }
  const onDownload = (a: Asset) => {
    clearLastChange()
    downloadMaterial(a)
    learn.markDownloaded(a.id)
  }
  const onRestart = () => {
    learn.clearLastChange()
    restart(p.id)
    requestAnimationFrame(() => primaryRef.current?.focus())
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          <Link to="/playbooks" className="shrink-0 rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Playbooks
          </Link>
          <ChevronRight aria-hidden className="size-3 shrink-0" />
          <span aria-current="page" className="truncate text-foreground">
            {p.title}
          </span>
        </nav>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{p.title}</h1>
        <p className="text-sm">{metaLine(p)}</p>
        <dl className="mt-1 grid max-w-3xl grid-cols-1 gap-x-6 text-sm sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-y-2">
          <dt className="font-medium">Objetivo</dt>
          <dd className="text-muted-foreground">{p.objective}</dd>
          <dt className="font-medium max-sm:mt-2">Quando usar</dt>
          <dd className="text-muted-foreground">{p.whenToUse}</dd>
        </dl>
        <StatusNote message={lastChange ?? learn.lastChange} action={lastChange && undo ? { label: "Desfazer", onClick: undo } : null} focusAfterAction={restartRef} />
      </header>

      <div className="@container">
        <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-12">
          {/* Antes das etapas no DOM: no celular o progresso fica no topo; a partir de @4xl vai para o trilho. */}
          <aside aria-labelledby="progresso" className="min-w-0 @4xl:col-span-4 @4xl:col-start-9 @4xl:row-start-1">
            <Card size="sm" className="@4xl:sticky @4xl:top-6">
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 id="progresso" className="font-heading text-base font-semibold tracking-tight">
                    Progresso
                  </h2>
                  <span className="text-xs text-muted-foreground">{s.startedAt ? `iniciado em ${s.startedAt}` : "não iniciado"}</span>
                </div>
                {/* Barra só em playbook começado: "0 de 12 itens" não diz nada que "não iniciado" já não diga. */}
                {s.status !== "nao-iniciado" && <PlaybookProgress done={s.done} total={s.total} label={p.title} />}
                {s.status === "concluido" ? (
                  <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                    <Check aria-hidden className="size-4" />
                    {s.finishedAt ? `Concluído em ${s.finishedAt}` : "Concluído"}
                  </p>
                ) : (
                  s.next && (
                    <p className="text-sm">
                      <span className="text-muted-foreground">
                        {s.status === "nao-iniciado" ? "Primeira etapa" : "Próxima etapa"} · {s.next.number} de {p.steps.length}
                      </span>
                      <br />
                      {s.next.step.title}
                    </p>
                  )
                )}
                <div className="flex flex-wrap gap-2">
                  {s.next && (
                    <Link to={`#etapa-${s.next.number}`} ref={primaryRef} className={cn(buttonVariants({ size: "sm" }))}>
                      {s.status === "nao-iniciado" ? "Começar" : "Continuar"}
                    </Link>
                  )}
                  {/* Concluído, recomeçar é a única ação e ganha contorno; em andamento, fica atrás de Continuar. */}
                  {s.status !== "nao-iniciado" && (
                    <Button ref={restartRef} size="sm" variant={s.status === "concluido" ? "outline" : "ghost"} onClick={onRestart} aria-label={`Recomeçar ${p.title}`}>
                      <RotateCcw data-icon="inline-start" />
                      Recomeçar
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </aside>

          <div className="flex min-w-0 flex-col gap-6 @4xl:col-span-8 @4xl:col-start-1 @4xl:row-start-1">
            <Panel title="Etapas" titleId="etapas">
              <ol className="flex flex-col divide-y divide-border/70">
                {p.steps.map((step, i) => (
                  <Step key={step.title} playbook={p} step={step} n={i + 1} onToggle={onToggle} onDownload={onDownload} />
                ))}
              </ol>
            </Panel>

            {cursos.length + agentes.length > 0 && (
              <Panel flat title="Relacionados" titleId="relacionados">
                <ul className="flex flex-col divide-y divide-border/70">
                  {cursos.map((c) => (
                    <li key={c.id} className="py-2.5 first:pt-0 last:pb-0">
                      <Link to={courseHref(c)} className="group flex flex-col gap-0.5 rounded-sm text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <span className="font-medium group-hover:underline">{c.title}</span>
                        <span className="text-xs text-muted-foreground">Formação · {c.category}</span>
                      </Link>
                    </li>
                  ))}
                  {agentes.map((a) => (
                    <li key={a.id} className="py-2.5 first:pt-0 last:pb-0">
                      <Link to={`/agents/${a.id}`} className="group flex flex-col gap-0.5 rounded-sm text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <span className="font-medium group-hover:underline">{a.name}</span>
                        <span className="text-xs text-muted-foreground">Agente do Marketing OS</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Etapa: título numerado, o que fazer, os itens e, quando a etapa tem, o material, o agente e a tela onde ela se
 * faz. Uma atribuição de IA por etapa (o agente). O rótulo envolve a caixa: o item inteiro é alvo de toque.
 */
function Step({ playbook: p, step, n, onToggle, onDownload }: { playbook: Playbook; step: PlaybookStep; n: number; onToggle: (itemId: string) => void; onDownload: (a: Asset) => void }) {
  const { isChecked } = usePlaybooks()
  const material = assets.find((a) => a.id === step.material)
  const agente = findAgent(step.agent)
  const feita = step.items.every((i) => isChecked(p.id, i.id))
  return (
    <li id={`etapa-${n}`} className="flex scroll-mt-6 flex-col gap-3 py-5 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 id={`etapa-${n}-titulo`} tabIndex={-1} className="font-heading text-base leading-snug font-semibold tracking-tight outline-none">
            <span className="text-muted-foreground tabular-nums">{n}.</span> {step.title}
          </h3>
          {feita && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <Check aria-hidden className="size-3.5" />
              Concluída
            </span>
          )}
        </div>
        <p className="max-w-prose text-sm text-muted-foreground">{step.todo}</p>
      </div>

      <ul aria-label={`Itens da etapa ${n}`} className="flex flex-col">
        {step.items.map((it) => (
          <li key={it.id}>
            {/* Borda da caixa em ink-muted/80 (3,5:1 sobre o papel · WCAG 1.4.11): a do Rhea some sem fundo. */}
            <label className="-mx-2 flex min-h-8 cursor-pointer items-start gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/60">
              <Checkbox checked={isChecked(p.id, it.id)} onCheckedChange={() => onToggle(it.id)} className="mt-0.5 border-muted-foreground/80 bg-card" />
              <span className="min-w-0">{it.label}</span>
            </label>
          </li>
        ))}
      </ul>

      {(material || agente || step.screen) && (
        <div className="flex flex-wrap items-center gap-2">
          {material && (
            <Button variant="outline" size="xs" onClick={() => onDownload(material)} aria-label={`Baixar ${material.title}`}>
              <Download data-icon="inline-start" />
              {material.title}
            </Button>
          )}
          {/* Com material, o agente abre com ele como contexto (`?material=`, o parâmetro que a tela do agente lê). */}
          {agente && (
            <Link to={material ? `/agents/${agente.id}?material=${material.id}` : `/agents/${agente.id}`} className={cn(buttonVariants({ variant: "ghost", size: "xs" }))}>
              Aplicar com {agente.name}
            </Link>
          )}
          {step.screen && (
            <Link to={step.screen.to} className={cn(buttonVariants({ variant: "ghost", size: "xs" }))}>
              {step.screen.label}
            </Link>
          )}
        </div>
      )}
    </li>
  )
}
