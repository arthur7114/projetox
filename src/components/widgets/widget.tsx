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

/** O rodapé: a fonte e o período ("Meta Ads · 1–19 out"); a leitura da IA leva a atribuição (PD-046). */
function rodapeDe(w: Widget): string | null {
  const partes = [w.fonte, w.periodo?.rotulo].filter((p): p is string => !!p)
  if (w.tipo === "leitura_ia" && !partes.some((p) => /IA/.test(p))) partes.unshift("leitura da IA")
  return partes.length ? [...new Set(partes)].join(" · ") : null
}

/**
 * O widget no cartão: título, subtítulo, o corpo e o rodapé (com `extra` à direita, como "8 de 20 campanhas").
 * `carregando` mostra o esqueleto no lugar do corpo; `erro`, o texto de falha (a peça que não leu não derruba as outras).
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
  const rodape = rodapeDe(w)
  return (
    <Card className={cn("min-w-0 gap-4", w.largura && SPAN[w.largura], className)} data-slot="widget" data-tipo={w.tipo}>
      <CardHeader className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle className="font-semibold">{w.titulo}</CardTitle>
          {w.subtitulo && <CardDescription>{w.subtitulo}</CardDescription>}
        </div>
        {acoes}
      </CardHeader>
      <CardContent className="@container flex flex-col gap-3">
        <CorpoDoWidget w={w} cx={cx} />
        {(rodape || extra) && (
          <p className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{rodape}</span>
            {extra && <span className="tabular-nums">{extra}</span>}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

/** O cartão de um widget que ainda carrega ou que não leu: o título e o esqueleto, ou o texto da falha. */
export function WidgetPendente({ titulo, largura, estado, rodape, altura = "h-48", vazio = "Nenhum dado no período." }: { titulo: string; largura?: Widget["largura"]; estado: "carregando" | "erro" | "vazio"; rodape?: string; altura?: string; vazio?: string }) {
  return (
    <Card className={cn("min-w-0 gap-4", largura && SPAN[largura])} data-slot="widget">
      <CardHeader>
        <CardTitle className="font-semibold">{titulo}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {estado === "carregando" ? (
          <Skeleton className={cn("w-full", altura)} />
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">{estado === "erro" ? "Não foi possível ler esta peça agora." : vazio}</p>
        )}
        {rodape && <p className="text-xs text-muted-foreground">{rodape}</p>}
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
