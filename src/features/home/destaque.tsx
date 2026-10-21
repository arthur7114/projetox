import { ArrowDown, ArrowUp } from "lucide-react"
import { m, useReducedMotion } from "motion/react"
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { Area, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts"
import { Link } from "react-router"

import { formatar, variacao } from "@shared/widgets/calculos"
import { resumoDoWidget } from "@shared/widgets/resumo"
import type { WidgetDo } from "@shared/widgets/esquema"
import { useDesenhoDoGrafico } from "@/components/movimento/desenho-do-grafico"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { CURVA, DESENHO, DURACAO } from "@/components/movimento/tokens"
import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { diaCurto } from "@/lib/conta/periodo"
import { TIPO } from "@/styles/tipo"
import { cn } from "@/lib/utils"

// O destaque do resultado no oceano (PD-164 · PD-185 · direção visual de 20/10 › 4, assinatura 3): o número em Poppins
// 40 que rola enquanto a área ciano do acumulado desenha da esquerda, a variação contra a comparação do topo, a meta do
// mês com o dia e a projeção tracejada até o fim do mês, com o número previsto na ponta. O gráfico atualiza o número do
// cabeçalho no lugar do tooltip: passar o mouse (ou arrastar o dedo) sobre a área leva um cursor ao dia e o número rola
// até o acumulado daquele dia, com "até 14 out"; ao sair, volta ao de hoje. Pelo teclado, o gráfico é um controle
// deslizante: as setas andam de dia em dia. O ponto de hoje pulsa uma vez quando o desenho acaba. O título leva ao
// Desempenho na métrica; a área do gráfico fica por cima do link (é dela o mouse). No oceano o sinal é o ciano
// (DESIGN.md › Hero Card).

const grafico = { real: { label: "Acumulado", color: "var(--brand-aqua)" }, proj: { label: "No ritmo atual", color: "var(--brand-aqua)" } } satisfies ChartConfig

/** O tom da variação sobre o oceano: as versões claras do bom e do ruim (o texto do papel some no escuro). */
const TOM_NO_OCEANO = { bom: "text-emerald-300", ruim: "text-red-300", atencao: "text-amber-300", neutro: "text-white/80" } as const

/** As margens da área de desenho (em px): o topo deixa lugar para o número previsto na ponta da projeção. */
const MARGEM = { top: 24, right: 2, left: 2, bottom: 2 } as const

export type MesDoDestaque = { dia: number; diasNoMes: number; alvo?: number; projecao: number | null; metasLidas: boolean; mes: string }

type Serie = { pontos: { dia: number; real?: number; proj?: number }[]; rotulos: string[]; ultimo: number }

/**
 * Os pontos do gráfico. No mês corrente, um por dia do mês, na posição do dia (o dia sem dado repete o acumulado), e a
 * projeção do último dia com dado até o fim do mês; fora dele, um por dia lido.
 */
function serieDo(dias: number[], datas: string[], mes: MesDoDestaque | null): Serie {
  if (!mes) {
    let soma = 0
    return { pontos: dias.map((d, i) => ({ dia: i + 1, real: (soma += d) })), rotulos: datas.map(diaCurto), ultimo: dias.length - 1 }
  }
  const doDia = new Map<number, number>()
  datas.forEach((d, i) => doDia.set(Number(d.slice(8)), (doDia.get(Number(d.slice(8))) ?? 0) + (dias[i] ?? 0)))
  const ultimoDia = Math.max(0, ...doDia.keys())
  const prefixo = mes.mes.slice(0, 8)
  let soma = 0
  const real = Array.from({ length: ultimoDia }, (_, i) => (soma += doDia.get(i + 1) ?? 0))
  const total = soma
  const fim = mes.projecao
  const resto = Math.max(1, mes.diasNoMes - ultimoDia)
  const pontos = Array.from({ length: mes.diasNoMes }, (_, i) => ({
    dia: i + 1,
    real: i < ultimoDia ? real[i] : undefined,
    proj: fim !== null && ultimoDia > 0 && i >= ultimoDia - 1 ? total + ((fim - total) * (i - (ultimoDia - 1))) / resto : undefined,
  }))
  const rotulos = pontos.map((p) => diaCurto(`${prefixo}${String(p.dia).padStart(2, "0")}`))
  return { pontos, rotulos, ultimo: ultimoDia - 1 }
}

export function Destaque({
  w,
  dias,
  datas,
  mes,
  para,
  faixaDoPeriodo,
  className,
}: {
  /** O número no formato da biblioteca (PD-104): valor, anterior, meta e o sentido do "melhor". */
  w: WidgetDo<"numero">
  /** O resultado de cada dia lido, na ordem. */
  dias: number[]
  /** O dia (AAAA-MM-DD) de cada valor de `dias`. */
  datas: string[]
  /** No mês corrente: o dia, a meta e a projeção. Fora dele, `null` (sem meta nem projeção). */
  mes: MesDoDestaque | null
  para: string
  /** Fora do mês corrente, que dias o número cobre ("1–20 out"). */
  faixaDoPeriodo: string
  className?: string
}) {
  const desenho = useDesenhoDoGrafico(useMemo(() => JSON.stringify([dias, mes?.projecao ?? null, mes?.alvo ?? null]), [dias, mes?.projecao, mes?.alvo]))
  const reduzido = useReducedMotion()
  const moeda = w.moeda ?? "BRL"
  const valor = w.dados.valor
  const v = w.comparacao ? variacao(valor, w.dados.anterior, w.dados.melhor) : null
  const { pontos, rotulos, ultimo } = useMemo(() => serieDo(dias, datas, mes), [dias, datas, mes])
  const total = ultimo >= 0 ? (pontos[ultimo]?.real ?? 0) : 0
  const fim = mes?.projecao ?? null
  const teto = Math.max(mes?.alvo ?? 0, fim ?? 0, total) * 1.06 || 1
  const pct = mes?.alvo && valor !== null ? Math.round((100 * valor) / mes.alvo) : null
  const descricao = `${w.titulo}: ${formatar(w.unidade, valor, moeda)} no acumulado${pct !== null && mes?.alvo ? `, ${pct}% da meta de ${formatar(w.unidade, mes.alvo, moeda)}` : ""}${fim !== null ? `; no ritmo atual, ${formatar(w.unidade, fim, moeda)} no fim do mês` : ""}.`

  // O dia sob o cursor (o mouse, o dedo ou as setas); `null` é hoje, o valor do cabeçalho.
  const [cursor, setCursor] = useState<number | null>(null)
  const area = useRef<HTMLDivElement>(null)
  const arrastando = useRef(false)
  const n = pontos.length
  const podeAndar = ultimo > 0
  const noDia = (clientX: number) => {
    const r = area.current?.getBoundingClientRect()
    if (!r || n < 2) return ultimo
    const f = (clientX - r.left - MARGEM.left) / Math.max(1, r.width - MARGEM.left - MARGEM.right)
    return Math.min(ultimo, Math.max(0, Math.round(f * (n - 1))))
  }
  const mover = (e: PointerEvent<HTMLDivElement>) => {
    if (!podeAndar || (e.pointerType !== "mouse" && !arrastando.current)) return
    setCursor(noDia(e.clientX))
  }
  const tocar = (e: PointerEvent<HTMLDivElement>) => {
    if (!podeAndar || e.pointerType === "mouse") return
    arrastando.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    setCursor(noDia(e.clientX))
  }
  const soltar = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") return
    arrastando.current = false
    setCursor(null)
  }
  const tecla = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!podeAndar) return
    const de = cursor ?? ultimo
    const para = e.key === "ArrowLeft" || e.key === "ArrowDown" ? de - 1 : e.key === "ArrowRight" || e.key === "ArrowUp" ? de + 1 : e.key === "Home" ? 0 : e.key === "End" ? ultimo : null
    if (para === null) return
    e.preventDefault()
    const dia = Math.min(ultimo, Math.max(0, para))
    setCursor(dia === ultimo ? null : dia)
  }

  const ativo = cursor ?? ultimo
  const noCursor = cursor !== null ? (pontos[cursor]?.real ?? 0) : null
  const mostrado = noCursor ?? valor
  const textoDoDia = (i: number) => `até ${rotulos[i] ?? ""}: ${formatar(w.unidade, pontos[i]?.real ?? 0, moeda)}`
  /** A posição de um ponto da área de desenho, em CSS (a mesma escala do Recharts: ponto a ponto, de 0 ao teto). */
  const x = (i: number) => `calc(${MARGEM.left}px + (100% - ${MARGEM.left + MARGEM.right}px) * ${n > 1 ? i / (n - 1) : 1})`
  const y = (valorNoPonto: number) => `calc(${MARGEM.top}px + (100% - ${MARGEM.top + MARGEM.bottom}px) * ${1 - Math.min(1, valorNoPonto / teto)})`
  // Os pontos, o anel e o número previsto chegam quando a área termina de desenhar (antes, o ponto aparecia no vazio).
  const [desenhou, setDesenhou] = useState(false)
  const pronto = desenhou || !desenho.desenhando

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
      <CardContent className="flex h-full flex-col gap-4">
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

        <div className="flex flex-col gap-1.5">
          <NumeroQueRola
            valor={formatar(w.unidade, mostrado, moeda)}
            className={cn(TIPO.numeroDestaque, "text-white")}
            decimaisMenores={w.unidade === "brl"}
            classeDosDecimais="text-white/60"
            duracao={cursor !== null ? DURACAO.base : undefined}
          />
          {/* O rótulo do dia sob o cursor, ou a meta e o dia de hoje. Anunciado pelo controle do gráfico, não aqui. */}
          <p className="min-h-[18px] text-[13px]/[18px] text-white/70" aria-hidden={cursor !== null || undefined} data-slot="rotulo-do-dia">
            {cursor !== null ? (
              <span className="font-medium text-white">até {rotulos[cursor]}</span>
            ) : mes ? (
              mes.alvo ? (
                <>
                  <span className="font-medium text-white tabular-nums">{pct}%</span> da meta de <span className="tabular-nums">{formatar(w.unidade, mes.alvo, moeda)}</span>, <span className="whitespace-nowrap">dia {mes.dia} de {mes.diasNoMes}</span>
                </>
              ) : (
                <>
                  Dia {mes.dia} de {mes.diasNoMes}
                </>
              )
            ) : (
              faixaDoPeriodo
            )}
          </p>
        </div>

        {/* A área ocupa o que sobra da altura do cartão (a mesma dos quatro números ao lado): o acumulado é o desenho. */}
        <div className="flex min-h-0 flex-1 flex-col justify-end">
          <p className="sr-only">{descricao}</p>
          <div
            ref={area}
            role="slider"
            tabIndex={podeAndar ? 0 : -1}
            aria-label={`${w.titulo} acumulado por dia`}
            aria-valuemin={1}
            aria-valuemax={ultimo + 1}
            aria-valuenow={ativo + 1}
            aria-valuetext={ultimo >= 0 ? textoDoDia(ativo) : undefined}
            onPointerMove={mover}
            onPointerDown={tocar}
            onPointerUp={soltar}
            onPointerCancel={soltar}
            onPointerLeave={(e) => e.pointerType === "mouse" && setCursor(null)}
            onKeyDown={tecla}
            onBlur={() => setCursor(null)}
            data-slot="grafico-do-destaque"
            className="relative z-10 -mx-1 flex min-h-32 flex-1 cursor-crosshair touch-pan-y rounded-md px-1 outline-none select-none focus-visible:ring-2 focus-visible:ring-brand-aqua"
          >
            <ChartContainer data-desenhando={desenho.desenhando || undefined} config={grafico} className="pointer-events-none aspect-auto min-h-32 w-full flex-1 [&_.recharts-surface]:overflow-visible">
              <ComposedChart data={pontos} margin={MARGEM} accessibilityLayer={false}>
                <defs>
                  <linearGradient id="destaque-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--brand-aqua)" stopOpacity={0.42} />
                    <stop offset="100%" stopColor="var(--brand-aqua)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="dia" hide />
                <YAxis hide domain={[0, teto]} />
                {mes?.alvo && <ReferenceLine y={mes.alvo} stroke="rgb(255 255 255 / 0.4)" strokeDasharray="2 4" ifOverflow="extendDomain" />}
                <Area type="monotone" dataKey="real" stroke="var(--brand-aqua)" strokeWidth={2} fill="url(#destaque-area)" dot={false} activeDot={false} connectNulls={false} onAnimationEnd={() => setDesenhou(true)} {...desenho(0)} />
                <Line type="linear" dataKey="proj" stroke="var(--brand-aqua)" strokeOpacity={0.75} strokeWidth={2} strokeDasharray="3 4" dot={false} activeDot={false} connectNulls={false} {...desenho(1)} />
              </ComposedChart>
            </ChartContainer>

            {/* A ponta da projeção: o número previsto no fim do mês, em cima do fim da linha tracejada. */}
            {pronto && fim !== null && n > 1 && (
              <m.span
                aria-hidden
                className="pointer-events-none absolute right-0 -translate-y-full pb-1.5 text-right text-xs/4 whitespace-nowrap text-white/70"
                style={{ top: y(fim) }}
                initial={{ opacity: 0 }}
                animate={{ opacity: cursor !== null ? 0.35 : 1 }}
                transition={{ duration: DURACAO.base, delay: cursor !== null ? 0 : DESENHO.entreSeries / 1000 + 0.08 }}
              >
                <span className="font-medium text-white tabular-nums">{formatar(w.unidade, fim, moeda)}</span> no fim do mês
              </m.span>
            )}
            {pronto && fim !== null && n > 1 && (
              <m.span aria-hidden className="pointer-events-none absolute size-1.5 -translate-1/2 rounded-full bg-brand-ocean ring-[1.5px] ring-brand-aqua/80" style={{ left: x(n - 1), top: y(fim) }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: DURACAO.rapido, delay: DESENHO.entreSeries / 1000 }} />
            )}

            {/* O cursor do dia: uma linha de 1 px e o ponto com o anel, sem tooltip (o número do cabeçalho é o tooltip). */}
            {cursor !== null && <span aria-hidden className="pointer-events-none absolute bottom-0.5 w-px -translate-x-1/2 bg-white/35" style={{ left: x(cursor), top: MARGEM.top - 6 }} data-slot="cursor-do-dia" />}
            {/* Hoje pulsa uma vez, quando o desenho chega nele; depois fica parado (o anel fica montado, sem repetir). */}
            {pronto && ultimo >= 0 && !reduzido && (
              <span aria-hidden className="pointer-events-none absolute" style={{ left: x(ultimo), top: y(total) }}>
                <m.span
                  className="absolute size-2.5 -translate-1/2 rounded-full bg-brand-aqua"
                  initial={{ scale: 1, opacity: 0 }}
                  animate={{ scale: [1, 3.2], opacity: [0.55, 0] }}
                  transition={{ duration: 0.9, ease: CURVA.chegada, delay: 0.05 }}
                />
              </span>
            )}
            {pronto && ultimo >= 0 && (
              <m.span
                aria-hidden
                data-slot="ponto-do-dia"
                className="pointer-events-none absolute block size-2.5 -translate-1/2 rounded-full bg-brand-aqua ring-2 ring-brand-ocean"
                style={{ left: x(ativo), top: y(pontos[ativo]?.real ?? 0) }}
                initial={reduzido ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: DURACAO.rapido }}
              />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
