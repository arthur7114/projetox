import { ArrowRight, Check, Download } from "lucide-react"
import { useEffect } from "react"
import { Link, useSearchParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { assets, courses, paths, type Asset, type Course } from "@/mocks/misc"

// Uma régua só para as duas listas: com o grid no <li> cada linha tinha colunas em posições
// diferentes e nada se lia como coluna (critique 09/10 · 2026-09-21).
const ROW = "grid grid-cols-1 gap-2 py-3 text-sm sm:grid-cols-[minmax(0,1.6fr)_10rem_7rem_9rem] sm:items-center sm:gap-6"

function Progresso({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total ? Math.round((100 * done) / total) : 0
  return (
    <span className="flex items-center gap-2">
      <span
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progresso de ${label}`}
        className="h-1.5 w-20 overflow-hidden rounded-full border border-brand-slate/50 bg-background"
      >
        <span className="block h-full rounded-full bg-brand-cobalt" style={{ width: `${pct}%` }} />
      </span>
      <span className="text-xs tabular-nums text-muted-foreground">
        {done}/{total}
      </span>
    </span>
  )
}

/** Material real: o botão prometia entrega e não fazia nada. */
function baixar(a: Asset) {
  const md = [`# ${a.title}`, "", `Categoria: ${a.category}`, `Formato de origem: ${a.format}`, "", "Este é o material da Biblioteca em versão de texto.", "O arquivo no formato original entra com o backend."].join("\n")
  const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }))
  const el = document.createElement("a")
  el.href = url
  el.download = `${a.title.toLowerCase().replace(/\s+/g, "-")}.md`
  el.click()
  URL.revokeObjectURL(url)
}

// 09/10 Aprender (screen-contracts.md › 09/10 · PD-007 · PD-010 · PD-018 · PD-023).
export function LearnScreen() {
  const { doneOf, advance, restart, downloadedOf, markDownloaded, downloadsOf, lastChange, clearLastChange } = useLearn()
  const [params, setParams] = useSearchParams()
  const aba = params.get("aba") === "biblioteca" ? "biblioteca" : "cursos"

  const done = courses.reduce((a, c) => a + doneOf(c.id), 0)
  const total = courses.reduce((a, c) => a + c.lessons, 0)
  // "Trilha atual" era um índice fixo: agora é a trilha começada com menos a concluir.
  const emAndamento = courses.filter((c) => doneOf(c.id) > 0 && doneOf(c.id) < c.lessons)
  const atual = emAndamento[0]
  useAskScreenContext("Aprender", [atual ? `Trilha atual: ${atual.path}` : "Nenhuma trilha em andamento", `${done}/${total} aulas concluídas`])

  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])

  const acao = (c: Course) => (doneOf(c.id) === 0 ? "Começar" : doneOf(c.id) >= c.lessons ? "Refazer" : "Continuar")

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Aprender</h1>
        <p className="text-sm text-muted-foreground">
          {done}/{total} aulas concluídas · {assets.length} materiais
          {atual && ` · continuar: ${atual.title}`}
        </p>
      </header>

      <p aria-live="polite" className="sr-only">
        {lastChange ?? ""}
      </p>

      <Separator />

      <Tabs value={aba} onValueChange={(v) => setParams(String(v) === "biblioteca" ? { aba: "biblioteca" } : {}, { replace: true })}>
        <TabsList>
          <TabsTrigger value="cursos">Cursos</TabsTrigger>
          <TabsTrigger value="biblioteca">Biblioteca</TabsTrigger>
        </TabsList>

        <TabsContent value="cursos" className="flex flex-col gap-6 pt-4">
          <section aria-labelledby="trilhas" className="flex flex-col gap-2">
            <h2 id="trilhas" className="text-sm font-medium text-muted-foreground">
              Trilhas
            </h2>
            {/* Quatro colunas fixas davam 67px por trilha a 390px, com as palavras encostadas. */}
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {paths.map((p) => {
                const cs = courses.filter((c) => c.path === p)
                const d = cs.reduce((a, c) => a + doneOf(c.id), 0)
                const t = cs.reduce((a, c) => a + c.lessons, 0)
                return (
                  <li key={p} className="flex flex-col gap-1.5 border-t pt-2">
                    <span className="text-sm font-medium">{p}</span>
                    <span className="text-xs text-muted-foreground">
                      {cs.length} {cs.length === 1 ? "curso" : "cursos"}
                    </span>
                    {cs.length === 0 ? <span className="text-xs text-muted-foreground">sem cursos ainda</span> : <Progresso done={d} total={t} label={p} />}
                  </li>
                )
              })}
            </ul>
          </section>

          <section aria-labelledby="cursos" className="flex flex-col gap-1">
            <h2 id="cursos" className="text-sm font-medium text-muted-foreground">
              Cursos
            </h2>
            <ul className="divide-y divide-border/70 border-t">
              {courses.map((c) => {
                const d = doneOf(c.id)
                return (
                  <li key={c.id} className={ROW}>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium">{c.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {c.path} · {c.level} · {c.duration}
                      </span>
                    </span>
                    <Progresso done={d} total={c.lessons} label={c.title} />
                    <span className="text-xs text-muted-foreground">
                      {d >= c.lessons ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Check aria-hidden className="size-3.5" />
                          concluído
                        </span>
                      ) : d > 0 ? (
                        "em andamento"
                      ) : (
                        "não iniciado"
                      )}
                    </span>
                    <Button variant="outline" size="xs" onClick={() => (d >= c.lessons ? restart(c.id) : advance(c.id))} aria-label={`${acao(c)}: ${c.title}`}>
                      {acao(c)}
                      <ArrowRight data-icon="inline-end" />
                    </Button>
                  </li>
                )
              })}
            </ul>
            <p className="pt-2 text-xs text-muted-foreground">A aula em si entra numa fase seguinte: aqui o avanço registra o progresso.</p>
          </section>
        </TabsContent>

        <TabsContent value="biblioteca" className="flex flex-col gap-1 pt-4">
          <h2 id="materiais" className="text-sm font-medium text-muted-foreground">
            Materiais · modelos e planilhas
          </h2>
          <ul aria-labelledby="materiais" className="divide-y divide-border/70 border-t">
            {assets.map((a) => {
              const curso = courses.find((c) => c.id === a.relatedCourse)
              return (
                <li key={a.id} className={ROW}>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium">{a.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {a.category} · {a.format} · {downloadsOf(a.id)} baixados
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground">{curso ? `curso: ${curso.title}` : "sem curso relacionado"}</span>
                  <Button variant="outline" size="xs" onClick={() => { baixar(a); markDownloaded(a.id) }} aria-label={`Baixar ${a.title}`}>
                    <Download data-icon="inline-start" />
                    {downloadedOf(a.id) ? "Baixar de novo" : "Baixar"}
                  </Button>
                  {/* A capacidade recebe o material como contexto; antes abria um formulário vazio. */}
                  {a.agent ? (
                    <Button variant="ghost" size="xs" nativeButton={false} render={<Link to={`/agents/${a.agent}?material=${a.id}`} />} aria-label={`Aplicar ${a.title} com Agentes`}>
                      Aplicar com Agentes
                      <ArrowRight data-icon="inline-end" />
                    </Button>
                  ) : (
                    <span className="hidden sm:block" />
                  )}
                </li>
              )
            })}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  )
}
