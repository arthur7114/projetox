import { animate, useReducedMotion } from "motion/react"
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react"

import { CURVA } from "@/components/movimento/tokens"
import { SYMBOL_BARS } from "@/components/shell/brand-paths"

// O gráfico que vira a marca (contrato 20 › PD-182): o momento autoral das telas de conta. Sobre a grade de um gráfico
// que atravessa o painel, uma linha se desenha da esquerda para a direita; ao chegar, os três últimos pontos sobem e
// viram as três barras do símbolo, que crescem da base em sequência. Uma vez por carregamento, cerca de 2,4 s, e para.
// Não é dado: a forma é fixa, sem número, eixo nem rótulo. Com movimento reduzido (ou na segunda tela de conta da mesma
// carga), aparece direto o quadro final.

/** A forma da linha antes das barras, da direita para a esquerda, em frações da barra maior: oscila e sobe. */
const ANTES = [0.4, 0.33, 0.37, 0.24, 0.21, 0.29, 0.17, 0.12, 0.19, 0.13, 0.07, 0.11, 0.05, 0.08, 0.03, 0.06]
/** Onde a linha chega antes de subir: barra 1, entre 1 e 2, barra 2, entre 2 e 3, barra 3. */
const CHEGADA = [0.26, 0.34, 0.24, 0.31, 0.28]

/** Tempos em segundos: a grade aparece, a linha se desenha, os pontos sobem um a um. */
const TEMPO = {
  grade: { duracao: 0.4 },
  linha: { atraso: 0.2, duracao: 1.5 },
  subida: { atraso: 1.0, entre: 0.2, duracao: 1.0 },
} as const

// Uma vez por carregamento: trocar entre Entrar, Criar conta e Recuperar senha não repete o desenho.
let jaDesenhou = false

type Ponto = { x: number; y: number }
type Geometria = {
  largura: number
  altura: number
  base: number
  grade: number[]
  barras: { x: number; y: number; w: number; h: number }[]
  traco: number
  /** Os pontos antes das barras (fixos) e, nos cinco últimos, a chegada e o destino de cada um. */
  fixos: Ponto[]
  finais: { x: number; de: number; ate: number }[]
}

function geometria(largura: number, altura: number): Geometria {
  const margem = 48
  // A escala do símbolo: as barras ocupam ~40% da largura, sem passar de 34% da altura.
  const esquerda = SYMBOL_BARS[0].x
  const vao = SYMBOL_BARS[2].x + SYMBOL_BARS[2].w - esquerda
  const k = Math.min((largura * 0.4) / vao, (altura * 0.34) / 66.3)
  const base = altura - Math.round(Math.max(96, altura * 0.16))
  const inicio = largura - margem - vao * k
  const barras = SYMBOL_BARS.map((b) => ({ x: inicio + (b.x - esquerda) * k, w: b.w * k, h: b.h * k, y: base - b.h * k }))
  const maior = barras[2].h
  const centro = barras.map((b) => b.x + b.w / 2)
  // O ponto de cada barra é o centro da tampa redonda: a linha entra nela.
  const tampa = barras.map((b) => base - b.h + b.w / 2)
  const passo = (centro[1] - centro[0]) / 2
  const xsFinais = [centro[0], centro[0] + passo, centro[1], centro[1] + passo, centro[2]]
  const ates = [tampa[0], (tampa[0] + tampa[1]) / 2, tampa[1], (tampa[1] + tampa[2]) / 2, tampa[2]]
  const finais = xsFinais.map((x, i) => ({ x, de: base - CHEGADA[i] * maior, ate: ates[i] }))
  const fixos: Ponto[] = []
  for (let i = 0; centro[0] - (i + 1) * passo > -passo * 1.5; i++) {
    fixos.unshift({ x: centro[0] - (i + 1) * passo, y: base - (ANTES[i] ?? ANTES[ANTES.length - 1]) * maior })
  }
  // A grade: o mesmo passo do gráfico, da base até perto do logotipo.
  const linhaDaGrade = maior / 4
  const grade: number[] = []
  for (let y = base - linhaDaGrade; y > 112; y -= linhaDaGrade) grade.push(Math.round(y) + 0.5)
  return { largura, altura, base, grade, barras, traco: Math.max(2, k * 0.72), fixos, finais }
}

/** Curva monotônica (como a `monotone` dos gráficos): passa por todos os pontos sem passar do pico. */
function curva(p: Ponto[]): string {
  const n = p.length
  if (n < 2) return ""
  const dx = p.slice(1).map((q, i) => q.x - p[i].x)
  const m = p.slice(1).map((q, i) => (q.y - p[i].y) / dx[i])
  const t = p.map((_, i) => {
    if (i === 0) return m[0]
    if (i === n - 1) return m[n - 2]
    if (m[i - 1] * m[i] <= 0) return 0
    const a = m[i - 1]
    const b = m[i]
    return (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / a + (dx[i] + 2 * dx[i - 1]) / b)
  })
  let d = `M${p[0].x.toFixed(1)},${p[0].y.toFixed(1)}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    d += `C${(p[i].x + h).toFixed(1)},${(p[i].y + t[i] * h).toFixed(1)} ${(p[i + 1].x - h).toFixed(1)},${(p[i + 1].y - t[i + 1] * h).toFixed(1)} ${p[i + 1].x.toFixed(1)},${p[i + 1].y.toFixed(1)}`
  }
  return d
}

/** Quanto cada um dos cinco pontos finais já subiu: os das barras pela barra, os do meio pela média das vizinhas. */
const subidaDosPontos = (s: number[]) => [s[0], (s[0] + s[1]) / 2, s[1], (s[1] + s[2]) / 2, s[2]]

type Progresso = { grade: number; linha: number; subida: number[] }
const COMPLETO = (): Progresso => ({ grade: 1, linha: 1, subida: [1, 1, 1] })
type Alvos = { grade: SVGGElement | null; linha: SVGPathElement | null; barras: (SVGRectElement | null)[] }

/** Pinta um quadro direto no SVG (o motion chama a cada quadro, fora do React). */
function pintarQuadro(geo: Geometria | null, p: Progresso, alvo: Alvos) {
  if (!geo) return
  const subida = subidaDosPontos(p.subida)
  const pontos = [...geo.fixos, ...geo.finais.map((f, i) => ({ x: f.x, y: f.de + (f.ate - f.de) * subida[i] }))]
  if (alvo.linha) {
    alvo.linha.setAttribute("d", curva(pontos))
    alvo.linha.style.strokeDashoffset = String(1 - p.linha)
    alvo.linha.style.opacity = p.linha > 0 ? "1" : "0"
  }
  geo.barras.forEach((b, i) => {
    const r = alvo.barras[i]
    if (!r) return
    // A barra sobe de trás da linha de base (só transform), com a tampa redonda inteira desde o começo.
    r.style.transform = `translateY(${(b.h * (1 - p.subida[i])).toFixed(2)}px)`
  })
  if (alvo.grade) alvo.grade.style.opacity = String(p.grade)
}

/**
 * A arte do painel da marca. Ocupa o painel inteiro (por trás do logotipo), medida em pixels para as barras ficarem
 * com a proporção do símbolo em qualquer largura. Decorativa (`aria-hidden` no painel). Enquanto desenha, leva
 * `data-desenhando` (a foto do e2e espera o quadro final).
 */
export function GraficoDaMarca() {
  const caixa = useRef<HTMLDivElement>(null)
  const grade = useRef<SVGGElement>(null)
  const linha = useRef<SVGPathElement>(null)
  const barras = useRef<(SVGRectElement | null)[]>([])
  const [tamanho, setTamanho] = useState<{ w: number; h: number } | null>(null)
  const reduzido = useReducedMotion()
  const [desenhando, setDesenhando] = useState(() => !jaDesenhou)
  const animar = desenhando && !reduzido
  // O progresso de cada parte (0 a 1), fora do estado do React: o motion pinta direto no SVG a cada quadro.
  const progresso = useRef<Progresso>({ grade: 0, linha: 0, subida: [0, 0, 0] })
  const geoAtual = useRef<Geometria | null>(null)
  const recorte = `recorte-${useId().replace(/:/g, "")}`

  useLayoutEffect(() => {
    const el = caixa.current
    if (!el) return
    const medir = () => setTamanho((t) => (t && t.w === el.clientWidth && t.h === el.clientHeight ? t : { w: el.clientWidth, h: el.clientHeight }))
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const geo = useMemo(() => (tamanho && tamanho.w > 0 && tamanho.h > 0 ? geometria(tamanho.w, tamanho.h) : null), [tamanho])
  const pintar = useCallback(() => pintarQuadro(geoAtual.current, progresso.current, { grade: grade.current, linha: linha.current, barras: barras.current }), [])

  // Tamanho novo (ou sem animação): pinta o quadro atual, ou o final, antes de a tela aparecer.
  useLayoutEffect(() => {
    geoAtual.current = geo
    if (!animar) {
      progresso.current = COMPLETO()
      if (geo) jaDesenhou = true
    }
    pintar()
  }, [geo, animar, pintar])

  // O momento: uma vez, quando a arte já tem tamanho.
  const pronta = geo !== null
  useEffect(() => {
    if (!pronta || !animar) return
    const p = progresso.current
    const passos = [
      animate(0, 1, { duration: TEMPO.grade.duracao, ease: CURVA.chegada, onUpdate: (v) => ((p.grade = v), pintar()) }),
      animate(0, 1, { delay: TEMPO.linha.atraso, duration: TEMPO.linha.duracao, ease: CURVA.chegada, onUpdate: (v) => ((p.linha = v), pintar()) }),
      ...[0, 1, 2].map((i) =>
        animate(0, 1, {
          delay: TEMPO.subida.atraso + i * TEMPO.subida.entre,
          duration: TEMPO.subida.duracao,
          ease: CURVA.chegada,
          onUpdate: (v) => ((p.subida[i] = v), pintar()),
        }),
      ),
    ]
    let vivo = true
    void Promise.all(passos.map((a) => a.finished)).then(() => {
      if (!vivo) return
      jaDesenhou = true
      setDesenhando(false)
    })
    return () => {
      vivo = false
      // Saiu no meio (outra tela de conta): a próxima já abre no quadro final.
      passos.forEach((a) => a.stop())
      jaDesenhou = true
    }
  }, [pronta, animar, pintar])

  return (
    <div ref={caixa} className="absolute inset-0" data-desenhando={animar || undefined}>
      {geo && (
        <svg width={geo.largura} height={geo.altura} viewBox={`0 0 ${geo.largura} ${geo.altura}`} className="absolute inset-0 block">
          <g ref={grade} opacity={0}>
            {geo.grade.map((y) => (
              <line key={y} x1={0} x2={geo.largura} y1={y} y2={y} className="stroke-white/[0.07]" strokeWidth={1} />
            ))}
            <line x1={0} x2={geo.largura} y1={geo.base + 0.5} y2={geo.base + 0.5} className="stroke-white/25" strokeWidth={1} />
          </g>
          {/* A linha passa por trás das barras: entra na tampa de cada uma. */}
          <path
            ref={linha}
            pathLength={1}
            fill="none"
            className="stroke-white/85"
            strokeWidth={geo.traco}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 1"
          />
          {/* As barras nascem na linha de base: o recorte esconde o que ainda está abaixo dela. */}
          <clipPath id={recorte}>
            <rect x={0} y={0} width={geo.largura} height={geo.base} />
          </clipPath>
          <g clipPath={`url(#${recorte})`}>
            {geo.barras.map((b, i) => (
              <rect
                key={i}
                ref={(r) => {
                  barras.current[i] = r
                }}
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={b.w / 2}
                className={i === geo.barras.length - 1 ? "fill-brand-aqua" : "fill-white"}
              />
            ))}
          </g>
        </svg>
      )}
    </div>
  )
}
