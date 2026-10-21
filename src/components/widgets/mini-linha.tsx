import { createContext, useContext, useId, type ReactNode } from "react"

import { cn } from "@/lib/utils"

type Ponto = { x: number; y: number }

const sinal = (v: number) => (v < 0 ? -1 : 1)

/** A inclinação no ponto do meio (a mesma da curva monotônica do d3, `curveMonotoneX`): nunca passa do dado. */
function inclinacao3(a: Ponto, b: Ponto, c: Ponto): number {
  const h0 = b.x - a.x
  const h1 = c.x - b.x
  if (!h0 || !h1) return 0
  const s0 = (b.y - a.y) / h0
  const s1 = (c.y - b.y) / h1
  const p = (s0 * h1 + s1 * h0) / (h0 + h1)
  return (sinal(s0) + sinal(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0
}

/** A inclinação na ponta, a partir da do vizinho. */
const inclinacao2 = (a: Ponto, b: Ponto, t: number) => {
  const h = b.x - a.x
  return h ? (3 * (b.y - a.y)) / h / 2 - t / 2 : t
}

/**
 * O trecho em curva monotônica (Fritsch–Carlson, como o `type="monotone"` do Recharts): suave, sem passar do maior nem
 * do menor valor do dia, para o dado diário não virar serrote.
 */
function curva(p: Ponto[]): string {
  const f = (n: number) => n.toFixed(2)
  if (p.length === 1) return `M${f(p[0].x)} ${f(p[0].y)}`
  if (p.length === 2) return `M${f(p[0].x)} ${f(p[0].y)}L${f(p[1].x)} ${f(p[1].y)}`
  const t = p.map((_, i) => (i > 0 && i < p.length - 1 ? inclinacao3(p[i - 1], p[i], p[i + 1]) : 0))
  t[0] = inclinacao2(p[0], p[1], t[1])
  t[p.length - 1] = inclinacao2(p[p.length - 2], p[p.length - 1], t[p.length - 2])
  let d = `M${f(p[0].x)} ${f(p[0].y)}`
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i]
    const b = p[i + 1]
    const dx = (b.x - a.x) / 3
    d += `C${f(a.x + dx)} ${f(a.y + dx * t[i])} ${f(b.x - dx)} ${f(b.y - dx * t[i + 1])} ${f(b.x)} ${f(b.y)}`
  }
  return d
}

/** Quantos dias a média móvel junta quando a tela pede (o Início · PD-193); sem pedido, a linha é o dado do dia. */
const MediaPedida = createContext<number | null>(null)

/**
 * As minilinhas dentro dele desenham a média móvel de `dias` (PD-193): o dado diário de custo e de taxa oscila e vira
 * serrote numa linha de 28 px. Só onde a tela pede; o resto da biblioteca segue com o dado do dia.
 */
export function ComMediaMovel({ dias = 7, children }: { dias?: number; children: ReactNode }) {
  return <MediaPedida.Provider value={dias}>{children}</MediaPedida.Provider>
}

const valido = (v: number | null | undefined): v is number => v !== null && v !== undefined && Number.isFinite(v)

/**
 * A média móvel de `janela` dias, alinhada no último dia de cada janela. Nos primeiros dias, a média dos que houver,
 * desde que sejam pelo menos metade da janela (antes disso a "média" de um ou dois dias seria o próprio serrote: ali só o
 * dado do dia aparece); o dia sem valor fica sem média, para a linha quebrar ali como a do dado.
 */
function mediaMovel(valores: (number | null)[], janela: number): (number | null)[] {
  const minimo = Math.ceil(janela / 2)
  return valores.map((v, i) => {
    if (!valido(v)) return null
    const nums = valores.slice(Math.max(0, i - janela + 1), i + 1).filter(valido)
    return nums.length >= minimo ? nums.reduce((a, b) => a + b, 0) / nums.length : null
  })
}

/** Os trechos contínuos da série (o valor que falta quebra a linha), já na escala do desenho. */
function trechosDe(valores: (number | null)[], y: (v: number) => number, passo: number): Ponto[][] {
  const trechos: Ponto[][] = []
  let atual: Ponto[] = []
  valores.forEach((v, i) => {
    if (!valido(v)) {
      if (atual.length) trechos.push(atual)
      atual = []
      return
    }
    atual.push({ x: i * passo, y: y(v) })
  })
  if (atual.length) trechos.push(atual)
  return trechos
}

/**
 * A minilinha (sparkline) em SVG puro: leve o bastante para ir em cada cartão de criativo e em cada número grande sem
 * montar um gráfico do Recharts. A linha é a curva monotônica (suave, sem inventar pico); sem valor no meio, ela quebra.
 * `area` pinta embaixo dela a cor da série, de 16% a 0; `ponto` marca o último dia (o de hoje) com o anel do papel.
 * Decorativa: o número ao lado diz o que importa. Na entrada ela se revela da esquerda para a direita (`revela-x`, 600 ms
 * · PD-163).
 *
 * Com a média pedida (`media`, ou `ComMediaMovel` em volta · PD-193) e dias que bastem (duas janelas ou mais),
 * a linha cheia é a média móvel e o dado do dia fica embaixo, em traço fino a 22% (50% no hover do cartão); o
 * ponto continua no valor real do último dia. Honesta: a legenda embaixo diz "média de 7 dias" e "último dia", e o
 * leitor de tela e a dica do desenho dizem o mesmo.
 */
export function MiniLinha({
  valores,
  className,
  cor = "var(--chart-5)",
  area = false,
  ponto = false,
  media,
  legenda = true,
}: {
  valores: (number | null)[]
  className?: string
  cor?: string
  area?: boolean
  ponto?: boolean
  /** A janela da média móvel, em dias; sem ela, a do `ComMediaMovel` em volta (ou nenhuma). */
  media?: number
  /** A legenda da média embaixo da linha; sem ela, quem monta diz uma vez para várias linhas (o rótulo do desenho fica). */
  legenda?: boolean
}) {
  const id = useId()
  const pedida = useContext(MediaPedida)
  const nums = valores.filter(valido)
  if (nums.length < 2) return null
  const janela = media ?? pedida
  // A média só quando há dias para ela dizer algo: com poucos dias, ela seria quase o próprio dado.
  const medias = janela && janela > 1 && nums.length >= janela * 2 ? mediaMovel(valores, janela) : null
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  const amplitude = max - min || 1
  const L = 100
  const A = 28
  const passo = valores.length > 1 ? L / (valores.length - 1) : L
  const y = (v: number) => A - 3 - ((v - min) / amplitude) * (A - 6)
  const doDia = trechosDe(valores, y, passo)
  // A linha cheia (e a área): a média, quando pedida; senão o dado do dia.
  const trechos = medias ? trechosDe(medias, y, passo) : doDia
  const ultimo = doDia.at(-1)?.at(-1)
  const gradiente = `minilinha-${id.replace(/:/g, "")}`
  const rotulo = medias ? `Média de ${janela} dias de cada dia do período; o ponto marca o valor real do último dia.` : undefined
  const desenho = (
    <svg
      viewBox={`0 0 ${L} ${A}`}
      preserveAspectRatio="none"
      className={cn("revela-x h-7 w-full overflow-visible", medias && "h-10", className)}
      data-slot="mini-linha"
      data-media={medias ? janela : undefined}
      {...(rotulo ? { role: "img", "aria-label": rotulo } : { "aria-hidden": true })}
    >
      {rotulo && <title>{rotulo}</title>}
      {area && (
        <defs>
          <linearGradient id={gradiente} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={cor} stopOpacity={0.16} />
            <stop offset="100%" stopColor={cor} stopOpacity={0} />
          </linearGradient>
        </defs>
      )}
      {area &&
        trechos
          .filter((t) => t.length > 1)
          .map((t) => <path key={`a-${t[0].x}`} d={`${curva(t)}L${t.at(-1)!.x.toFixed(2)} ${A}L${t[0].x.toFixed(2)} ${A}Z`} fill={`url(#${gradiente})`} stroke="none" />)}
      {/* O dado do dia por baixo da média: fino e leve, sem área; no hover do cartão, um pouco mais forte. */}
      {medias &&
        doDia.map((t) => (
          <path
            key={`d-${t[0].x}`}
            d={curva(t)}
            fill="none"
            stroke={cor}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            strokeLinejoin="round"
            data-slot="dado-do-dia"
            className="opacity-[0.22] transition-opacity duration-(--dur-2) [[data-slot=card]:hover_&]:opacity-50 [[data-slot=numero-grande]:hover_&]:opacity-50"
          />
        ))}
      {trechos.map((t) => (
        <path key={`l-${t[0].x}`} d={curva(t)} fill="none" stroke={cor} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {/* O ponto do último dia: um traço de comprimento zero com a ponta redonda (não deforma com o `preserveAspectRatio`). */}
      {ponto && ultimo && (
        <>
          <path d={`M${ultimo.x.toFixed(2)} ${ultimo.y.toFixed(2)}h0`} stroke="var(--card)" strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={`M${ultimo.x.toFixed(2)} ${ultimo.y.toFixed(2)}h0`} stroke={cor} strokeWidth={5.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </>
      )}
    </svg>
  )
  if (!medias || !legenda) return desenho
  // A legenda, como o "13 set … hoje" embaixo da linha da referência: o que a linha é, e o que o ponto é.
  return (
    <div className="flex flex-col gap-1" data-slot="mini-linha-com-media">
      {desenho}
      {/* No cartão estreito (o celular), as duas partes quebram em duas linhas em vez de cortar. */}
      <p aria-hidden className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]/[14px] text-muted-foreground">
        <span>média de {janela} dias</span>
        {ponto && (
          <span className="flex shrink-0 items-center gap-1">
            <span className="size-1.5 rounded-full" style={{ background: cor }} />
            último dia
          </span>
        )}
      </p>
    </div>
  )
}
