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
import { Cascata, LinhaEmCascata } from "@/components/movimento/cascata"
import { SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { CartaoDeAnuncio, IndicadoresDosAnuncios } from "@/features/competitors/cartao-de-anuncio"
import { ContasQueAnunciam } from "@/features/competitors/contas-que-anunciam"
import { EstadoDaConsulta, FaixaDoSite, Lacuna } from "@/features/competitors/componentes"
import { escalaDosDias } from "@/features/competitors/dias-no-ar"
import { GRADE_DE_ANUNCIOS, ITEM_DA_GRADE } from "@/features/competitors/estilo"
import { Favicon } from "@/features/competitors/favicon"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"
import {
  diaEMes,
  gerarDossie,
  removerAcompanhamento,
  removerConcorrente,
  renomearConcorrente,
  rotuloDaPlataforma,
  salvarAcompanhamento,
  textoDaFalha,
  useAnuncios,
  useConcorrente,
  useVisaoDoDominio,
  verificarAcompanhamento,
  type Concorrente,
} from "@/lib/conta/mercado"

// Mercado › Concorrentes › um concorrente (PD-110 · PD-112 · contrato 17): o dossiê que a IA escreve (site + SEO), as
// contas que anunciam por ele (PD-190 a PD-192, em contas-que-anunciam.tsx: a busca ranqueia e a pessoa confirma), os anúncios
// coletados, o SEO no Google Brasil e o acompanhamento do blog (os 5 temas mais novos).

const LINK = "font-medium text-link underline-offset-4 hover:underline"
const CAMPOS_DO_DOSSIE = ["Resumo", "Público", "Oferta", "Diferenciais", "Temas", "Tom de voz", "Brechas"]
/** As fontes do dossiê em frase ("site (x.com.br)" e "SEO no Google Brasil (DataForSEO)" viram "do site e dos números no Google"). */
function deOndeVeio(fontes: string[]): string {
  const partes = [fontes.some((f) => /site/i.test(f)) && "do site", fontes.some((f) => /google|seo/i.test(f)) && "dos números no Google"].filter(Boolean)
  return partes.length ? `, a partir ${partes.join(" e ")}` : ""
}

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
          `Contas que anunciam: ${c.paginas.map((p) => `${p.nome} (${rotuloDaPlataforma(p.plataforma)})`).join(", ") || "nenhuma confirmada"}`,
        ]
      : [],
  )

  if (erro && !c) return <TelaQueNaoCarregou titulo="Concorrente" oque="o concorrente" erro={erro} tentar={recarregar} />
  if (!c) {
    // A geometria da tela (direção visual › 3.10): o caminho, o título e o domínio; as contas; a faixa do Google.
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8" aria-busy="true" aria-label="Carregando o concorrente">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-[6.75rem] w-full rounded-xl" />
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <nav aria-label="Caminho" className="text-sm text-muted-foreground">
        <Link to="/competitors" className="hover:text-foreground hover:underline">
          Concorrentes
        </Link>
        <span aria-hidden> / </span>
        <span>{c.nome}</span>
      </nav>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className={cn(TIPO.titulo, "break-words")}>{c.nome}</h1>
          <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2">
            <Favicon dominio={c.dominio} nome={c.nome} />
            <a href={`https://${c.dominio}`} target="_blank" rel="noreferrer" className={LINK}>
              {c.dominio}
            </a>
            {c.paginas.length > 0 && (
              <>
                <span aria-hidden className="text-muted-foreground">
                  ·
                </span>
                <span className="tabular-nums">
                  {c.anuncios.ativos} {c.anuncios.ativos === 1 ? "anúncio no ar" : "anúncios no ar"}
                </span>
              </>
            )}
          </p>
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

      {/* As contas que anunciam e os anúncios primeiro (PD-190): é o que a pessoa vem buscar e o passo que traz a coleta. */}
      <ContasQueAnunciam c={c} recarregar={recarregar} />
      <AnunciosDoConcorrente empresa={empresa} c={c} />

      {/* O Google na largura toda, na geometria da faixa de números (com dado ou na Configuração pendente em faixa); embaixo,
          o dossiê e o blog lado a lado, cada um na altura do que tem (sem esticar o vazio ao lado do outro). */}
      <SeoDoConcorrente empresa={empresa} dominio={c.dominio} />
      {/* Escrito, o dossiê é o texto mais longo da tela: ocupa a largura toda em duas colunas e o blog vem embaixo. */}
      <div className={cn("grid grid-cols-1 items-start gap-6", !c.dossie && "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]")}>
        <DossieDoConcorrente c={c} recarregar={recarregar} />
        <Blog empresa={empresa} c={c} recarregar={recarregar} />
      </div>

      <Renomear aberto={renomear} c={c} fechar={() => setRenomear(false)} feito={recarregar} />
      <Dialog open={remover} onOpenChange={setRemover}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover {c.nome}?</DialogTitle>
            <DialogDescription>O dossiê, as contas confirmadas e o acompanhamento do blog saem. Dá para cadastrar de novo depois.</DialogDescription>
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
  const botao = (
    <Button variant={d ? "outline" : "default"} size="sm" onClick={gerar} disabled={gerando} aria-busy={gerando}>
      {gerando ? "Lendo o site…" : d ? "Escrever de novo" : "Escrever o dossiê"}
    </Button>
  )
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle className="font-semibold">Dossiê</CardTitle>
          <CardDescription>{d && c.dossieEm ? `Escrito pela IA em ${diaEMes(c.dossieEm.slice(0, 10))}${deOndeVeio(d.fontes)}` : "O que o site e o Google dizem do concorrente, escrito pela IA"}</CardDescription>
        </div>
        {d && botao}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {falha && (
          <p role="alert" className="text-sm text-bad">
            {falha === "ia_sem_configuracao" ? (
              <>
                A IA do espaço não está ligada. <Link to="/integrations?categoria=ia" className={LINK}>Conectar a IA</Link>
              </>
            ) : (
              textoDaFalha(falha)
            )}
          </p>
        )}
        {!d && (
          // Primeira vez (direção visual › 3.9): o que vai aparecer, nos nomes dos campos, e a ação. Escrevendo, as barras
          // que sobem com a fase no lugar do botão.
          <div className="flex flex-col items-start gap-4">
            <p className="max-w-[56ch] text-sm text-pretty text-muted-foreground">A IA lê a página inicial e os números no Google e escreve:</p>
            <ul aria-label="O que o dossiê traz" className="flex flex-wrap gap-1.5">
              {CAMPOS_DO_DOSSIE.map((t) => (
                <li key={t} className="rounded-[5.2px] bg-muted px-2 py-0.5 text-xs font-medium text-ink-2">
                  {t}
                </li>
              ))}
            </ul>
            {gerando ? <SinalDeTrabalho fase="Lendo o site e os números no Google" className="h-8" /> : botao}
          </div>
        )}
        {d && (
          <div className="grid grid-cols-1 gap-x-10 gap-y-4 lg:grid-cols-2">
            <dl className="grid h-fit grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-[7.5rem_minmax(0,1fr)]">
              <Campo rotulo="Resumo">{d.resumo}</Campo>
              <Campo rotulo="Público">{d.publico}</Campo>
              <Campo rotulo="Oferta">{d.oferta}</Campo>
              <Campo rotulo="Tom de voz">{d.tom}</Campo>
            </dl>
            <dl className="grid h-fit grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-[7.5rem_minmax(0,1fr)]">
              <Campo rotulo="Diferenciais">
                <Lista itens={d.diferenciais} />
              </Campo>
              <Campo rotulo="Temas">
                {d.temas.length ? (
                  <span className="flex flex-wrap gap-1.5">
                    {d.temas.map((t) => (
                      <span key={t} className="rounded-[5.2px] bg-muted px-2 py-0.5 text-xs">
                        {t}
                      </span>
                    ))}
                  </span>
                ) : (
                  "—"
                )}
              </Campo>
              <Campo rotulo="Brechas">
                <Lista itens={d.pontosFracos} />
              </Campo>
            </dl>
          </div>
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
    <section aria-labelledby="no-google" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="no-google" className={TIPO.secao}>
          No Google <span className="font-normal text-muted-foreground">(estimativa do mês, Google Brasil)</span>
        </h2>
        <nav aria-label={`Mais de ${dominio} no Google`} className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link to={`/competitors/trafego${q}`} className={LINK}>
            Tráfego
          </Link>
          <Link to={`/competitors/trafego${q}&aba=palavras`} className={LINK}>
            Palavras-chave
          </Link>
          <Link to={`/competitors/backlinks${q}`} className={LINK}>
            Backlinks
          </Link>
        </nav>
      </div>
      {erro && !v ? (
        <EstadoDaConsulta erro={erro} tentar={recarregar} forma="faixa" nivel="h3" />
      ) : !v ? (
        <Skeleton className="h-[6.75rem] w-full rounded-xl" />
      ) : (
        <FaixaDoSite v={v} />
      )}
    </section>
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
          <form onSubmit={acompanhar} className="flex max-w-xl flex-col gap-2">
            <Label htmlFor="endereco-do-blog">Endereço do blog</Label>
            <div className="flex flex-wrap gap-2">
              <Input id="endereco-do-blog" value={alvo} onChange={(e) => setAlvo(e.target.value)} className="min-w-48 flex-1" />
              <Button type="submit" size="sm" disabled={ocupado}>
                {ocupado ? "Acompanhando…" : "Acompanhar"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Achamos o feed ou o mapa do site sozinhos. Serve o endereço do site também.</p>
            {falha && (
              <p role="alert" className="text-xs text-bad">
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

function AnunciosDoConcorrente({ empresa, c }: { empresa: EmpresaReal; c: Concorrente }) {
  const { dados, erro, recarregar } = useAnuncios(empresa.id, { concorrente: c.id })
  const lista = dados?.anuncios ?? []
  // A primeira coleta corre logo depois de confirmar a conta: quando os números do concorrente mudam, a lista relê, para
  // não dizer "nenhum anúncio" ao lado de "4 ativos".
  const versao = `${c.paginas.length}:${c.anuncios.ativos}:${c.anuncios.total}`
  const lida = useRef(versao)
  useEffect(() => {
    if (lida.current === versao) return
    lida.current = versao
    if (c.paginas.length > 0) void recarregar()
  }, [versao, c.paginas.length, recarregar])
  return (
    <section aria-labelledby="anuncios-do-concorrente" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="anuncios-do-concorrente" className={TIPO.secao}>
          Anúncios no ar
        </h2>
        {lista.length > 0 && (
          <Link to={`/competitors/anuncios?concorrente=${c.id}`} className={`text-sm ${LINK}`}>
            Ver na biblioteca
          </Link>
        )}
      </div>
      {c.paginas.length > 0 && <IndicadoresDosAnuncios i={c.anuncios} />}
      {c.paginas.length === 0 ? (
        <Lacuna titulo="Sem contas confirmadas">Confirme acima a conta que anuncia por este concorrente para começar a coleta.</Lacuna>
      ) : erro && !dados ? (
        <EstadoDaConsulta erro={erro} fonte="anuncios" tentar={recarregar} />
      ) : !dados ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="aspect-[3/5] w-full rounded-xl" />
          ))}
        </div>
      ) : lista.length === 0 ? (
        <Lacuna titulo="Nenhum anúncio no ar agora">A coleta roda todo dia de madrugada; a primeira começa logo depois de confirmar a conta.</Lacuna>
      ) : (
        <Cascata>
          <ul className={GRADE_DE_ANUNCIOS}>
            {lista.slice(0, 8).map((a, i) => (
              <LinhaEmCascata key={a.id} i={i} className={ITEM_DA_GRADE}>
                <CartaoDeAnuncio a={a} mostrarConcorrente={false} escalaDias={escalaDosDias(lista)} />
              </LinhaEmCascata>
            ))}
          </ul>
        </Cascata>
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
              <p role="alert" className="text-xs text-bad">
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
