import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react"

import { cn } from "@/lib/utils"

// A arte de cada agente (PD-140 · PD-167): uma composição própria em SVG, no oceano com brilho, feita só com os tokens da
// marca (oceano, azul, ciano, névoa e o violeta pontual). Ela diz o que o agente entrega antes do nome: a rota do plano, o
// funil, os quadros do criativo, as linhas do texto. Vale nos cartões de Agentes e na abertura da conversa; não vira
// ladrilho de ícone em item de lista (PD-046 e PD-076 seguem fora daqui). Decorativa: o nome do agente vem ao lado.
//
// A arte acende (PD-167): no passar do mouse no cartão (o `group` em volta) e na abertura da conversa (`acende`), a luz
// ciano sobe e o motivo faz o próprio gesto, uma vez: a rota chega ao alvo, a verba muda de barra, o funil se abre, o
// calendário se preenche, os criativos se abrem em leque. Cada peça anda por `--a`, que vai de 0 a 1 na raiz, e a
// transição de cada uma faz o resto (com atraso próprio, para o gesto ter ordem). Com movimento reduzido, só a luz.

type Motivo = () => ReactNode

// Traços e preenchimentos (classes do Tailwind sobre as cores do tema: nada de hex solto).
const CIANO = "stroke-brand-aqua"
const NEVOA = "stroke-brand-cloud/45"
const NEVOA_FRACA = "stroke-brand-cloud/20"
const AZUL = "fill-brand-cobalt"
const CIANO_CHEIO = "fill-brand-aqua"
const NEVOA_CHEIA = "fill-brand-cloud/80"
const VIOLETA = "fill-chart-4"
const LINHA = { fill: "none", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }

/** A transição de toda peça que anda: o tempo de ênfase na curva de chegada (o gesto acontece uma vez e para). */
const ANDA = "transition-[transform,opacity,stroke-dashoffset] duration-[480ms] ease-out"

type Passo = {
  dx?: number
  dy?: number
  graus?: number
  /** Quanto cresce além de 1 (0,1 = 10%). */
  escala?: number
  eixo?: "x" | "y" | "xy"
  /** O ponto fixo do giro ou da escala, nas coordenadas da arte (320 × 148). */
  origem?: [number, number]
  atraso?: number
}

/** O gesto de uma peça, proporcional a `--a`: em repouso, nada; acesa, o deslocamento, o giro e a escala inteiros. */
function passo({ dx = 0, dy = 0, graus = 0, escala = 0, eixo = "xy", origem, atraso = 0 }: Passo): CSSProperties {
  const partes: string[] = []
  if (dx || dy) partes.push(`translate(calc(var(--a) * ${dx}px), calc(var(--a) * ${dy}px))`)
  if (graus) partes.push(`rotate(calc(var(--a) * ${graus}deg))`)
  if (escala) {
    const v = `calc(1 + var(--a) * ${escala})`
    partes.push(eixo === "x" ? `scaleX(${v})` : eixo === "y" ? `scaleY(${v})` : `scale(${v})`)
  }
  return {
    ...(partes.length ? { transform: partes.join(" ") } : {}),
    ...(origem ? { transformOrigin: `${origem[0]}px ${origem[1]}px`, transformBox: "view-box" as const } : {}),
    ...(atraso ? { transitionDelay: `${atraso}ms` } : {}),
  }
}

/** A peça que só aparece acesa. */
const acender = (atraso = 0): CSSProperties => ({ opacity: "var(--a)", ...(atraso ? { transitionDelay: `${atraso}ms` } : {}) })

/**
 * O traço que se desenha (com `pathLength={1}`): em repouso aparece só `1 − resto` do caminho; aceso, o caminho inteiro.
 * `resto = 1` é o traço que nasce do nada (com ponta reta, para não sobrar um ponto da ponta redonda).
 */
const desenhar = (resto: number, atraso = 0): CSSProperties => ({
  strokeDasharray: "1 1",
  strokeDashoffset: `calc(${resto} * (1 - var(--a)))`,
  ...(atraso ? { transitionDelay: `${atraso}ms` } : {}),
})
const NASCE = { pathLength: 1, strokeLinecap: "butt" as const }

/** Um quadro (criativo, slide, página): retângulo com o canto da marca. */
function Quadro({ x, y, w, h, brilho = false, className }: { x: number; y: number; w: number; h: number; brilho?: boolean; className?: string }) {
  return (
    <g className={className}>
      <rect x={x} y={y} width={w} height={h} rx={5} className={cn(brilho ? "fill-brand-cobalt/35" : "fill-brand-ocean-800", brilho ? CIANO : NEVOA)} strokeWidth={1.25} />
      <rect x={x + 6} y={y + h - 12} width={w * 0.45} height={4} rx={2} className={NEVOA_CHEIA} opacity={0.7} />
    </g>
  )
}

const ROTA = "M40 116 C 90 116, 96 70, 146 70 S 206 34, 262 36"

const MOTIVOS: Record<string, Motivo> = {
  // A rota do plano: do objetivo ao alvo, passando por público e orçamento. Acesa, a rota chega ao alvo, que cresce.
  "campaign-plan": () => (
    <>
      <path d={ROTA} className={NEVOA} {...LINHA} strokeDasharray="3 6" />
      <path d={ROTA} pathLength={1} className={cn(CIANO, ANDA)} {...LINHA} style={desenhar(0.52)} />
      {[
        [40, 116],
        [146, 70],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={5} className={CIANO_CHEIO} />
      ))}
      <circle cx={204} cy={44} r={4} className={NEVOA_CHEIA} />
      <circle cx={204} cy={44} r={4} className={cn(CIANO_CHEIO, ANDA)} style={acender(220)} />
      <g className={ANDA} style={passo({ escala: 0.22, origem: [262, 36], atraso: 300 })}>
        <circle cx={262} cy={36} r={18} className={NEVOA} {...LINHA} />
        <circle cx={262} cy={36} r={10} className={CIANO} {...LINHA} />
        <circle cx={262} cy={36} r={3.5} className={AZUL} />
      </g>
    </>
  ),
  // A verba redistribuída: barras que mudam de tamanho, a que ganha verba acesa e crescendo.
  "media-plan": () => (
    <>
      {(
        [
          [34, 150, false, -0.16],
          [58, 92, false, 0.1],
          [82, 206, true, 0.1],
          [106, 120, false, -0.14],
        ] as const
      ).map(([y, w, aceso, s], i) => (
        <g key={y}>
          <rect x={46} y={y} width={228} height={12} rx={6} className="fill-brand-cloud/10" />
          <rect x={46} y={y} width={w} height={12} rx={6} className={cn(aceso ? CIANO_CHEIO : "fill-brand-cobalt/80", ANDA)} style={passo({ escala: s, eixo: "x", origem: [46, y + 6], atraso: i * 60 })} />
        </g>
      ))}
      <g className={ANDA} style={passo({ dx: 8, atraso: 200 })}>
        <path d="M212 46 C 250 46, 262 70, 258 84" className={CIANO} {...LINHA} />
        <path d="M252 78 L 258 86 L 265 79" className={CIANO} {...LINHA} />
      </g>
    </>
  ),
  // O funil: camadas que estreitam do clique ao resultado. Aceso, as camadas se abrem e o resultado cai.
  landing: () => (
    <>
      {[
        [70, 250, 26],
        [92, 228, 48],
        [114, 206, 70],
        [136, 184, 92],
      ].map(([x1, x2, y], i) => (
        <path
          key={y}
          d={`M${x1} ${y} L ${x2} ${y} L ${x2 - 18} ${y + 16} L ${x1 + 18} ${y + 16} Z`}
          className={cn(i === 3 ? "fill-brand-aqua/80" : "fill-brand-cobalt/50", i === 3 ? CIANO : NEVOA, ANDA)}
          strokeWidth={1}
          style={passo({ dy: i * 3, atraso: i * 50 })}
        />
      ))}
      <circle cx={160} cy={124} r={4} className={cn(CIANO_CHEIO, ANDA)} style={passo({ dy: 9, atraso: 220 })} />
      <circle cx={160} cy={136} r={2.5} className={cn(NEVOA_CHEIA, ANDA)} style={passo({ dy: 5, atraso: 260 })} />
    </>
  ),
  // O calendário do mês, com os dias de publicação acesos. Aceso, mais dias se acendem em onda.
  "content-plan": () => (
    <>
      {Array.from({ length: 28 }, (_, i) => {
        const col = i % 7
        const lin = Math.floor(i / 7)
        const x = 62 + col * 30
        const y = 26 + lin * 26
        const aceso = [2, 5, 9, 12, 16, 19, 23, 26].includes(i)
        const novo = [0, 4, 7, 11, 14, 18, 21, 25, 27].includes(i)
        return (
          <g key={i}>
            <rect x={x} y={y} width={20} height={18} rx={4} className={aceso ? (i % 3 === 0 ? CIANO_CHEIO : AZUL) : "fill-brand-cloud/10"} />
            {novo && <rect x={x} y={y} width={20} height={18} rx={4} className={cn(i % 2 ? "fill-brand-aqua/70" : "fill-brand-cobalt/80", ANDA)} style={acender((col + lin) * 45)} />}
          </g>
        )
      })}
    </>
  ),
  // A oferta sob a lupa: a etiqueta e o anel de leitura. Acesa, a lupa passa sobre a etiqueta.
  "offer-review": () => (
    <>
      <path d="M92 40 L 176 40 L 214 76 L 176 112 L 92 112 Z" className={cn("fill-brand-cobalt/30", NEVOA)} strokeWidth={1.5} />
      <circle cx={112} cy={76} r={6} className={NEVOA} {...LINHA} />
      <rect x={130} y={64} width={46} height={5} rx={2.5} className={NEVOA_CHEIA} />
      <rect x={130} y={80} width={30} height={5} rx={2.5} className="fill-brand-cloud/40" />
      <rect x={130} y={80} width={30} height={5} rx={2.5} className={cn(CIANO_CHEIO, ANDA)} style={acender(260)} />
      <g className={ANDA} style={passo({ dx: -50, dy: 6 })}>
        <circle cx={222} cy={62} r={26} className="fill-brand-aqua/10" />
        <circle cx={222} cy={62} r={26} className={CIANO} {...LINHA} strokeWidth={2} />
        <path d="M241 81 L 262 102" className={CIANO} {...LINHA} strokeWidth={3} />
      </g>
    </>
  ),
  // Os criativos em leque, um aceso, e a curva de saturação. Aceso, o leque se abre e a curva se desenha.
  creative: () => (
    <>
      <g className={ANDA} style={passo({ dx: -10, dy: 4, graus: -6, origem: [102, 114] })}>
        <g transform="rotate(-8 102 74)">
          <Quadro x={70} y={34} w={64} h={80} />
        </g>
      </g>
      <g className={ANDA} style={passo({ dx: 10, dy: 4, graus: 6, origem: [218, 114] })}>
        <g transform="rotate(8 218 74)">
          <Quadro x={186} y={34} w={64} h={80} />
        </g>
      </g>
      <g className={ANDA} style={passo({ dy: -7, atraso: 60 })}>
        <Quadro x={128} y={28} w={64} h={80} brilho />
      </g>
      <path d="M40 126 C 110 126, 150 120, 190 104 S 250 96, 282 118" pathLength={1} className={cn("stroke-chart-4", ANDA)} {...LINHA} style={desenhar(0.4, 120)} />
    </>
  ),
  // As linhas do texto em três direções, com o cursor. Aceso, as linhas se completam e o cursor anda.
  content: () => (
    <>
      {[56, 128, 200].map((x, c) => (
        <g key={x}>
          {[30, 46, 62, 78].map((y, i) => {
            const w = [58, 46, 54, 30][(i + c) % 4]
            return (
              <rect
                key={y}
                x={x}
                y={y}
                width={w}
                height={6}
                rx={3}
                className={cn(i === 0 ? NEVOA_CHEIA : "fill-brand-cloud/30", ANDA)}
                style={passo({ escala: (58 / w - 1) * 0.9, eixo: "x", origem: [x, y + 3], atraso: c * 70 + i * 30 })}
              />
            )
          })}
        </g>
      ))}
      <rect x={232} y={76} width={3} height={14} className={cn(CIANO_CHEIO, ANDA)} style={passo({ dx: 26, atraso: 220 })} />
      <path d="M56 112 L 264 112" className={NEVOA_FRACA} {...LINHA} />
      <path d="M56 112 L 264 112" className={cn(CIANO, ANDA)} {...LINHA} {...NASCE} style={desenhar(1, 160)} />
    </>
  ),
  // O rastreamento: cada campanha ligada à origem por um elo. Aceso, os elos soltos se ligam.
  tracking: () => (
    <>
      {[
        [64, 40],
        [64, 76],
        [64, 112],
      ].map(([x, y], i) => {
        const d = `M${x + 10} ${y} C 140 ${y}, 150 76, 210 76`
        return (
          <g key={y}>
            <path d={d} className={i === 1 ? CIANO : NEVOA} {...LINHA} strokeDasharray={i === 2 ? "3 5" : undefined} />
            {i !== 1 && <path d={d} className={cn(CIANO, ANDA)} {...LINHA} {...NASCE} style={desenhar(1, i * 90)} />}
            <circle cx={x} cy={y} r={8} className={cn("fill-brand-ocean-800", i === 2 ? NEVOA_FRACA : NEVOA)} strokeWidth={1.5} />
            {i !== 1 && <circle cx={x} cy={y} r={8} className={cn(CIANO, ANDA)} fill="none" strokeWidth={1.5} style={acender(i * 90 + 200)} />}
          </g>
        )
      })}
      <rect x={210} y={58} width={56} height={36} rx={8} className={cn("fill-brand-cobalt/40", CIANO)} strokeWidth={1.5} />
      <rect x={222} y={72} width={32} height={6} rx={3} className={cn(CIANO_CHEIO, ANDA)} style={passo({ escala: 0.4, eixo: "x", origem: [222, 75], atraso: 300 })} />
    </>
  ),
  // O crescimento em degraus, com a curva por cima. Aceso, os degraus sobem e a curva se completa.
  "growth-plan": () => (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={62 + i * 42}
          y={112 - i * 18}
          width={30}
          height={20 + i * 18}
          rx={4}
          className={cn(i === 4 ? CIANO_CHEIO : "fill-brand-cobalt/60", ANDA)}
          style={passo({ escala: 0.08 + i * 0.03, eixo: "y", origem: [77 + i * 42, 132], atraso: i * 50 })}
        />
      ))}
      <path d="M52 108 C 120 104, 170 80, 270 26" className={CIANO} {...LINHA} strokeDasharray="2 5" />
      <path d="M52 108 C 120 104, 170 80, 270 26" className={cn(CIANO, ANDA)} {...LINHA} {...NASCE} style={desenhar(1, 120)} />
      <circle cx={270} cy={26} r={5} className={cn(VIOLETA, ANDA)} style={passo({ escala: 0.4, origem: [270, 26], atraso: 360 })} />
    </>
  ),
  // A loja: a vitrine de produtos e a receita que sobe. Acesa, o produto do meio sobe e a receita também.
  commerce: () => (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} className={ANDA} style={passo({ dy: i === 1 ? -6 : 0, atraso: 60 })}>
          <rect x={58 + i * 58} y={36} width={46} height={46} rx={7} className={cn(i === 1 ? "fill-brand-cobalt/50" : "fill-brand-ocean-800", i === 1 ? CIANO : NEVOA)} strokeWidth={1.25} />
          <rect x={58 + i * 58} y={90} width={30} height={5} rx={2.5} className="fill-brand-cloud/40" />
        </g>
      ))}
      <path d="M58 122 L 120 116 L 170 118 L 230 100 L 268 86" className={cn(CIANO, ANDA)} {...LINHA} vectorEffect="non-scaling-stroke" style={passo({ escala: 0.3, eixo: "y", origem: [58, 122], atraso: 120 })} />
      <circle cx={268} cy={86} r={4} className={cn(CIANO_CHEIO, ANDA)} style={passo({ dy: -10.8, atraso: 120 })} />
    </>
  ),
  // O CRM: o contato que anda pelas etapas, em órbita. Aceso, a órbita gira e o centro pulsa.
  crm: () => (
    <>
      <circle cx={160} cy={74} r={52} className={NEVOA_FRACA} {...LINHA} />
      <circle cx={160} cy={74} r={34} className={cn(NEVOA, ANDA)} {...LINHA} strokeDasharray="4 6" style={passo({ graus: -40, origem: [160, 74] })} />
      <circle cx={160} cy={74} r={14} className={cn(AZUL, ANDA)} style={passo({ escala: 0.18, origem: [160, 74], atraso: 200 })} />
      <g className={ANDA} style={passo({ graus: 70, origem: [160, 74] })}>
        <circle cx={212} cy={74} r={6} className={CIANO_CHEIO} />
        <circle cx={136} cy={48} r={4.5} className={NEVOA_CHEIA} />
        <circle cx={130} cy={110} r={4} className={VIOLETA} />
      </g>
    </>
  ),
  // O relatório: a página com o gráfico e as linhas. Aceso, a página sobe e o gráfico se completa.
  "report-builder": () => (
    <g className={ANDA} style={passo({ dy: -3 })}>
      <rect x={104} y={18} width={112} height={112} rx={8} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.25} />
      <path d="M118 84 L 140 70 L 160 76 L 182 52 L 202 58" pathLength={1} className={cn(CIANO, ANDA)} {...LINHA} style={desenhar(0.42, 80)} />
      {[96, 108, 118].map((y, i) => (
        <rect key={y} x={118} y={y} width={[84, 64, 72][i]} height={5} rx={2.5} className="fill-brand-cloud/35" />
      ))}
      <rect x={118} y={30} width={44} height={7} rx={3.5} className={NEVOA_CHEIA} />
    </g>
  ),
  // O diagnóstico: um slide com o medidor. Aceso, o ponteiro avança e o arco se completa.
  "exec-diagnosis": () => (
    <>
      <rect x={70} y={22} width={180} height={104} rx={8} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.25} />
      <path d="M120 100 A 40 40 0 0 1 200 100" className={NEVOA_FRACA} {...LINHA} strokeWidth={8} />
      <path d="M120 100 A 40 40 0 0 1 200 100" pathLength={1} className={cn(CIANO, ANDA)} {...LINHA} strokeWidth={8} style={desenhar(0.34, 60)} />
      <path d="M160 100 L 178 72" className={cn("stroke-brand-cloud", ANDA)} {...LINHA} strokeWidth={2} style={passo({ graus: 26, origem: [160, 100], atraso: 60 })} />
      <circle cx={160} cy={100} r={4} className={NEVOA_CHEIA} />
    </>
  ),
  // A apresentação de resultados: o palco com as barras. Aceso, as barras crescem em sequência.
  "results-deck": () => (
    <>
      <rect x={66} y={20} width={188} height={100} rx={8} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.25} />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={98 + i * 34}
          y={96 - (i + 1) * 14}
          width={20}
          height={(i + 1) * 14}
          rx={3}
          className={cn(i === 3 ? CIANO_CHEIO : "fill-brand-cobalt/70", ANDA)}
          style={passo({ escala: 0.12 + i * 0.05, eixo: "y", origem: [108 + i * 34, 96], atraso: i * 60 })}
        />
      ))}
      <path d="M140 132 L 180 132" className={NEVOA} {...LINHA} strokeWidth={2} />
    </>
  ),
  // O plano do trimestre: a linha do tempo com os marcos. Aceso, o caminho se percorre até o marco aceso.
  "marketing-plan": () => (
    <>
      <path d="M40 92 C 90 62, 130 120, 180 84 S 250 54, 284 70" className={NEVOA} {...LINHA} />
      <path d="M40 92 C 90 62, 130 120, 180 84 S 250 54, 284 70" className={cn(CIANO, ANDA)} {...LINHA} {...NASCE} style={desenhar(1)} />
      {(
        [
          [70, 76, false],
          [152, 98, false],
          [236, 64, true],
        ] as const
      ).map(([x, y, aceso], i) => (
        <g key={x}>
          <path d={`M${x} ${y - 30} L ${x} ${y}`} className={NEVOA_FRACA} {...LINHA} />
          <circle cx={x} cy={y} r={aceso ? 7 : 5} className={cn(aceso ? CIANO_CHEIO : AZUL, ANDA)} style={passo({ escala: aceso ? 0.35 : 0.2, origem: [x, y], atraso: 120 + i * 120 })} />
          <rect x={x - 16} y={y - 42} width={32} height={8} rx={4} className={aceso ? "fill-brand-aqua/50" : "fill-brand-cloud/25"} />
        </g>
      ))}
    </>
  ),
  // A campanha que se espalha: as ondas a partir de um ponto. Acesa, as ondas vão mais longe.
  "campaign-deck": () => (
    <>
      {[18, 36, 56, 78].map((r, i) => (
        <g key={r} className={ANDA} style={passo({ dx: 6 + i * 4, atraso: i * 50 })}>
          <path d={`M${110 + r * 0.2} ${74 - r} A ${r} ${r} 0 0 1 ${110 + r * 0.2} ${74 + r}`} className={i === 1 ? CIANO : NEVOA} {...LINHA} opacity={1 - i * 0.18} transform={`translate(${r * 0.9} 0)`} />
        </g>
      ))}
      <g className={ANDA} style={passo({ graus: -6, origem: [64, 74] })}>
        <path d="M70 60 L 104 52 L 104 96 L 70 88 Z" className={cn("fill-brand-cobalt/70", NEVOA)} strokeWidth={1} />
        <rect x={60} y={62} width={12} height={24} rx={3} className={NEVOA_CHEIA} />
      </g>
    </>
  ),
  // A proposta: dois lados que se encontram. Acesa, os dois se aproximam e o encontro acende.
  "sales-proposal": () => (
    <>
      <circle cx={136} cy={74} r={42} className={cn("fill-brand-cobalt/35", NEVOA, ANDA)} strokeWidth={1.5} style={passo({ dx: 8 })} />
      <circle cx={184} cy={74} r={42} className={cn("fill-brand-aqua/20", CIANO, ANDA)} strokeWidth={1.5} style={passo({ dx: -8 })} />
      <ellipse cx={160} cy={74} rx={26} ry={34} className={cn("fill-brand-aqua/25", ANDA)} style={acender(160)} />
      <path d="M152 74 L 168 74" className="stroke-brand-cloud" {...LINHA} strokeWidth={3} />
      <circle cx={160} cy={74} r={4} className={NEVOA_CHEIA} />
    </>
  ),
  // As peças nos formatos da Meta: 1:1, 4:5 e 9:16. Acesas, as peças se afastam e a do meio sobe.
  "ad-images": () => (
    <>
      <g className={ANDA} style={passo({ dx: -8, dy: 2 })}>
        <Quadro x={64} y={50} w={56} h={56} />
      </g>
      <g className={ANDA} style={passo({ dx: 8, dy: -2, atraso: 40 })}>
        <Quadro x={204} y={22} w={50} h={90} />
      </g>
      <g className={ANDA} style={passo({ dy: -6, atraso: 80 })}>
        <Quadro x={134} y={38} w={56} h={70} brilho />
        <circle cx={162} cy={66} r={9} className={cn(CIANO_CHEIO, ANDA)} opacity={0.85} style={passo({ escala: 0.3, origem: [162, 66], atraso: 160 })} />
      </g>
    </>
  ),
  // As redes: o celular com os Stories. Aceso, o celular sobe e os Stories andam.
  "social-pieces": () => (
    <>
      <g className={ANDA} style={passo({ dy: -4 })}>
        <rect x={128} y={14} width={64} height={120} rx={12} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.5} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={136 + i * 17} y={24} width={14} height={3} rx={1.5} className={i === 0 ? CIANO_CHEIO : "fill-brand-cloud/30"} />
            {i > 0 && <rect x={136 + i * 17} y={24} width={14} height={3} rx={1.5} className={cn(CIANO_CHEIO, ANDA)} style={acender(i * 160)} />}
          </g>
        ))}
        <rect x={136} y={36} width={48} height={60} rx={6} className="fill-brand-cobalt/50" />
      </g>
      <g className={ANDA} style={passo({ dx: -6, dy: -3, atraso: 80 })}>
        <circle cx={92} cy={58} r={12} className={cn("fill-brand-ocean-800", CIANO)} strokeWidth={1.5} />
        <circle cx={92} cy={58} r={4} className={VIOLETA} />
      </g>
      <circle cx={228} cy={92} r={10} className={cn("fill-brand-ocean-800", NEVOA, ANDA)} strokeWidth={1.5} style={passo({ dx: 6, dy: 3, atraso: 120 })} />
    </>
  ),
  // As variações: o anúncio vencedor e os ramos do teste. Acesas, todos os ramos se ligam.
  "creative-variations": () => (
    <>
      <Quadro x={60} y={46} w={56} h={64} brilho />
      {[30, 62, 94].map((y, i) => {
        const d = `M116 78 C 150 78, 156 ${y + 16}, 190 ${y + 16}`
        return (
          <g key={y}>
            <path d={d} className={i === 1 ? CIANO : NEVOA} {...LINHA} />
            {i !== 1 && <path d={d} className={cn(CIANO, ANDA)} {...LINHA} {...NASCE} style={desenhar(1, i * 80)} />}
            <g className={ANDA} style={passo({ dx: 6, atraso: 120 + i * 60 })}>
              <Quadro x={190} y={y} w={40} h={32} />
            </g>
          </g>
        )
      })}
      <circle cx={246} cy={78} r={4} className={cn(VIOLETA, ANDA)} style={passo({ dx: 8, atraso: 300 })} />
    </>
  ),
  // O briefing: a régua, as linhas e as amostras de cor. Aceso, as linhas se completam e as cores saltam.
  "design-brief": () => (
    <>
      <rect x={80} y={24} width={160} height={100} rx={8} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.25} />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${96 + i * 16} 24 L ${96 + i * 16} ${i % 2 ? 30 : 34}`} className={NEVOA} {...LINHA} strokeWidth={1} />
      ))}
      {[52, 66, 80].map((y, i) => {
        const w = [96, 74, 84][i]
        return <rect key={y} x={96} y={y} width={w} height={6} rx={3} className={cn(i === 0 ? NEVOA_CHEIA : "fill-brand-cloud/30", ANDA)} style={passo({ escala: 120 / w - 1, eixo: "x", origem: [96, y + 3], atraso: i * 50 })} />
      })}
      {["fill-brand-cobalt", "fill-brand-aqua", "fill-chart-4"].map((c, i) => (
        <circle key={c} cx={104 + i * 22} cy={106} r={7} className={cn(c, ANDA)} style={passo({ escala: 0.3, origem: [104 + i * 22, 106], atraso: 160 + i * 60 })} />
      ))}
    </>
  ),
}

/** Onde o brilho fica em cada agente (alterna para a grade não repetir o mesmo desenho de luz). */
const BRILHO = ["80% 10%", "15% 20%", "70% 90%", "25% 85%", "90% 50%"]

/**
 * A arte do agente: o oceano, o brilho, a trama de pontos e o motivo dele. Acende no passar do mouse do `group` em volta
 * (o cartão) e, com `acende`, uma vez logo depois de aparecer (a abertura da conversa). Sem motivo próprio (agente novo),
 * fica só a luz. `apagada`: o agente não roda nesta empresa (falta a fonte).
 */
export function ArteDoAgente({ agente, indice = 0, apagada = false, acende = false, className }: { agente: string; indice?: number; apagada?: boolean; acende?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "")
  const motivo = MOTIVOS[agente]
  const [brilhoX, brilhoY] = BRILHO[indice % BRILHO.length].split(" ")
  // Acende um instante depois de aparecer: o gesto acontece à vista, não durante a montagem.
  const [acesa, setAcesa] = useState(false)
  useEffect(() => {
    if (!acende) return
    const t = window.setTimeout(() => setAcesa(true), 320)
    return () => window.clearTimeout(t)
  }, [acende])
  return (
    <svg
      viewBox="0 0 320 148"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      focusable="false"
      data-ativo={acesa || undefined}
      className={cn(
        "block bg-brand-ocean [--a:0] [--l:0] group-hover:[--l:1] data-ativo:[--l:1] motion-safe:group-hover:[--a:1] motion-safe:data-ativo:[--a:1]",
        apagada && "opacity-60 saturate-50",
        className,
      )}
    >
      <defs>
        <radialGradient id={`${id}-luz`} cx={brilhoX} cy={brilhoY} r="75%">
          <stop offset="0%" style={{ stopColor: "var(--brand-cobalt)", stopOpacity: 0.55 }} />
          <stop offset="55%" style={{ stopColor: "var(--brand-cobalt)", stopOpacity: 0.08 }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-ocean)", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`${id}-ciano`} cx="50%" cy="110%" r="60%">
          <stop offset="0%" style={{ stopColor: "var(--brand-aqua)", stopOpacity: 0.22 }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-aqua)", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`${id}-acesa`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" style={{ stopColor: "var(--brand-aqua)", stopOpacity: 0.2 }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-aqua)", stopOpacity: 0 }} />
        </radialGradient>
        <pattern id={`${id}-trama`} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.8" className="fill-brand-cloud/15" />
        </pattern>
      </defs>
      <rect width="320" height="148" fill={`url(#${id}-luz)`} />
      <rect width="320" height="148" fill={`url(#${id}-ciano)`} />
      {/* A luz que acende com a arte: só opacidade, então vale também com movimento reduzido. */}
      <rect width="320" height="148" fill={`url(#${id}-acesa)`} className="transition-opacity duration-300 ease-out" style={{ opacity: "var(--l)" }} />
      <rect width="320" height="148" fill={`url(#${id}-trama)`} />
      {motivo?.()}
    </svg>
  )
}
