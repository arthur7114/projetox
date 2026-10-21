import type { ReactNode } from "react"

import type { Widget } from "@shared/widgets/esquema"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  AntesDepois,
  BarrasHorizontais,
  Comparacao,
  CriativoUnico,
  Funil,
  GradeCriativos,
  Insights,
  LeituraIa,
  Lista,
  MapaDeCalor,
  Numero,
  Numeros,
  ProgressoMeta,
  Ranking,
  Sparkline,
} from "@/components/widgets/cartoes"
import { CONTEXTO_PADRAO, type ContextoDoWidget } from "@/components/widgets/estilo"
import { CascataGenerica, CascataMeta, Combinado, Dispersao, Fatias, GraficoCategorico, Medidor, RitmoMeta } from "@/components/widgets/graficos"
import { Tabela } from "@/components/widgets/tabela"
import { cn } from "@/lib/utils"

// O renderizador único da biblioteca de widgets (PD-104 · shared/widgets/esquema.ts): o mesmo desenho no chat, nos
// dashboards, nos relatórios e no link público. `Widget` é o cartão inteiro (título, corpo, rodapé); `CorpoDoWidget`,
// só o corpo, para quem já tem a moldura; `GradeDeWidgets`, a grade de 12 colunas com a largura de cada um.

/** Só o corpo do widget, pelo tipo. */
export function CorpoDoWidget({ w, cx = CONTEXTO_PADRAO }: { w: Widget; cx?: ContextoDoWidget }) {
  const c = { ...cx, moeda: w.moeda ?? cx.moeda }
  switch (w.tipo) {
    case "numero":
      return <Numero w={w} cx={c} />
    case "numeros":
      return <Numeros w={w} cx={c} />
    case "linha":
    case "area":
    case "area_empilhada":
    case "barras":
    case "barras_agrupadas":
    case "barras_empilhadas":
      return <GraficoCategorico w={w} cx={c} />
    case "barras_horizontais":
      return <BarrasHorizontais w={w} cx={c} />
    case "combinado":
      return <Combinado w={w} cx={c} />
    case "rosca":
    case "pizza":
      return <Fatias w={w} cx={c} />
    case "funil":
      return <Funil w={w} cx={c} />
    case "cascata_meta":
      return <CascataMeta w={w} cx={c} />
    case "cascata":
      return <CascataGenerica w={w} cx={c} />
    case "progresso_meta":
      return <ProgressoMeta w={w} cx={c} />
    case "medidor":
      return <Medidor w={w} cx={c} />
    case "ritmo_meta":
      return <RitmoMeta w={w} cx={c} />
    case "mapa_de_calor":
      return <MapaDeCalor w={w} cx={c} />
    case "dispersao":
      return <Dispersao w={w} cx={c} />
    case "ranking":
      return <Ranking w={w} cx={c} />
    case "tabela":
      return <Tabela w={w} cx={c} />
    case "grade_criativos":
      return <GradeCriativos w={w} cx={c} />
    case "criativo":
      return <CriativoUnico w={w} cx={c} />
    case "comparacao":
      return <Comparacao w={w} cx={c} />
    case "antes_depois":
      return <AntesDepois w={w} cx={c} />
    case "leitura_ia":
      return <LeituraIa w={w} cx={c} />
    case "insights":
      return <Insights w={w} cx={c} />
    case "lista":
      return <Lista w={w} cx={c} />
    case "sparkline":
      return <Sparkline w={w} cx={c} />
  }
}

const SPAN: Record<NonNullable<Widget["largura"]>, string> = { 3: "lg:col-span-3", 4: "lg:col-span-4", 6: "lg:col-span-6", 8: "lg:col-span-8", 12: "lg:col-span-12" }

/** A atribuição do widget: a fonte e o período ("Meta Ads · 1–19 out"); a leitura da IA leva "leitura da IA" (PD-046). */
function atribuicaoDe(w: Widget): string | null {
  const partes = [w.fonte, w.periodo?.rotulo].filter((p): p is string => !!p)
  if (w.tipo === "leitura_ia" && !partes.some((p) => /IA/.test(p))) partes.unshift("leitura da IA")
  return partes.length ? [...new Set(partes)].join(" · ") : null
}

/**
 * O cabeçalho de todo widget (direção visual › 3.2 e Dashboards 1): o título em 14/600 à esquerda e, à direita, a fonte e
 * o período em meta (a única atribuição do bloco) e as ações. Quebra de linha quando o espaço acaba.
 */
function CabecalhoDoWidget({ titulo, subtitulo, atribuicao, acoes }: { titulo: string; subtitulo?: string; atribuicao?: string | null; acoes?: ReactNode }) {
  return (
    <CardHeader className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
      <div className="flex min-w-0 flex-col gap-0.5">
        <CardTitle className="text-sm/5 font-semibold">{titulo}</CardTitle>
        {subtitulo && <CardDescription className="text-[13px]/[18px]">{subtitulo}</CardDescription>}
      </div>
      {(atribuicao || acoes) && (
        <div className="flex min-w-0 items-center gap-2">
          {atribuicao && <span className="text-xs/5 text-muted-foreground" data-slot="atribuicao-do-widget">{atribuicao}</span>}
          {acoes}
        </div>
      )}
    </CardHeader>
  )
}

/** O cartão do widget: papel, 11,2px, `shadow-xs` com o anel de tinta, 20px de folga (PD-162). */
const CARTAO = "min-w-0 gap-4 [--card-spacing:--spacing(5)]"

/**
 * O widget no cartão: cabeçalho (título, fonte e período, ações), corpo e, quando há, o rodapé `extra` ("8 de 20
 * campanhas"). No chat (`compacto`), o widget novo entra com opacidade e escala de 0,98 em 360 ms (PD-163) e só então o
 * gráfico se desenha; nas grades (dashboard, relatório, link público) quem se move é o dado, não o cartão.
 */
export function WidgetCartao({
  w,
  cx = CONTEXTO_PADRAO,
  className,
  extra,
  acoes,
}: {
  w: Widget
  cx?: ContextoDoWidget
  className?: string
  /** À direita do rodapé. */
  extra?: ReactNode
  /** À direita do título (um menu, um link). */
  acoes?: ReactNode
}) {
  return (
    <Card
      className={cn(CARTAO, cx.compacto && "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-[0.98] motion-safe:duration-360 motion-safe:ease-out", w.largura && SPAN[w.largura], className)}
      data-slot="widget"
      data-tipo={w.tipo}
    >
      <CabecalhoDoWidget titulo={w.titulo} subtitulo={w.subtitulo} atribuicao={atribuicaoDe(w)} acoes={acoes} />
      <CardContent className="@container flex flex-col gap-3">
        <CorpoDoWidget w={w} cx={cx} />
        {extra && <p className="text-right text-xs text-muted-foreground tabular-nums">{extra}</p>}
      </CardContent>
    </Card>
  )
}

/** A forma do esqueleto: a mesma geometria do widget que vai chegar. */
export type FormaDoEsqueleto = "numeros" | "grafico" | "barras" | "tabela" | "texto"

/**
 * O esqueleto com a forma do conteúdo (direção visual › 3.10): números com rótulo, valor e tag; gráfico com o número do
 * topo e a área na altura final; barras que sobem; tabela com cabeçalho e linhas. Um brilho só para a tela inteira e
 * aparece depois de 150ms (globals.css). Decorativo: quem carrega diz "Carregando" ao leitor de tela.
 */
export function EsqueletoDoWidget({ forma = "grafico", altura = "h-60" }: { forma?: FormaDoEsqueleto; altura?: string }) {
  if (forma === "numeros")
    return (
      <div aria-hidden className="grid grid-cols-2 gap-x-4 gap-y-5 @xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    )
  if (forma === "tabela")
    return (
      <div aria-hidden className="flex flex-col">
        <Skeleton className="mb-2 h-8 w-full rounded-md" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex h-9 items-center gap-4 border-b border-border/60 last:border-0">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="ml-auto h-3.5 w-14" />
            <Skeleton className="h-3.5 w-14" />
            <Skeleton className="h-3.5 w-14" />
          </div>
        ))}
      </div>
    )
  if (forma === "texto")
    return (
      <div aria-hidden className="flex flex-col gap-2.5">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-3/4" />
      </div>
    )
  if (forma === "barras")
    return (
      <div aria-hidden className={cn("flex items-end gap-2 border-b border-border/60 pb-px", altura)}>
        {[46, 70, 58, 88, 64, 76, 52, 94, 68, 80].map((h, i) => (
          <Skeleton key={i} className="w-full rounded-b-none" style={{ height: `${h}%` }} />
        ))}
      </div>
    )
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <Skeleton className="h-7 w-32" />
      <Skeleton className={cn("w-full rounded-lg", altura)} />
    </div>
  )
}

/** A altura do esqueleto, das telas que passam a do widget, vira a forma: a faixa baixa é de números. */
const formaPelaAltura = (altura?: string): FormaDoEsqueleto => (altura === "h-16" ? "numeros" : "grafico")

/** O cartão de um widget que ainda carrega ou que não leu: o título e o esqueleto, ou o texto da falha. */
export function WidgetPendente({
  titulo,
  largura,
  estado,
  rodape,
  altura,
  forma,
  vazio = "Nenhum dado no período.",
}: {
  titulo: string
  largura?: Widget["largura"]
  estado: "carregando" | "erro" | "vazio"
  rodape?: string
  altura?: string
  /** A forma do esqueleto; sem ela, vem da altura. */
  forma?: FormaDoEsqueleto
  vazio?: string
}) {
  return (
    <Card className={cn(CARTAO, largura && SPAN[largura])} data-slot="widget" aria-busy={estado === "carregando" || undefined}>
      <CabecalhoDoWidget titulo={titulo} atribuicao={rodape} />
      <CardContent className="@container flex flex-col gap-3">
        {estado === "carregando" ? (
          <>
            <span className="sr-only">Carregando {titulo}.</span>
            <EsqueletoDoWidget forma={forma ?? formaPelaAltura(altura)} altura={altura && altura !== "h-16" ? altura : undefined} />
          </>
        ) : (
          <p className={cn("py-6 text-center text-sm", estado === "erro" ? "text-ink-2" : "text-muted-foreground")}>{estado === "erro" ? "Não foi possível ler esta peça agora." : vazio}</p>
        )}
      </CardContent>
    </Card>
  )
}

/** A grade de 12 colunas com os widgets, na ordem (no celular, um por linha). */
export function GradeDeWidgets({ widgets, cx, className }: { widgets: Widget[]; cx?: ContextoDoWidget; className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 lg:grid-cols-12", className)}>
      {widgets.map((w, i) => (
        <WidgetCartao key={w.id ?? `${w.tipo}-${i}`} w={{ ...w, largura: w.largura ?? 12 }} cx={cx} />
      ))}
    </div>
  )
}
