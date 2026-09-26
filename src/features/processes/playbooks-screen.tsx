import { Check } from "lucide-react"
import { Link, useSearchParams } from "react-router"

import { usePlaybooks } from "@/app/use-playbooks"
import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card } from "@/components/ui/card"
import { PLAYBOOK_CATEGORIES, playbookHref, playbooks, type Playbook } from "@/mocks/playbooks"

import { PlaybookProgress } from "./components/playbook-progress"
import { playbookState, stepCount, useClearPlaybookNote, type PlaybookState } from "./playbook-lib"

// 10 Playbooks (screen-contracts.md › 09/10 · Q37 A · PD-050 · PD-044): Processos › Playbooks no menu do print.
// O playbook é um processo em etapas com itens marcáveis, não mais um arquivo para baixar (os arquivos viraram o
// material de uma etapa). O progresso é da empresa. Sem busca: são seis. O filtro de categoria vale para a
// página inteira, e fica na URL para o voltar do navegador manter o recorte.
export function PlaybooksScreen() {
  const { progress, lastChange } = usePlaybooks()
  useClearPlaybookNote()
  const [params, setParams] = useSearchParams()
  const categoria = PLAYBOOK_CATEGORIES.find((c) => c.id === params.get("categoria")) ?? null
  const setCategoria = (id: string | null) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (id) n.set("categoria", id)
        else n.delete("categoria")
        return n
      },
      { replace: true }
    )

  const todos = playbooks.map((p) => ({ p, s: playbookState(p, progress[p.id]) }))
  const andamento = todos.filter(({ s }) => s.status === "em-andamento")
  const concluidos = todos.filter(({ s }) => s.status === "concluido").length
  // Fato curto, sem zero: o que está em andamento e o que já foi concluído; sem nenhum dos dois, o tamanho do catálogo.
  const resumo =
    [andamento.length > 0 && `${andamento.length} em andamento`, concluidos > 0 && `${concluidos} ${concluidos === 1 ? "concluído" : "concluídos"}`].filter(Boolean).join(" · ") ||
    `${playbooks.length} playbooks`
  useAskScreenContext("Playbooks", [resumo, ...andamento.map(({ p, s }) => `Em andamento: ${p.title}, ${s.done} de ${s.total} itens`)])

  const noFiltro = ({ p }: { p: Playbook }) => !categoria || p.category === categoria.label
  const andamentoVisivel = andamento.filter(noFiltro)
  const lista = todos.filter(noFiltro)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Playbooks</h1>
          <p className="text-sm text-muted-foreground">{resumo}</p>
        </div>
        <ExplorerSubNav label="Categoria">
          <button type="button" onClick={() => setCategoria(null)} aria-pressed={!categoria} className={!categoria ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
            Todas
          </button>
          {PLAYBOOK_CATEGORIES.map((c) => (
            <button key={c.id} type="button" onClick={() => setCategoria(c.id)} aria-pressed={categoria?.id === c.id} className={categoria?.id === c.id ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
              {c.label}
            </button>
          ))}
        </ExplorerSubNav>
        {/* O aviso que vem do detalhe (item marcado, recomeçar) termina aqui sem ação: o "Desfazer" mora lá. */}
        <StatusNote message={lastChange} />
      </header>

      {andamentoVisivel.length > 0 && (
        <section aria-labelledby="em-andamento" className="flex flex-col gap-3">
          <h2 id="em-andamento" className="font-heading text-base font-semibold tracking-tight">
            Em andamento
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {andamentoVisivel.map(({ p, s }) => (
              <li key={p.id}>
                <InProgressCard playbook={p} state={s} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <Panel title={categoria?.label ?? "Todos os playbooks"} titleId="catalogo">
        <ul className="-mx-3 flex flex-col divide-y divide-border/70">
          {lista.map(({ p, s }) => (
            <li key={p.id}>
              {/* A linha inteira é o link (PD-046), com a mesma gramática da linha de dashboard. */}
              <Link
                to={playbookHref(p.id)}
                className="group grid grid-cols-1 gap-x-8 gap-y-2 rounded-xl px-3 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:grid-cols-[minmax(0,1fr)_6rem_auto] sm:items-center"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-heading text-base font-semibold tracking-tight">{p.title}</span>
                  <span className="text-sm text-muted-foreground">{p.objective}</span>
                  <span className="text-xs text-muted-foreground">
                    {p.category} · {stepCount(p)}
                  </span>
                  {/* O andamento já tem seção própria acima; a conclusão só aparece aqui. */}
                  {s.status === "concluido" && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <Check aria-hidden className="size-3.5" />
                      {s.finishedAt ? `Concluído em ${s.finishedAt}` : "Concluído"}
                    </span>
                  )}
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold whitespace-nowrap tabular-nums">{p.duration}</span>
                  <span className="text-xs text-muted-foreground">duração</span>
                </span>
                <span className="text-xs font-medium text-primary group-hover:underline">Abrir</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}

/**
 * Playbook em andamento: o cartão inteiro abre o playbook (link estendido, DESIGN.md) e "Continuar" leva direto
 * à primeira etapa com item por marcar, acima do `after:` do link.
 */
function InProgressCard({ playbook: p, state: s }: { playbook: Playbook; state: PlaybookState }) {
  return (
    <Card size="sm" className="relative h-full gap-0 py-0 transition-shadow hover:shadow-md">
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-heading text-base leading-snug font-semibold tracking-tight">
          <Link to={playbookHref(p.id)} className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset">
            {p.title}
          </Link>
        </h3>
        <p className="text-xs text-muted-foreground">
          {p.category} · iniciado em {s.startedAt}
        </p>
        {s.next && (
          <p className="line-clamp-1 text-xs">
            <span className="text-muted-foreground">Próxima: </span>
            {s.next.number}. {s.next.step.title}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <PlaybookProgress done={s.done} total={s.total} label={p.title} className="flex-1" />
          <Link to={playbookHref(p.id, s.next?.number)} aria-label={`Continuar: ${p.title}`} className={cn(buttonVariants({ size: "xs" }), "relative z-10")}>
            Continuar
          </Link>
        </div>
      </div>
    </Card>
  )
}
