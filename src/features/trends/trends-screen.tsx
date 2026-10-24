import { m } from "motion/react"
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react"
import { useSearchParams } from "react-router"
import { X } from "lucide-react"

import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { MOLA } from "@/components/movimento/tokens"
import { CORES_DAS_SERIES } from "@/components/widgets/estilo"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { EstadoDaConsulta, Lacuna, Variacao } from "@/features/competitors/componentes"
import { widgetDeTendencia } from "@/features/competitors/widgets"
import type { RespostaDaApi } from "@/lib/conta/api"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  PERIODOS_DA_TENDENCIA,
  diaEMes,
  dominioDe,
  numero,
  removerAcompanhamento,
  removerTermo,
  salvarAcompanhamento,
  salvarTermo,
  textoDaFalha,
  useRelacionados,
  useTendencia,
  useTendencias,
  verificarAcompanhamento,
  type Acompanhamento,
  type PeriodoDaTendencia,
  type Tendencia,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Tendências (/trends · reunião de 19/10 · PD-110 a PD-116): os termos que a empresa monitora no Google Trends
// (DataForSEO, Google Brasil), o interesse ao longo do tempo de até 4 juntos, o que quem pesquisa um termo também
// pesquisa, e os sites, perfis e notícias lidos todo dia. Estado na URL: ?termos=a,b&periodo=12m&termo=a.
//
// Gráfico primeiro (contrato 18, 24/10, do critique de 23/10): o h1 diz o que mais mudou, o gráfico abre a tela com os
// termos como legenda clicável em cima, e a lista para remover e adicionar fica em "Gerenciar termos" (gaveta).

const MAX_NO_GRAFICO = 4
const MAX_TERMOS = 20
const DISPAROU = 5000
const PROIBIDOS = /[<>|"+=~!:*()[\]{}]/

type TipoMonitorado = "site" | "perfil" | "noticia"
const GRUPOS: { tipo: TipoMonitorado; titulo: string; rotulo: string; vazio: string; campo: string; exemplo: string }[] = [
  { tipo: "site", titulo: "Sites", rotulo: "Site", vazio: "Nenhum site monitorado. A página é lida todo dia e a tela diz quando os títulos e as seções mudam.", campo: "Endereço", exemplo: "exemplo.com.br/precos" },
  { tipo: "perfil", titulo: "Perfis", rotulo: "Perfil", vazio: "Nenhum perfil monitorado. Redes sociais costumam bloquear a leitura de perfis.", campo: "Endereço do perfil", exemplo: "instagram.com/perfil" },
  { tipo: "noticia", titulo: "Notícias", rotulo: "Notícia", vazio: "Nenhuma notícia monitorada. As notícias do Google Brasil sobre o termo chegam todo dia.", campo: "Termo", exemplo: "nome da marca ou do assunto" },
]

const rotuloDoPeriodo = (p: PeriodoDaTendencia) => PERIODOS_DA_TENDENCIA.find((x) => x.id === p)?.rotulo ?? p
const lerPeriodo = (v: string | null): PeriodoDaTendencia => (PERIODOS_DA_TENDENCIA.some((p) => p.id === v) ? (v as PeriodoDaTendencia) : "12m")
const semProtocolo = (u: string) => u.replace(/^https?:\/\//, "").replace(/\/$/, "")
const valorDaBusca = (v: number, emAlta: boolean) => (!emAlta ? numero(v) : v >= DISPAROU ? "Disparou" : `+${numero(v)}%`)

/**
 * Do começo ao fim do período: a média do último quarto dos pontos contra a do primeiro, em %. O índice do Google é
 * relativo ao pico, então a direção é o que se lê sem ser de SEO. Sem base (poucos pontos ou começo em zero), nulo.
 */
function direcao(valores: (number | null)[]): number | null {
  const v = valores.filter((x): x is number => x !== null)
  if (v.length < 4) return null
  const q = Math.max(1, Math.floor(v.length / 4))
  const media = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  const antes = media(v.slice(0, q))
  const depois = media(v.slice(-q))
  return antes > 0 ? Math.round((depois / antes - 1) * 100) : null
}

const textoDaDirecao = (d: number | null) => (d === null ? null : d === 0 ? "estável" : `${d > 0 ? "+" : "−"}${numero(Math.abs(d))}%`)

/** A falha de "Verificar agora" (o servidor aceita uma leitura a cada 10 minutos). */
const falhaDaVerificacao = (erro: string) => (erro === "limite_de_envios" ? "Lido há menos de 10 minutos. Tente de novo daqui a pouco." : textoDaFalha(erro))

/** Uma mudança por vez: qual está ocupada e a falha perto do botão que a pediu. */
function useMudancas() {
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [falha, setFalha] = useState<{ chave: string; texto: string } | null>(null)
  const rodar = useCallback(async <T,>(chave: string, fn: () => Promise<RespostaDaApi<T>>, texto: (erro: string) => string = textoDaFalha) => {
    setOcupado(chave)
    setFalha(null)
    const r = await fn()
    setOcupado(null)
    if (!r.ok) setFalha({ chave, texto: texto(r.erro) })
    return r
  }, [])
  const falhaDe = (chave: string) => (falha?.chave === chave ? falha.texto : null)
  return { ocupado, falhaDe, rodar }
}

export function TrendsScreen() {
  return empresaAberta ? <Tendencias empresa={empresaAberta} /> : null
}

function Tendencias({ empresa }: { empresa: EmpresaReal }) {
  const [params, setParams] = useSearchParams()
  const periodo = lerPeriodo(params.get("periodo"))
  const { dados, erro, carregando, recarregar } = useTendencias(empresa.id)
  const mudancas = useMudancas()

  const termos = dados?.termos ?? []
  const nomes = termos.map((t) => t.termo)
  const configurado = dados?.configurado ?? false
  const monitorados = (dados?.monitorados ?? []).filter((a): a is Acompanhamento & { tipo: TipoMonitorado } => a.tipo !== "blog")

  // Os do gráfico: os da URL que ainda estão na lista; sem ?termos=, os 4 primeiros.
  const pedidos = params.get("termos")
  const selecionados = pedidos === null ? nomes.slice(0, MAX_NO_GRAFICO) : pedidos.split(",").filter((t) => nomes.includes(t)).slice(0, MAX_NO_GRAFICO)
  const pedidoEmFoco = params.get("termo")
  const foco = pedidoEmFoco && nomes.includes(pedidoEmFoco) ? pedidoEmFoco : (selecionados[0] ?? nomes[0] ?? null)

  const mudar = (f: (p: URLSearchParams) => void) =>
    setParams(
      (atual) => {
        const p = new URLSearchParams(atual)
        f(p)
        return p
      },
      { replace: true }
    )
  const marcar = (lista: string[]) => mudar((p) => p.set("termos", lista.join(",")))
  const tendencia = useTendencia(empresa.id, configurado ? selecionados : [], periodo)
  const [gerenciando, setGerenciando] = useState(false)
  const alternar = (t: string) => marcar(selecionados.includes(t) ? selecionados.filter((x) => x !== t) : [...selecionados, t].slice(0, MAX_NO_GRAFICO))

  // A confirmação de remover, com Desfazer por 8 s (DESIGN.md › Row actions).
  const [nota, setNota] = useState<{ texto: string; desfazer?: () => void } | null>(null)
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null)
  const avisar = (texto: string, desfazer?: () => void) => {
    if (relogio.current) clearTimeout(relogio.current)
    setNota({ texto, desfazer })
    relogio.current = setTimeout(() => setNota(null), 8000)
  }
  useEffect(
    () => () => {
      if (relogio.current) clearTimeout(relogio.current)
    },
    []
  )

  // O acompanhamento novo é lido em segundo plano: a tela lê de novo algumas vezes até ele sair de "novo".
  const tentativas = useRef(0)
  const esperando = monitorados.some((a) => a.estado === "novo" && (a.tipo !== "noticia" || configurado))
  useEffect(() => {
    if (!esperando || tentativas.current >= 6) return
    const t = setTimeout(() => {
      tentativas.current += 1
      void recarregar()
    }, 8000)
    return () => clearTimeout(t)
  }, [esperando, dados, recarregar])

  useAskScreenContext("Tendências", [
    `Período: ${rotuloDoPeriodo(periodo)}, Google Brasil`,
    nomes.length ? `Termos monitorados: ${nomes.join(", ")}` : "Nenhum termo monitorado",
    ...(selecionados.length ? [`No gráfico: ${selecionados.join(", ")}`] : []),
    ...(foco ? [`Buscas relacionadas de: ${foco}`] : []),
    `Monitorados: ${monitorados.length} (sites, perfis e notícias)`,
  ])

  const remover = async (t: { id: string; termo: string }) => {
    const r = await mudancas.rodar(`termo:${t.id}`, () => removerTermo(t.id))
    if (!r.ok) return
    if (pedidos !== null) marcar(selecionados.filter((x) => x !== t.termo))
    await recarregar()
    avisar(`"${t.termo}" saiu dos termos.`, () => {
      void salvarTermo(empresa.id, t.termo).then(() => recarregar())
    })
  }

  const adicionado = (termo: string) => {
    if (pedidos !== null && !selecionados.includes(termo) && selecionados.length < MAX_NO_GRAFICO) marcar([...selecionados, termo])
    void recarregar()
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <div className="relative">
        <CabecalhoDaPagina
          titulo="Tendências"
          resumo={manchete(tendencia.dados, nomes.length, periodo)}
          acoes={<ControleSegmentado rotulo="Período" opcoes={PERIODOS_DA_TENDENCIA} valor={periodo} onChange={(id) => mudar((x) => x.set("periodo", id))} />}
        />
        <StatusNote message={nota?.texto} action={nota?.desfazer ? { label: "Desfazer", onClick: () => (nota.desfazer?.(), setNota(null)) } : null} />
      </div>

      {carregando ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Carregando as tendências">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : erro || !dados ? (
        <EstadoDaConsulta erro={erro} tentar={recarregar} />
      ) : (
        <>
          {termos.length === 0 ? (
            <Lacuna titulo="Cadastre os termos que importam para o negócio" acao={<CampoDeTermo empresa={empresa.id} nomes={nomes} onAdicionado={adicionado} />}>
              O produto, a categoria, a dor do cliente. A tela compara o interesse por eles no Google e mostra o que mais as pessoas pesquisam junto.
            </Lacuna>
          ) : (
            <>
              <section aria-labelledby="termos-do-grafico" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <h2 id="termos-do-grafico" className="sr-only">
                    Termos no gráfico
                  </h2>
                  <ul className="flex flex-wrap gap-2" aria-label={`Termos no gráfico, até ${MAX_NO_GRAFICO}`}>
                    {termos.map((t) => {
                      const marcado = selecionados.includes(t.termo)
                      const cor = marcado ? CORES_DAS_SERIES[selecionados.indexOf(t.termo)] : undefined
                      const lotado = !marcado && selecionados.length >= MAX_NO_GRAFICO
                      return (
                        <li key={t.id}>
                          <Button
                            variant="outline"
                            size="sm"
                            aria-pressed={marcado}
                            disabled={lotado}
                            className="max-w-64 gap-2 aria-pressed:border-primary/40 aria-pressed:bg-primary-subtle aria-pressed:text-primary-hover"
                            title={lotado ? `Cabem ${MAX_NO_GRAFICO} termos juntos no gráfico` : undefined}
                            onClick={() => alternar(t.termo)}
                          >
                            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", !cor && "ring-1 ring-input ring-inset")} style={cor ? { background: cor } : undefined} />
                            <span className="truncate">{t.termo}</span>
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                  <Button variant="outline" size="sm" onClick={() => setGerenciando(true)}>
                    Gerenciar termos
                  </Button>
                </div>
                {!configurado ? (
                  <EstadoDaConsulta erro="mercado_sem_configuracao" previa={{ tipo: "linhas", termos: selecionados }} />
                ) : (
                  <Interesse consulta={tendencia} termos={selecionados} periodo={periodo} />
                )}
              </section>
              {configurado && foco && <Relacionados empresa={empresa.id} foco={foco} nomes={nomes} periodo={periodo} onFoco={(t) => mudar((p) => p.set("termo", t))} onMonitorado={adicionado} />}
              <Sheet open={gerenciando} onOpenChange={setGerenciando}>
                <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md">
                  <SheetHeader className="border-b p-5 pr-12">
                    <SheetTitle className="text-base font-semibold">Gerenciar termos</SheetTitle>
                    <SheetDescription>
                      {termos.length} de {MAX_TERMOS}. No gráfico cabem {MAX_NO_GRAFICO} juntos: marque na legenda, acima dele.
                    </SheetDescription>
                  </SheetHeader>
                  <div className="flex flex-col gap-5 p-5">
                    <CampoDeTermo empresa={empresa.id} nomes={nomes} onAdicionado={adicionado} />
                    <ul className="flex flex-col divide-y divide-border" aria-label="Termos acompanhados">
                      {termos.map((t) => {
                        const chave = `termo:${t.id}`
                        return (
                          <li key={t.id} className="flex flex-col gap-1 py-2">
                            <div className="flex items-center justify-between gap-3">
                              <span className="min-w-0 truncate text-sm">{t.termo}</span>
                              <Button variant="ghost" size="icon-sm" aria-label={`Remover o termo ${t.termo}`} disabled={mudancas.ocupado === chave} onClick={() => void remover(t)}>
                                <X />
                              </Button>
                            </div>
                            {mudancas.falhaDe(chave) && (
                              <p role="alert" className="text-xs text-bad">
                                {mudancas.falhaDe(chave)}
                              </p>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                </SheetContent>
              </Sheet>
            </>
          )}

          <Monitorados
            empresa={empresa.id}
            lista={monitorados}
            configurado={configurado}
            recarregar={recarregar}
            onNovo={() => {
              tentativas.current = 0
            }}
            avisar={avisar}
          />
        </>
      )}
    </div>
  )
}

/** O campo de adicionar termo (também dentro da lacuna, quando não há nenhum). */
function CampoDeTermo({ empresa, nomes, onAdicionado }: { empresa: string; nomes: string[]; onAdicionado: (termo: string) => void }) {
  const [valor, setValor] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const cheio = nomes.length >= MAX_TERMOS

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const v = valor.trim().replace(/\s+/g, " ").toLowerCase()
    if (!v) return setErro("Digite um termo.")
    if (v.length > 80) return setErro("Use até 80 caracteres.")
    if (PROIBIDOS.test(v)) return setErro("Use só letras, números e espaços.")
    if (nomes.includes(v)) return setErro("Esse termo já está na lista.")
    setOcupado(true)
    setErro(null)
    const r = await salvarTermo(empresa, v)
    setOcupado(false)
    if (!r.ok) return setErro(textoDaFalha(r.erro))
    setValor("")
    onAdicionado(r.dados.termo)
  }

  return (
    <form onSubmit={enviar} className="flex w-full max-w-xl flex-col gap-1.5">
      <Label htmlFor="novo-termo">Adicionar termo</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="novo-termo"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          placeholder="Ex.: tênis de corrida"
          maxLength={80}
          disabled={cheio}
          aria-invalid={!!erro}
          aria-describedby={erro || cheio ? "erro-do-termo" : undefined}
          className="min-w-0 flex-1 basis-56 bg-background"
        />
        <Button type="submit" disabled={ocupado || cheio} aria-busy={ocupado}>
          {ocupado ? "Adicionando…" : "Adicionar"}
        </Button>
      </div>
      {(erro || cheio) && (
        <p id="erro-do-termo" role={erro ? "alert" : undefined} className={cn("text-xs", erro ? "text-bad" : "text-muted-foreground")}>
          {erro ?? `Cabem ${MAX_TERMOS} termos por empresa. Remova um para pôr outro.`}
        </p>
      )}
    </form>
  )
}

/** O h1: o termo do gráfico que mais mudou do começo ao fim do período; sem isso, quantos termos e onde. */
function manchete(dados: Tendencia | null, n: number, periodo: PeriodoDaTendencia): string {
  const quando = rotuloDoPeriodo(periodo).toLowerCase()
  const base = n ? `${n} ${n === 1 ? "termo" : "termos"} no Google Brasil, ${quando}` : `Google Brasil, ${quando}`
  if (!dados?.pontos.length) return base
  const maior = dados.termos
    .slice(0, MAX_NO_GRAFICO)
    .map((t, i) => ({ t, d: direcao(dados.pontos.map((p) => p.valores[i] ?? null)) }))
    .filter((x): x is { t: string; d: number } => x.d !== null && x.d !== 0)
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0]
  return maior ? `${maior.t} ${maior.d > 0 ? "subiu" : "caiu"} ${numero(Math.abs(maior.d))}% em ${quando}. ${n} ${n === 1 ? "termo" : "termos"} no Google Brasil.` : base
}

/** Interesse ao longo do tempo (até 4 termos) e a direção de cada um do começo ao fim do período. */
function Interesse({ consulta, termos, periodo }: { consulta: ReturnType<typeof useTendencia>; termos: string[]; periodo: PeriodoDaTendencia }) {
  const { dados, erro, carregando, recarregar } = consulta
  const titulo = "Interesse ao longo do tempo"

  if (!termos.length) {
    return (
      <Lacuna titulo="Nenhum termo marcado para o gráfico">
        Marque até {MAX_NO_GRAFICO} termos acima para comparar o interesse no Google.
      </Lacuna>
    )
  }
  if (carregando) return <WidgetPendente titulo={titulo} estado="carregando" altura="h-72" />
  if (erro || !dados) return <EstadoDaConsulta erro={erro} tentar={recarregar} />
  if (!dados.pontos.length) return <WidgetPendente titulo={titulo} estado="vazio" rodape={`Google Trends · Brasil · ${rotuloDoPeriodo(periodo)}`} />

  const nomes = dados.termos.slice(0, MAX_NO_GRAFICO)
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
      <WidgetCartao w={widgetDeTendencia(nomes, dados.pontos, rotuloDoPeriodo(periodo))} />
      <Card size="sm" className="min-w-0">
        <CardContent className="flex flex-col gap-4">
          <h3 className="text-sm font-semibold">Do começo ao fim do período</h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-1">
            {nomes.map((t, i) => {
              const d = textoDaDirecao(direcao(dados.pontos.map((p) => p.valores[i] ?? null)))
              return (
                <div key={t} className="flex min-w-0 flex-col gap-1.5">
                  <dt className="flex min-w-0 items-center gap-2 text-[13px]/[18px] font-medium text-muted-foreground">
                    <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: CORES_DAS_SERIES[i] }} />
                    <span className="truncate">{t}</span>
                  </dt>
                  <dd>{d ? <Variacao texto={d} tom="neutro" /> : <span className="text-sm text-muted-foreground">Pouco dado</span>}</dd>
                </div>
              )
            })}
          </dl>
          <p className="text-xs text-muted-foreground">O interesse no último quarto do período contra o do primeiro. No gráfico, 100 é o pico.</p>
        </CardContent>
      </Card>
    </div>
  )
}

type Lado = "principais" | "emAlta"

/** "Quem pesquisa isso também pesquisa": buscas e assuntos relacionados ao termo em foco. */
function Relacionados({
  empresa,
  foco,
  nomes,
  periodo,
  onFoco,
  onMonitorado,
}: {
  empresa: string
  foco: string
  nomes: string[]
  periodo: PeriodoDaTendencia
  onFoco: (t: string) => void
  onMonitorado: (termo: string) => void
}) {
  const { dados, erro, carregando, recarregar } = useRelacionados(empresa, foco, periodo)
  const [ladoBuscas, setLadoBuscas] = useState<Lado>("principais")
  const [ladoAssuntos, setLadoAssuntos] = useState<Lado>("principais")
  const mudancas = useMudancas()
  const cheio = nomes.length >= MAX_TERMOS

  const monitorar = async (termo: string) => {
    const r = await mudancas.rodar(`busca:${termo}`, () => salvarTermo(empresa, termo))
    if (r.ok) onMonitorado(r.dados.termo)
  }

  return (
    <Panel title="Quem pesquisa isso também pesquisa" titleId="relacionados" contentClassName="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <Label htmlFor="termo-em-foco">Termo</Label>
        <Select value={foco} onValueChange={(v) => v && onFoco(String(v))}>
          <SelectTrigger id="termo-em-foco" className="w-full max-w-72 sm:w-72">
            <SelectValue>{foco}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {nomes.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {carregando ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : erro || !dados ? (
        <EstadoDaConsulta erro={erro} tentar={recarregar} />
      ) : (
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
          <ListaRelacionada
            titulo="Buscas relacionadas"
            id="buscas-relacionadas"
            lado={ladoBuscas}
            onLado={setLadoBuscas}
            itens={dados.buscas[ladoBuscas].map((b) => ({ termo: b.termo, tipo: null, valor: b.valor }))}
            emAlta={new Set(dados.buscas.emAlta.map((b) => b.termo))}
            vazio="Sem buscas relacionadas registradas no período."
            acao={(termo) => {
              const ja = nomes.includes(termo.toLowerCase())
              const chave = `busca:${termo}`
              return (
                <div className="flex flex-col items-end gap-0.5">
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={ja || cheio || mudancas.ocupado === chave}
                    aria-busy={mudancas.ocupado === chave}
                    aria-label={ja ? `${termo} já é monitorado` : `Monitorar ${termo}`}
                    title={cheio && !ja ? `Cabem ${MAX_TERMOS} termos por empresa` : undefined}
                    onClick={() => void monitorar(termo)}
                  >
                    {ja ? "Monitorado" : mudancas.ocupado === chave ? "Adicionando…" : "Monitorar"}
                  </Button>
                  {mudancas.falhaDe(chave) && (
                    <span role="alert" className="text-right text-xs text-bad">
                      {mudancas.falhaDe(chave)}
                    </span>
                  )}
                </div>
              )
            }}
          />
          <ListaRelacionada
            titulo="Assuntos relacionados"
            id="assuntos-relacionados"
            lado={ladoAssuntos}
            onLado={setLadoAssuntos}
            itens={dados.assuntos[ladoAssuntos]}
            emAlta={new Set(dados.assuntos.emAlta.map((b) => b.termo))}
            vazio="Sem assuntos relacionados registrados no período."
          />
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Principais: de 0 a 100, o quanto aparece junto. Em alta: quanto cresceu no período; "Disparou" passa de {numero(DISPAROU)}%.
      </p>
    </Panel>
  )
}

function ListaRelacionada({
  titulo,
  id,
  lado,
  onLado,
  itens,
  vazio,
  acao,
  emAlta,
}: {
  titulo: string
  id: string
  lado: Lado
  onLado: (l: Lado) => void
  itens: { termo: string; tipo: string | null; valor: number }[]
  vazio: string
  acao?: (termo: string) => ReactNode
  /** Os termos que também estão em alta: levam a tag entre os principais. */
  emAlta?: Set<string>
}) {
  const maior = Math.max(1, ...itens.map((i) => i.valor))
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={id} className={TIPO.tituloDoCartao}>
          {titulo}
        </h3>
        <ControleSegmentado
          rotulo={`${titulo}: o que mostrar`}
          pequeno
          opcoes={[
            { id: "principais", rotulo: "Principais" },
            { id: "emAlta", rotulo: "Em alta" },
          ]}
          valor={lado}
          onChange={onLado}
        />
      </div>
      {itens.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">{vazio}</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border">
          {itens.map((it, i) => (
            <li key={`${it.termo}-${i}`} className="flex min-h-9 items-center gap-3 py-1.5 text-sm">
              <span className="w-5 shrink-0 text-xs text-muted-foreground tabular-nums">{i + 1}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate">{it.termo}</span>
                  {lado === "principais" && emAlta?.has(it.termo) && <Variacao texto="Em alta" className="shrink-0" />}
                </span>
                {it.tipo && <span className="truncate text-xs text-muted-foreground">{it.tipo}</span>}
              </span>
              {lado === "emAlta" ? (
                <Variacao texto={valorDaBusca(it.valor, true)} className="shrink-0" />
              ) : (
                <span className="relative flex w-16 shrink-0 items-center justify-end">
                  <span aria-hidden className="absolute inset-y-0 right-0 rounded-[3px] bg-primary/10" style={{ width: `${Math.max(4, (it.valor / maior) * 100)}%` }} />
                  <span className="relative px-1.5 tabular-nums">{valorDaBusca(it.valor, false)}</span>
                </span>
              )}
              {acao && <span className="shrink-0">{acao(it.termo)}</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/**
 * Controle segmentado (direção visual › affectui-controle-segmentado): as opções num poço de névoa e o fundo de papel do
 * escolhido que desliza entre elas na mola de 0,25 s, sem quique. Com movimento reduzido, troca no lugar.
 */
function ControleSegmentado<T extends string>({
  rotulo,
  opcoes,
  valor,
  onChange,
  pequeno = false,
}: {
  rotulo: string
  opcoes: readonly { id: T; rotulo: string }[]
  valor: T
  onChange: (v: T) => void
  pequeno?: boolean
}) {
  const grupo = useId()
  return (
    <div role="group" aria-label={rotulo} className={cn("inline-flex items-center gap-0.5 rounded-lg bg-muted p-0.5", pequeno ? "h-7" : "h-8")}>
      {opcoes.map((o) => {
        const ativo = o.id === valor
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={ativo}
            onClick={() => onChange(o.id)}
            className={cn(
              "relative inline-flex h-full items-center rounded-md outline-none transition-colors duration-(--dur-2) focus-visible:ring-2 focus-visible:ring-ring",
              pequeno ? "px-2 text-xs" : "px-3 text-sm",
              ativo ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {ativo && <m.span layoutId={`segmento-${grupo}`} transition={MOLA} aria-hidden className="absolute inset-0 rounded-md bg-card shadow-e1" />}
            <span className="relative whitespace-nowrap">{o.rotulo}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Sites, perfis e notícias lidos todo dia e na hora em que entram. */
function Monitorados({
  empresa,
  lista,
  configurado,
  recarregar,
  onNovo,
  avisar,
}: {
  empresa: string
  lista: (Acompanhamento & { tipo: TipoMonitorado })[]
  configurado: boolean
  recarregar: () => Promise<void>
  onNovo: () => void
  avisar: (texto: string, desfazer?: () => void) => void
}) {
  const [tipo, setTipo] = useState<TipoMonitorado>("site")
  const [alvo, setAlvo] = useState("")
  const [rotulo, setRotulo] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const mudancas = useMudancas()
  const grupo = GRUPOS.find((g) => g.tipo === tipo)!

  const adicionar = async (e: FormEvent) => {
    e.preventDefault()
    const a = alvo.trim()
    if (a.length < 2) return setErro(tipo === "noticia" ? "Digite o termo das notícias." : "Digite o endereço.")
    if (tipo !== "noticia" && !dominioDe(a)) return setErro("Use um endereço, como exemplo.com.br/pagina.")
    setOcupado(true)
    setErro(null)
    const r = await salvarAcompanhamento(empresa, { tipo, alvo: a, rotulo: rotulo.trim() || undefined })
    setOcupado(false)
    if (!r.ok) return setErro(textoDaFalha(r.erro))
    setAlvo("")
    setRotulo("")
    onNovo()
    await recarregar()
  }

  const remover = async (a: Acompanhamento & { tipo: TipoMonitorado }) => {
    const r = await mudancas.rodar(`remover:${a.id}`, () => removerAcompanhamento(a.id))
    if (!r.ok) return
    await recarregar()
    avisar(`"${a.rotulo ?? semProtocolo(a.alvo)}" saiu dos monitorados.`, () => {
      onNovo()
      void salvarAcompanhamento(empresa, { tipo: a.tipo, alvo: a.alvo, rotulo: a.rotulo ?? undefined }).then(() => recarregar())
    })
  }

  const verificar = async (a: Acompanhamento) => {
    const r = await mudancas.rodar(`verificar:${a.id}`, () => verificarAcompanhamento(a.id), falhaDaVerificacao)
    if (r.ok) await recarregar()
  }

  return (
    <Panel title="Monitorados" titleId="monitorados" meta="Lidos todo dia" contentClassName="flex flex-col gap-6">
      <form onSubmit={adicionar} className="flex flex-col gap-1.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[9rem_minmax(0,1fr)_minmax(0,14rem)_auto] sm:items-end">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tipo-monitorado">Tipo</Label>
            <Select value={tipo} onValueChange={(v) => v && setTipo(v as TipoMonitorado)}>
              <SelectTrigger id="tipo-monitorado" className="w-full">
                <SelectValue>{grupo.rotulo}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {GRUPOS.map((g) => (
                  <SelectItem key={g.tipo} value={g.tipo}>
                    {g.rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="alvo-monitorado">{grupo.campo}</Label>
            <Input
              id="alvo-monitorado"
              value={alvo}
              onChange={(e) => setAlvo(e.target.value)}
              placeholder={grupo.exemplo}
              maxLength={500}
              aria-invalid={!!erro}
              aria-describedby={erro ? "erro-do-monitorado" : undefined}
              className="bg-background"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="rotulo-monitorado">Nome (opcional)</Label>
            <Input id="rotulo-monitorado" value={rotulo} onChange={(e) => setRotulo(e.target.value)} placeholder="Como aparece na lista" maxLength={120} className="bg-background" />
          </div>
          <Button type="submit" disabled={ocupado} aria-busy={ocupado}>
            {ocupado ? "Adicionando…" : "Adicionar"}
          </Button>
        </div>
        {erro && (
          <p id="erro-do-monitorado" role="alert" className="text-xs text-bad">
            {erro}
          </p>
        )}
        {tipo === "perfil" && !erro && <p className="text-xs text-muted-foreground">Redes sociais costumam bloquear a leitura; quando bloquearem, o perfil mostra o aviso.</p>}
        {tipo === "noticia" && !configurado && !erro && <p className="text-xs text-muted-foreground">A fonte de notícias ainda não está ligada nesta plataforma; o termo fica salvo e começa a ser lido quando ela estiver.</p>}
      </form>

      {GRUPOS.map((g) => {
        const itens = lista.filter((a) => a.tipo === g.tipo)
        return (
          <section key={g.tipo} aria-labelledby={`grupo-${g.tipo}`} className="flex flex-col gap-2">
            <h3 id={`grupo-${g.tipo}`} className="flex items-baseline gap-2 text-sm font-semibold">
              {g.titulo}
              <span className="text-xs font-normal text-muted-foreground tabular-nums">{itens.length}</span>
            </h3>
            {itens.length === 0 ? (
              <p className="text-sm text-muted-foreground">{g.vazio}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {itens.map((a) => (
                  <ItemMonitorado
                    key={a.id}
                    a={a}
                    configurado={configurado}
                    verificando={mudancas.ocupado === `verificar:${a.id}`}
                    removendo={mudancas.ocupado === `remover:${a.id}`}
                    falha={mudancas.falhaDe(`verificar:${a.id}`) ?? mudancas.falhaDe(`remover:${a.id}`)}
                    onVerificar={() => void verificar(a)}
                    onRemover={() => void remover(a)}
                  />
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </Panel>
  )
}

function ItemMonitorado({
  a,
  configurado,
  verificando,
  removendo,
  falha,
  onVerificar,
  onRemover,
}: {
  a: Acompanhamento & { tipo: TipoMonitorado }
  configurado: boolean
  verificando: boolean
  removendo: boolean
  falha: string | null
  onVerificar: () => void
  onRemover: () => void
}) {
  const [todos, setTodos] = useState(false)
  const nome = a.rotulo ?? (a.tipo === "noticia" ? a.alvo : semProtocolo(a.alvo))
  const limite = a.tipo === "noticia" ? 4 : 8
  const visiveis = todos ? a.itens : a.itens.slice(0, limite)

  const estado =
    a.estado === "novo"
      ? a.tipo === "noticia" && !configurado
        ? "Esperando a fonte de notícias"
        : "Lendo pela primeira vez"
      : a.estado === "erro"
        ? `Não deu para ler${a.verificadoEm ? ` em ${diaEMes(a.verificadoEm)}` : ""}`
        : [`Verificado em ${diaEMes(a.verificadoEm)}`, a.tipo !== "noticia" && a.mudouEm ? `mudou em ${diaEMes(a.mudouEm)}` : null].filter(Boolean).join(" · ")

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
          <span className="truncate font-medium">{nome}</span>
          <span className="text-xs text-muted-foreground">
            {a.rotulo && <span className="break-all">{a.tipo === "noticia" ? a.alvo : semProtocolo(a.alvo)} · </span>}
            <span className={cn(a.estado === "erro" && "text-bad")}>{estado}</span>
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="outline" size="xs" disabled={verificando || removendo} aria-busy={verificando} onClick={onVerificar}>
            {verificando ? "Verificando…" : "Verificar agora"}
          </Button>
          <Button variant="ghost" size="xs" disabled={verificando || removendo} aria-busy={removendo} aria-label={`Remover ${nome}`} onClick={onRemover}>
            {removendo ? "Removendo…" : "Remover"}
          </Button>
        </div>
      </div>
      {falha && (
        <p role="alert" className="text-xs text-bad">
          {falha}
        </p>
      )}
      {a.estado === "erro" && a.falha && <p className="text-sm text-bad">{a.falha}</p>}
      {a.estado !== "erro" && a.falha && <p className="text-sm text-muted-foreground">{a.falha}</p>}

      {visiveis.length > 0 &&
        (a.tipo === "noticia" ? (
          <ul className="flex flex-col gap-3 rounded-md bg-muted/50 p-3">
            {visiveis.map((n) => (
              <li key={n.url} className="flex min-w-0 flex-col gap-0.5">
                <a href={n.url} target="_blank" rel="noreferrer noopener" className="text-sm font-medium text-link underline-offset-4 hover:underline">
                  {n.titulo}
                </a>
                <span className="text-xs text-muted-foreground">{[n.fonte, n.data ? diaEMes(n.data) : null].filter(Boolean).join(" · ")}</span>
                {n.trecho && <p className="line-clamp-2 text-sm text-muted-foreground">{n.trecho}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col gap-1 rounded-md bg-muted/50 p-3 text-sm">
            {visiveis.map((s, i) => (
              <li key={`${s.titulo}-${i}`} className={cn("line-clamp-2", i === 0 ? "font-medium" : "text-muted-foreground")}>
                {s.titulo}
              </li>
            ))}
          </ul>
        ))}
      {a.itens.length > limite && (
        <Button variant="link" size="xs" className="self-start px-0" aria-expanded={todos} onClick={() => setTodos(!todos)}>
          {todos ? "Mostrar menos" : `Mostrar todos (${a.itens.length})`}
        </Button>
      )}
      {a.estado === "ok" && a.itens.length === 0 && <p className="text-sm text-muted-foreground">{a.tipo === "noticia" ? "Nenhuma notícia sobre o termo agora." : "A página não tem títulos para ler."}</p>}
    </li>
  )
}
