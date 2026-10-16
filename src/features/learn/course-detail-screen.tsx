import { Award, Check, ChevronRight, Lock } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, useParams, useSearchParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { materiaisDoTema } from "@/content/materiais"
import { dataCurta, duracao, useFormacao, useMateriaisBaixados, type Formacao } from "@/lib/conta/conteudo"
import { cn } from "@/lib/utils"

import { CertificateDialog } from "./components/certificate-dialog"
import { CourseProgress } from "./components/course-progress"
import { LessonList } from "./components/lesson-list"
import { MaterialList } from "./components/material-list"
import { aulasDe, enderecoDaAula, ROTULO_DO_ESTADO } from "./learn-lib"
import { useClearLastChange } from "./use-clear-last-change"
import { useEmitirCertificado } from "./use-emitir-certificado"

// 09.1 Formação (screen-contracts.md › 09.1 · PD-035 · PD-094): módulos e aulas, progresso, certificado e os documentos
// de Processos do tema. Continuar leva à próxima aula não concluída, não à primeira; `?continuar=1` (o "Começar" e o
// "Continuar" do catálogo) vai direto para ela.
export function CourseDetailScreen() {
  const { courseId = "" } = useParams()
  const { dados: f, erro, recarregar } = useFormacao(courseId)
  useAskScreenContext("Formações", f ? [`Formação: ${f.titulo}`, f.categoria] : [])
  if (!f) {
    // Só o 404 é "não encontrada"; rede, sessão ou servidor caem na falha com "Tentar de novo".
    if (erro) return erro === "nao_encontrado" ? <NaoEncontrada /> : <FalhaAoCarregar recarregar={recarregar} />
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }
  return <Detalhe key={f.id} formacao={f} recarregar={recarregar} />
}

export function FalhaAoCarregar({ recarregar }: { recarregar: () => Promise<void> }) {
  const [tentando, setTentando] = useState(false)
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-2 text-sm">
      <span>Não foi possível carregar a formação.</span>
      <Button
        variant="outline"
        size="xs"
        disabled={tentando}
        onClick={async () => {
          setTentando(true)
          await recarregar()
          setTentando(false)
        }}
      >
        Tentar de novo
      </Button>
    </div>
  )
}

export function NaoEncontrada({ titulo = "Formação não encontrada", voltar }: { titulo?: string; voltar?: { para: string; rotulo: string } }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-2">
      <h1 className="font-display text-2xl font-semibold">{titulo}</h1>
      <p className="text-sm text-muted-foreground">O endereço pode ter mudado ou o conteúdo saiu do catálogo.</p>
      <Link to={voltar?.para ?? "/learn"} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-2")}>
        {voltar?.rotulo ?? "Voltar para Formações"}
      </Link>
    </div>
  )
}

/** A faixa da prévia de rascunho: só a equipe da plataforma chega aqui. */
export function FaixaDeRascunho({ formacao: f }: { formacao: Formacao }) {
  if (f.publicada) return null
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">
      <span>
        <span className="font-medium">Rascunho.</span> <span className="text-muted-foreground">Só a equipe da The Growth vê esta formação; na prévia, progresso e anotações não são salvos.</span>
      </span>
      <Link to={`/learn/editar/${f.id}`} className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
        Editar formação
      </Link>
    </div>
  )
}

function Detalhe({ formacao: f, recarregar }: { formacao: Formacao; recarregar: () => Promise<void> }) {
  const s = aulasDe(f)
  const { lastChange, avisar } = useLearn()
  const [params] = useSearchParams()
  const [cert, setCert] = useState(false)
  const { dados: baixados, recarregar: recarregarBaixados } = useMateriaisBaixados()
  useClearLastChange()
  const materiais = materiaisDoTema(f.categoria)
  const primeira = s.aulas[0]
  const restantes = s.total - s.feitas
  const numeroDaProxima = s.proxima ? s.aulas.indexOf(s.proxima) + 1 : null

  const certificado = useEmitirCertificado(
    f,
    async () => {
      avisar(`${f.titulo}: certificado emitido.`)
      await recarregar()
    },
    avisar
  )

  // Vindo do "Começar" ou "Continuar" do catálogo: a aula que falta (ou a primeira, para rever).
  const continuar = params.get("continuar") === "1"
  if (continuar && (s.proxima ?? primeira)) return <Navigate to={enderecoDaAula(f, s.proxima ?? primeira)} replace />

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/learn" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Formações
          </Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="truncate text-foreground">
            {f.titulo}
          </span>
        </nav>
        <h1 className="font-display text-2xl font-semibold">{f.titulo}</h1>
        {f.descricao && <p className="max-w-[70ch] text-sm text-muted-foreground">{f.descricao}</p>}
        <p className="text-sm">
          {f.categoria} · {f.nivel}, com {f.professor}
        </p>
        <StatusNote message={lastChange} />
      </header>

      <FaixaDeRascunho formacao={f} />

      <div className="@container">
        <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-6 @4xl:col-span-8">
            <Panel title="Conteúdo" titleId="conteudo" meta={s.total ? `${s.total} ${s.total === 1 ? "aula" : "aulas"}${f.segundos > 0 ? ` · ${duracao(f.segundos)}` : ""}` : undefined}>
              {s.total ? <LessonList formacao={f} proxima={s.proxima?.id} /> : <p className="text-sm text-muted-foreground">Esta formação ainda não tem aulas.</p>}
            </Panel>

            {f.resultados.length > 0 && (
              <Panel flat title="O que você vai aprender" titleId="aprender">
                <ul className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  {f.resultados.map((o) => (
                    <li key={o} className="flex items-start gap-2">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                      {o}
                    </li>
                  ))}
                </ul>
              </Panel>
            )}

            {/* Sem documento do tema a seção some, em vez de um vazio que repete o título (PD-072). */}
            {materiais.length > 0 && (
              <Panel flat title="Documentos para aplicar" titleId="documentos-formacao">
                <MaterialList materiais={materiais} baixados={new Set((baixados?.baixados ?? []).map((b) => b.material))} onBaixado={() => void recarregarBaixados()} />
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
                  <span className="text-xs text-muted-foreground">{ROTULO_DO_ESTADO[s.estado]}</span>
                </div>
                {/* Barra só em formação começada: "0 de 8 aulas" não diz nada que "não iniciada" já não diga. */}
                {s.estado !== "nao-iniciada" && s.total > 0 && <CourseProgress done={s.feitas} total={s.total} label={f.titulo} barClassName="w-full" className="w-full" />}
                {s.proxima && numeroDaProxima && (
                  <p className="text-sm">
                    <span className="text-muted-foreground">
                      {s.estado === "nao-iniciada" ? "Primeira aula" : "Próxima aula"} · {numeroDaProxima} de {s.total}
                    </span>
                    <br />
                    {s.proxima.titulo}
                  </p>
                )}
                {s.proxima ? (
                  <Link to={enderecoDaAula(f, s.proxima)} className={cn(buttonVariants({ size: "sm" }))}>
                    {s.estado === "nao-iniciada" ? "Começar formação" : "Continuar formação"}
                  </Link>
                ) : (
                  primeira && (
                    <Link to={enderecoDaAula(f, primeira)} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                      Rever as aulas
                    </Link>
                  )
                )}
                <Separator className="my-1" />
                <div className="flex flex-col gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                    {f.certificado ? <Award aria-hidden className="size-4 text-emerald-700" /> : <Lock aria-hidden className="size-4 text-muted-foreground" />}
                    Certificado
                  </h3>
                  {f.certificado ? (
                    <>
                      <p className="text-sm text-muted-foreground">Emitido em {dataCurta(f.certificado.emitidoEm)}.</p>
                      <Button size="sm" variant="outline" onClick={() => setCert(true)}>
                        Ver certificado
                      </Button>
                    </>
                  ) : certificado.devido ? (
                    // Todas concluídas e sem certificado: o perfil não tinha nome, ou a aula que faltava saiu do catálogo.
                    <>
                      <p className="text-sm text-muted-foreground">Todas as aulas concluídas.</p>
                      <Button size="sm" onClick={() => void certificado.emitir()} disabled={certificado.emitindo}>
                        Emitir certificado
                      </Button>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {f.publicada ? `Liberado ao concluir as ${s.total} aulas. ${restantes === 1 ? "Falta 1." : `Faltam ${restantes}.`}` : "Sai quando a formação estiver publicada e todas as aulas forem concluídas."}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {f.certificado && <CertificateDialog codigo={f.certificado.codigo} open={cert} onOpenChange={setCert} />}
      {certificado.dialogo}
    </div>
  )
}
