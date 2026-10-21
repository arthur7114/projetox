import { ImageIcon, Layers, Play } from "lucide-react"
import { useId } from "react"
import { Area, Bar, CartesianGrid, Cell, ComposedChart, LabelList, Line, Pie, PieChart, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts"

import { cascataDaMeta, formatar, formatarEixo, passosDaCascata, ritmoDaMeta, rotuloDaCategoria, type PassoDaCascata } from "@shared/widgets/calculos"
import type { Serie, TipoDeWidget, Unidade, WidgetDo } from "@shared/widgets/esquema"
import { resumoDoWidget } from "@shared/widgets/resumo"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { COR_DA_META, COR_DESCE, COR_DO_ANTERIOR, COR_DO_TOM, COR_SOBE, CORES_DAS_FATIAS, CORES_DAS_SERIES, FOCO_DO_GRAFICO, TOM_TEXTO, type ContextoDoWidget } from "@/components/widgets/estilo"
import { cn } from "@/lib/utils"

// Os widgets que são gráfico (PD-104), todos sobre o chart do shadcn (Recharts), na gramática das telas: atual sólida
// em azul, período anterior tracejado em cinza, meta pontilhada no oceano; razões (CTR, ROAS, custo) não partem do zero.
// Cada gráfico leva a descrição em texto (`resumoDoWidget`) para o leitor de tela.

type Props<T extends TipoDeWidget> = { w: WidgetDo<T>; cx: ContextoDoWidget }

const razao = (u: Unidade | undefined) => u === "x" || u === "pct"
const dominio = (u: Unidade | undefined): [number | ((n: number) => number), number | ((n: number) => number)] => (razao(u) ? [(min) => Math.max(0, min * 0.9), (max) => max * 1.08] : [0, "auto" as unknown as number])

type Ponto = Record<string, number | string | null>

function Dica({ active, payload, linhas, cx, titulo, imagem }: { active?: boolean; payload?: { payload: Ponto }[]; linhas: { chave: string; rotulo: string; unidade?: Unidade; tracejada?: boolean }[]; cx: ContextoDoWidget; titulo?: (p: Ponto) => string; imagem?: (p: Ponto) => string | null | undefined }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  const src = imagem?.(p)
  return (
    <div className="grid min-w-44 gap-1 rounded-lg border bg-popover px-3 py-2 text-xs shadow-sm">
      {src && <img src={src} alt="" className="mb-1 aspect-square w-24 rounded-md border object-cover" />}
      <span className="text-muted-foreground">{titulo ? titulo(p) : rotuloDaCategoria(String(p.categoria ?? ""))}</span>
      {linhas.map((l) => (
        <span key={l.chave} className={cn("flex justify-between gap-4", l.tracejada && "text-muted-foreground")}>
          <span>{l.rotulo}</span>
          <span className={cn("tabular-nums", !l.tracejada && "font-medium")}>{formatar(l.unidade, (p[l.chave] as number | null) ?? null, cx.moeda)}</span>
        </span>
      ))}
    </div>
  )
}

function Legenda({ itens }: { itens: { rotulo: string; cor: string; estilo?: "linha" | "tracejada" | "pontilhada" | "bloco" }[] }) {
  if (itens.length < 2) return null
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {itens.map((i) => (
        <span key={i.rotulo} className="flex items-center gap-1.5">
          {i.estilo === "bloco" ? (
            <span aria-hidden className="size-2.5 rounded-[2px]" style={{ background: i.cor }} />
          ) : i.estilo === "tracejada" || i.estilo === "pontilhada" ? (
            <span aria-hidden className={cn("w-4 border-t", i.estilo === "tracejada" ? "border-dashed" : "border-dotted")} style={{ borderColor: i.cor }} />
          ) : (
            <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: i.cor }} />
          )}
          {i.rotulo}
        </span>
      ))}
    </div>
  )
}

const altura = (cx: ContextoDoWidget) => (cx.compacto ? "h-40" : "h-56")

/** Linha, área e barras por categoria (dia, campanha): uma a quatro séries, com o anterior e a meta quando há. */
export function GraficoCategorico({ w, cx }: Props<"linha" | "area" | "area_empilhada" | "barras" | "barras_agrupadas" | "barras_empilhadas">) {
  const { categorias, series, anterior, meta } = w.dados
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
  const desc = resumoDoWidget(w)
  return (
    <div className="flex flex-col gap-2">
      <Legenda
        itens={[
          ...series.map((s, j) => ({ rotulo: s.rotulo, cor: CORES_DAS_SERIES[j], estilo: barras || empilhado ? ("bloco" as const) : ("linha" as const) })),
          ...(comAnterior ? [{ rotulo: w.comparacao?.rotulo.replace(/^vs /, "") ?? "período anterior", cor: COR_DO_ANTERIOR, estilo: "tracejada" as const }] : []),
          ...(meta !== undefined && meta !== null ? [{ rotulo: `meta ${formatar(unidades[0], meta, cx.moeda)}`, cor: COR_DA_META, estilo: "pontilhada" as const }] : []),
        ]}
      />
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("aspect-auto w-full", altura(cx), FOCO_DO_GRAFICO)}>
        <ComposedChart data={dados} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={w.titulo} desc={desc} barGap={2}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="categoria" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v: string) => (datas ? rotuloDaCategoria(v) : v.length > 14 ? `${v.slice(0, 13)}…` : v)} />
          <YAxis yAxisId={0} tickLine={false} axisLine={false} width={44} tickCount={4} allowDecimals={unidades[0] !== "int"} domain={barras || empilhado ? [0, "auto"] : dominio(unidades[0])} tickFormatter={(v: number) => formatarEixo(unidades[0], v)} />
          {doisEixos && <YAxis yAxisId={1} orientation="right" hide domain={barras ? [0, "auto"] : dominio(unidades[1])} />}
          <ChartTooltip cursor={barras ? { fill: "var(--muted)" } : { strokeDasharray: "3 3" }} content={<Dica linhas={linhas} cx={cx} />} />
          {meta !== undefined && meta !== null && <ReferenceLine yAxisId={0} y={meta} stroke={COR_DA_META} strokeDasharray="2 4" />}
          {series.map((s, j) => {
            const eixo = doisEixos ? j : 0
            if (barras)
              return <Bar key={s.rotulo} yAxisId={eixo} dataKey={`s${j}`} stackId={empilhado ? "a" : undefined} fill={`var(--color-s${j})`} radius={empilhado ? 0 : [3, 3, 0, 0]} maxBarSize={36} isAnimationActive={false} />
            if (w.tipo === "linha")
              return <Line key={s.rotulo} yAxisId={eixo} type="monotone" dataKey={`s${j}`} stroke={`var(--color-s${j})`} strokeWidth={2} dot={false} activeDot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />
            return (
              <Area
                key={s.rotulo}
                yAxisId={eixo}
                type="monotone"
                dataKey={`s${j}`}
                stackId={empilhado ? "a" : undefined}
                stroke={`var(--color-s${j})`}
                strokeWidth={2}
                fill={`var(--color-s${j})`}
                fillOpacity={empilhado ? 0.35 : 0.12}
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            )
          })}
          {comAnterior &&
            (barras ? (
              <Bar yAxisId={0} dataKey="anterior" fill="var(--color-anterior)" fillOpacity={0.45} radius={[3, 3, 0, 0]} maxBarSize={36} isAnimationActive={false} />
            ) : (
              <Line yAxisId={0} type="monotone" dataKey="anterior" stroke="var(--color-anterior)" strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={{ r: 3 }} connectNulls={false} isAnimationActive={false} />
            ))}
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

/** Barras numa escala e linha na outra (investimento por dia em barras, resultado em linha). */
export function Combinado({ w, cx }: Props<"combinado">) {
  const { categorias, barras, linhas } = w.dados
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
  return (
    <div className="flex flex-col gap-2">
      <Legenda itens={todas.map((s) => ({ rotulo: s.rotulo, cor: s.cor, estilo: s.tipo === "barra" ? "bloco" : "linha" }))} />
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("aspect-auto w-full", altura(cx), FOCO_DO_GRAFICO)}>
        <ComposedChart data={dados} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={w.titulo} desc={desc}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="categoria" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v: string) => (datas ? rotuloDaCategoria(v) : v)} />
          <YAxis yAxisId="b" tickLine={false} axisLine={false} width={44} tickCount={4} domain={[0, "auto"]} tickFormatter={(v: number) => formatarEixo(uBarra, v)} />
          <YAxis yAxisId="l" orientation="right" tickLine={false} axisLine={false} width={44} tickCount={4} domain={dominio(uLinha)} tickFormatter={(v: number) => formatarEixo(uLinha, v)} />
          <ChartTooltip cursor={{ fill: "var(--muted)" }} content={<Dica linhas={todas.map((s) => ({ chave: s.chave, rotulo: s.rotulo, unidade: s.unidade ?? w.unidade }))} cx={cx} />} />
          {todas.map((s) =>
            s.tipo === "barra" ? (
              <Bar key={s.chave} yAxisId="b" dataKey={s.chave} fill={`var(--color-${s.chave})`} radius={[3, 3, 0, 0]} maxBarSize={32} isAnimationActive={false} />
            ) : (
              <Line key={s.chave} yAxisId="l" type="monotone" dataKey={s.chave} stroke={`var(--color-${s.chave})`} strokeWidth={2} dot={false} activeDot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />
            ),
          )}
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

/** Rosca e pizza: até seis fatias com cor; o resto vira "Outros". A legenda traz a porcentagem e o valor. */
export function Fatias({ w, cx }: Props<"rosca" | "pizza">) {
  const ordenadas = [...w.dados.fatias].sort((a, b) => b.valor - a.valor)
  const fatias = ordenadas.length > 6 ? [...ordenadas.slice(0, 5), { rotulo: "Outros", valor: ordenadas.slice(5).reduce((a, f) => a + f.valor, 0) }] : ordenadas
  const total = fatias.reduce((a, f) => a + f.valor, 0)
  const config: ChartConfig = Object.fromEntries(fatias.map((f, i) => [`f${i}`, { label: f.rotulo, color: CORES_DAS_FATIAS[i] }]))
  const dados = fatias.map((f, i) => ({ ...f, chave: `f${i}`, fill: CORES_DAS_FATIAS[i] }))
  const desc = resumoDoWidget(w)
  const rosca = w.tipo === "rosca"
  return (
    <div className="flex flex-col items-center gap-4 @md:flex-row @md:items-center">
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("relative aspect-square w-40 shrink-0", FOCO_DO_GRAFICO)}>
        <PieChart title={w.titulo} desc={desc}>
          <ChartTooltip content={<Dica linhas={[{ chave: "valor", rotulo: "Valor", unidade: w.unidade }]} cx={cx} titulo={(p) => String(p.rotulo)} />} />
          <Pie data={dados} dataKey="valor" nameKey="rotulo" innerRadius={rosca ? "62%" : 0} outerRadius="100%" strokeWidth={2} stroke="var(--card)" isAnimationActive={false}>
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
            <span className="font-display text-lg font-semibold tabular-nums">{formatar(w.unidade, total, cx.moeda)}</span>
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

/** As barras de uma cascata: a base invisível e o degrau colorido (total em azul, sobe em verde, desce em vermelho). */
function Cascata({ titulo, passos, unidade, cx, desc, corDoTotal }: { titulo: string; passos: PassoDaCascata[]; unidade?: Unidade; cx: ContextoDoWidget; desc: string; corDoTotal?: (p: PassoDaCascata, i: number) => string }) {
  const dados = passos.map((p, i) => ({
    categoria: p.rotulo,
    base: Math.min(p.inicio, p.fim),
    degrau: Math.abs(p.fim - p.inicio),
    valor: p.valor,
    cor: p.tipo === "total" ? (corDoTotal?.(p, i) ?? "var(--chart-5)") : p.tipo === "sobe" ? COR_SOBE : COR_DESCE,
  }))
  const config: ChartConfig = { degrau: { label: titulo, color: "var(--chart-5)" } }
  return (
    <>
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("aspect-auto w-full", altura(cx), FOCO_DO_GRAFICO)}>
        <ComposedChart data={dados} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} title={titulo} desc={desc}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="categoria" tickLine={false} axisLine={false} tickMargin={8} interval={0} />
          <YAxis tickLine={false} axisLine={false} width={44} tickCount={4} domain={[0, "auto"]} tickFormatter={(v: number) => formatarEixo(unidade, v)} />
          <ChartTooltip cursor={{ fill: "var(--muted)" }} content={<Dica linhas={[{ chave: "valor", rotulo: "Valor", unidade }]} cx={cx} titulo={(p) => String(p.categoria)} />} />
          <Bar dataKey="base" stackId="c" fill="transparent" isAnimationActive={false} />
          <Bar
            dataKey="degrau"
            stackId="c"
            radius={[3, 3, 3, 3]}
            maxBarSize={56}
            isAnimationActive={false}
          >
            {dados.map((d) => (
              <Cell key={d.categoria} fill={d.cor} />
            ))}
            <LabelList dataKey="valor" position="top" fontSize={11} fill="var(--foreground)" formatter={(v: unknown) => formatar(unidade, typeof v === "number" ? v : null, cx.moeda)} />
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
      <Cascata titulo={w.titulo} passos={c.passos} unidade={u} cx={cx} desc={resumoDoWidget(w)} corDoTotal={(p) => (p.rotulo === "Meta" ? COR_DA_META : p.rotulo === "Tendência" ? "var(--chart-3)" : "var(--chart-5)")} />
      <p className="text-xs text-muted-foreground">
        {c.mtd >= 0 ? `À frente do ritmo da meta em ${formatar(u, c.mtd, cx.moeda)}. ` : `Faltam ${formatar(u, Math.abs(c.mtd), cx.moeda)} hoje para estar no ritmo. `}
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
  const min = w.dados.minimo ?? 0
  const max = w.dados.maximo
  const v = Math.max(min, Math.min(max, w.dados.valor ?? min))
  const pct = max > min ? (v - min) / (max - min) : 0
  const config: ChartConfig = { valor: { label: w.titulo, color: "var(--chart-5)" } }
  const desc = resumoDoWidget(w)
  return (
    <div className="flex flex-col items-center gap-1">
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className="relative aspect-[2/1] w-full max-w-64">
        <PieChart title={w.titulo} desc={desc}>
          <Pie data={[{ v: pct }, { v: 1 - pct }]} dataKey="v" startAngle={180} endAngle={0} cy="100%" innerRadius="140%" outerRadius="195%" stroke="none" isAnimationActive={false}>
            <Cell fill="var(--chart-5)" />
            <Cell fill="var(--muted)" />
          </Pie>
        </PieChart>
      </ChartContainer>
      <span className="-mt-8 font-display text-2xl font-semibold tabular-nums">{formatar(w.unidade, w.dados.valor, cx.moeda)}</span>
      <span className="text-xs text-muted-foreground tabular-nums">
        de {formatar(w.unidade, max, cx.moeda)}
        {w.dados.meta !== undefined && w.dados.meta !== null && ` · meta ${formatar(w.unidade, w.dados.meta, cx.moeda)}`}
      </span>
    </div>
  )
}

/** O acumulado do mês contra a linha reta até a meta, com a projeção tracejada até o fim do mês. */
export function RitmoMeta({ w, cx }: Props<"ritmo_meta">) {
  const dados = ritmoDaMeta(w.dados).map((p) => ({ ...p, categoria: String(p.dia) }))
  const config: ChartConfig = { acumulado: { label: "Acumulado", color: "var(--chart-5)" }, ideal: { label: "Ritmo da meta", color: COR_DA_META }, projecao: { label: "Projeção", color: "var(--chart-5)" } }
  const desc = resumoDoWidget(w)
  return (
    <div className="flex flex-col gap-2">
      <Legenda
        itens={[
          { rotulo: "acumulado", cor: "var(--chart-5)" },
          { rotulo: "projeção", cor: "var(--chart-5)", estilo: "tracejada" },
          { rotulo: `ritmo da meta (${formatar(w.unidade, w.dados.meta, cx.moeda)})`, cor: COR_DA_META, estilo: "pontilhada" },
        ]}
      />
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("aspect-auto w-full", altura(cx), FOCO_DO_GRAFICO)}>
        <ComposedChart data={dados} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} title={w.titulo} desc={desc}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="categoria" tickLine={false} axisLine={false} tickMargin={8} minTickGap={12} />
          <YAxis tickLine={false} axisLine={false} width={44} tickCount={4} domain={[0, "auto"]} tickFormatter={(v: number) => formatarEixo(w.unidade, v)} />
          <ChartTooltip
            cursor={{ strokeDasharray: "3 3" }}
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
          <Line type="linear" dataKey="ideal" stroke="var(--color-ideal)" strokeWidth={1.5} strokeDasharray="2 4" dot={false} activeDot={false} isAnimationActive={false} />
          <Area type="monotone" dataKey="acumulado" stroke="var(--color-acumulado)" strokeWidth={2} fill="var(--color-acumulado)" fillOpacity={0.12} dot={false} connectNulls={false} isAnimationActive={false} />
          <Line type="linear" dataKey="projecao" stroke="var(--color-projecao)" strokeWidth={2} strokeDasharray="4 3" dot={false} activeDot={false} connectNulls={false} isAnimationActive={false} />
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
  const { eixoX, eixoY, pontos } = w.dados
  const config: ChartConfig = { pontos: { label: w.titulo, color: "var(--chart-5)" } }
  const desc = resumoDoWidget(w)
  const comTamanho = pontos.some((p) => p.tamanho !== undefined)
  const comTom = pontos.some((p) => p.tom)
  const comMiniatura = pontos.some((p) => p.miniatura !== undefined)
  return (
    <div className="flex flex-col gap-2">
      <p className="sr-only">{desc}</p>
      <ChartContainer config={config} className={cn("aspect-auto w-full", altura(cx), FOCO_DO_GRAFICO)}>
        <ScatterChart margin={{ top: 8, right: 12, left: 0, bottom: 16 }} title={w.titulo} desc={desc}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="x" name={eixoX.rotulo} tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v: number) => formatarEixo(eixoX.unidade, v)} label={{ value: eixoX.rotulo, position: "insideBottom", offset: -12, fontSize: 11, fill: "var(--muted-foreground)" }} />
          <YAxis type="number" dataKey="y" name={eixoY.rotulo} tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => formatarEixo(eixoY.unidade, v)} />
          {comTamanho && <ZAxis type="number" dataKey="tamanho" range={[40, 400]} />}
          <ChartTooltip
            cursor={{ strokeDasharray: "3 3" }}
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
              isAnimationActive={false}
              shape={(props: { cx?: number; cy?: number; payload?: PontoDaDispersao }) => <PontoComMiniatura {...props} cor={props.payload?.tom ? COR_DO_TOM[props.payload.tom] : "var(--color-pontos)"} />}
            />
          ) : (
            <Scatter data={pontos} fill="var(--color-pontos)" fillOpacity={0.75} isAnimationActive={false}>
              {comTom && pontos.map((p, i) => <Cell key={i} fill={p.tom ? COR_DO_TOM[p.tom] : "var(--color-pontos)"} />)}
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
