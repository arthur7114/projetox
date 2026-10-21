import { Link, useSearchParams } from "react-router"

import { EstadoVazio } from "@/components/domain/estado-vazio"
import { Cascata, LinhaEmCascata } from "@/components/movimento/cascata"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CartaoDeAnuncio } from "@/features/competitors/cartao-de-anuncio"
import { BarraNaCelula, CabecalhoDoMercado, EstadoDaConsulta, Lacuna } from "@/features/competitors/componentes"
import { escalaDosDias } from "@/features/competitors/dias-no-ar"
import { CABECA, LINK, NUMERO, PRIMEIRA, ULTIMA } from "@/features/competitors/estilo"
import { Favicon } from "@/features/competitors/favicon"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  FORMATOS,
  numero,
  PLATAFORMAS,
  rotuloDaPlataforma,
  rotuloDoFormato,
  useAnuncios,
  useMercado,
  type ConcorrenteNaLista,
  type Formato,
  type Plataforma,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Mercado › Concorrentes › Anúncios (PD-112 · contrato 17): a biblioteca dos anúncios dos concorrentes nas três
// bibliotecas públicas (Meta, Google, LinkedIn), coletados todo dia. Por concorrente, uma tabela com os quatro números
// (a linha filtra a biblioteca); embaixo, a grade dos anúncios no molde do cartão de criativo, com a barra de há quanto
// tempo cada um está no ar (PD-178). Sem gasto nem alcance: as bibliotecas não mostram no Brasil.

const TODOS = "todos"
const dias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`

export function AnunciosScreen() {
  return empresaAberta ? <Anuncios empresa={empresaAberta} /> : null
}

function Anuncios({ empresa }: { empresa: EmpresaReal }) {
  const [params, setParams] = useSearchParams()
  const concorrente = params.get("concorrente")
  const plataforma = (PLATAFORMAS.some((p) => p.id === params.get("plataforma")) ? params.get("plataforma") : null) as Plataforma | null
  const formato = (FORMATOS.some((f) => f.id === params.get("formato")) ? params.get("formato") : null) as Formato | null
  const todos = params.get("todos") === "1"
  const mercado = useMercado(empresa.id)
  const configurado = mercado.dados?.configurado.anuncios ?? false
  const anuncios = useAnuncios(empresa.id, { concorrente, plataforma, formato, todos })
  const concorrentes = mercado.dados?.concorrentes ?? []
  const comPaginas = concorrentes.filter((c) => c.paginas.length > 0)
  const lista = anuncios.dados?.anuncios ?? []
  const noAr = comPaginas.reduce((s, c) => s + c.anuncios.ativos, 0)

  const filtrar = (k: string, v: string | null) => {
    const p = new URLSearchParams(params)
    if (v && v !== TODOS) p.set(k, v)
    else p.delete(k)
    setParams(p, { replace: true })
  }

  useAskScreenContext("Mercado › Anúncios dos concorrentes", [
    `${comPaginas.length} de ${concorrentes.length} concorrentes com páginas confirmadas`,
    ...comPaginas.map((c) => `${c.nome}: ${c.anuncios.ativos} ativos, ${c.anuncios.novos7d} novos em 7 dias, formato que mais usa ${rotuloDoFormato(c.anuncios.formatoMaisUsado)}`),
    `Filtros: ${[concorrente && concorrentes.find((c) => c.id === concorrente)?.nome, plataforma && rotuloDaPlataforma(plataforma), formato && rotuloDoFormato(formato), todos ? "com encerrados" : "só ativos"].filter(Boolean).join(", ")}`,
  ])

  const detalhe =
    configurado && comPaginas.length > 0
      ? `${numero(noAr)} ${noAr === 1 ? "anúncio no ar" : "anúncios no ar"} de ${comPaginas.length} ${comPaginas.length === 1 ? "concorrente" : "concorrentes"}, coletados todo dia na Meta, no Google e no LinkedIn`
      : "Meta, Google e LinkedIn, pelas bibliotecas públicas do Brasil, coletados todo dia"

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <CabecalhoDoMercado titulo="Anúncios dos concorrentes" detalhe={detalhe} />

      {mercado.erro && !mercado.dados ? (
        <EstadoDaConsulta erro={mercado.erro} tentar={mercado.recarregar} />
      ) : !mercado.dados ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Carregando os anúncios">
          <Skeleton className="h-48 w-full rounded-xl" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(13.75rem,1fr))] gap-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="aspect-[3/5] w-full rounded-xl" />
            ))}
          </div>
        </div>
      ) : !configurado ? (
        <EstadoDaConsulta
          erro="mercado_sem_configuracao"
          fonte="anuncios"
          acao={
            concorrentes.length ? (
              <Link to="/competitors" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                Ver os {concorrentes.length} concorrentes
              </Link>
            ) : (
              <Link to="/competitors/novo" className={cn(buttonVariants({ size: "sm" }))}>
                Cadastrar concorrentes
              </Link>
            )
          }
        />
      ) : concorrentes.length === 0 ? (
        <Lacuna titulo="Nenhum concorrente cadastrado" acao={<Link to="/competitors/novo" className={cn(buttonVariants({ size: "sm" }))}>Cadastrar concorrentes</Link>}>
          Comece pelo site da empresa: sugerimos os concorrentes e você confirma.
        </Lacuna>
      ) : comPaginas.length === 0 ? (
        <Lacuna titulo="Falta confirmar as contas que anunciam">
          Em cada concorrente, confirme a conta que anuncia por ele na Meta (Facebook e Instagram), no Google e no LinkedIn. A busca mostra as prováveis com a evidência; a marca pode anunciar pela página do fundador.{" "}
          <span className="flex flex-wrap gap-x-3 pt-2">
            {concorrentes.map((c) => (
              <Link key={c.id} to={`/competitors/c/${c.id}#paginas`} className={LINK}>
                {c.nome}
              </Link>
            ))}
          </span>
        </Lacuna>
      ) : (
        <>
          <PorConcorrente lista={comPaginas} escolhido={concorrente} escolher={(id) => filtrar("concorrente", id === concorrente ? null : id)} />

          <section aria-labelledby="biblioteca" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <h2 id="biblioteca" className={TIPO.secao}>
                Biblioteca
                {anuncios.dados && <span className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">{lista.length >= 60 ? "60 mais novos" : numero(lista.length)}</span>}
              </h2>
              <div className="flex flex-wrap items-end gap-3">
                <Filtro id="filtro-marca" rotulo="Marca" valor={concorrente ?? TODOS} opcoes={[{ id: TODOS, rotulo: "Todas" }, ...comPaginas.map((c) => ({ id: c.id, rotulo: c.nome }))]} onChange={(v) => filtrar("concorrente", v)} />
                <Filtro id="filtro-plataforma" rotulo="Plataforma" valor={plataforma ?? TODOS} opcoes={[{ id: TODOS, rotulo: "Todas" }, ...PLATAFORMAS]} onChange={(v) => filtrar("plataforma", v)} />
                <Filtro id="filtro-formato" rotulo="Formato" valor={formato ?? TODOS} opcoes={[{ id: TODOS, rotulo: "Todos" }, ...FORMATOS]} onChange={(v) => filtrar("formato", v)} />
                <div className="flex h-8 items-center gap-2">
                  <Switch id="filtro-todos" checked={todos} onCheckedChange={(v) => filtrar("todos", v ? "1" : null)} />
                  <Label htmlFor="filtro-todos" className="font-normal">
                    Incluir encerrados
                  </Label>
                </div>
              </div>
            </div>
            {anuncios.erro && !anuncios.dados ? (
              <EstadoDaConsulta erro={anuncios.erro} fonte="anuncios" tentar={anuncios.recarregar} />
            ) : !anuncios.dados ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(13.75rem,1fr))] gap-4" aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="aspect-[3/5] w-full rounded-xl" />
                ))}
              </div>
            ) : lista.length === 0 ? (
              <Card className="py-0">
                <EstadoVazio
                  titulo={plataforma || formato || concorrente ? "Nenhum anúncio com esses filtros" : "Nenhum anúncio coletado ainda"}
                  nivel={3}
                  forma="grade"
                  acao={
                    plataforma || formato || concorrente ? (
                      <Button variant="outline" size="sm" onClick={() => setParams(todos ? new URLSearchParams({ todos: "1" }) : new URLSearchParams(), { replace: true })}>
                        Limpar os filtros
                      </Button>
                    ) : undefined
                  }
                >
                  {plataforma || formato || concorrente
                    ? "Tire um filtro ou inclua os encerrados."
                    : "A primeira coleta começa quando a página é confirmada e repete todo dia de madrugada. Página que não anuncia agora não traz nada."}
                </EstadoVazio>
              </Card>
            ) : (
              <>
                <Cascata>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(13.75rem,1fr))] gap-4">
                    {lista.map((a, i) => (
                      <LinhaEmCascata key={a.id} i={i}>
                        <CartaoDeAnuncio a={a} mostrarConcorrente={!concorrente} escalaDias={escalaDosDias(lista)} />
                      </LinhaEmCascata>
                    ))}
                  </ul>
                </Cascata>
                {lista.length >= 60 && <p className="text-xs text-muted-foreground">Os 60 anúncios mais novos. Use os filtros para ver outros.</p>}
              </>
            )}
          </section>
        </>
      )}
    </div>
  )
}

/** Por concorrente: os quatro números numa tabela densa; "Ver os anúncios" filtra a biblioteca pela marca. */
function PorConcorrente({ lista, escolhido, escolher }: { lista: ConcorrenteNaLista[]; escolhido: string | null; escolher: (id: string) => void }) {
  const maisAtivos = Math.max(0, ...lista.map((c) => c.anuncios.ativos))
  const plataformas = (c: ConcorrenteNaLista) => c.paginas.map((p) => rotuloDaPlataforma(p.plataforma)).filter((x, i, a) => a.indexOf(x) === i).join(", ")
  return (
    <section aria-labelledby="por-concorrente" className="flex flex-col gap-4">
      <h2 id="por-concorrente" className={TIPO.secao}>
        Por concorrente
      </h2>
      <Card className="gap-0 py-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={cn(CABECA, PRIMEIRA)}>Concorrente</TableHead>
              <TableHead className={cn(CABECA, NUMERO)}>Anúncios ativos</TableHead>
              <TableHead className={cn(CABECA, NUMERO, "max-sm:hidden")}>Novos em 7 dias</TableHead>
              <TableHead className={cn(CABECA, NUMERO, "max-md:hidden")}>No ar (mediana)</TableHead>
              <TableHead className={cn(CABECA, "max-lg:hidden")}>Formato que mais usa</TableHead>
              <TableHead className={cn(CABECA, "max-lg:hidden")}>Onde anuncia</TableHead>
              <TableHead className={cn(CABECA, ULTIMA)}>
                <span className="sr-only">Filtrar</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.map((c) => (
              <TableRow key={c.id} data-state={escolhido === c.id ? "selected" : undefined} className="hover:bg-muted/60 data-[state=selected]:bg-accent">
                <TableCell className={cn(PRIMEIRA, "max-w-0 py-2.5")}>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Favicon dominio={c.dominio} nome={c.nome} />
                    <Link to={`/competitors/c/${c.id}`} className="truncate font-medium underline-offset-4 hover:underline">
                      {c.nome}
                    </Link>
                    <span className="truncate text-xs text-muted-foreground max-md:hidden">{c.dominio}</span>
                  </span>
                </TableCell>
                <TableCell className="w-36">
                  <BarraNaCelula valor={c.anuncios.ativos} maximo={maisAtivos}>
                    {numero(c.anuncios.ativos)}
                  </BarraNaCelula>
                </TableCell>
                <TableCell className={cn(NUMERO, "w-28 max-sm:hidden")}>{numero(c.anuncios.novos7d)}</TableCell>
                <TableCell className={cn(NUMERO, "w-32 max-md:hidden")}>{c.anuncios.medianaNoAr === null ? "—" : dias(Math.round(c.anuncios.medianaNoAr))}</TableCell>
                <TableCell className="w-40 text-ink-2 max-lg:hidden">{c.anuncios.formatoMaisUsado ? rotuloDoFormato(c.anuncios.formatoMaisUsado) : "—"}</TableCell>
                <TableCell className="w-36 text-ink-2 max-lg:hidden">{plataformas(c)}</TableCell>
                <TableCell className={cn(ULTIMA, "w-32 text-right")}>
                  <Button variant="ghost" size="xs" aria-pressed={escolhido === c.id} onClick={() => escolher(c.id)} aria-label={escolhido === c.id ? `Mostrar os anúncios de todas as marcas` : `Ver os anúncios de ${c.nome}`}>
                    {escolhido === c.id ? "Ver todas" : "Ver os anúncios"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}

function Filtro({ id, rotulo, valor, opcoes, onChange }: { id: string; rotulo: string; valor: string; opcoes: readonly { id: string; rotulo: string }[]; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {rotulo}
      </Label>
      <Select value={valor} onValueChange={(v) => onChange((v as string) ?? TODOS)}>
        <SelectTrigger id={id} size="sm" className="min-w-36">
          <SelectValue>{opcoes.find((o) => o.id === valor)?.rotulo ?? "Todos"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {opcoes.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.rotulo}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
