import { Link, useSearchParams } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { CartaoDeAnuncio, IndicadoresDosAnuncios } from "@/features/competitors/cartao-de-anuncio"
import { CabecalhoDoMercado, EstadoDaConsulta, Lacuna } from "@/features/competitors/componentes"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { FORMATOS, PLATAFORMAS, rotuloDaPlataforma, rotuloDoFormato, useAnuncios, useMercado, type Formato, type Plataforma } from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// Mercado › Concorrentes › Anúncios (PD-112 · contrato 17): a biblioteca dos anúncios dos concorrentes nas três
// bibliotecas públicas (Meta, Google, LinkedIn), coletados todo dia. Por concorrente, os quatro números; embaixo, os
// anúncios mais novos com filtro de marca, plataforma e formato. Sem gasto nem alcance: as bibliotecas não mostram no
// Brasil.

const TODOS = "todos"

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
  const anuncios = useAnuncios(empresa.id, { concorrente, plataforma, formato, todos })
  const concorrentes = mercado.dados?.concorrentes ?? []
  const comPaginas = concorrentes.filter((c) => c.paginas.length > 0)
  const lista = anuncios.dados?.anuncios ?? []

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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <CabecalhoDoMercado titulo="Anúncios dos concorrentes" detalhe="Meta, Google e LinkedIn · bibliotecas públicas, Brasil · coletados todo dia" />

      {mercado.erro && !mercado.dados ? (
        <EstadoDaConsulta erro={mercado.erro} tentar={mercado.recarregar} />
      ) : !mercado.dados ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : (
        <>
          {!mercado.dados.configurado.anuncios && <EstadoDaConsulta erro="mercado_sem_configuracao" fonte="anuncios" />}

          {concorrentes.length === 0 ? (
            <Lacuna titulo="Nenhum concorrente cadastrado" acao={<Link to="/competitors/novo" className={cn(buttonVariants({ size: "sm" }))}>Cadastrar concorrentes</Link>}>
              Comece pelo site da empresa: sugerimos os concorrentes e você confirma.
            </Lacuna>
          ) : comPaginas.length === 0 ? (
            <Lacuna titulo="Falta confirmar as páginas que anunciam">
              Em cada concorrente, busque as páginas dele na Meta, no Google e no LinkedIn e confirme as certas (a marca pode anunciar pela página do fundador).{" "}
              <span className="flex flex-wrap gap-x-3 pt-2">
                {concorrentes.map((c) => (
                  <Link key={c.id} to={`/competitors/c/${c.id}`} className="font-medium text-link underline-offset-4 hover:underline">
                    {c.nome}
                  </Link>
                ))}
              </span>
            </Lacuna>
          ) : (
            <section aria-labelledby="por-concorrente" className="flex flex-col gap-3">
              <h2 id="por-concorrente" className="font-heading text-base font-semibold tracking-tight">
                Por concorrente
              </h2>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {comPaginas.map((c) => (
                  <li key={c.id}>
                    <Card size="sm" className="h-full">
                      <CardContent className="flex flex-col gap-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <Link to={`/competitors/c/${c.id}`} className="truncate font-heading text-sm font-semibold tracking-tight hover:underline">
                            {c.nome}
                          </Link>
                          <span className="shrink-0 text-xs text-muted-foreground">{c.paginas.map((p) => rotuloDaPlataforma(p.plataforma)).filter((x, i, a) => a.indexOf(x) === i).join(" · ")}</span>
                        </div>
                        <IndicadoresDosAnuncios i={c.anuncios} />
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {comPaginas.length > 0 && (
            <section aria-labelledby="biblioteca" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="biblioteca" className="font-heading text-base font-semibold tracking-tight">
                  Biblioteca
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
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="aspect-[3/5] w-full rounded-xl" />
                  ))}
                </div>
              ) : lista.length === 0 ? (
                <Lacuna titulo={plataforma || formato || concorrente ? "Nenhum anúncio com esses filtros" : "Nenhum anúncio coletado ainda"}>
                  {plataforma || formato || concorrente
                    ? "Tire um filtro ou inclua os encerrados."
                    : "A primeira coleta começa quando a página é confirmada e repete todo dia de madrugada. Página que não anuncia agora não traz nada."}
                </Lacuna>
              ) : (
                <>
                  <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {lista.map((a) => (
                      <li key={a.id}>
                        <CartaoDeAnuncio a={a} mostrarConcorrente={!concorrente} />
                      </li>
                    ))}
                  </ul>
                  {lista.length >= 60 && <p className="text-xs text-muted-foreground">Os 60 anúncios mais novos. Use os filtros para ver outros.</p>}
                </>
              )}
            </section>
          )}
        </>
      )}
    </div>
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
