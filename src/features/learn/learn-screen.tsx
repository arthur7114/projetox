import { Check, Search, X } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, useSearchParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { CATEGORIAS, contem, dataCurta, duracao, useFormacoes, useMeusCertificados, type Categoria, type Certificado, type ResumoDaFormacao } from "@/lib/conta/conteudo"
import { cn } from "@/lib/utils"

import { CertificateDialog } from "./components/certificate-dialog"
import { CourseCard } from "./components/course-card"
import { CourseProgress } from "./components/course-progress"
import { chamadaDoResumo, enderecoDaFormacao, estadoDoResumo } from "./learn-lib"
import { useClearLastChange } from "./use-clear-last-change"

const GRADE = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"

// 09 Formações (screen-contracts.md › 09 · PD-035 · PD-094): o catálogo publicado pela equipe da The Growth, do banco,
// com o progresso da pessoa. Começa vazio: nada de formação inventada. Quem é da equipe da plataforma vê também os
// rascunhos e o "Editar catálogo" (/learn/editar). Playbooks saiu para Processos (PD-072); `?aba=playbooks` vai para lá.
export function LearnScreen() {
  const [params] = useSearchParams()
  if (params.get("aba") === "playbooks") return <Navigate to="/processes?categoria=playbooks" replace />
  return <Formacoes />
}

function Formacoes() {
  const { lastChange } = useLearn()
  const { dados, erro, recarregar } = useFormacoes()
  const { dados: certs } = useMeusCertificados()
  useClearLastChange()

  const formacoes = dados?.formacoes ?? []
  const certificados = certs?.certificados ?? []
  const equipe = dados?.equipe ?? false
  const publicadas = formacoes.filter((f) => f.publicada)
  const feitas = publicadas.reduce((a, f) => a + f.concluidas, 0)
  const total = publicadas.reduce((a, f) => a + f.totalDeAulas, 0)
  const atual = publicadas.find((f) => estadoDoResumo(f) === "em-andamento")
  useAskScreenContext("Formações", dados ? [atual ? `Formação em andamento: ${atual.titulo}` : "Nenhuma formação em andamento", `${publicadas.length} formações publicadas`, ...(feitas ? [`${feitas} de ${total} aulas concluídas`] : [])] : [])

  // Zero não aparece: sem aula concluída o subtítulo diz o tamanho do catálogo; sem certificado, não fala dele.
  const resumo = !dados
    ? ""
    : feitas
      ? [`${feitas} de ${total} aulas concluídas`, certificados.length > 0 && `${certificados.length} ${certificados.length === 1 ? "certificado" : "certificados"}`].filter(Boolean).join(" · ")
      : publicadas.length
        ? `${publicadas.length} ${publicadas.length === 1 ? "formação" : "formações"} · ${total} ${total === 1 ? "aula" : "aulas"}`
        : ""

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Formações</h1>
          {resumo && <p className="text-sm text-muted-foreground">{resumo}</p>}
        </div>
        {equipe && (
          <Link to="/learn/editar" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Editar catálogo
          </Link>
        )}
        <StatusNote message={lastChange} />
      </header>

      {!dados ? (
        erro ? (
          <div className="flex flex-col items-start gap-2 text-sm">
            <span>Não foi possível carregar as formações.</span>
            <Button variant="outline" size="xs" onClick={() => void recarregar()}>
              Tentar de novo
            </Button>
          </div>
        ) : (
          <div className={GRADE}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        )
      ) : formacoes.length === 0 ? (
        <Vazio equipe={equipe} />
      ) : (
        <Catalogo formacoes={formacoes} />
      )}

      {dados && certificados.length > 0 && <Certificados certificados={certificados} />}
    </div>
  )
}

/** Catálogo vazio, dito com honestidade; a equipe tem o caminho para criar. */
function Vazio({ equipe }: { equipe: boolean }) {
  return (
    <div className="flex max-w-prose flex-col items-start gap-2 text-sm">
      <p className="font-medium">Nenhuma formação publicada ainda.</p>
      <p className="text-muted-foreground">As formações da The Growth aparecem aqui quando forem publicadas, com o seu progresso e o certificado de cada uma.</p>
      {equipe && (
        <Link to="/learn/editar/nova" className={cn(buttonVariants({ size: "sm" }), "mt-2")}>
          Criar a primeira formação
        </Link>
      )}
    </div>
  )
}

/** PRD v2 § 4: busca · categorias · em andamento · destaque · progresso por categoria · concluídas. */
function Catalogo({ formacoes }: { formacoes: ResumoDaFormacao[] }) {
  const [params, setParams] = useSearchParams()
  const q = params.get("q") ?? ""
  const categorias = CATEGORIAS.filter((c) => formacoes.some((f) => f.categoria === c))
  const catParam = params.get("categoria")
  const categoria = (categorias as readonly string[]).includes(catParam ?? "") ? (catParam as Categoria) : null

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

  const ordem = (f: ResumoDaFormacao) => ({ "em-andamento": 0, "nao-iniciada": 1, concluida: 2 })[estadoDoResumo(f)]
  const filtrando = !!q || !!categoria
  const resultado = formacoes.filter((f) => (!categoria || f.categoria === categoria) && contem(`${f.titulo} ${f.descricao} ${f.professor} ${f.categoria}`, q)).sort((a, b) => ordem(a) - ordem(b))
  const emAndamento = formacoes.filter((f) => estadoDoResumo(f) === "em-andamento")
  const destaque = formacoes.find((f) => f.destaque && f.publicada && estadoDoResumo(f) !== "concluida" && f.totalDeAulas > 0)
  const explorar = formacoes.filter((f) => estadoDoResumo(f) === "nao-iniciada" && f.id !== destaque?.id)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <InputGroup className="h-8 w-full bg-card lg:max-w-xs">
          <InputGroupAddon>
            <Search aria-hidden />
          </InputGroupAddon>
          <InputGroupInput type="search" value={q} onChange={(e) => setParam("q", e.target.value || null)} placeholder="Buscar formação" aria-label="Buscar formação" />
          {q && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" onClick={() => setParam("q", null)} aria-label="Limpar busca">
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        {categorias.length > 1 && (
          <ExplorerSubNav label="Categoria">
            <button type="button" onClick={() => setParam("categoria", null)} aria-pressed={!categoria} className={!categoria ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
              Todas
            </button>
            {categorias.map((c) => {
              // Progresso por categoria na própria aba, quieto, e só onde já há aula concluída (PRD v2 § 4).
              const doTema = formacoes.filter((f) => f.categoria === c)
              const d = doTema.reduce((a, f) => a + f.concluidas, 0)
              const t = doTema.reduce((a, f) => a + f.totalDeAulas, 0)
              return (
                <button key={c} type="button" onClick={() => setParam("categoria", c)} aria-pressed={categoria === c} className={cn(categoria === c ? SUBNAV_ACTIVE : SUBNAV_ITEM, "gap-1.5")}>
                  {c}
                  {d > 0 && (
                    <>
                      <span aria-hidden className="text-xs font-normal text-muted-foreground tabular-nums">
                        {d}/{t}
                      </span>
                      <span className="sr-only">
                        , {d} de {t} aulas concluídas
                      </span>
                    </>
                  )}
                </button>
              )
            })}
          </ExplorerSubNav>
        )}
      </div>

      {filtrando ? (
        <section aria-labelledby="resultado" className="flex flex-col gap-3">
          <h2 id="resultado" className="font-heading text-base font-semibold tracking-tight" aria-live="polite">
            {resultado.length === 0 ? "Nenhuma formação" : `${resultado.length} ${resultado.length === 1 ? "formação" : "formações"}`}
            {categoria && ` em ${categoria}`}
            {q && ` para “${q}”`}
          </h2>
          {resultado.length === 0 ? (
            // Vazio de busca é texto no canvas: tracejado fica para lacuna de dado.
            <div>
              <Button variant="outline" size="xs" onClick={() => setParams((p) => { const n = new URLSearchParams(p); n.delete("q"); n.delete("categoria"); return n }, { replace: true })}>
                Limpar filtros
              </Button>
            </div>
          ) : (
            <Grade formacoes={resultado} />
          )}
        </section>
      ) : (
        <>
          {emAndamento.length > 0 && (
            <section aria-labelledby="continuar" className="flex flex-col gap-3">
              <h2 id="continuar" className="font-heading text-base font-semibold tracking-tight">
                Continuar de onde parou
              </h2>
              <Grade formacoes={emAndamento} />
            </section>
          )}

          {destaque && <Destaque formacao={destaque} />}

          {explorar.length > 0 && (
            <section aria-labelledby="explorar" className="flex flex-col gap-3">
              <h2 id="explorar" className="font-heading text-base font-semibold tracking-tight">
                {emAndamento.length || destaque ? "Explorar formações" : "Formações"}
              </h2>
              <Grade formacoes={explorar} />
            </section>
          )}
        </>
      )}
    </div>
  )
}

function Grade({ formacoes }: { formacoes: ResumoDaFormacao[] }) {
  return (
    <ul className={GRADE}>
      {formacoes.map((f) => (
        <li key={f.id}>
          <CourseCard formacao={f} />
        </li>
      ))}
    </ul>
  )
}

/**
 * Concluídas e certificados: a formação concluída sai das listas de cima e fica aqui, com o certificado. Vale também
 * para formação que saiu do catálogo (o certificado é retrato do dia da emissão).
 */
function Certificados({ certificados }: { certificados: Certificado[] }) {
  const [aberto, setAberto] = useState<string | null>(null)
  return (
    <Panel title="Concluídas e certificados" titleId="certificados">
      <ul className="divide-y divide-border/70">
        {certificados.map((c) => (
          <li key={c.codigo} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
            <span className="flex min-w-0 flex-col">
              {c.formacao ? (
                <Link to={`/learn/${c.formacao}`} className="font-medium hover:underline">
                  {c.titulo}
                </Link>
              ) : (
                <span className="font-medium">{c.titulo}</span>
              )}
              <span className="text-xs text-muted-foreground">Concluída em {dataCurta(c.emitidoEm)}</span>
            </span>
            <Button variant="outline" size="xs" onClick={() => setAberto(c.codigo)} aria-label={`Ver certificado: ${c.titulo}`}>
              Ver certificado
            </Button>
          </li>
        ))}
      </ul>
      {aberto && <CertificateDialog codigo={aberto} open onOpenChange={(v) => !v && setAberto(null)} />}
    </Panel>
  )
}

/**
 * Destaque editorial escolhido pela equipe (não é recomendação personalizada: essa é V2 no PRD). Cartão no oceano, sem
 * rótulo em caixa alta acima do título: a cor já diz que é destaque, e a categoria vai para a linha de meta.
 */
function Destaque({ formacao: f }: { formacao: ResumoDaFormacao }) {
  const estado = estadoDoResumo(f)
  const cta = chamadaDoResumo(f)
  return (
    <Card role="region" aria-label="Formação em destaque" className="bg-brand-ocean text-white ring-0 [--card-spacing:--spacing(6)]">
      <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <h2 className="font-heading text-2xl leading-tight font-semibold tracking-tight">{f.titulo}</h2>
          {f.descricao && <p className="max-w-[60ch] text-sm text-white/75">{f.descricao}</p>}
          <p className="text-xs text-white/70">
            {f.categoria} · {f.totalDeAulas} {f.totalDeAulas === 1 ? "aula" : "aulas"}
            {f.segundos > 0 && ` · ${duracao(f.segundos)}`} · com {f.professor}
          </p>
          {estado === "em-andamento" && <CourseProgress done={f.concluidas} total={f.totalDeAulas} label={f.titulo} tone="navy" />}
          <div className="mt-1 flex flex-wrap gap-2">
            <Link to={cta.para} className={cn(buttonVariants({ size: "sm" }), "bg-white text-brand-ocean hover:bg-white/90")}>
              {estado === "nao-iniciada" ? "Começar formação" : "Continuar formação"}
            </Link>
            <Link to={enderecoDaFormacao(f)} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "border border-white/20 bg-white/10 text-white hover:bg-white/15 hover:text-white")}>
              Ver conteúdo
            </Link>
          </div>
        </div>
        {f.resultados.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-white">O que você vai aprender</h3>
            <ul className="flex flex-col gap-2 text-sm text-white/85">
              {f.resultados.map((o) => (
                <li key={o} className="flex items-start gap-2">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-aqua" />
                  {o}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
