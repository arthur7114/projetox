import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState } from "@tanstack/react-table"
import { useMemo, useState } from "react"
import { Link } from "react-router"
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts"

import { SortHeader } from "@/components/domain/data-table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { rodapeDaPeca, variacao } from "@/features/dashboards/textos"
import { ROTULO_DA_DIMENSAO, type Coluna, type DadosDaPeca, type LinhaDaPeca, type Peca } from "@/lib/conta/dashboards"
import { formatar, type Unidade } from "@/lib/conta/metricas"
import { diaCurto } from "@/lib/conta/periodo"
import { fmt } from "@/lib/format"
import { cn } from "@/lib/utils"

// As peças de um dashboard (contrato 16.1 · PD-091): números, barras, tabela e série, desenhadas com o dado que a API
// calculou para o período (`POST /dados` ou o link público). A mesma grade serve à prévia da conversa (16.2), ao
// dashboard (16.1) e à página compartilhada (16.3, só leitura, sem link para dentro da plataforma).

const SPAN: Record<Peca["largura"], string> = { 4: "lg:col-span-4", 6: "lg:col-span-6", 12: "lg:col-span-12" }
const TOM = { good: "text-emerald-700", bad: "text-destructive", neutral: "text-muted-foreground" } as const
const FOCO = "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"

const PLURAL: Record<string, string> = { campanha: "campanhas", conjunto: "conjuntos", anuncio: "anúncios", dia: "dias" }

type Contexto = {
  moeda: string
  /** O rótulo da comparação ("vs período anterior"); sem ele, nenhum Δ nem linha do período anterior. */
  comparacao: string | null
  /** Página compartilhada: nada leva para dentro da plataforma. */
  somenteLeitura: boolean
  /** O último dia sincronizado: as peças por dia param nele (hoje, ainda sem dado, não vira um zero no fim). */
  ate: string | null
}

const eixo = (unidade: Unidade) => (v: number) => (unidade === "x" ? fmt.multiple(v) : unidade === "pct" ? fmt.pct(v, 1) : fmt.compact(v))

/** Barra proporcional (trilho muted, faixa primária): a mesma do painel do Início. */
function Barra({ valor, max }: { valor: number; max: number }) {
  return (
    <div aria-hidden className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, Math.round((100 * Math.max(0, valor)) / (max || 1)))}%` }} />
    </div>
  )
}

/** O nome da linha: a campanha leva ao detalhe dela no Desempenho; o dia, por extenso curto. */
function NomeDaLinha({ peca, linha, somenteLeitura }: { peca: Peca; linha: LinhaDaPeca; somenteLeitura: boolean }) {
  if (peca.dimensao === "dia") return <>{diaCurto(linha.nome)}</>
  if (peca.dimensao === "campanha" && !somenteLeitura)
    return (
      <Link to={`/performance/campaigns/${encodeURIComponent(linha.id)}`} className="underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none">
        {linha.nome}
      </Link>
    )
  return <>{linha.nome}</>
}

function Numeros({ d, cx }: { d: Extract<DadosDaPeca, { tipo: "numeros" }>; cx: Contexto }) {
  const n = d.colunas.length
  return (
    <dl className={cn("grid gap-x-4 gap-y-5", n === 1 ? "grid-cols-1" : "grid-cols-2", n === 3 && "@lg:grid-cols-3", n === 4 && "@xl:grid-cols-4")}>
      {d.colunas.map((c) => {
        const v = d.atual[c.metrica] ?? null
        const delta = cx.comparacao && d.anterior ? variacao(c, v, d.anterior[c.metrica] ?? null) : null
        return (
          <div key={c.metrica} className="flex min-w-0 flex-col gap-1.5">
            <dt className="text-sm text-muted-foreground">{c.rotulo}</dt>
            <dd className="font-display text-2xl leading-none font-semibold whitespace-nowrap tabular-nums">{formatar(c.unidade, v, cx.moeda)}</dd>
            {delta && (
              <dd className="flex flex-wrap items-baseline gap-x-1.5 text-xs">
                <span className={cn("font-medium tabular-nums", TOM[delta.tom])}>{delta.texto}</span>
                <span className="text-muted-foreground">{cx.comparacao}</span>
              </dd>
            )}
          </div>
        )
      })}
    </dl>
  )
}

function Vazio({ peca }: { peca: Peca }) {
  const coisas = PLURAL[peca.dimensao ?? "campanha"] ?? "linhas"
  return <p className="py-6 text-center text-sm text-muted-foreground">Nenhum dado de {coisas} no período{peca.filtro ? " com esse filtro" : ""}.</p>
}

/** Barras por campanha, conjunto ou anúncio: a lista ordenada com a barra proporcional (o nome inteiro cabe). */
function BarrasEmLista({ peca, d, cx }: { peca: Peca; d: Extract<DadosDaPeca, { tipo: "barras" | "tabela" }>; cx: Contexto }) {
  const c = d.colunas[0]
  if (!c || !d.linhas.length) return <Vazio peca={peca} />
  const max = Math.max(...d.linhas.map((l) => l.atual[c.metrica] ?? 0))
  return (
    <ol className="flex flex-col gap-3 text-sm" aria-label={peca.titulo}>
      {d.linhas.map((l) => {
        const v = l.atual[c.metrica] ?? null
        return (
          <li key={l.id} className="flex flex-col gap-1">
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate">
                <NomeDaLinha peca={peca} linha={l} somenteLeitura={cx.somenteLeitura} />
              </span>
              <span className="shrink-0 tabular-nums">{formatar(c.unidade, v, cx.moeda)}</span>
            </span>
            <Barra valor={v ?? 0} max={max} />
          </li>
        )
      })}
    </ol>
  )
}

type PontoDoGrafico = { dia: string } & Record<string, number | null | string>

function DicaDoGrafico({ active, payload, colunas, moeda, anterior }: { active?: boolean; payload?: { payload: PontoDoGrafico }[]; colunas: Coluna[]; moeda: string; anterior: boolean }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-popover px-3 py-2 text-xs shadow-sm">
      <span className="text-muted-foreground">{diaCurto(p.dia)}</span>
      {colunas.map((c, i) => (
        <span key={c.metrica} className="flex justify-between gap-4">
          <span>{colunas.length > 1 || !anterior ? c.rotulo : "Atual"}</span>
          <span className="font-medium tabular-nums">{formatar(c.unidade, (p[`m${i}`] as number | null) ?? null, moeda)}</span>
        </span>
      ))}
      {anterior && colunas.length === 1 && (
        <span className="flex justify-between gap-4 text-muted-foreground">
          <span>Anterior</span>
          <span className="tabular-nums">{formatar(colunas[0].unidade, (p.anterior as number | null) ?? null, moeda)}</span>
        </span>
      )}
    </div>
  )
}

const CORES = ["var(--chart-5)", "var(--chart-3)"]

/** Série por dia: uma métrica com o período anterior tracejado, ou duas métricas, cada uma na própria escala. */
function Serie({ peca, d, cx }: { peca: Peca; d: Extract<DadosDaPeca, { tipo: "serie" }>; cx: Contexto }) {
  const colunas = d.colunas.slice(0, 2)
  const pontos = d.pontos.filter((p) => !cx.ate || p.dia <= cx.ate)
  const comAnterior = colunas.length === 1 && !!cx.comparacao && pontos.some((p) => p.anterior)
  const dados: PontoDoGrafico[] = pontos.map((p) => ({
    dia: p.dia,
    ...Object.fromEntries(colunas.map((c, i) => [`m${i}`, p.atual[c.metrica] ?? null])),
    anterior: colunas[0] ? (p.anterior?.[colunas[0].metrica] ?? null) : null,
  }))
  const config = Object.fromEntries([...colunas.map((c, i) => [`m${i}`, { label: c.rotulo, color: CORES[i] }]), ["anterior", { label: "Período anterior", color: "var(--chart-2)" }]]) satisfies ChartConfig
  const ultimo = pontos[pontos.length - 1]
  const desc = ultimo ? `${colunas.map((c) => `${c.rotulo} em ${diaCurto(ultimo.dia)}: ${formatar(c.unidade, ultimo.atual[c.metrica] ?? null, cx.moeda)}`).join("; ")}.` : "Sem dados para o período."
  const razao = (u: Unidade) => u === "x" || u === "pct"
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {colunas.map((c, i) => (
          <span key={c.metrica} className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: CORES[i] }} />
            {c.rotulo}
          </span>
        ))}
        {comAnterior && (
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="w-4 border-t border-dashed border-[var(--chart-2)]" />
            período anterior
          </span>
        )}
      </div>
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("aspect-auto h-48 w-full", FOCO)}>
        <ComposedChart data={dados} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={peca.titulo} desc={desc}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="dia" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v: string) => diaCurto(v)} />
          {colunas.map((c, i) => (
            <YAxis
              key={c.metrica}
              yAxisId={i}
              orientation={i === 0 ? "left" : "right"}
              hide={i > 0}
              tickLine={false}
              axisLine={false}
              width={48}
              tickCount={4}
              allowDecimals={c.unidade !== "int"}
              domain={razao(c.unidade) ? [(min: number) => Math.max(0, min * 0.9), (max: number) => max * 1.08] : [0, "auto"]}
              tickFormatter={eixo(c.unidade)}
            />
          ))}
          <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<DicaDoGrafico colunas={colunas} moeda={cx.moeda} anterior={comAnterior} />} />
          {colunas.length === 1 && <Area yAxisId={0} type="monotone" dataKey="m0" stroke="none" fill="var(--color-m0)" fillOpacity={0.1} activeDot={false} tooltipType="none" isAnimationActive={false} />}
          {colunas.map((c, i) => (
            <Line key={c.metrica} yAxisId={i} type="monotone" dataKey={`m${i}`} stroke={`var(--color-m${i})`} strokeWidth={2} dot={false} activeDot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />
          ))}
          {comAnterior && <Line yAxisId={0} type="monotone" dataKey="anterior" stroke="var(--color-anterior)" strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 3 }} connectNulls={false} isAnimationActive={false} />}
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

/** Barras por dia: colunas no calendário do período. */
function BarrasPorDia({ peca, d, cx }: { peca: Peca; d: Extract<DadosDaPeca, { tipo: "barras" | "tabela" }>; cx: Contexto }) {
  const c = d.colunas[0]
  const linhas = d.linhas.filter((l) => !cx.ate || l.nome <= cx.ate)
  if (!c || !linhas.length) return <Vazio peca={peca} />
  const dados: PontoDoGrafico[] = linhas.map((l) => ({ dia: l.nome, m0: l.atual[c.metrica] ?? null }))
  const config = { m0: { label: c.rotulo, color: "var(--chart-5)" } } satisfies ChartConfig
  const total = linhas.reduce((a, l) => a + (l.atual[c.metrica] ?? 0), 0)
  const desc = `${c.rotulo} por dia, ${linhas.length} dias${c.unidade === "brl" || c.unidade === "int" ? `, ${formatar(c.unidade, total, cx.moeda)} no período` : ""}.`
  return (
    <>
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("aspect-auto h-48 w-full", FOCO)}>
        <BarChart data={dados} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={peca.titulo} desc={desc}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="dia" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v: string) => diaCurto(v)} />
          <YAxis tickLine={false} axisLine={false} width={48} tickCount={4} allowDecimals={c.unidade !== "int"} tickFormatter={eixo(c.unidade)} />
          <ChartTooltip cursor={{ fill: "var(--muted)" }} content={<DicaDoGrafico colunas={[c]} moeda={cx.moeda} anterior={false} />} />
          <Bar dataKey="m0" fill="var(--color-m0)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </>
  )
}

/** Tabela ordenável (TanStack): a primeira métrica decide a ordem de chegada, e cada coluna reordena. */
function Tabela({ peca, d, cx }: { peca: Peca; d: Extract<DadosDaPeca, { tipo: "barras" | "tabela" }>; cx: Contexto }) {
  const [ordem, setOrdem] = useState<SortingState>([])
  const colunas = useMemo<ColumnDef<LinhaDaPeca>[]>(() => {
    const nome: ColumnDef<LinhaDaPeca> = {
      id: "nome",
      header: () => <span>{ROTULO_DA_DIMENSAO[peca.dimensao ?? "campanha"]}</span>,
      cell: ({ row }) => (
        <span className="block max-w-80 truncate font-medium">
          <NomeDaLinha peca={peca} linha={row.original} somenteLeitura={cx.somenteLeitura} />
        </span>
      ),
    }
    const numeros: ColumnDef<LinhaDaPeca>[] = d.colunas.map((c) => {
      const custo = !c.maiorMelhor && c.metrica !== "investimento"
      return {
        id: c.metrica,
        accessorFn: (l) => l.atual[c.metrica] ?? (custo ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY),
        sortDescFirst: !custo,
        header: ({ column }) => (
          <div className="flex justify-end">
            <SortHeader label={c.rotulo} sorted={column.getIsSorted()} onClick={() => column.toggleSorting(column.getIsSorted() === "desc" ? false : column.getIsSorted() === "asc" ? true : !custo)} />
          </div>
        ),
        cell: ({ row }) => <span className="block text-right tabular-nums">{formatar(c.unidade, row.original.atual[c.metrica] ?? null, cx.moeda)}</span>,
      }
    })
    return [nome, ...numeros]
  }, [peca, d.colunas, cx.moeda, cx.somenteLeitura])

  const linhas = useMemo(() => (peca.dimensao === "dia" && cx.ate ? d.linhas.filter((l) => l.nome <= (cx.ate ?? "")) : d.linhas), [peca.dimensao, cx.ate, d.linhas])
  // eslint-disable-next-line react-hooks/incompatible-library -- API oficial do TanStack v8 usada pelo shadcn
  const tabela = useReactTable({
    data: linhas,
    columns: colunas,
    state: { sorting: ordem },
    onSortingChange: setOrdem,
    getRowId: (l) => l.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  if (!linhas.length) return <Vazio peca={peca} />
  return (
    <div className="-mx-(--card-spacing) overflow-x-auto">
      <Table className="text-sm" aria-label={peca.titulo}>
        <TableHeader className="bg-muted/40">
          {tabela.getHeaderGroups().map((g) => (
            <TableRow key={g.id} className="hover:bg-transparent">
              {g.headers.map((h) => {
                const s = h.column.getIsSorted()
                return (
                  <TableHead
                    key={h.id}
                    scope="col"
                    aria-sort={h.column.id === "nome" ? undefined : s === "asc" ? "ascending" : s === "desc" ? "descending" : "none"}
                    className={cn("h-9 text-xs", h.column.id === "nome" ? "sticky left-0 z-10 bg-[color-mix(in_oklab,var(--muted)_40%,var(--card))] pl-(--card-spacing)" : "text-right last:pr-(--card-spacing)")}
                  >
                    {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {tabela.getRowModel().rows.map((r) => (
            <TableRow key={r.id} className="group/row">
              {r.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className={cn("py-1.5", cell.column.id === "nome" ? "sticky left-0 z-10 bg-card pl-(--card-spacing) group-hover/row:bg-muted" : "last:pr-(--card-spacing)")}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function Corpo({ peca, dados, cx }: { peca: Peca; dados: DadosDaPeca; cx: Contexto }) {
  if ("erro" in dados) return <p className="py-6 text-center text-sm text-muted-foreground">Não foi possível ler esta peça agora.</p>
  if (dados.tipo === "numeros") return <Numeros d={dados} cx={cx} />
  if (dados.tipo === "serie") return <Serie peca={peca} d={dados} cx={cx} />
  if (dados.tipo === "barras") return peca.dimensao === "dia" ? <BarrasPorDia peca={peca} d={dados} cx={cx} /> : <BarrasEmLista peca={peca} d={dados} cx={cx} />
  return <Tabela peca={peca} d={dados} cx={cx} />
}

const ALTURA: Record<Peca["tipo"], string> = { numeros: "h-16", barras: "h-48", tabela: "h-48", serie: "h-48" }

/** Uma peça: título, o corpo e, embaixo, a fonte com o filtro (e quantas linhas de quantas, quando corta). */
function CartaoDaPeca({ peca, dados, carregando, cx }: { peca: Peca; dados: DadosDaPeca | undefined; carregando: boolean; cx: Contexto }) {
  const total = dados && "linhas" in dados && dados.total > dados.linhas.length ? `${dados.linhas.length} de ${dados.total} ${PLURAL[peca.dimensao ?? "campanha"]}` : null
  return (
    <Card className={cn("min-w-0 gap-4", SPAN[peca.largura])}>
      <CardHeader>
        <CardTitle className="font-semibold">{peca.titulo}</CardTitle>
      </CardHeader>
      <CardContent className="@container flex flex-col gap-3">
        {dados ? <Corpo peca={peca} dados={dados} cx={cx} /> : carregando ? <Skeleton className={cn("w-full", ALTURA[peca.tipo])} /> : <p className="py-6 text-center text-sm text-muted-foreground">Não foi possível ler esta peça agora.</p>}
        <p className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{rodapeDaPeca(peca)}</span>
          {total && <span className="tabular-nums">{total}</span>}
        </p>
      </CardContent>
    </Card>
  )
}

/** A grade de 12 colunas com as peças, na ordem do dashboard. */
export function GradeDePecas({
  pecas,
  dados,
  moeda,
  comparacao,
  carregando,
  somenteLeitura = false,
  ate = null,
}: {
  pecas: Peca[]
  /** O dado de cada peça (pelo id); `null` enquanto carrega ou se a leitura falhou. */
  dados: DadosDaPeca[] | null
  moeda: string
  comparacao: string | null
  carregando: boolean
  somenteLeitura?: boolean
  /** O último dia com dado ("dados até"). */
  ate?: string | null
}) {
  const porId = new Map((dados ?? []).map((d) => [d.id, d]))
  const cx: Contexto = { moeda, comparacao, somenteLeitura, ate }
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {pecas.map((p) => (
        <CartaoDaPeca key={p.id} peca={p} dados={porId.get(p.id)} carregando={carregando} cx={cx} />
      ))}
    </div>
  )
}
