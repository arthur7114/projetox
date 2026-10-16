import { ArrowDown, ArrowUp, ChevronRight, MoreHorizontal } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { Link, useNavigate, useParams } from "react-router"

import { StatusNote } from "@/components/domain/status-note"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import {
  CATEGORIAS,
  criarAula,
  criarFormacao,
  dataCurta,
  duracao,
  editarAula,
  editarFormacao,
  excluirAula,
  excluirFormacao,
  lerRelogio,
  NIVEIS,
  ordenarAulas,
  publicarFormacao,
  relogio,
  textoDoErro,
  useCatalogoDaEquipe,
  useFormacaoDaEquipe,
  type Aula,
  type Categoria,
  type DadosDaFormacao,
  type Formacao,
  type Nivel,
  type Video,
} from "@/lib/conta/conteudo"
import { cn } from "@/lib/utils"

// Edição do catálogo de Formações (PD-094): só a equipe da The Growth (EQUIPE_DA_PLATAFORMA; a API confere quem é e
// chama o banco com a chave secreta). Formação nasce rascunho; publicar pede ao menos uma aula e vídeo em todas, e a
// publicada não aceita aula sem vídeo. O vídeo é a URL do YouTube, do Vimeo, do Panda Video ou de um arquivo .mp4/.webm.
// Excluir (formação ou aula) pede confirmação. Carrega sob demanda: quem não é da equipe nunca baixa esta tela.

const PROVEDOR: Record<Video["provedor"], string> = { youtube: "YouTube", vimeo: "Vimeo", panda: "Panda Video", arquivo: "Arquivo de vídeo" }
/** Endereços que as rotas de Formações já usam: uma formação com esse slug ficaria escondida (o servidor também recusa). */
const RESERVADOS = new Set(["editar", "nova"])
const SEM_VIDEO_NA_PUBLICADA = "Numa formação publicada, toda aula precisa de vídeo. Para salvar sem vídeo, volte a formação a rascunho antes."
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

function Cabecalho({ trilha, titulo, children, nota }: { trilha: { para?: string; rotulo: string }[]; titulo: string; children?: ReactNode; nota?: string | null }) {
  return (
    <header className="relative flex flex-col gap-2">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
        {trilha.map((t, i) => (
          <span key={t.rotulo} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight aria-hidden className="size-3 shrink-0" />}
            {t.para ? (
              <Link to={t.para} className="truncate rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                {t.rotulo}
              </Link>
            ) : (
              <span aria-current="page" className="truncate text-foreground">
                {t.rotulo}
              </span>
            )}
          </span>
        ))}
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h1 className="font-display text-2xl font-semibold">{titulo}</h1>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
      <StatusNote message={nota} />
    </header>
  )
}

/** Fora da equipe, ou sem a chave secreta no deploy: a tela diz o porquê. */
function SemAcesso({ erro }: { erro: string }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-2">
      <h1 className="font-display text-2xl font-semibold">Editar catálogo</h1>
      <p className="text-sm text-muted-foreground">{erro === "sem_permissao" ? "Só a equipe da The Growth edita o catálogo de Formações." : textoDoErro(erro)}</p>
      <Link to="/learn" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-2")}>
        Voltar para Formações
      </Link>
    </div>
  )
}

function useNota() {
  const [nota, setNota] = useState<string | null>(null)
  useEffect(() => {
    if (!nota) return
    const t = window.setTimeout(() => setNota(null), 5000)
    return () => window.clearTimeout(t)
  }, [nota])
  return [nota, setNota] as const
}

// ─── Lista ────────────────────────────────────────────────────────────────────────────────────────────────────

export function EditorDoCatalogo() {
  const { dados, erro } = useCatalogoDaEquipe(true)
  if (!dados) return erro ? <SemAcesso erro={erro} /> : <Skeleton className="mx-auto h-64 w-full max-w-6xl rounded-xl" />
  const formacoes = dados.formacoes
  const publicadas = formacoes.filter((f) => f.publicada).length

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <Cabecalho trilha={[{ para: "/learn", rotulo: "Formações" }, { rotulo: "Editar catálogo" }]} titulo="Editar catálogo">
        <Link to="/learn/editar/nova" className={cn(buttonVariants({ size: "sm" }))}>
          Nova formação
        </Link>
      </Cabecalho>
      <p className="-mt-4 text-sm text-muted-foreground">
        {formacoes.length === 0 ? "Nenhuma formação ainda. O catálogo aparece para os clientes quando a primeira for publicada." : `${formacoes.length} ${formacoes.length === 1 ? "formação" : "formações"}, ${publicadas} ${publicadas === 1 ? "publicada" : "publicadas"}`}
      </p>
      {formacoes.length > 0 && (
        <Card className="py-0">
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Formação</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Aulas</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Atualizada</TableHead>
                  <TableHead className="pr-4 text-right">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {formacoes.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="max-w-80 pl-4">
                      <Link to={`/learn/editar/${f.id}`} className="font-medium hover:underline">
                        {f.titulo}
                      </Link>
                      {f.destaque && <span className="ml-2 text-xs text-muted-foreground">destaque</span>}
                    </TableCell>
                    <TableCell>{f.categoria}</TableCell>
                    <TableCell className="text-right tabular-nums">{f.totalDeAulas}</TableCell>
                    <TableCell>{f.publicada ? "Publicada" : <span className="text-muted-foreground">Rascunho</span>}</TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">{dataCurta(f.atualizadaEm)}</TableCell>
                    <TableCell className="pr-4 text-right">
                      <Link to={`/learn/${f.slug}`} className={cn(buttonVariants({ variant: "ghost", size: "xs" }))}>
                        Ver como aluno
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ─── Uma formação ─────────────────────────────────────────────────────────────────────────────────────────────

export function EditorDaFormacao() {
  const { formacaoId = "" } = useParams()
  const nova = formacaoId === "nova"
  const { dados, erro, recarregar } = useFormacaoDaEquipe(nova ? null : formacaoId)
  // Formação nova: o catálogo da equipe confere o acesso antes de mostrar o formulário.
  const { dados: acesso, erro: semAcesso } = useCatalogoDaEquipe(nova)
  if (nova) {
    if (!acesso) return semAcesso ? <SemAcesso erro={semAcesso} /> : <Skeleton className="mx-auto h-64 w-full max-w-4xl rounded-xl" />
    return <FormularioDaFormacao key="nova" formacao={null} recarregar={async () => undefined} />
  }
  if (!dados) return erro ? <SemAcesso erro={erro} /> : <Skeleton className="mx-auto h-64 w-full max-w-6xl rounded-xl" />
  return <FormularioDaFormacao key={dados.id} formacao={dados} recarregar={recarregar} />
}

type Campos = { titulo: string; slug: string; descricao: string; categoria: Categoria; nivel: Nivel; professor: string; resultados: string; destaque: boolean; ordem: string }

const camposDe = (f: Formacao | null): Campos => ({
  titulo: f?.titulo ?? "",
  slug: f?.slug ?? "",
  descricao: f?.descricao ?? "",
  categoria: f?.categoria ?? "Tráfego Pago",
  nivel: f?.nivel ?? "Básico",
  // O PRD (§ 5.2 · § 12) tem um professor só nas formações da The Growth.
  professor: f?.professor ?? "William Brito",
  resultados: (f?.resultados ?? []).join("\n"),
  destaque: f?.destaque ?? false,
  ordem: String(f?.ordem ?? 0),
})

function FormularioDaFormacao({ formacao: f, recarregar }: { formacao: Formacao | null; recarregar: () => Promise<void> }) {
  const navigate = useNavigate()
  const [c, setC] = useState<Campos>(() => camposDe(f))
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [nota, setNota] = useNota()
  const [excluindo, setExcluindo] = useState(false)
  const mudou = JSON.stringify(c) !== JSON.stringify(camposDe(f))
  const set = <K extends keyof Campos>(k: K, v: Campos[K]) => setC((x) => ({ ...x, [k]: v }))

  const salvar = async () => {
    setErro(null)
    const resultados = c.resultados.split("\n").map((r) => r.trim()).filter(Boolean)
    const slug = c.slug.trim().toLowerCase()
    if (!c.titulo.trim()) return setErro("Dê um título à formação.")
    if (!c.professor.trim()) return setErro("Diga quem é o professor.")
    if (slug && (!SLUG.test(slug) || RESERVADOS.has(slug))) return setErro("O endereço usa só letras minúsculas sem acento, números e hífens, e não pode ser “editar” nem “nova”.")
    if (resultados.length > 12) return setErro("Até 12 itens em “O que você vai aprender”.")
    const dados: DadosDaFormacao = {
      slug: slug || undefined,
      titulo: c.titulo.trim(),
      descricao: c.descricao.trim(),
      categoria: c.categoria,
      nivel: c.nivel,
      professor: c.professor.trim(),
      resultados,
      destaque: c.destaque,
      ordem: Math.max(0, Math.floor(Number(c.ordem) || 0)),
    }
    setSalvando(true)
    const r = f ? await editarFormacao(f.id, dados) : await criarFormacao(dados)
    setSalvando(false)
    if (!r.ok) return setErro(textoDoErro(r.erro))
    if (!f) return navigate(`/learn/editar/${r.dados.id}`, { replace: true })
    await recarregar()
    setNota("Formação salva")
  }

  const publicar = async (publicada: boolean) => {
    if (!f) return
    setErro(null)
    const r = await publicarFormacao(f.id, publicada)
    if (!r.ok) return setErro(textoDoErro(r.erro))
    await recarregar()
    setNota(publicada ? "Formação publicada: já aparece no catálogo." : "Formação voltou a rascunho.")
  }

  const excluir = async () => {
    if (!f) return
    const r = await excluirFormacao(f.id)
    if (!r.ok) {
      setExcluindo(false)
      return setErro(textoDoErro(r.erro))
    }
    navigate("/learn/editar", { replace: true })
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <Cabecalho trilha={[{ para: "/learn", rotulo: "Formações" }, { para: "/learn/editar", rotulo: "Editar catálogo" }, { rotulo: f ? f.titulo : "Nova formação" }]} titulo={f ? f.titulo : "Nova formação"} nota={nota}>
        {f && (
          <>
            <span className="text-sm text-muted-foreground">{f.publicada ? "Publicada" : "Rascunho"}</span>
            <Link to={`/learn/${f.slug}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              Ver como aluno
            </Link>
            <Button size="sm" variant={f.publicada ? "outline" : "default"} onClick={() => void publicar(!f.publicada)}>
              {f.publicada ? "Voltar a rascunho" : "Publicar"}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label="Mais ações da formação" />}>
                <MoreHorizontal />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onClick={() => setExcluindo(true)}>
                  Excluir formação
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </Cabecalho>

      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}

      <Card>
        <CardContent>
          <form
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              void salvar()
            }}
          >
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="f-titulo">Título</Label>
              <Input id="f-titulo" value={c.titulo} maxLength={120} onChange={(e) => set("titulo", e.target.value)} required />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="f-descricao">Descrição</Label>
              <Textarea id="f-descricao" value={c.descricao} maxLength={2000} rows={3} onChange={(e) => set("descricao", e.target.value)} placeholder="Para quem é e o que a pessoa sai sabendo fazer." />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-categoria">Categoria</Label>
              <Select value={c.categoria} onValueChange={(v) => set("categoria", String(v) as Categoria)}>
                <SelectTrigger id="f-categoria" className="w-full">
                  <SelectValue>{c.categoria}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIAS.map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-nivel">Nível</Label>
              <Select value={c.nivel} onValueChange={(v) => set("nivel", String(v) as Nivel)}>
                <SelectTrigger id="f-nivel" className="w-full">
                  <SelectValue>{c.nivel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {NIVEIS.map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-professor">Professor</Label>
              <Input id="f-professor" value={c.professor} maxLength={80} onChange={(e) => set("professor", e.target.value)} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-slug">Endereço</Label>
              <Input id="f-slug" value={c.slug} maxLength={80} onChange={(e) => set("slug", e.target.value)} placeholder="sai do título" aria-describedby="f-slug-nota" />
              <span id="f-slug-nota" className="text-xs text-muted-foreground">
                /learn/{c.slug.trim() || "…"}
                {f?.publicada && " · mudar quebra os links já enviados"}
              </span>
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="f-resultados">O que você vai aprender</Label>
              <Textarea id="f-resultados" value={c.resultados} rows={4} onChange={(e) => set("resultados", e.target.value)} placeholder={"Um resultado por linha, até 12.\nEx.: montar a estrutura de campanhas por objetivo"} />
            </div>
            <div className="flex items-center gap-2">
              <Switch id="f-destaque" checked={c.destaque} onCheckedChange={(v) => set("destaque", Boolean(v))} />
              <Label htmlFor="f-destaque">Destaque no catálogo</Label>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="f-ordem">Posição no catálogo</Label>
              <Input id="f-ordem" type="number" min={0} inputMode="numeric" value={c.ordem} onChange={(e) => set("ordem", e.target.value)} className="w-28" />
            </div>
            <div className="flex items-center gap-3 sm:col-span-2">
              <Button type="submit" size="sm" disabled={salvando || (!!f && !mudou)}>
                {f ? "Salvar alterações" : "Criar formação"}
              </Button>
              {!f && <span className="text-xs text-muted-foreground">Ela nasce rascunho: as aulas vêm depois.</span>}
            </div>
          </form>
        </CardContent>
      </Card>

      {f && <Aulas formacao={f} recarregar={recarregar} avisar={setNota} />}

      <Dialog open={excluindo} onOpenChange={setExcluindo}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir formação</DialogTitle>
            <DialogDescription>
              {f?.titulo} sai do catálogo com as aulas e o progresso de quem estava fazendo. Os certificados já emitidos continuam válidos.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setExcluindo(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => void excluir()}>
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ─── Aulas ────────────────────────────────────────────────────────────────────────────────────────────────────

type CamposDaAula = { modulo: string; titulo: string; resumo: string; duracao: string; videoUrl: string; slug: string }

function Aulas({ formacao: f, recarregar, avisar }: { formacao: Formacao; recarregar: () => Promise<void>; avisar: (t: string) => void }) {
  const aulas = f.modulos.flatMap((m) => m.aulas)
  const modulos = [...new Set(aulas.map((a) => a.modulo))]
  const [editando, setEditando] = useState<Aula | "nova" | null>(null)
  const [apagando, setApagando] = useState<Aula | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const semVideo = aulas.filter((a) => !a.videoUrl).length

  // Um pedido de cada vez: a ordem nova sai da lista que está na tela, e a tela só muda depois de recarregar.
  const mover = async (i: number, para: number) => {
    if (ocupado) return
    const ids = aulas.map((a) => a.id)
    ;[ids[i], ids[para]] = [ids[para], ids[i]]
    setErro(null)
    setOcupado(true)
    const r = await ordenarAulas(f.id, ids)
    if (r.ok) await recarregar()
    setOcupado(false)
    if (!r.ok) setErro(textoDoErro(r.erro))
  }

  const apagar = async (a: Aula) => {
    setErro(null)
    setOcupado(true)
    const r = await excluirAula(a.id)
    if (r.ok) await recarregar()
    setOcupado(false)
    setApagando(null)
    if (!r.ok) return setErro(textoDoErro(r.erro))
    avisar(`Aula excluída: ${a.titulo}`)
  }

  return (
    <section aria-labelledby="aulas" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="aulas" className="font-heading text-base font-semibold tracking-tight">
          Aulas
        </h2>
        <span className="text-xs text-muted-foreground">
          {aulas.length ? `${aulas.length} ${aulas.length === 1 ? "aula" : "aulas"} · ${duracao(f.segundos)}${semVideo ? ` · ${semVideo} sem vídeo` : ""}` : "Publicar pede ao menos uma aula, com vídeo"}
        </span>
      </div>
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      {aulas.length > 0 && (
        <Card className="py-0">
          <CardContent className="px-0">
            <ol className="divide-y divide-border/70">
              {aulas.map((a, i) => (
                <li key={a.id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="text-muted-foreground tabular-nums">{i + 1}.</span>
                  <span className="flex min-w-0 flex-col">
                    <button type="button" onClick={() => setEditando(a)} className="truncate text-left font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                      {a.titulo}
                    </button>
                    <span className="truncate text-xs text-muted-foreground">
                      {a.modulo} · {a.segundos > 0 ? relogio(a.segundos) : "sem duração"} · {a.video ? PROVEDOR[a.video.provedor] : <span className="font-medium text-destructive">sem vídeo</span>}
                    </span>
                  </span>
                  <span className="flex items-center gap-0.5">
                    <Button variant="ghost" size="icon-xs" disabled={ocupado || i === 0} onClick={() => void mover(i, i - 1)} aria-label={`Subir ${a.titulo}`}>
                      <ArrowUp />
                    </Button>
                    <Button variant="ghost" size="icon-xs" disabled={ocupado || i === aulas.length - 1} onClick={() => void mover(i, i + 1)} aria-label={`Descer ${a.titulo}`}>
                      <ArrowDown />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button size="icon-xs" variant="ghost" aria-label={`Mais ações: ${a.titulo}`} />}>
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditando(a)}>Editar aula</DropdownMenuItem>
                        <DropdownMenuItem render={<Link to={`/learn/${f.slug}/${a.slug}`} />}>Ver como aluno</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => setApagando(a)}>
                          Excluir aula
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
      <div>
        <Button size="sm" variant="outline" onClick={() => setEditando("nova")}>
          Nova aula
        </Button>
      </div>
      <Dialog open={!!apagando} onOpenChange={(v) => !v && !ocupado && setApagando(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir aula</DialogTitle>
            <DialogDescription>
              {apagando?.titulo} sai da formação, com o progresso e as anotações dos alunos nesta aula.
              {f.publicada && " Quem tinha concluído todas as outras aulas recebe o certificado."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setApagando(null)} disabled={ocupado}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => apagando && void apagar(apagando)} disabled={ocupado}>
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {editando && (
        <DialogoDaAula
          formacao={f}
          aula={editando === "nova" ? null : editando}
          modulos={modulos}
          onFechar={() => setEditando(null)}
          onSalvou={async (texto) => {
            setEditando(null)
            await recarregar()
            avisar(texto)
          }}
        />
      )}
    </section>
  )
}

function DialogoDaAula({ formacao: f, aula: a, modulos, onFechar, onSalvou }: { formacao: Formacao; aula: Aula | null; modulos: string[]; onFechar: () => void; onSalvou: (texto: string) => Promise<void> }) {
  const [c, setC] = useState<CamposDaAula>(() => ({
    modulo: a?.modulo ?? modulos.at(-1) ?? "",
    titulo: a?.titulo ?? "",
    resumo: a?.resumo ?? "",
    duracao: a && a.segundos > 0 ? relogio(a.segundos) : "",
    videoUrl: a?.videoUrl ?? "",
    slug: a?.slug ?? "",
  }))
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const set = <K extends keyof CamposDaAula>(k: K, v: CamposDaAula[K]) => setC((x) => ({ ...x, [k]: v }))

  const salvar = async () => {
    setErro(null)
    if (!c.modulo.trim()) return setErro("Diga em qual módulo a aula fica.")
    if (!c.titulo.trim()) return setErro("Dê um título à aula.")
    const segundos = c.duracao.trim() ? lerRelogio(c.duracao) : 0
    if (segundos === null) return setErro("Escreva a duração como 12:30 (minutos e segundos) ou 1:05:00.")
    const slug = c.slug.trim().toLowerCase()
    if (slug && !SLUG.test(slug)) return setErro("O endereço da aula usa só letras minúsculas sem acento, números e hífens.")
    const url = c.videoUrl.trim()
    if (!url && f.publicada) return setErro(SEM_VIDEO_NA_PUBLICADA)
    if (url && !/^https:\/\//i.test(url)) return setErro("O link do vídeo começa com https://.")
    setSalvando(true)
    const dados = { modulo: c.modulo.trim(), slug: slug || undefined, titulo: c.titulo.trim(), resumo: c.resumo.trim(), segundos, videoUrl: url || null }
    const r = a ? await editarAula(a.id, dados) : await criarAula(f.id, dados)
    setSalvando(false)
    if (!r.ok) return setErro(r.erro === "aula_sem_video" ? SEM_VIDEO_NA_PUBLICADA : textoDoErro(r.erro))
    await onSalvou(a ? "Aula salva" : `Aula criada${r.dados.video ? ` · vídeo do ${PROVEDOR[r.dados.video.provedor]}` : ""}`)
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{a ? "Editar aula" : "Nova aula"}</DialogTitle>
          <DialogDescription>{f.titulo}</DialogDescription>
        </DialogHeader>
        <form
          id="form-aula"
          noValidate
          className="flex flex-col gap-3 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            void salvar()
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="a-modulo">Módulo</Label>
            <Input id="a-modulo" list="a-modulos" value={c.modulo} maxLength={120} onChange={(e) => set("modulo", e.target.value)} placeholder="Ex.: Fundamentos" />
            <datalist id="a-modulos">
              {modulos.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="a-titulo">Título</Label>
            <Input id="a-titulo" value={c.titulo} maxLength={160} onChange={(e) => set("titulo", e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="a-video">Link do vídeo</Label>
            <Input id="a-video" type="url" inputMode="url" value={c.videoUrl} maxLength={500} onChange={(e) => set("videoUrl", e.target.value)} placeholder="https://www.youtube.com/watch?v=…" aria-describedby="a-video-nota" />
            <span id="a-video-nota" className="text-xs text-muted-foreground">
              YouTube (pode ser não listado), Vimeo, Panda Video ou um arquivo .mp4 ou .webm.{f.publicada && " Obrigatório: a formação está publicada."}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="a-duracao">Duração</Label>
              <Input id="a-duracao" value={c.duracao} onChange={(e) => set("duracao", e.target.value)} placeholder="12:30" inputMode="numeric" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="a-slug">Endereço</Label>
              <Input id="a-slug" value={c.slug} maxLength={80} onChange={(e) => set("slug", e.target.value)} placeholder="sai do título" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="a-resumo">Resumo</Label>
            <Textarea id="a-resumo" value={c.resumo} maxLength={1000} rows={3} onChange={(e) => set("resumo", e.target.value)} placeholder="O que a aula ensina, em duas frases." />
          </div>
          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit" form="form-aula" disabled={salvando}>
            {a ? "Salvar aula" : "Criar aula"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
