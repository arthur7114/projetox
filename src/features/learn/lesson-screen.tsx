import { Check, ChevronLeft, ChevronRight, SkipForward } from "lucide-react"
import { useRef, useState } from "react"
import { Link, useParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { materiaisDoTema } from "@/content/materiais"
import { concluirAula, relogio, salvarAnotacao, textoDoErro, useFormacao, useMateriaisBaixados, type Formacao } from "@/lib/conta/conteudo"
import { cn } from "@/lib/utils"

import { CertificateDialog } from "./components/certificate-dialog"
import { CourseProgress } from "./components/course-progress"
import { LessonList } from "./components/lesson-list"
import { LessonPlayer } from "./components/lesson-player"
import { MaterialList } from "./components/material-list"
import { FaixaDeRascunho, FalhaAoCarregar, NaoEncontrada } from "./course-detail-screen"
import { aulasDe, enderecoDaAula, enderecoDaFormacao, posicaoDaAula } from "./learn-lib"
import { useClearLastChange } from "./use-clear-last-change"
import { useEmitirCertificado } from "./use-emitir-certificado"

// 09.2 Aula (screen-contracts.md › 09.2 · PD-035 · PD-094): player do vídeo cadastrado, conteúdo da formação ao lado,
// sobre · documentos · anotações. Chegar ao fim do vídeo conclui a aula; "Marcar como concluída" faz o mesmo. A última
// aula que faltava emite o certificado, no banco; sem nome no perfil, a tela pede o nome antes (nunca sai com o e-mail).
export function LessonScreen() {
  const { courseId = "", lessonId = "" } = useParams()
  const { dados: f, erro, recarregar } = useFormacao(courseId)
  const pos = f ? posicaoDaAula(f, lessonId) : null
  useAskScreenContext("Formações", f && pos?.aula ? [`Formação: ${f.titulo}`, `Aula ${pos.numero}: ${pos.aula.titulo}`] : [])
  if (!f) {
    if (erro) return erro === "nao_encontrado" ? <NaoEncontrada /> : <FalhaAoCarregar recarregar={recarregar} />
    return (
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="aspect-video w-full rounded-xl lg:col-span-8" />
        <Skeleton className="h-64 w-full rounded-xl lg:col-span-4" />
      </div>
    )
  }
  if (!pos?.aula) return <NaoEncontrada titulo="Aula não encontrada" voltar={{ para: enderecoDaFormacao(f), rotulo: `Voltar para ${f.titulo}` }} />
  // Remonta por aula: player, rascunho da anotação e aba voltam ao início.
  return <AulaDaFormacao key={pos.aula.id} formacao={f} slug={lessonId} recarregar={recarregar} />
}

function AulaDaFormacao({ formacao: f, slug, recarregar }: { formacao: Formacao; slug: string; recarregar: () => Promise<void> }) {
  const pos = posicaoDaAula(f, slug)
  const x = pos.aula!
  const s = aulasDe(f)
  const previa = !f.publicada
  const { lastChange, avisar } = useLearn()
  const [cert, setCert] = useState(false)
  const [rascunho, setRascunho] = useState(() => x.anotacao ?? "")
  const [salvando, setSalvando] = useState(false)
  const concluindo = useRef(false)
  const { dados: baixados, recarregar: recarregarBaixados } = useMateriaisBaixados()
  useClearLastChange()
  const feita = !!x.concluidaEm
  const materiais = materiaisDoTema(f.categoria)
  const anotacao = x.anotacao ?? ""
  const anotacaoMudou = rascunho !== anotacao

  const certificado = useEmitirCertificado(
    f,
    async () => {
      avisar(`${f.titulo}: formação concluída. Certificado emitido.`)
      await recarregar()
    },
    avisar
  )

  const concluir = async () => {
    if (previa || feita || concluindo.current) return
    concluindo.current = true
    const r = await concluirAula(x.id)
    concluindo.current = false
    if (!r.ok) return avisar(textoDoErro(r.erro))
    if (r.dados.pedeNome) {
      // A aula ficou concluída; falta o nome para o certificado sair.
      avisar(`Aula concluída · ${r.dados.concluidas} de ${r.dados.totalDeAulas}`)
      certificado.pedirNome()
    } else avisar(r.dados.certificado && !f.certificado ? `${f.titulo}: formação concluída. Certificado emitido.` : `Aula concluída · ${r.dados.concluidas} de ${r.dados.totalDeAulas}`)
    await recarregar()
  }

  const salvarNota = async () => {
    setSalvando(true)
    const r = await salvarAnotacao(x.id, rascunho)
    setSalvando(false)
    if (!r.ok) return avisar(textoDoErro(r.erro))
    if (!rascunho.trim()) setRascunho("")
    avisar(rascunho.trim() ? "Anotação salva" : "Anotação apagada")
    await recarregar()
  }

  // Depois do fim: a próxima na ordem; na última, o certificado, ou a aula que ficou para trás.
  const pendente = s.proxima && s.proxima.id !== x.id ? s.proxima : null
  const botaoNoEscuro = cn(buttonVariants({ size: "sm" }), "bg-white text-brand-ocean hover:bg-white/90")
  const fim = pos.seguinte
    ? { titulo: `A seguir: ${pos.seguinte.titulo}`, acao: <Link to={enderecoDaAula(f, pos.seguinte)} className={botaoNoEscuro}><SkipForward data-icon="inline-start" />Próxima aula</Link> }
    : f.certificado
      ? { titulo: "Formação concluída", acao: <Button size="sm" className="bg-white text-brand-ocean hover:bg-white/90" onClick={() => setCert(true)}>Ver certificado</Button> }
      : pendente
        ? { titulo: `Falta concluir: ${pendente.titulo}`, acao: <Link to={enderecoDaAula(f, pendente)} className={botaoNoEscuro}>Ir para a aula pendente</Link> }
        : certificado.devido
          ? { titulo: "Formação concluída", acao: <Button size="sm" className="bg-white text-brand-ocean hover:bg-white/90" disabled={certificado.emitindo} onClick={() => void certificado.emitir()}>Emitir certificado</Button> }
          : { titulo: "Última aula da formação", acao: null }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
        <Link to="/learn" className="shrink-0 rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          Formações
        </Link>
        <ChevronRight aria-hidden className="size-3 shrink-0" />
        <Link to={enderecoDaFormacao(f)} className="truncate rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          {f.titulo}
        </Link>
        <ChevronRight aria-hidden className="size-3 shrink-0" />
        <span aria-current="page" className="shrink-0 text-foreground">
          Aula {pos.numero}
        </span>
      </nav>

      <FaixaDeRascunho formacao={f} />

      <div className="@container">
        <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-4 @4xl:col-span-8">
            <LessonPlayer aula={x} numero={pos.numero} previa={previa} fimTitulo={fim.titulo} fimAcao={fim.acao} onFim={() => void concluir()} />

            {/* A posição vem sob o título, curta: breadcrumb e lista ao lado já dizem formação e módulo. */}
            <header className="flex flex-col gap-1">
              <h1 className="font-display text-2xl font-semibold">{x.titulo}</h1>
              <p className="text-sm text-muted-foreground">
                Aula {pos.numero} de {pos.total}
                {x.segundos > 0 && ` · ${relogio(x.segundos)}`}
              </p>
            </header>

            <div className="relative flex flex-wrap items-center gap-2">
              {feita ? (
                <>
                  <span className="inline-flex h-7 items-center gap-1.5 text-sm font-medium text-emerald-700">
                    <Check aria-hidden className="size-4" />
                    Aula concluída
                  </span>
                  {certificado.devido && (
                    <Button size="sm" onClick={() => void certificado.emitir()} disabled={certificado.emitindo}>
                      Emitir certificado
                    </Button>
                  )}
                </>
              ) : (
                !previa && (
                  <Button size="sm" variant="outline" onClick={() => void concluir()}>
                    <Check data-icon="inline-start" />
                    Marcar como concluída
                  </Button>
                )
              )}
              <span className="ml-auto flex items-center gap-2">
                {pos.anterior && (
                  <Link to={enderecoDaAula(f, pos.anterior)} aria-label={`Aula anterior: ${pos.anterior.titulo}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                    <ChevronLeft data-icon="inline-start" />
                    Anterior
                  </Link>
                )}
                {pos.seguinte ? (
                  <Link to={enderecoDaAula(f, pos.seguinte)} aria-label={`Próxima aula: ${pos.seguinte.titulo}`} className={cn(buttonVariants({ variant: feita ? "default" : "outline", size: "sm" }))}>
                    Próxima aula
                    <ChevronRight data-icon="inline-end" />
                  </Link>
                ) : (
                  <Link to={enderecoDaFormacao(f)} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                    Voltar à formação
                  </Link>
                )}
              </span>
              <StatusNote message={lastChange} />
            </div>

            <Tabs defaultValue="sobre">
              <TabsList>
                <TabsTrigger value="sobre">Sobre a aula</TabsTrigger>
                {materiais.length > 0 && <TabsTrigger value="documentos">Documentos</TabsTrigger>}
                <TabsTrigger value="anotacoes">Anotações{anotacao.trim() ? " · 1" : ""}</TabsTrigger>
              </TabsList>
              <TabsContent value="sobre" className="flex flex-col gap-3 pt-4 text-sm">
                {x.resumo && <p className="max-w-[70ch]">{x.resumo}</p>}
                <p className="text-muted-foreground">Com {f.professor}</p>
              </TabsContent>
              {materiais.length > 0 && (
                <TabsContent value="documentos" className="pt-4">
                  <MaterialList materiais={materiais} baixados={new Set((baixados?.baixados ?? []).map((b) => b.material))} onBaixado={() => void recarregarBaixados()} />
                </TabsContent>
              )}
              <TabsContent value="anotacoes" className="pt-4">
                {previa ? (
                  <p className="text-sm text-muted-foreground">Na prévia de rascunho as anotações não são salvas.</p>
                ) : (
                  <form
                    className="flex flex-col gap-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      void salvarNota()
                    }}
                  >
                    <label htmlFor="nota" className="text-sm text-muted-foreground">
                      Suas anotações desta aula. Só você vê.
                    </label>
                    <Textarea id="nota" value={rascunho} onChange={(e) => setRascunho(e.target.value)} rows={4} maxLength={10000} placeholder="Ex.: testar orçamento maior na campanha de inverno" />
                    <div className="flex items-center gap-3">
                      <Button type="submit" size="sm" disabled={!anotacaoMudou || salvando}>
                        Salvar anotação
                      </Button>
                      {anotacaoMudou && <span className="text-xs text-muted-foreground">alterações não salvas</span>}
                    </div>
                  </form>
                )}
              </TabsContent>
            </Tabs>
          </div>

          <aside className="min-w-0 @4xl:col-span-4" aria-labelledby="conteudo-formacao">
            <Panel
              title={
                <Link to={enderecoDaFormacao(f)} id="conteudo-formacao" className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                  {f.titulo}
                </Link>
              }
              className="@4xl:sticky @4xl:top-4"
            >
              <div className="flex flex-col gap-4">
                {s.feitas > 0 && <CourseProgress done={s.feitas} total={s.total} label={f.titulo} className="w-full" barClassName="w-full" />}
                <LessonList formacao={f} atual={x.slug} proxima={s.proxima?.id} compacta />
              </div>
            </Panel>
          </aside>
        </div>
      </div>

      {f.certificado && <CertificateDialog codigo={f.certificado.codigo} open={cert} onOpenChange={setCert} />}
      {certificado.dialogo}
    </div>
  )
}
