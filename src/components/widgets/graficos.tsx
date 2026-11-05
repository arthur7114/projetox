import { ImageIcon, Layers, Play } from "lucide-react"
import { useEffect, useId, useMemo, useState } from "react"
import { Area, Bar, CartesianGrid, Cell, ComposedChart, LabelList, Line, Pie, PieChart, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts"

import { cascataDaMeta, formatar, formatarEixo, passosDaCascata, ritmoDaMeta, rotuloDaCategoria, variacao, type PassoDaCascata } from "@shared/widgets/calculos"
import type { Melhor, Serie, TipoDeWidget, Tom, Unidade, WidgetDo } from "@shared/widgets/esquema"
import { resumoDoWidget } from "@shared/widgets/resumo"
import { useDesenhoDoGrafico } from "@/components/movimento/desenho-do-grafico"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import {
  COR_DA_META,
  COR_DESCE,
  COR_DO_ANTERIOR,
  COR_DO_TOM,
  COR_SOBE,
  CORES_DAS_FATIAS,
  CORES_DAS_SERIES,
  CURSOR_DE_BARRA,
  CURSOR_DE_LINHA,
  FOCO_DO_GRAFICO,
  pontoAtivo,
  TOM_TEXTO,
  type ContextoDoWidget,
} from "@/components/widgets/estilo"
import { TagDeVariacao } from "@/components/widgets/tom"
import { cn } from "@/lib/utils"

// Os widgets que são gráfico (PD-104), todos sobre o chart do shadcn (Recharts), na gramática da direção visual
// (› 3.4 · PD-162 · PD-163): série atual azul de 2px com área de 16% a 0, anterior tracejada em 1,5px, meta oceano
// pontilhada com o rótulo na ponta, grade só horizontal em `--chart-grid`, eixo de 12px sem linha, cursor de 1px no
// oceano a 30% e ponto ativo de 4px com anel branco. O gráfico se desenha na entrada (600 ms, 60 ms entre séries); nada
// anima no hover além do cursor. Razões (CTR, ROAS, custo) não partem do zero. Cada gráfico leva a descrição em texto
// (`resumoDoWidget`) para o leitor de tela.

type Props<T extends TipoDeWidget> = { w: WidgetDo<T>; cx: ContextoDoWidget }

const razao = (u: Unidade | undefined) => u === "x" || u === "pct"
// Uma parte do todo (presença, taxa) até 100% não passa de 100% no eixo.
const dominio = (u: Unidade | undefined): [number | ((n: number) => number), number | ((n: number) => number)] =>
  razao(u) ? [(min) => Math.max(0, min * 0.9), (max) => (u === "pct" && max <= 100 ? Math.min(100, max * 1.08) : max * 1.08)] : [0, "auto" as unknown as number]

type Ponto = Record<string, number | string | null>

/**
 * A assinatura do dado do gráfico: quem monta o widget refaz o objeto a cada pintura (a grade do dashboard, a resposta
 * da IA), então o desenho só recomeça quando o conteúdo muda (outro período, outra visão), não a cada pintura.
 */
const useAssinatura = (dados: unknown) => useMemo(() => JSON.stringify(dados), [dados])

/** A superfície do gráfico: o foco do teclado, o cursor no oceano a 30% e a coluna do cursor em muted. */
const SUPERFICIE = cn(FOCO_DO_GRAFICO, "[&_.recharts-curve.recharts-tooltip-cursor]:stroke-foreground/30 [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted/70")
const altura = (cx: ContextoDoWidget) => (cx.compacto ? "h-40" : "h-60")
const GRADE = <CartesianGrid vertical={false} stroke="var(--chart-grid)" />

/** A dica do gráfico no oceano (direção visual › 2.1): rótulo em névoa, valores em branco, tabulares. */
function Dica({ active, payload, linhas, cx, titulo, imagem }: { active?: boolean; payload?: { payload: Ponto }[]; linhas: { chave: string; rotulo: string; unidade?: Unidade; tracejada?: boolean }[]; cx: ContextoDoWidget; titulo?: (p: Ponto) => string; imagem?: (p: Ponto) => string | null | undefined }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  const src = imagem?.(p)
  return (
    <div className="grid min-w-44 gap-1 rounded-lg bg-brand-ocean px-3 py-2 text-xs text-white shadow-e3">
      {src && <img src={src} alt="" className="mb-1 aspect-square w-24 rounded-md object-cover ring-1 ring-white/15" />}
      <span className="text-white/70">{titulo ? titulo(p) : rotuloDaCategoria(String(p.categoria ?? ""))}</span>
      {linhas.map((l) => (
        <span key={l.chave} className={cn("flex justify-between gap-4", l.tracejada && "text-white/70")}>
          <span>{l.rotulo}</span>
          <span className={cn("tabular-nums", !l.tracejada && "font-medium")}>{formatar(l.unidade, (p[l.chave] as number | null) ?? null, cx.moeda)}</span>
        </span>
      ))}
    </div>
  )
}

/**
 * Sem dica flutuante: avisa o gráfico do dia sob o cursor (do mouse ou do teclado), para o número do cabeçalho trocar
 * (direção visual › 3.4). Reporta o rótulo da categoria, que é texto: o React não renderiza de novo à toa.
 */
function Relator({ active, payload, aoMudar }: { active?: boolean; payload?: { payload: Ponto }[]; aoMudar: (categoria: string | null) => void }) {
  const categoria = active && payload?.length ? String(payload[0].payload.categoria ?? "") : null
  useEffect(() => {
    aoMudar(categoria)
  }, [categoria, aoMudar])
  return null
}

type ItemDaLegenda = { chave: string; rotulo: string; cor: string; estilo?: "linha" | "tracejada" | "pontilhada" | "bloco" }

/**
 * A legenda na linha de controle, acima do gráfico (direção visual › 3.4). Com `alternar`, cada série é um botão que
 * mostra ou esconde a linha (`aria-pressed`); a referência (anterior, meta) fica só como legenda.
 */
function Legenda({ itens, ocultas, alternar }: { itens: ItemDaLegenda[]; ocultas?: ReadonlySet<string>; alternar?: (chave: string) => void }) {
  if (itens.length < 2) return null
  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs text-muted-foreground">
      {itens.map((i) => {
        const amostra =
          i.estilo === "bloco" ? (
            <span aria-hidden className="size-2.5 rounded-[2px]" style={{ background: i.cor }} />
          ) : i.estilo === "tracejada" || i.estilo === "pontilhada" ? (
            <span aria-hidden className={cn("w-4 border-t-[1.5px]", i.estilo === "tracejada" ? "border-dashed" : "border-dotted")} style={{ borderColor: i.cor }} />
          ) : (
            <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: i.cor }} />
          )
        const serie = alternar && !i.chave.startsWith("ref:")
        if (!serie) {
          return (
            <span key={i.chave} className="flex items-center gap-1.5 px-1.5 py-1">
              {amostra}
              {i.rotulo}
            </span>
          )
        }
        const oculta = ocultas?.has(i.chave) ?? false
        return (
          <button
            key={i.chave}
            type="button"
            aria-pressed={!oculta}
            onClick={() => alternar(i.chave)}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors duration-(--dur-2) outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              oculta && "text-muted-foreground line-through decoration-foreground/30 [&>span]:opacity-30",
            )}
          >
            {amostra}
            {i.rotulo}
          </button>
        )
      })}
    </div>
  )
}

/** O degradê da área: a cor da série a 16% em cima, nada embaixo. */
function Degrade({ id, cor }: { id: string; cor: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={cor} stopOpacity={0.16} />
      <stop offset="100%" stopColor={cor} stopOpacity={0} />
    </linearGradient>
  )
}

/** O rótulo da meta na ponta da linha pontilhada. */
const rotuloDaMeta = (texto: string) => ({ value: texto, position: "insideTopRight" as const, fontSize: 11, fill: "var(--foreground)", offset: 6 })
// O rótulo do marco fica no alto, junto da linha: do lado de dentro do gráfico (à esquerda na segunda metade), para não
// cortar na borda.
const rotuloDoMarco = (texto: string, paraEsquerda: boolean) =>
  function RotuloDoMarco({ viewBox }: { viewBox?: { x?: number; y?: number } }) {
    const x = viewBox?.x ?? 0
    const y = viewBox?.y ?? 0
    return (
      <text x={paraEsquerda ? x - 6 : x + 6} y={y + 12} textAnchor={paraEsquerda ? "end" : "start"} fontSize={11} fill="var(--muted-foreground)">
        {texto}
      </text>
    )
  }

/**
 * O número do topo do gráfico por dia (direção visual › 3.4): no repouso, o total do período (ou, numa taxa, o último
 * dia com dado); com o cursor (mouse ou teclado) num dia, o valor daquele dia e a data, no lugar da dica flutuante. A
 * troca é instantânea; só a entrada rola.
 */
function NumeroDoTopo({
  repouso,
  ativo,
  unidade,
  cx,
  anterior,
  delta,
}: {
  repouso: { valor: number | null; rotulo: string } | null
  ativo: { valor: number | null; dia: string; anterior?: number | null } | null
  unidade?: Unidade
  cx: ContextoDoWidget
  anterior: boolean
  /** A variação do total contra o período anterior, só no repouso. */
  delta?: { texto: string; tom: Tom } | null
}) {
  if (!repouso) return null
  return (
    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5" aria-live="off">
      <span className={cn("font-display font-semibold", cx.compacto ? "text-xl/6" : "text-2xl/7")}>
        <span className={cn(ativo && "hidden")}>
          <NumeroQueRola valor={formatar(unidade, repouso.valor, cx.moeda)} decimaisMenores={unidade === "brl"} />
        </span>
        {ativo && <span className="tabular-nums whitespace-nowrap">{formatar(unidade, ativo.valor, cx.moeda)}</span>}
      </span>
      {!ativo && delta && <TagDeVariacao texto={delta.texto} tom={delta.tom} className="self-center" />}
      <span className="text-xs text-muted-foreground tabular-nums">
        {ativo ? rotuloDaCategoria(ativo.dia) : repouso.rotulo}
        {ativo && anterior && ativo.anterior !== undefined && <span className="ml-2">anterior {formatar(unidade, ativo.anterior ?? null, cx.moeda)}</span>}
      </span>
    </div>
  )
}

/** Linha, área e barras por categoria (dia, campanha): uma a quatro séries, com o anterior e a meta quando há. */
export function GraficoCategorico({ w, cx }: Props<"linha" | "area" | "area_empilhada" | "barras" | "barras_agrupadas" | "barras_empilhadas">) {
  const { categorias, series, anterior, meta, marcos } = w.dados
  const desenho = useDesenhoDoGrafico(useAssinatura(w.dados))
  const id = useId().replace(/:/g, "")
  const [ocultas, setOcultas] = useState<ReadonlySet<string>>(new Set())
  const [diaAtivo, setDiaAtivo] = useState<string | null>(null)
  const empilhado = w.tipo === "area_empilhada" || w.tipo === "barras_empilhadas"
  const barras = w.tipo.startsWith("barras")
  const comAnterior = !!anterior && !!w.comparacao && series.length === 1 && !empilhado
  const unidades = series.map((s) => s.unidade ?? w.unidade)
  // Duas unidades diferentes (dinheiro e contagem) vão cada uma no próprio eixo; a segunda fica escondida e a dica diz o valor.
  const doisEixos = !empilhado && series.length === 2 && unidades[0] !== unidades[1]
  const dados: Ponto[] = categorias.map((c, i) => ({
    categoria: c,
    ...Object.fromEntries(series.map((s, j) => [`s${j}`, s.valores[i] ?? null])),
    ...(comAnterior ? { anterior: anterior?.[i] ?? null } : {}),
  }))
  const config: ChartConfig = Object.fromEntries([...series.map((s, j) => [`s${j}`, { label: s.rotulo, color: CORES_DAS_SERIES[j] }]), ["anterior", { label: "Período anterior", color: COR_DO_ANTERIOR }]])
  const linhas = [
    ...series.map((s, j) => ({ chave: `s${j}`, rotulo: series.length > 1 || !comAnterior ? s.rotulo : "Atual", unidade: unidades[j] })),
    ...(comAnterior ? [{ chave: "anterior", rotulo: "Anterior", unidade: unidades[0], tracejada: true }] : []),
  ]
  const datas = categorias.every((c) => /^\d{4}-\d{2}-\d{2}$/.test(c))
  // Uma série por dia: o número do topo troca com o cursor, no lugar da dica (60fps · affectUI).
  // Uma série em linha ou área (por dia, por mês) e as barras por dia: o número do topo troca com o cursor, no lugar da
  // dica. Barras por nome (campanha) e várias séries seguem com a dica no oceano.
  const comTopo = series.length === 1 && !empilhado && (w.tipo === "linha" || w.tipo === "area" || (w.tipo === "barras" && datas))
  // No repouso, o total do período quando a série é por dia e soma (contagem; dinheiro que não é custo por unidade, como
  // o investimento); numa taxa (CPA, CTR, ROAS) ou numa história por mês, o último ponto com dado, com o rótulo dele.
  const somavel = datas && (unidades[0] === "int" || (unidades[0] === "brl" && !/custo|cpa|cpl|cpc|cpm|ticket|médi|taxa|valor por/i.test(series[0]?.rotulo ?? "")))
  const valores = series[0]?.valores.filter((v): v is number => v !== null) ?? []
  const ultimo = comTopo ? [...dados].reverse().find((p) => p.s0 !== null) : undefined
  const repouso = !comTopo || !ultimo ? null : somavel ? { valor: valores.reduce((a, v) => a + v, 0), rotulo: w.periodo?.rotulo ?? "no período" } : { valor: ultimo.s0 as number | null, rotulo: `em ${rotuloDaCategoria(String(ultimo.categoria))}` }
  const pontoAtivoDoDia = comTopo && diaAtivo ? dados.find((p) => p.categoria === diaAtivo) : undefined
  // O total contra o total do período anterior (os mesmos dias, na ordem): contagem que sobe é boa; dinheiro que soma
  // (investimento) não é bom nem ruim por subir.
  const totalAnterior = comTopo && somavel && comAnterior ? (anterior ?? []).reduce<number | null>((a, v) => (v === null ? a : (a ?? 0) + v), null) : null
  const melhorDoTotal: Melhor = unidades[0] === "int" ? "maior" : "neutro"
  const delta = repouso && totalAnterior !== null ? variacao(repouso.valor, totalAnterior, melhorDoTotal) : null
  const desc = resumoDoWidget(w)
  const alternar = (chave: string) =>
    setOcultas((o) => {
      const n = new Set(o)
      if (n.has(chave)) n.delete(chave)
      else if (n.size < series.length - 1) n.add(chave)
      return n
    })
  return (
    <div className="flex flex-col gap-2">
      {comTopo && (
        <NumeroDoTopo
          repouso={repouso}
          ativo={pontoAtivoDoDia ? { valor: pontoAtivoDoDia.s0 as number | null, dia: String(pontoAtivoDoDia.categoria), anterior: comAnterior ? (pontoAtivoDoDia.anterior as number | null) : undefined } : null}
          unidade={unidades[0]}
          cx={cx}
          anterior={comAnterior}
          delta={delta}
        />
      )}
      <Legenda
        itens={[
          ...series.map((s, j) => ({ chave: `s${j}`, rotulo: s.rotulo, cor: CORES_DAS_SERIES[j], estilo: barras || empilhado ? ("bloco" as const) : ("linha" as const) })),
          ...(comAnterior ? [{ chave: "ref:anterior", rotulo: w.comparacao?.rotulo.replace(/^vs /, "") ?? "período anterior", cor: COR_DO_ANTERIOR, estilo: "tracejada" as const }] : []),
          // A meta só entra na legenda no compacto; fora dele o rótulo fica na ponta da linha pontilhada.
          ...(meta !== undefined && meta !== null && cx.compacto ? [{ chave: "ref:meta", rotulo: `meta ${formatar(unidades[0], meta, cx.moeda)}`, cor: COR_DA_META, estilo: "pontilhada" as const }] : []),
        ]}
        ocultas={ocultas}
        alternar={series.length > 1 ? alternar : undefined}
      />
      <p className="sr-only">{desc}</p>
      <ChartContainer data-desenhando={desenho.desenhando || undefined} config={config} className={cn("aspect-auto w-full", altura(cx), SUPERFICIE)}>
        <ComposedChart data={dados} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={w.titulo} desc={desc} barGap={2}>
          <defs>
            {series.map((s, j) => (
              <Degrade key={s.rotulo} id={`${id}-s${j}`} cor={CORES_DAS_SERIES[j]} />
            ))}
          </defs>
          {GRADE}
          <XAxis dataKey="categoria" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v: string) => (datas ? rotuloDaCategoria(v) : v.length > 14 ? `${v.slice(0, 13)}…` : v)} />
          <YAxis yAxisId={0} tickLine={false} axisLine={false} width={44} tickCount={4} allowDecimals={unidades[0] !== "int"} domain={barras || empilhado ? [0, "auto"] : dominio(unidades[0])} tickFormatter={(v: number) => formatarEixo(unidades[0], v)} />
          {doisEixos && <YAxis yAxisId={1} orientation="right" hide domain={barras ? [0, "auto"] : dominio(unidades[1])} />}
          <ChartTooltip
            cursor={barras ? CURSOR_DE_BARRA : CURSOR_DE_LINHA}
            content={comTopo ? <Relator aoMudar={setDiaAtivo} /> : <Dica linhas={linhas} cx={cx} />}
          />
          {meta !== undefined && meta !== null && <ReferenceLine yAxisId={0} y={meta} stroke={COR_DA_META} strokeWidth={1} strokeDasharray="2 4" label={cx.compacto ? undefined : rotuloDaMeta(`meta ${formatar(unidades[0], meta, cx.moeda)}`)} />}
          {marcos
            ?.filter((m) => categorias.includes(m.categoria))
            .map((m) => (
              <ReferenceLine key={`marco-${m.categoria}`} yAxisId={0} x={m.categoria} stroke={COR_DA_META} strokeOpacity={0.5} strokeWidth={1} strokeDasharray="2 4" label={cx.compacto ? undefined : rotuloDoMarco(m.rotulo, categorias.indexOf(m.categoria) >= categorias.length / 2)} />
            ))}
          {comAnterior &&
            (barras ? (
              <Bar yAxisId={0} dataKey="anterior" fill="var(--color-anterior)" fillOpacity={0.45} radius={[3, 3, 0, 0]} maxBarSize={36} {...desenho(1)} />
            ) : (
              <Line yAxisId={0} type="monotone" dataKey="anterior" stroke="var(--color-anterior)" strokeWidth={1.5} strokeDasharray="4 3" dot={false} activeDot={pontoAtivo(COR_DO_ANTERIOR)} connectNulls={false} {...desenho(1)} />
            ))}
          {series.map((s, j) => {
            const eixo = doisEixos ? j : 0
            const oculta = ocultas.has(`s${j}`)
            if (barras)
              return <Bar key={s.rotulo} yAxisId={eixo} dataKey={`s${j}`} hide={oculta} stackId={empilhado ? "a" : undefined} fill={`var(--color-s${j})`} radius={empilhado ? 0 : [3, 3, 0, 0]} maxBarSize={36} {...desenho(j)} />
            if (w.tipo === "linha")
              return <Line key={s.rotulo} yAxisId={eixo} type="monotone" dataKey={`s${j}`} hide={oculta} stroke={`var(--color-s${j})`} strokeWidth={2} dot={false} activeDot={pontoAtivo(CORES_DAS_SERIES[j])} connectNulls={false} {...desenho(j)} />
            return (
              <Area
                key={s.rotulo}
                yAxisId={eixo}
                type="monotone"
                dataKey={`s${j}`}
                hide={oculta}
                stackId={empilhado ? "a" : undefined}
                stroke={`var(--color-s${j})`}
                strokeWidth={2}
                fill={empilhado ? `var(--color-s${j})` : `url(#${id}-s${j})`}
                fillOpacity={empilhado ? 0.35 : 1}
                dot={false}
                activeDot={pontoAtivo(CORES_DAS_SERIES[j])}
                connectNulls={false}
                {...desenho(j)}
              />
            )
          })}
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

/** Barras numa escala e linha na outra (investimento por dia em barras, resultado em linha). */
export function Combinado({ w, cx }: Props<"combinado">) {
  const { categorias, barras, linhas } = w.dados
  const desenho = useDesenhoDoGrafico(useAssinatura(w.dados))
  const [ocultas, setOcultas] = useState<ReadonlySet<string>>(new Set())
  const todas: (Serie & { chave: string; cor: string; tipo: "barra" | "linha" })[] = [
    ...barras.map((s, j) => ({ ...s, chave: `b${j}`, cor: CORES_DAS_SERIES[j], tipo: "barra" as const })),
    ...linhas.map((s, j) => ({ ...s, chave: `l${j}`, cor: CORES_DAS_SERIES[(j + 1) % CORES_DAS_SERIES.length], tipo: "linha" as const })),
  ]
  const dados: Ponto[] = categorias.map((c, i) => ({ categoria: c, ...Object.fromEntries(todas.map((s) => [s.chave, s.valores[i] ?? null])) }))
  const config: ChartConfig = Object.fromEntries(todas.map((s) => [s.chave, { label: s.rotulo, color: s.cor }]))
  const datas = categorias.every((c) => /^\d{4}-\d{2}-\d{2}$/.test(c))
  const uBarra = barras[0]?.unidade ?? w.unidade
  const uLinha = linhas[0]?.unidade ?? w.unidade
  const desc = resumoDoWidget(w)
  const alternar = (chave: string) =>
    setOcultas((o) => {
      const n = new Set(o)
      if (n.has(chave)) n.delete(chave)
      else if (n.size < todas.length - 1) n.add(chave)
      return n
    })
  return (
    <div className="flex flex-col gap-2">
      <Legenda itens={todas.map((s) => ({ chave: s.chave, rotulo: s.rotulo, cor: s.cor, estilo: s.tipo === "barra" ? "bloco" : "linha" }))} ocultas={ocultas} alternar={alternar} />
      <p className="sr-only">{desc}</p>
      <ChartContainer data-desenhando={desenho.desenhando || undefined} config={config} className={cn("aspect-auto w-full", altura(cx), SUPERFICIE)}>
        <ComposedChart data={dados} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={w.titulo} desc={desc}>
          {GRADE}
          <XAxis dataKey="categoria" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v: string) => (datas ? rotuloDaCategoria(v) : v)} />
          <YAxis yAxisId="b" tickLine={false} axisLine={false} width={44} tickCount={4} domain={[0, "auto"]} tickFormatter={(v: number) => formatarEixo(uBarra, v)} />
          <YAxis yAxisId="l" orientation="right" tickLine={false} axisLine={false} width={44} tickCount={4} domain={dominio(uLinha)} tickFormatter={(v: number) => formatarEixo(uLinha, v)} />
          <ChartTooltip cursor={CURSOR_DE_BARRA} content={<Dica linhas={todas.map((s) => ({ chave: s.chave, rotulo: s.rotulo, unidade: s.unidade ?? w.unidade }))} cx={cx} />} />
          {todas.map((s, k) =>
            s.tipo === "barra" ? (
              <Bar key={s.chave} yAxisId="b" dataKey={s.chave} hide={ocultas.has(s.chave)} fill={`var(--color-${s.chave})`} radius={[3, 3, 0, 0]} maxBarSize={32} {...desenho(k)} />
            ) : (
              <Line key={s.chave} yAxisId="l" type="monotone" dataKey={s.chave} hide={ocultas.has(s.chave)} stroke={`var(--color-${s.chave})`} strokeWidth={2} dot={false} activeDot={pontoAtivo(s.cor)} connectNulls={false} {...desenho(k)} />
            ),
          )}
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

/** Rosca e pizza: até seis fatias com cor; o resto vira "Outros". A legenda traz a porcentagem e o valor. */
export function Fatias({ w, cx }: Props<"rosca" | "pizza">) {
  const desenho = useDesenhoDoGrafico(useAssinatura(w.dados))
  const ordenadas = [...w.dados.fatias].sort((a, b) => b.valor - a.valor)
  const fatias = ordenadas.length > 6 ? [...ordenadas.slice(0, 5), { rotulo: "Outros", valor: ordenadas.slice(5).reduce((a, f) => a + f.valor, 0) }] : ordenadas
  const total = fatias.reduce((a, f) => a + f.valor, 0)
  const config: ChartConfig = Object.fromEntries(fatias.map((f, i) => [`f${i}`, { label: f.rotulo, color: CORES_DAS_FATIAS[i] }]))
  const dados = fatias.map((f, i) => ({ ...f, chave: `f${i}`, fill: CORES_DAS_FATIAS[i] }))
  const desc = resumoDoWidget(w)
  const rosca = w.tipo === "rosca"
  return (
    // A rosca ao lado das partes desde 24rem (affectUI, total e partes): na meia largura do dashboard, a coluna deixava
    // a rosca sozinha no meio e o total longe dela.
    <div className="flex flex-col items-center gap-4 @sm:flex-row @sm:items-center @sm:gap-6">
      <p className="sr-only">{desc}</p>
      <ChartContainer data-desenhando={desenho.desenhando || undefined} config={config} className={cn("relative aspect-square w-36 shrink-0 @lg:w-40", FOCO_DO_GRAFICO)}>
        <PieChart title={w.titulo} desc={desc}>
          <ChartTooltip content={<Dica linhas={[{ chave: "valor", rotulo: "Valor", unidade: w.unidade }]} cx={cx} titulo={(p) => String(p.rotulo)} />} />
          <Pie data={dados} dataKey="valor" nameKey="rotulo" innerRadius={rosca ? "62%" : 0} outerRadius="100%" strokeWidth={2} stroke="var(--card)" {...desenho(0)}>
            {dados.map((d) => (
              <Cell key={d.chave} fill={d.fill} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul className="flex w-full min-w-0 flex-col gap-1.5 text-sm">
        {rosca && w.dados.centro && (
          <li className="mb-1 flex items-baseline justify-between gap-3 border-b pb-1.5">
            <span className="text-muted-foreground">{w.dados.centro.rotulo}</span>
            <span className="font-display text-lg font-semibold">
              <NumeroQueRola valor={formatar(w.unidade, total, cx.moeda)} />
            </span>
          </li>
        )}
        {dados.map((d) => (
          <li key={d.chave} className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 shrink-0 rounded-[2px]" style={{ background: d.fill }} />
            <span className="min-w-0 flex-1 truncate">{d.rotulo}</span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{total > 0 ? `${Math.round((100 * d.valor) / total)}%` : "—"}</span>
            <span className="w-24 shrink-0 text-right tabular-nums">{formatar(w.unidade, d.valor, cx.moeda)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** As barras de uma cascata: a base invisível e o degrau colorido (total no oceano, ganho em verde, perda em vermelho). */
function Cascata({ titulo, passos, unidade, cx, desc, corDoTotal }: { titulo: string; passos: PassoDaCascata[]; unidade?: Unidade; cx: ContextoDoWidget; desc: string; corDoTotal?: (p: PassoDaCascata, i: number) => string }) {
  const desenho = useDesenhoDoGrafico(useAssinatura(passos))
  const dados = passos.map((p, i) => ({
    categoria: p.rotulo,
    base: Math.min(p.inicio, p.fim),
    degrau: Math.abs(p.fim - p.inicio),
    valor: p.valor,
    cor: p.tipo === "total" ? (corDoTotal?.(p, i) ?? COR_DA_META) : p.tipo === "sobe" ? COR_SOBE : COR_DESCE,
  }))
  const config: ChartConfig = { degrau: { label: titulo, color: "var(--chart-5)" } }
  return (
    <>
      <p className="sr-only">{desc}</p>
      <ChartContainer data-desenhando={desenho.desenhando || undefined} config={config} className={cn("aspect-auto w-full", altura(cx), SUPERFICIE)}>
        <ComposedChart data={dados} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} title={titulo} desc={desc}>
          {GRADE}
          <XAxis dataKey="categoria" tickLine={false} axisLine={false} tickMargin={8} interval={0} />
          <YAxis tickLine={false} axisLine={false} width={44} tickCount={4} domain={[0, "auto"]} tickFormatter={(v: number) => formatarEixo(unidade, v)} />
          <ChartTooltip cursor={CURSOR_DE_BARRA} content={<Dica linhas={[{ chave: "valor", rotulo: "Valor", unidade }]} cx={cx} titulo={(p) => String(p.categoria)} />} />
          <Bar dataKey="base" stackId="c" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="degrau" stackId="c" radius={[3, 3, 3, 3]} maxBarSize={56} {...desenho(0)}>
            {dados.map((d) => (
              <Cell key={d.categoria} fill={d.cor} />
            ))}
            <LabelList dataKey="valor" position="top" fontSize={11} fill="var(--foreground)" className="tabular-nums" formatter={(v: unknown) => formatar(unidade, typeof v === "number" ? v : null, cx.moeda)} />
          </Bar>
        </ComposedChart>
      </ChartContainer>
    </>
  )
}

export function CascataMeta({ w, cx }: Props<"cascata_meta">) {
  const c = cascataDaMeta(w.dados)
  const u = w.unidade
  return (
    <div className="flex flex-col gap-3">
      {/* Até hoje e o esperado hoje lado a lado (o esperado mais claro: é a régua, não um resultado); a meta e onde o mês fecha. */}
      <Cascata
        titulo={w.titulo}
        passos={c.passos}
        unidade={u}
        cx={cx}
        desc={resumoDoWidget(w)}
        corDoTotal={(_, i) => [`var(--chart-5)`, `color-mix(in oklab, var(--chart-5) 35%, transparent)`, COR_DA_META, `var(--chart-3)`][i] ?? "var(--chart-5)"}
      />
      <p className="text-xs text-ink-2">
        {c.mtd >= 0 ? `Hoje, ${formatar(u, c.mtd, cx.moeda)} à frente do esperado. ` : `Faltam ${formatar(u, Math.abs(c.mtd), cx.moeda)} para chegar ao esperado de hoje. `}
        No ritmo atual, o mês fecha em {formatar(u, c.tendencia, cx.moeda)}:{" "}
        <span className={cn("font-medium", TOM_TEXTO[c.tom])}>
          {c.previsao >= 0 ? `${formatar(u, c.previsao, cx.moeda)} acima` : `${formatar(u, Math.abs(c.previsao), cx.moeda)} abaixo`} da meta
        </span>
        .
      </p>
    </div>
  )
}

export function CascataGenerica({ w, cx }: Props<"cascata">) {
  return <Cascata titulo={w.titulo} passos={passosDaCascata(w.dados)} unidade={w.unidade} cx={cx} desc={resumoDoWidget(w)} />
}

/** Medidor em meia-lua: o valor sobre o trilho e a meta escrita embaixo. */
export function Medidor({ w, cx }: Props<"medidor">) {
  const desenho = useDesenhoDoGrafico(useAssinatura(w.dados))
  const min = w.dados.minimo ?? 0
  const max = w.dados.maximo
  const v = Math.max(min, Math.min(max, w.dados.valor ?? min))
  const pct = max > min ? (v - min) / (max - min) : 0
  const config: ChartConfig = { valor: { label: w.titulo, color: "var(--chart-5)" } }
  const desc = resumoDoWidget(w)
  return (
    <div className="flex flex-col items-center gap-1">
      <p className="sr-only">{desc}</p>
      <ChartContainer data-desenhando={desenho.desenhando || undefined} config={config} className="relative aspect-[2/1] w-full max-w-64">
        <PieChart title={w.titulo} desc={desc}>
          <Pie data={[{ v: pct }, { v: 1 - pct }]} dataKey="v" startAngle={180} endAngle={0} cy="100%" innerRadius="140%" outerRadius="195%" stroke="none" {...desenho(0)}>
            <Cell fill="var(--chart-5)" />
            <Cell fill="var(--muted)" />
          </Pie>
        </PieChart>
      </ChartContainer>
      <span className="-mt-8 font-display text-2xl/7 font-semibold">
        <NumeroQueRola valor={formatar(w.unidade, w.dados.valor, cx.moeda)} decimaisMenores={w.unidade === "brl"} />
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">
        de {formatar(w.unidade, max, cx.moeda)}
        {w.dados.meta !== undefined && w.dados.meta !== null && ` · meta ${formatar(w.unidade, w.dados.meta, cx.moeda)}`}
      </span>
    </div>
  )
}

/** O acumulado do mês contra a linha reta até a meta, com a projeção tracejada até o fim do mês. */
export function RitmoMeta({ w, cx }: Props<"ritmo_meta">) {
  const desenho = useDesenhoDoGrafico(useAssinatura(w.dados))
  const id = useId().replace(/:/g, "")
  const dados = ritmoDaMeta(w.dados).map((p) => ({ ...p, categoria: String(p.dia) }))
  const config: ChartConfig = { acumulado: { label: "Acumulado", color: "var(--chart-5)" }, ideal: { label: "Ritmo da meta", color: COR_DA_META }, projecao: { label: "Projeção", color: "var(--chart-5)" } }
  const desc = resumoDoWidget(w)
  return (
    <div className="flex flex-col gap-2">
      <Legenda
        itens={[
          { chave: "acumulado", rotulo: "acumulado", cor: "var(--chart-5)" },
          { chave: "projecao", rotulo: "projeção", cor: "var(--chart-5)", estilo: "tracejada" },
          { chave: "ideal", rotulo: `ritmo da meta (${formatar(w.unidade, w.dados.meta, cx.moeda)})`, cor: COR_DA_META, estilo: "pontilhada" },
        ]}
      />
      <p className="sr-only">{desc}</p>
      <ChartContainer data-desenhando={desenho.desenhando || undefined} config={config} className={cn("aspect-auto w-full", altura(cx), SUPERFICIE)}>
        <ComposedChart data={dados} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={w.titulo} desc={desc}>
          <defs>
            <Degrade id={`${id}-acumulado`} cor="var(--chart-5)" />
          </defs>
          {GRADE}
          <XAxis dataKey="categoria" tickLine={false} axisLine={false} tickMargin={8} minTickGap={12} />
          <YAxis tickLine={false} axisLine={false} width={44} tickCount={4} domain={[0, "auto"]} tickFormatter={(v: number) => formatarEixo(w.unidade, v)} />
          <ChartTooltip
            cursor={CURSOR_DE_LINHA}
            content={
              <Dica
                linhas={[
                  { chave: "acumulado", rotulo: "Acumulado", unidade: w.unidade },
                  { chave: "projecao", rotulo: "Projeção", unidade: w.unidade, tracejada: true },
                  { chave: "ideal", rotulo: "Ritmo da meta", unidade: w.unidade, tracejada: true },
                ]}
                cx={cx}
                titulo={(p) => `Dia ${p.categoria}`}
              />
            }
          />
          <Line type="linear" dataKey="ideal" stroke="var(--color-ideal)" strokeWidth={1} strokeDasharray="2 4" dot={false} activeDot={false} isAnimationActive={false} />
          <Area type="monotone" dataKey="acumulado" stroke="var(--color-acumulado)" strokeWidth={2} fill={`url(#${id}-acumulado)`} dot={false} activeDot={pontoAtivo("var(--chart-5)")} connectNulls={false} {...desenho(0)} />
          <Line type="linear" dataKey="projecao" stroke="var(--color-projecao)" strokeWidth={1.5} strokeDasharray="4 3" dot={false} activeDot={false} connectNulls={false} {...desenho(1)} />
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

type PontoDaDispersao = WidgetDo<"dispersao">["dados"]["pontos"][number]
const ICONE_DO_FORMATO = { imagem: ImageIcon, video: Play, carrossel: Layers } as const

/**
 * O ponto de um criativo na dispersão (PD-160): a miniatura num círculo, com o anel na cor da avaliação; sem a
 * miniatura, o círculo neutro com o ícone do formato.
 */
function PontoComMiniatura({ cx = 0, cy = 0, payload, cor }: { cx?: number; cy?: number; payload?: PontoDaDispersao; cor: string }) {
  const id = useId().replace(/:/g, "")
  const r = 13
  const Icone = ICONE_DO_FORMATO[payload?.formato ?? "imagem"]
  return (
    <g data-slot="ponto-com-miniatura">
      <circle cx={cx} cy={cy} r={r + 2.5} fill={cor} />
      {payload?.miniatura ? (
        <>
          <clipPath id={`m${id}`}>
            <circle cx={cx} cy={cy} r={r} />
          </clipPath>
          <image href={payload.miniatura} x={cx - r} y={cy - r} width={r * 2} height={r * 2} clipPath={`url(#m${id})`} preserveAspectRatio="xMidYMid slice" />
        </>
      ) : (
        <>
          <circle cx={cx} cy={cy} r={r} fill="var(--muted)" />
          <Icone x={cx - 6} y={cy - 6} width={12} height={12} className="text-muted-foreground" strokeWidth={1.75} />
        </>
      )}
    </g>
  )
}

/** Dispersão: cada ponto uma entidade; o tamanho, quando há, é a terceira medida. Ponto de criativo leva a miniatura. */
export function Dispersao({ w, cx }: Props<"dispersao">) {
  const desenho = useDesenhoDoGrafico(useAssinatura(w.dados))
  const { eixoX, eixoY, pontos } = w.dados
  const config: ChartConfig = { pontos: { label: w.titulo, color: "var(--chart-5)" } }
  const desc = resumoDoWidget(w)
  const comTamanho = pontos.some((p) => p.tamanho !== undefined)
  const comTom = pontos.some((p) => p.tom)
  const comMiniatura = pontos.some((p) => p.miniatura !== undefined)
  const comRotulo = !cx.compacto && pontos.length <= 8 && pontos.every((p) => !!p.rotulo)
  return (
    <div className="flex flex-col gap-2">
      <p className="sr-only">{desc}</p>
      <ChartContainer data-desenhando={desenho.desenhando || undefined} config={config} className={cn("aspect-auto w-full", altura(cx), SUPERFICIE)}>
        <ScatterChart margin={{ top: 8, right: comRotulo ? 64 : 12, left: 0, bottom: 16 }} title={w.titulo} desc={desc}>
          {GRADE}
          <XAxis type="number" dataKey="x" name={eixoX.rotulo} tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v: number) => formatarEixo(eixoX.unidade, v)} label={{ value: eixoX.rotulo, position: "insideBottom", offset: -12, fontSize: 11, fill: "var(--muted-foreground)" }} />
          <YAxis type="number" dataKey="y" name={eixoY.rotulo} tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => formatarEixo(eixoY.unidade, v)} />
          {comTamanho && <ZAxis type="number" dataKey="tamanho" range={[40, 400]} />}
          <ChartTooltip
            cursor={CURSOR_DE_LINHA}
            content={
              <Dica
                linhas={[
                  { chave: "x", rotulo: eixoX.rotulo, unidade: eixoX.unidade },
                  { chave: "y", rotulo: eixoY.rotulo, unidade: eixoY.unidade },
                ]}
                cx={cx}
                titulo={(p) => String(p.rotulo)}
                imagem={comMiniatura ? (p) => (p as unknown as PontoDaDispersao).miniatura : undefined}
              />
            }
          />
          {comMiniatura ? (
            <Scatter
              data={pontos}
              {...desenho(0)}
              shape={(props: { cx?: number; cy?: number; payload?: PontoDaDispersao }) => <PontoComMiniatura {...props} cor={props.payload?.tom ? COR_DO_TOM[props.payload.tom] : "var(--color-pontos)"} />}
            />
          ) : (
            <Scatter data={pontos} fill="var(--color-pontos)" fillOpacity={0.75} {...desenho(0)}>
              {comTom && pontos.map((p, i) => <Cell key={i} fill={p.tom ? COR_DO_TOM[p.tom] : "var(--color-pontos)"} />)}
              {/* Poucos pontos: o nome ao lado de cada um (Linear Insights), sem precisar passar o mouse para saber quem é quem. */}
              {comRotulo && <LabelList dataKey="rotulo" position="right" offset={8} fontSize={11} fill="var(--ink-2)" />}
            </Scatter>
          )}
        </ScatterChart>
      </ChartContainer>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        {comTom && w.dados.legenda ? (
          <ul className="flex flex-wrap gap-x-3 gap-y-1" aria-label="Cores">
            {(["bom", "atencao", "ruim", "neutro"] as const)
              .filter((t) => w.dados.legenda?.[t] && pontos.some((p) => p.tom === t))
              .map((t) => (
                <li key={t} className="flex items-center gap-1">
                  <span aria-hidden className="size-2 rounded-full" style={{ background: COR_DO_TOM[t] }} />
                  {w.dados.legenda?.[t]}
                </li>
              ))}
          </ul>
        ) : (
          <span />
        )}
        <span>Vertical: {eixoY.rotulo}</span>
      </div>
    </div>
  )
}
