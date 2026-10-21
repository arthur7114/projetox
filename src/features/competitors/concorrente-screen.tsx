import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { Link, useNavigate, useParams } from "react-router"

import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { CartaoDeAnuncio, IndicadoresDosAnuncios } from "@/features/competitors/cartao-de-anuncio"
import { EstadoDaConsulta, Lacuna, NumeroDoTopo } from "@/features/competitors/componentes"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  compacto,
  confirmarPagina,
  diaEMes,
  gerarDossie,
  linkDaPagina,
  PLATAFORMAS,
  removerAcompanhamento,
  removerConcorrente,
  removerPagina,
  renomearConcorrente,
  rotuloDaPlataforma,
  salvarAcompanhamento,
  textoDaFalha,
  textoDoErroDoMercado,
  useAnuncios,
  useConcorrente,
  usePaginasCandidatas,
  useVisaoDoDominio,
  verificarAcompanhamento,
  type Concorrente,
  type PaginaCandidata,
} from "@/lib/conta/mercado"

// Mercado › Concorrentes › um concorrente (PD-110 · PD-112 · contrato 17): o dossiê que a IA escreve (site + SEO), as
// páginas que anunciam por ele (a pessoa confirma: a marca pode anunciar pela página do fundador), os anúncios
// coletados, o SEO no Google Brasil e o acompanhamento do blog (os 5 temas mais novos).

const LINK = "font-medium text-link underline-offset-4 hover:underline"

export function ConcorrenteScreen() {
  const { concorrenteId } = useParams()
  return empresaAberta && concorrenteId ? <Detalhe empresa={empresaAberta} id={concorrenteId} /> : null
}

function Detalhe({ empresa, id }: { empresa: EmpresaReal; id: string }) {
  const { dados: c, erro, recarregar } = useConcorrente(id)
  const navigate = useNavigate()
  const [renomear, setRenomear] = useState(false)
  const [remover, setRemover] = useState(false)

  useAskScreenContext(
    c ? `Mercado › Concorrente ${c.nome}` : "Mercado › Concorrente",
    c
      ? [
          `Domínio: ${c.dominio}`,
          c.dossie ? `Dossiê: ${c.dossie.resumo}` : "Sem dossiê",
          `Anúncios: ${c.anuncios.ativos} ativos, ${c.anuncios.novos7d} novos em 7 dias`,
          `Páginas que anunciam: ${c.paginas.map((p) => `${p.nome} (${rotuloDaPlataforma(p.plataforma)})`).join(", ") || "nenhuma confirmada"}`,
        ]
      : [],
  )

  if (erro && !c) return <TelaQueNaoCarregou titulo="Concorrente" oque="o concorrente" erro={erro} tentar={recarregar} />
  if (!c) return <Skeleton className="mx-auto h-96 w-full max-w-6xl rounded-xl" />

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <nav aria-label="Caminho" className="text-sm text-muted-foreground">
        <Link to="/competitors" className="hover:text-foreground hover:underline">
          Concorrentes
        </Link>
        <span aria-hidden> / </span>
        <span>{c.nome}</span>
      </nav>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">{c.nome}</h1>
          <a href={`https://${c.dominio}`} target="_blank" rel="noreferrer" className={`w-fit text-sm ${LINK}`}>
            {c.dominio}
          </a>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setRenomear(true)}>
            Renomear
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setRemover(true)}>
            Remover
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <DossieDoConcorrente c={c} recarregar={recarregar} />
        <div className="flex flex-col gap-6">
          <SeoDoConcorrente empresa={empresa} dominio={c.dominio} />
          <Blog empresa={empresa} c={c} recarregar={recarregar} />
        </div>
      </div>

      <Paginas c={c} recarregar={recarregar} />
      <AnunciosDoConcorrente empresa={empresa} c={c} />

      <Renomear aberto={renomear} c={c} fechar={() => setRenomear(false)} feito={recarregar} />
      <Dialog open={remover} onOpenChange={setRemover}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover {c.nome}?</DialogTitle>
            <DialogDescription>O dossiê, as páginas confirmadas e o acompanhamento do blog saem. Dá para cadastrar de novo depois.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemover(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                const r = await removerConcorrente(c.id)
                if (r.ok) navigate("/competitors")
              }}
            >
              Remover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function DossieDoConcorrente({ c, recarregar }: { c: Concorrente; recarregar: () => Promise<void> }) {
  const [gerando, setGerando] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const gerar = async () => {
    setGerando(true)
    setFalha(null)
    const r = await gerarDossie(c.id)
    setGerando(false)
    if (!r.ok) return setFalha(r.erro)
    await recarregar()
  }
  const d = c.dossie
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle className="font-semibold">Dossiê</CardTitle>
          <CardDescription>{d && c.dossieEm ? `Escrito pela IA em ${diaEMes(c.dossieEm.slice(0, 10))}, a partir de ${d.fontes.join(" e ")}` : "O que o site e o SEO dizem do concorrente, escrito pela IA"}</CardDescription>
        </div>
        <Button variant={d ? "outline" : "default"} size="sm" onClick={gerar} disabled={gerando} aria-busy={gerando}>
          {gerando ? "Lendo o site…" : d ? "Escrever de novo" : "Escrever o dossiê"}
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {falha && (
          <p role="alert" className="text-sm text-destructive">
            {falha === "ia_sem_configuracao" ? (
              <>
                A IA do espaço não está ligada. <Link to="/integrations?categoria=ia" className={LINK}>Conectar a IA</Link>
              </>
            ) : (
              textoDaFalha(falha)
            )}
          </p>
        )}
        {gerando && !d && <Skeleton className="h-40 w-full" />}
        {!d && !gerando && (
          <p className="max-w-prose text-sm text-muted-foreground">
            A IA lê a página inicial do concorrente e os números dele no Google (tráfego, palavras que mais trazem visita) e escreve o resumo, o público, a oferta, os diferenciais, os temas, o tom e as brechas que a sua empresa pode explorar.
          </p>
        )}
        {d && (
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-[8.5rem_minmax(0,1fr)]">
            <Campo rotulo="Resumo">{d.resumo}</Campo>
            <Campo rotulo="Público">{d.publico}</Campo>
            <Campo rotulo="Oferta">{d.oferta}</Campo>
            <Campo rotulo="Diferenciais">
              <Lista itens={d.diferenciais} />
            </Campo>
            <Campo rotulo="Temas">
              {d.temas.length ? (
                <span className="flex flex-wrap gap-1.5">
                  {d.temas.map((t) => (
                    <span key={t} className="rounded-sm bg-muted px-2 py-0.5 text-xs">
                      {t}
                    </span>
                  ))}
                </span>
              ) : (
                "—"
              )}
            </Campo>
            <Campo rotulo="Tom de voz">{d.tom}</Campo>
            <Campo rotulo="Brechas">
              <Lista itens={d.pontosFracos} />
            </Campo>
          </dl>
        )}
      </CardContent>
    </Card>
  )
}

function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-xs font-medium text-muted-foreground sm:pt-0.5">{rotulo}</dt>
      <dd className="max-w-prose">{children || "—"}</dd>
    </>
  )
}

function Lista({ itens }: { itens: string[] }) {
  if (!itens.length) return <>—</>
  return (
    <ul className="flex list-disc flex-col gap-1 pl-4">
      {itens.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  )
}

function SeoDoConcorrente({ empresa, dominio }: { empresa: EmpresaReal; dominio: string }) {
  const { dados: v, erro, recarregar } = useVisaoDoDominio(empresa.id, dominio)
  const q = `?dominio=${encodeURIComponent(dominio)}`
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">No Google</CardTitle>
        <CardDescription>Estimativa do mês, Google Brasil</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {erro && !v ? (
          <EstadoDaConsulta erro={erro} tentar={recarregar} />
        ) : !v ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <dl className="grid grid-cols-2 gap-4">
            <NumeroDoTopo rotulo="Tráfego orgânico" valor={compacto(v.trafegoOrganico)} />
            <NumeroDoTopo rotulo="Palavras-chave" valor={compacto(v.palavrasOrganicas)} />
            <NumeroDoTopo rotulo="Autoridade" valor={v.autoridade ?? "—"} dica="Autoridade do domínio, de 0 a 100" />
            <NumeroDoTopo rotulo="Backlinks" valor={compacto(v.backlinks)} />
          </dl>
        )}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link to={`/competitors/trafego${q}`} className={LINK}>
            Tráfego
          </Link>
          <Link to={`/competitors/trafego${q}&aba=palavras`} className={LINK}>
            Palavras-chave
          </Link>
          <Link to={`/competitors/backlinks${q}`} className={LINK}>
            Backlinks
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

function Blog({ empresa, c, recarregar }: { empresa: EmpresaReal; c: Concorrente; recarregar: () => Promise<void> }) {
  const blog = c.acompanhamentos.find((a) => a.tipo === "blog")
  const [alvo, setAlvo] = useState(`${c.dominio}/blog`)
  const [ocupado, setOcupado] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const acompanhar = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    setFalha(null)
    const r = await salvarAcompanhamento(empresa.id, { tipo: "blog", alvo, concorrente: c.id })
    setOcupado(false)
    if (!r.ok) return setFalha(r.erro)
    // A primeira leitura roda depois da resposta: relê em seguida.
    setTimeout(() => void recarregar(), 6000)
    await recarregar()
  }
  return (
    <Card>
      <CardHeader className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle className="font-semibold">Blog</CardTitle>
          <CardDescription>Os 5 temas mais novos, lidos todo dia</CardDescription>
        </div>
        {blog && (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="xs"
              onClick={async () => {
                await verificarAcompanhamento(blog.id)
                await recarregar()
              }}
            >
              Ler agora
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={async () => {
                await removerAcompanhamento(blog.id)
                await recarregar()
              }}
            >
              Parar
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!blog ? (
          <form onSubmit={acompanhar} className="flex flex-col gap-2">
            <Label htmlFor="endereco-do-blog">Endereço do blog</Label>
            <div className="flex flex-wrap gap-2">
              <Input id="endereco-do-blog" value={alvo} onChange={(e) => setAlvo(e.target.value)} className="min-w-48 flex-1" />
              <Button type="submit" size="sm" disabled={ocupado}>
                {ocupado ? "Acompanhando…" : "Acompanhar"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Achamos o feed ou o mapa do site sozinhos. Serve o endereço do site também.</p>
            {falha && (
              <p role="alert" className="text-xs text-destructive">
                {textoDaFalha(falha)}
              </p>
            )}
          </form>
        ) : blog.estado === "novo" ? (
          <p className="text-sm text-muted-foreground">Lendo o blog pela primeira vez.</p>
        ) : (
          <>
            {blog.estado === "erro" && blog.falha && <p className="text-sm text-muted-foreground">{blog.falha}</p>}
            {blog.itens.length > 0 && (
              <ol className="flex flex-col divide-y divide-border/70">
                {blog.itens.slice(0, 5).map((i) => (
                  <li key={i.url} className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0">
                    <a href={i.url} target="_blank" rel="noreferrer" className="text-sm font-medium hover:underline">
                      {i.titulo}
                    </a>
                    {i.data && <span className="text-xs text-muted-foreground">{diaEMes(i.data)}</span>}
                  </li>
                ))}
              </ol>
            )}
            <p className="text-xs text-muted-foreground">
              {blog.alvo.replace(/^https?:\/\//, "")}
              {blog.verificadoEm ? ` · lido em ${diaEMes(blog.verificadoEm.slice(0, 10))}` : ""}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function Paginas({ c, recarregar }: { c: Concorrente; recarregar: () => Promise<void> }) {
  // Quem chega do painel ou do projeto pronto (`#paginas`) e ainda não tem página já vê a busca aberta.
  const [buscando, setBuscando] = useState(() => window.location.hash === "#paginas" && c.paginas.length === 0)
  const [busca, setBusca] = useState("")
  const [termo, setTermo] = useState<string | undefined>(undefined)
  const secao = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.location.hash === "#paginas") secao.current?.scrollIntoView({ block: "start" })
  }, [])
  return (
    <Card ref={secao} id="paginas" className="scroll-mt-20">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle className="font-semibold">Páginas que anunciam</CardTitle>
          <CardDescription>Os anúncios são coletados destas páginas, todo dia. A marca pode anunciar por outra página, como a do fundador.</CardDescription>
        </div>
        {!buscando && (
          <Button size="sm" variant={c.paginas.length ? "outline" : "default"} onClick={() => setBuscando(true)}>
            Buscar páginas
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {c.paginas.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border/70">
            {c.paginas.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                <div className="flex min-w-0 flex-col">
                  <a href={linkDaPagina(p)} target="_blank" rel="noreferrer" className="truncate text-sm font-medium hover:underline">
                    {p.nome}
                  </a>
                  <span className="text-xs text-muted-foreground">
                    {rotuloDaPlataforma(p.plataforma)} · {p.falha ? "a última coleta falhou" : p.coletadoEm ? `coletada em ${diaEMes(p.coletadoEm.slice(0, 10))}` : "primeira coleta na fila"}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={async () => {
                    await removerPagina(p.id)
                    await recarregar()
                  }}
                >
                  Tirar
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          !buscando && <p className="text-sm text-muted-foreground">Nenhuma página confirmada. Busque as páginas do concorrente nas três bibliotecas e confirme as certas.</p>
        )}
        {buscando && (
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                setTermo(busca.trim() || undefined)
              }}
            >
              <div className="flex min-w-48 flex-1 flex-col gap-1.5">
                <Label htmlFor="busca-de-pagina">Buscar por outro nome (opcional)</Label>
                <Input id="busca-de-pagina" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={`O fundador, a marca do produto… (padrão: ${c.nome})`} />
              </div>
              <Button type="submit" size="sm" variant="outline">
                Buscar
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setBuscando(false)}>
                Fechar
              </Button>
            </form>
            <Candidatas c={c} termo={termo} recarregar={recarregar} />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Candidatas({ c, termo, recarregar }: { c: Concorrente; termo?: string; recarregar: () => Promise<void> }) {
  const { dados, erro, recarregar: buscarDeNovo } = usePaginasCandidatas(c.id, termo)
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [falha, setFalha] = useState<string | null>(null)
  const ja = new Set(c.paginas.map((p) => `${p.plataforma}:${p.idExterno}`))
  if (erro && !dados) return <EstadoDaConsulta erro={erro} fonte="anuncios" tentar={buscarDeNovo} />
  if (!dados) return <Skeleton className="h-32 w-full" />
  const confirmar = async (p: PaginaCandidata) => {
    setConfirmando(`${p.plataforma}:${p.idExterno}`)
    setFalha(null)
    const r = await confirmarPagina(c.id, { plataforma: p.plataforma, idExterno: p.idExterno, nome: p.nome, extra: p.extra })
    setConfirmando(null)
    if (!r.ok) return setFalha(r.erro)
    await recarregar()
  }
  return (
    <div className="flex flex-col gap-4">
      {falha && (
        <p role="alert" className="text-sm text-destructive">
          {textoDaFalha(falha)}
        </p>
      )}
      {PLATAFORMAS.map((pl) => {
        const lista = dados.candidatas.filter((x) => x.plataforma === pl.id)
        return (
          <section key={pl.id} aria-label={pl.rotulo} className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">{pl.rotulo}</h3>
            {dados.falhas.includes(pl.id) ? (
              <p className="text-sm text-muted-foreground">{textoDoErroDoMercado("fornecedor_indisponivel").texto}</p>
            ) : lista.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma página encontrada{pl.id === "linkedin" ? " com anúncios no último ano" : ""}.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border/70">
                {lista.map((p) => {
                  const chave = `${p.plataforma}:${p.idExterno}`
                  return (
                    <li key={chave} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div className="flex min-w-0 items-center gap-3">
                        {p.imagem && <img src={p.imagem} alt="" className="size-8 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" loading="lazy" />}
                        <div className="flex min-w-0 flex-col">
                          <a href={linkDaPagina({ plataforma: p.plataforma, idExterno: p.idExterno })} target="_blank" rel="noreferrer" className="truncate text-sm font-medium hover:underline">
                            {p.nome}
                          </a>
                          {p.detalhe && <span className="truncate text-xs text-muted-foreground">{p.detalhe}</span>}
                        </div>
                      </div>
                      {ja.has(chave) ? (
                        <span className="text-xs text-muted-foreground">Confirmada</span>
                      ) : (
                        <Button size="xs" variant="outline" disabled={confirmando !== null} onClick={() => void confirmar(p)}>
                          {confirmando === chave ? "Confirmando…" : "É desta marca"}
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}

function AnunciosDoConcorrente({ empresa, c }: { empresa: EmpresaReal; c: Concorrente }) {
  const { dados, erro, recarregar } = useAnuncios(empresa.id, { concorrente: c.id })
  const lista = dados?.anuncios ?? []
  return (
    <section aria-labelledby="anuncios-do-concorrente" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="anuncios-do-concorrente" className="font-heading text-base font-semibold tracking-tight">
          Anúncios no ar
        </h2>
        {lista.length > 0 && (
          <Link to={`/competitors/anuncios?concorrente=${c.id}`} className={`text-sm ${LINK}`}>
            Ver na biblioteca
          </Link>
        )}
      </div>
      {c.paginas.length > 0 && (
        <Card size="sm">
          <CardContent>
            <IndicadoresDosAnuncios i={c.anuncios} className="sm:grid-cols-4" />
          </CardContent>
        </Card>
      )}
      {c.paginas.length === 0 ? (
        <Lacuna titulo="Sem páginas confirmadas">Confirme as páginas que anunciam por este concorrente para começar a coleta.</Lacuna>
      ) : erro && !dados ? (
        <EstadoDaConsulta erro={erro} fonte="anuncios" tentar={recarregar} />
      ) : !dados ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : lista.length === 0 ? (
        <Lacuna titulo="Nenhum anúncio no ar agora">A coleta roda todo dia de madrugada; a primeira começa logo depois de confirmar a página.</Lacuna>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {lista.slice(0, 8).map((a) => (
            <li key={a.id}>
              <CartaoDeAnuncio a={a} mostrarConcorrente={false} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Renomear({ aberto, c, fechar, feito }: { aberto: boolean; c: Concorrente; fechar: () => void; feito: () => Promise<void> }) {
  const [nome, setNome] = useState(c.nome)
  const [falha, setFalha] = useState<string | null>(null)
  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    const r = await renomearConcorrente(c.id, nome.trim())
    if (!r.ok) return setFalha(r.erro)
    fechar()
    await feito()
  }
  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && fechar()}>
      <DialogContent>
        <form onSubmit={salvar} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Renomear concorrente</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nome-do-concorrente">Nome</Label>
            <Input id="nome-do-concorrente" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} />
            {falha && (
              <p role="alert" className="text-xs text-destructive">
                {textoDaFalha(falha)}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={fechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!nome.trim()}>
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
