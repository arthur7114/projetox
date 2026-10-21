import { ChartScatter, LayoutGrid, List, X } from "lucide-react"
import { m } from "motion/react"
import { useMemo, useState, type ReactNode } from "react"

import { formatar, rotuloDaCategoria } from "@shared/widgets/calculos"
import type { Criativo as CartaoDeCriativo, WidgetDo } from "@shared/widgets/esquema"
import { EstadoVazio } from "@/components/domain/estado-vazio"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { DURACAO } from "@/components/movimento/tokens"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { CONTEXTO_PADRAO } from "@/components/widgets/estilo"
import { Dispersao } from "@/components/widgets/graficos"
import { Tabela } from "@/components/widgets/tabela"
import { ControleSegmentado } from "@/features/performance/components/controle-segmentado"
import { GradeDeCriativos } from "@/features/performance/criativos/grade-de-criativos"
import { GraficosDosCriativos } from "@/features/performance/criativos/graficos-dos-criativos"
import { LeituraDosCriativos } from "@/features/performance/criativos/leitura-dos-criativos"
import { minuscula } from "@/features/performance/midia-real-textos"
import { linkDoCriativo, useCriativos, type Criativo, type CriativosDaCampanha, type ResultadoDaCampanha } from "@/lib/conta/criativos"
import { usePersistentState } from "@/lib/persist"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Anúncios e criativos da campanha (contrato 02.3 · PD-152 a PD-156 · PD-173 · requisitos do William de 20/10 ›
// Dashboards de Criativos): três visões no controle segmentado (cartões com a prévia, lista para comparar e matriz de
// dispersão), a ordem (maior investimento, mais resultado, menor custo, maior CTR ou melhor avaliação), o filtro por
// conjunto em chips (abrir o conjunto na tabela de cima também filtra), a avaliação em tag e em cor e o aviso de
// saturação. Abaixo, os rankings por criativo e idade e gênero e a leitura por interesse e intenção. Cartão, linha e
// ponto levam ao detalhe do criativo (`?criativo=<id>`). As peças são as da biblioteca de widgets (PD-104).

export type Visao = "cartoes" | "lista" | "matriz"
type Eixos = "ctr_inv" | "ctr_res" | "res_inv"
type Ordem = "investimento" | "resultado" | "custo" | "ctr" | "avaliacao"

const VISOES = [
  { id: "cartoes", rotulo: "Cartões", icone: LayoutGrid },
  { id: "lista", rotulo: "Lista", icone: List },
  { id: "matriz", rotulo: "Matriz", icone: ChartScatter },
] as const

const TEXTO_DO_TOM = { bom: "Acima da média", atencao: "Na média", ruim: "Abaixo da média", neutro: "Sem avaliação" } as const

/** Na lista, as quantidades de vídeo saem (ficam os percentuais do alcance): a tabela tem até 14 colunas. */
const FORA_DA_LISTA = new Set(["vv25", "vv50", "vv75", "vv100"])

const ORDENS: Record<Ordem, (r: ResultadoDaCampanha) => string> = {
  investimento: () => "Maior investimento",
  resultado: (r) => `Mais ${minuscula(r.rotulo)}`,
  custo: (r) => `Menor ${minuscula(r.custo)}`,
  ctr: () => "Maior CTR",
  avaliacao: () => "Melhor avaliação",
}

const custoDe = (a: Criativo) => (a.eixos.resultado > 0 ? a.eixos.investimento / a.eixos.resultado : Number.POSITIVE_INFINITY)
const PESO_DO_TOM = { bom: 0, atencao: 1, ruim: 2, neutro: 3 } as const

function ordenar(lista: Criativo[], ordem: Ordem): Criativo[] {
  const porInvestimento = (a: Criativo, b: Criativo) => b.eixos.investimento - a.eixos.investimento
  const porCusto = (a: Criativo, b: Criativo) => custoDe(a) - custoDe(b) || porInvestimento(a, b)
  const comparar: Record<Ordem, (a: Criativo, b: Criativo) => number> = {
    investimento: porInvestimento,
    resultado: (a, b) => b.eixos.resultado - a.eixos.resultado || porInvestimento(a, b),
    custo: porCusto,
    ctr: (a, b) => (b.eixos.ctr ?? -1) - (a.eixos.ctr ?? -1) || porInvestimento(a, b),
    // O melhor e o pior de cara (William, 19/10): acima da média primeiro, do menor custo ao maior; sem avaliação no fim.
    avaliacao: (a, b) => PESO_DO_TOM[a.avaliacao?.tom ?? "neutro"] - PESO_DO_TOM[b.avaliacao?.tom ?? "neutro"] || porCusto(a, b),
  }
  return [...lista].sort(comparar[ordem])
}

export function CriativosDaCampanha({
  empresa,
  campanha,
  nomeDaCampanha,
  conjuntos,
  filtro,
  mudarFiltro,
  moeda,
  periodo,
}: {
  empresa: string
  campanha: string
  nomeDaCampanha: string
  /** Os conjuntos da campanha no período (os nomes dos chips, na ordem da tabela de cima). */
  conjuntos: { id: string; nome: string }[]
  /** Os conjuntos escolhidos (no chip ou abertos na tabela de cima): só os criativos deles aparecem. */
  filtro: string[]
  mudarFiltro: (ids: string[]) => void
  moeda: string
  periodo: { de: string; ate: string; rotulo: string }
}) {
  const lido = useCriativos(empresa, periodo.de, periodo.ate, campanha)
  const [visao, setVisao] = usePersistentState<Visao>("criativos:visao", "cartoes", "pessoa")
  const [ordem, setOrdem] = usePersistentState<Ordem>("criativos:ordem", "investimento", "pessoa")
  const dados = lido.dados
  const todos = useMemo(() => dados?.criativos ?? [], [dados])
  const escolhidos = useMemo(() => new Set(filtro), [filtro])
  const lista = useMemo(() => ordenar(todos.filter((a) => !escolhidos.size || (a.conjunto !== null && escolhidos.has(a.conjunto))), ORDENS[ordem] ? ordem : "investimento"), [todos, escolhidos, ordem])
  const cx = { ...CONTEXTO_PADRAO, moeda }
  const total = todos.length

  // Os chips: os conjuntos que têm criativo no período, na ordem da tabela de cima, com a contagem.
  const nomes = useMemo(() => {
    const n = new Map(conjuntos.map((c) => [c.id, c.nome]))
    for (const a of todos) if (a.conjunto && a.conjuntoNome && !n.has(a.conjunto)) n.set(a.conjunto, a.conjuntoNome)
    return n
  }, [conjuntos, todos])
  const chips = useMemo(() => {
    const contagem = new Map<string, number>()
    for (const a of todos) if (a.conjunto) contagem.set(a.conjunto, (contagem.get(a.conjunto) ?? 0) + 1)
    const ordemDaTabela = [...conjuntos.map((c) => c.id), ...contagem.keys()]
    return [...new Set(ordemDaTabela)].filter((id) => contagem.has(id)).map((id) => ({ id, nome: nomes.get(id) ?? id, n: contagem.get(id) ?? 0 }))
  }, [conjuntos, todos, nomes])
  const alternar = (id: string) => mudarFiltro(escolhidos.has(id) ? filtro.filter((f) => f !== id) : [...filtro, id])

  // A troca de visão cruza por opacidade (rápido); o primeiro desenho fica com a cascata dos cartões.
  const [primeiraVisao] = useState(visao)
  const trocouDeVisao = primeiraVisao !== visao

  const meta = !dados || !total ? null : `${total} com investimento · resultado: ${minuscula(dados.resultado.rotulo)}`
  return (
    <>
      <Card role="region" aria-labelledby="anuncios" className="min-w-0 gap-4">
        <CardHeader className="flex flex-col gap-3">
          <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
              <CardTitle id="anuncios" className={TIPO.secao}>
                Anúncios e criativos
              </CardTitle>
              {meta && <span className={cn(TIPO.meta, "text-muted-foreground")}>{meta}</span>}
            </div>
            {!!total && dados && (
              <div className="flex flex-wrap items-center gap-2">
                {visao !== "matriz" && (
                  <Select value={ordem} onValueChange={(v) => v && setOrdem(v as Ordem)}>
                    <SelectTrigger size="sm" aria-label="Ordenar os criativos" className="w-auto min-w-44">
                      <SelectValue>{(ORDENS[ordem] ?? ORDENS.investimento)(dados.resultado)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(ORDENS) as Ordem[]).map((o) => (
                        <SelectItem key={o} value={o}>
                          {ORDENS[o](dados.resultado)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <ControleSegmentado opcoes={VISOES} valor={visao} aoMudar={setVisao} rotulo="Visão dos criativos" />
              </div>
            )}
          </div>
          {!!total && chips.length > 1 && (
            <div role="group" aria-label="Filtrar por conjunto" className="flex w-full min-w-0 flex-wrap items-center gap-1.5">
              <span className={cn(TIPO.secundario, "mr-0.5 text-muted-foreground")}>Conjunto</span>
              <Chip ativo={!escolhidos.size} onClick={() => mudarFiltro([])} n={total}>
                Todos
              </Chip>
              {chips.map((c) => (
                <Chip key={c.id} ativo={escolhidos.has(c.id)} onClick={() => alternar(c.id)} n={c.n}>
                  {c.nome}
                </Chip>
              ))}
            </div>
          )}
        </CardHeader>
        <CardContent className="@container flex flex-col gap-3">
          {filtro.length > 0 && !!total && (
            <p role="status" className={cn(TIPO.secundario, "flex flex-wrap items-center gap-x-2 gap-y-1")}>
              <span className="text-ink-2">
                Só os criativos de {filtro.map((id) => nomes.get(id) ?? id).join(" e ")}: <span className="tabular-nums">{lista.length} de {total}</span>.
              </span>
              <Button variant="ghost" size="xs" onClick={() => mudarFiltro([])}>
                <X data-icon="inline-start" />
                Mostrar todos
              </Button>
            </p>
          )}
          {!dados ? (
            lido.erro ? <FalhaDeLeitura oque="os criativos" erro={lido.erro} tentar={lido.recarregar} /> : <GradeCarregando />
          ) : !total ? (
            <EstadoVazio forma="grade" nivel={3} titulo="Nenhum anúncio com investimento">
              Os criativos de {nomeDaCampanha} aparecem aqui quando um anúncio dela gasta no período. Troque o período no topo para ver os de antes.
            </EstadoVazio>
          ) : !lista.length ? (
            <EstadoVazio
              forma="grade"
              nivel={3}
              titulo="Nenhum criativo neste conjunto"
              acao={
                <Button variant="outline" size="sm" onClick={() => mudarFiltro([])}>
                  Mostrar todos
                </Button>
              }
            >
              Nenhum anúncio do conjunto escolhido teve investimento no período.
            </EstadoVazio>
          ) : (
            <m.div key={visao} initial={trocouDeVisao ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: DURACAO.rapido }} className="min-w-0">
              {visao === "lista" ? (
                <Tabela w={tabelaDe(lista, campanha)} cx={cx} />
              ) : visao === "matriz" ? (
                <Matriz lista={lista} dados={dados} moeda={moeda} />
              ) : (
                <GradeDeCriativos cartoes={lista.map((a) => cartaoDe(a, campanha, moeda))} cx={cx} rotulo="Criativos em cartões" />
              )}
            </m.div>
          )}
        </CardContent>
      </Card>
      {dados && lista.length > 0 && (
        <>
          <GraficosDosCriativos empresa={empresa} campanha={campanha} lista={lista} resultado={dados.resultado} periodo={periodo} moeda={moeda} />
          <LeituraDosCriativos empresa={empresa} campanha={campanha} nomeDaCampanha={nomeDaCampanha} dados={dados} periodo={periodo} />
        </>
      )}
    </>
  )
}

/** Chip de filtro (direção visual › 3.5 e 3.6): 28 px, 5,2 px de raio, o escolhido no azul de fundo com o texto fundo. */
function Chip({ ativo, onClick, n, children }: { ativo: boolean; onClick: () => void; n: number; children: ReactNode }) {
  return (
    <Button
      variant="outline"
      size="xs"
      aria-pressed={ativo}
      onClick={onClick}
      className="h-7 max-w-56 gap-1.5 rounded-md px-2 text-[13px]/[18px] font-normal aria-pressed:border-primary/30 aria-pressed:bg-primary-subtle aria-pressed:text-primary-hover aria-pressed:hover:bg-primary-subtle"
    >
      <span className="truncate">{children}</span>
      <span className="text-[11px]/[14px] font-medium tabular-nums opacity-80">{n}</span>
    </Button>
  )
}

/** O esqueleto com a geometria do cartão na grade: miniatura 4:5, nome e detalhe, os quatro números em 2 × 2 e a minilinha. */
function GradeCarregando() {
  return (
    <ul aria-busy aria-label="Carregando os criativos" className="grid grid-cols-[repeat(auto-fill,minmax(13.75rem,1fr))] gap-4">
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className={cn("flex flex-col overflow-hidden rounded-xl ring-1 ring-border", i > 1 && "@max-2xl:hidden")}>
          <Skeleton className="aspect-[4/5] w-full rounded-none" />
          <div className="flex flex-col gap-3 p-3.5">
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {Array.from({ length: 4 }, (_, k) => (
                <Skeleton key={k} className="h-9" />
              ))}
            </div>
            <Skeleton className="h-6" />
          </div>
        </li>
      ))}
    </ul>
  )
}

const unidade = (u: Criativo["numeros"][number]["unidade"]) => u

function cartaoDe(a: Criativo, campanha: string, moeda: string): CartaoDeCriativo {
  const porDia = a.numeros.find((x) => x.id === "inv_dia")?.valor ?? null
  return {
    id: a.id,
    nome: a.nome,
    miniatura: a.miniatura,
    ...(a.formato ? { formato: a.formato } : {}),
    detalhe: a.inicio ? `No ar desde ${rotuloDaCategoria(a.inicio)}${porDia !== null ? ` · ${formatar("brl", porDia, moeda)} por dia` : ""}` : undefined,
    ...(a.avaliacao ? { selo: { tom: a.avaliacao.tom, texto: a.avaliacao.texto } } : {}),
    ...(a.saturacao ? { alerta: { tom: "ruim" as const, texto: a.saturacao.texto } } : {}),
    metricas: a.destaques
      .map((id) => a.numeros.find((x) => x.id === id))
      .filter((x): x is Criativo["numeros"][number] => !!x)
      .map((x) => ({ rotulo: x.rotulo, valor: x.valor, unidade: unidade(x.unidade) })),
    ...(a.ultimos7.length ? { sparkline: a.ultimos7.map((d) => d.resultado) } : {}),
    link: linkDoCriativo(campanha, a.id),
  }
}

function tabelaDe(lista: Criativo[], campanha: string): WidgetDo<"tabela"> {
  const colunas = (lista[0]?.numeros ?? []).filter((x) => !FORA_DA_LISTA.has(x.id))
  return {
    tipo: "tabela",
    titulo: "Anúncios e criativos, para comparar",
    dados: {
      colunas: (
        [
          { id: "nome", rotulo: "Criativo", unidade: "texto" },
          { id: "avaliacao", rotulo: "Avaliação", unidade: "selo" },
          { id: "saturacao", rotulo: "Saturação", unidade: "selo" },
          ...colunas.map((x) => ({ id: x.id, rotulo: x.rotulo.slice(0, 40), unidade: unidade(x.unidade) })),
        ] as WidgetDo<"tabela">["dados"]["colunas"]
      ).slice(0, 14),
      linhas: lista.map((a) => ({
        id: a.id,
        miniatura: a.miniatura,
        ...(a.formato ? { formato: a.formato } : {}),
        link: linkDoCriativo(campanha, a.id),
        celulas: {
          nome: a.nome.slice(0, 300),
          avaliacao: a.avaliacao ? `${a.avaliacao.tom}:${a.avaliacao.texto}` : null,
          saturacao: a.saturacao ? `ruim:${a.saturacao.texto}` : null,
          ...Object.fromEntries(a.numeros.map((x) => [x.id, x.valor])),
        },
      })),
    },
  }
}

const EIXOS: Record<Eixos, { rotulo: string; x: "investimento" | "resultado"; y: "ctr" | "resultado" }> = {
  ctr_inv: { rotulo: "CTR × Investimento", x: "investimento", y: "ctr" },
  ctr_res: { rotulo: "CTR × Resultado", x: "resultado", y: "ctr" },
  res_inv: { rotulo: "Resultado × Investimento", x: "investimento", y: "resultado" },
}

/** A matriz (dispersão) com os três pares de eixos do William; a cor é a avaliação e o ponto é a miniatura. */
function Matriz({ lista, dados, moeda }: { lista: Criativo[]; dados: CriativosDaCampanha; moeda: string }) {
  const [eixos, setEixos] = usePersistentState<Eixos>("criativos:matriz", "ctr_inv", "pessoa")
  const e = EIXOS[eixos] ?? EIXOS.ctr_inv
  const rotulo = (k: "investimento" | "resultado" | "ctr") => (k === "investimento" ? "Investimento" : k === "ctr" ? "CTR" : dados.resultado.rotulo)
  const un = (k: "investimento" | "resultado" | "ctr") => (k === "investimento" ? "brl" : k === "ctr" ? "pct" : "int") as "brl" | "pct" | "int"
  const pontos = lista
    // Cada ponto com a miniatura do criativo (PD-160): sem ela, o círculo neutro com o formato.
    .map((a) => ({ rotulo: a.nome.slice(0, 200), x: a.eixos[e.x], y: a.eixos[e.y], tom: a.avaliacao?.tom ?? ("neutro" as const), miniatura: a.miniatura, ...(a.formato ? { formato: a.formato } : {}) }))
    .filter((p): p is typeof p & { x: number; y: number } => typeof p.x === "number" && typeof p.y === "number")
    .slice(0, 60)
  const w: WidgetDo<"dispersao"> = {
    tipo: "dispersao",
    titulo: `${e.rotulo} dos criativos`,
    dados: { eixoX: { rotulo: rotulo(e.x), unidade: un(e.x) }, eixoY: { rotulo: rotulo(e.y), unidade: un(e.y) }, pontos, legenda: TEXTO_DO_TOM },
  } as WidgetDo<"dispersao">
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(TIPO.secundario, "text-muted-foreground")} id="eixos-da-matriz">
          Eixos
        </span>
        <Select value={eixos} onValueChange={(v) => v && setEixos(v as Eixos)}>
          <SelectTrigger size="sm" aria-labelledby="eixos-da-matriz" className="w-56">
            <SelectValue>{e.rotulo}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(EIXOS) as Eixos[]).map((k) => (
              <SelectItem key={k} value={k}>
                {EIXOS[k].rotulo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {pontos.length ? (
        <Dispersao w={w} cx={{ ...CONTEXTO_PADRAO, moeda }} />
      ) : (
        <EstadoVazio forma="grafico" nivel={3} titulo="Nenhum ponto para a matriz">
          Nenhum criativo com {rotulo(e.y)} e {rotulo(e.x)} no período. Troque os eixos.
        </EstadoVazio>
      )}
      <p className="sr-only">Os criativos na matriz: {pontos.map((p) => `${p.rotulo}, ${TEXTO_DO_TOM[p.tom]}`).join("; ")}.</p>
    </div>
  )
}
