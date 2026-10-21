import { ArrowDown, ArrowUp } from "lucide-react"
import { useMemo } from "react"
import { Area, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts"
import { Link } from "react-router"

import { formatar, variacao } from "@shared/widgets/calculos"
import { resumoDoWidget } from "@shared/widgets/resumo"
import type { WidgetDo } from "@shared/widgets/esquema"
import { useDesenhoDoGrafico } from "@/components/movimento/desenho-do-grafico"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { TIPO } from "@/styles/tipo"
import { cn } from "@/lib/utils"

// O destaque do resultado no oceano (PD-164 · direção visual de 20/10 › 5 Início › 2): o número em Poppins 40 que rola
// enquanto a área ciano do acumulado desenha da esquerda, a variação contra a comparação do topo, a meta do mês com o
// dia e a projeção tracejada até o fim do mês. É o momento autoral do Início. O cartão inteiro leva ao Desempenho na
// métrica; sem meta, "Definir meta" fica por cima do link. No oceano o sinal é o ciano (DESIGN.md › Hero Card).

const grafico = { real: { label: "Acumulado", color: "var(--brand-aqua)" }, proj: { label: "No ritmo atual", color: "var(--brand-aqua)" } } satisfies ChartConfig

/** O tom da variação sobre o oceano: as versões claras do bom e do ruim (o texto do papel some no escuro). */
const TOM_NO_OCEANO = { bom: "text-emerald-300", ruim: "text-red-300", atencao: "text-amber-300", neutro: "text-white/80" } as const

export type MesDoDestaque = { dia: number; diasNoMes: number; alvo?: number; projecao: number | null; metasLidas: boolean }

export function Destaque({
  w,
  dias,
  mes,
  para,
  definirMeta,
  faixaDoPeriodo,
  className,
}: {
  /** O número no formato da biblioteca (PD-104): valor, anterior, meta e o sentido do "melhor". */
  w: WidgetDo<"numero">
  /** O resultado de cada dia do período, na ordem. */
  dias: number[]
  /** No mês corrente: o dia, a meta e a projeção. Fora dele, `null` (sem meta nem projeção). */
  mes: MesDoDestaque | null
  para: string
  definirMeta: string
  /** Fora do mês corrente, que dias o número cobre ("1–20 out"). */
  faixaDoPeriodo: string
  className?: string
}) {
  const desenho = useDesenhoDoGrafico(useMemo(() => JSON.stringify([dias, mes?.projecao ?? null, mes?.alvo ?? null]), [dias, mes?.projecao, mes?.alvo]))
  const moeda = w.moeda ?? "BRL"
  const valor = w.dados.valor
  const v = w.comparacao ? variacao(valor, w.dados.anterior, w.dados.melhor) : null
  let soma = 0
  const acumulado = dias.map((d) => (soma += d))
  const total = soma
  const fim = mes?.projecao ?? null
  const pontos = mes
    ? Array.from({ length: mes.diasNoMes }, (_, i) => ({
        dia: i + 1,
        real: i < acumulado.length ? acumulado[i] : undefined,
        proj: fim !== null && i >= acumulado.length - 1 && acumulado.length > 0 ? total + ((fim - total) * (i - (acumulado.length - 1))) / Math.max(1, mes.diasNoMes - acumulado.length) : undefined,
      }))
    : acumulado.map((real, i) => ({ dia: i + 1, real, proj: undefined }))
  const teto = Math.max(mes?.alvo ?? 0, fim ?? 0, total) * 1.08 || 1
  const pct = mes?.alvo && valor !== null ? Math.round((100 * valor) / mes.alvo) : null
  const descricao = `${w.titulo}: ${formatar(w.unidade, valor, moeda)} no acumulado${pct !== null && mes?.alvo ? `, ${pct}% da meta de ${formatar(w.unidade, mes.alvo, moeda)}` : ""}${fim !== null ? `; no ritmo atual, ${formatar(w.unidade, fim, moeda)} no fim do mês` : ""}.`

  return (
    <Card
      className={cn(
        "relative gap-0 bg-brand-ocean text-white shadow-e1 ring-0 [--card-spacing:--spacing(6)]",
        "transition-[translate,box-shadow] duration-150 ease-out has-[a[data-cartao]:hover]:-translate-y-0.5 has-[a[data-cartao]:hover]:shadow-e2 motion-reduce:has-[a[data-cartao]:hover]:translate-y-0",
        className,
      )}
      data-slot="numero-grande"
      data-destaque
    >
      <CardContent className="flex h-full flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <Link
            to={para}
            data-cartao
            aria-label={`${resumoDoWidget(w)} Abrir no Desempenho`}
            className="w-fit text-[13px]/[18px] font-medium text-white/70 outline-none after:absolute after:inset-0 after:rounded-[inherit] hover:text-white focus-visible:after:ring-2 focus-visible:after:ring-brand-aqua focus-visible:after:ring-inset"
          >
            {w.titulo}
          </Link>
          {v && (
            <span className="flex shrink-0 items-baseline gap-1.5 text-xs/4">
              <span className={cn("inline-flex items-center gap-0.5 font-medium tabular-nums", TOM_NO_OCEANO[v.tom])}>
                {v.pct > 0 ? <ArrowUp aria-hidden className="size-3 self-center" /> : v.pct < 0 ? <ArrowDown aria-hidden className="size-3 self-center" /> : null}
                {v.texto.replace(/^[+−]/, "")}
              </span>
              <span className="text-white/60">{w.comparacao?.rotulo}</span>
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <NumeroQueRola valor={formatar(w.unidade, valor, moeda)} className={cn(TIPO.numeroDestaque, "text-white")} decimaisMenores={w.unidade === "brl"} classeDosDecimais="text-white/60" />
          <p className="text-[13px]/[18px] text-white/70">
            {mes ? (
              mes.alvo ? (
                <>
                  <span className="font-medium text-white tabular-nums">{pct}%</span> da meta de <span className="tabular-nums">{formatar(w.unidade, mes.alvo, moeda)}</span>, <span className="whitespace-nowrap">dia {mes.dia} de {mes.diasNoMes}</span>
                </>
              ) : (
                <>
                  Dia {mes.dia} de {mes.diasNoMes}
                  {mes.metasLidas && (
                    <>
                      {". "}
                      <Link to={definirMeta} className="relative z-10 rounded-sm font-medium text-white underline underline-offset-4 outline-none hover:text-white/80 focus-visible:ring-2 focus-visible:ring-brand-aqua">
                        Definir meta
                      </Link>
                    </>
                  )}
                </>
              )
            ) : (
              faixaDoPeriodo
            )}
          </p>
        </div>

        {/* A área ocupa o que sobra da altura do cartão (a mesma dos quatro números ao lado): o acumulado é o desenho. */}
        <div className="flex min-h-0 flex-1 flex-col justify-end gap-2">
          <p className="sr-only">{descricao}</p>
          <ChartContainer data-desenhando={desenho.desenhando || undefined} config={grafico} className="aspect-auto min-h-28 w-full flex-1 [&_.recharts-surface]:overflow-visible">
            <ComposedChart data={pontos} margin={{ top: 6, right: 2, left: 2, bottom: 2 }} accessibilityLayer={false}>
              <defs>
                <linearGradient id="destaque-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--brand-aqua)" stopOpacity={0.42} />
                  <stop offset="100%" stopColor="var(--brand-aqua)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="dia" hide />
              <YAxis hide domain={[0, teto]} />
              {mes?.alvo && <ReferenceLine y={mes.alvo} stroke="rgb(255 255 255 / 0.4)" strokeDasharray="2 4" ifOverflow="extendDomain" />}
              <Area type="monotone" dataKey="real" stroke="var(--brand-aqua)" strokeWidth={2} fill="url(#destaque-area)" dot={false} activeDot={false} connectNulls={false} {...desenho(0)} />
              <Line type="linear" dataKey="proj" stroke="var(--brand-aqua)" strokeOpacity={0.75} strokeWidth={2} strokeDasharray="3 4" dot={false} activeDot={false} connectNulls={false} {...desenho(1)} />
            </ComposedChart>
          </ChartContainer>
          {fim !== null && (
            <p className="text-xs/4 text-white/70">
              No ritmo atual, <span className="font-medium text-white tabular-nums">{formatar(w.unidade, fim, moeda)}</span> no fim do mês
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
