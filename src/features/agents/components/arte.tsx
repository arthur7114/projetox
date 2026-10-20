import { useId, type ReactNode } from "react"

import { cn } from "@/lib/utils"

// A arte de cada agente (PD-140): uma composição própria em SVG, no oceano com brilho, feita só com os tokens da marca
// (oceano, azul, ciano, névoa e o violeta pontual). Ela diz o que o agente entrega antes do nome: a rota do plano, o funil,
// os quadros do criativo, as linhas do texto. Vale nos cartões de Agentes e na abertura da conversa; não vira ladrilho de
// ícone em item de lista (PD-046 e PD-076 seguem fora daqui). Decorativa: o nome do agente vem ao lado, em texto.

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

/** Um quadro (criativo, slide, página): retângulo com o canto da marca. */
function Quadro({ x, y, w, h, brilho = false, className }: { x: number; y: number; w: number; h: number; brilho?: boolean; className?: string }) {
  return (
    <g className={className}>
      <rect x={x} y={y} width={w} height={h} rx={5} className={cn(brilho ? "fill-brand-cobalt/35" : "fill-brand-ocean-800", brilho ? CIANO : NEVOA)} strokeWidth={1.25} />
      <rect x={x + 6} y={y + h - 12} width={w * 0.45} height={4} rx={2} className={NEVOA_CHEIA} opacity={0.7} />
    </g>
  )
}

const MOTIVOS: Record<string, Motivo> = {
  // A rota do plano: do objetivo ao alvo, passando por público e orçamento.
  "campaign-plan": () => (
    <>
      <path d="M40 116 C 90 116, 96 70, 146 70 S 206 34, 262 36" className={NEVOA} {...LINHA} strokeDasharray="3 6" />
      <path d="M40 116 C 90 116, 96 70, 146 70" className={CIANO} {...LINHA} />
      {[
        [40, 116],
        [146, 70],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={5} className={CIANO_CHEIO} />
      ))}
      <circle cx={204} cy={44} r={4} className={NEVOA_CHEIA} />
      <circle cx={262} cy={36} r={18} className={NEVOA} {...LINHA} />
      <circle cx={262} cy={36} r={10} className={CIANO} {...LINHA} />
      <circle cx={262} cy={36} r={3.5} className={AZUL} />
    </>
  ),
  // A verba redistribuída: barras que mudam de tamanho, a que ganha verba acesa.
  "media-plan": () => (
    <>
      {[
        [34, 150, false],
        [58, 92, false],
        [82, 206, true],
        [106, 120, false],
      ].map(([y, w, aceso]) => (
        <g key={String(y)}>
          <rect x={46} y={Number(y)} width={228} height={12} rx={6} className="fill-brand-cloud/10" />
          <rect x={46} y={Number(y)} width={Number(w)} height={12} rx={6} className={aceso ? CIANO_CHEIO : "fill-brand-cobalt/80"} />
        </g>
      ))}
      <path d="M212 46 C 250 46, 262 70, 258 84" className={CIANO} {...LINHA} />
      <path d="M252 78 L 258 86 L 265 79" className={CIANO} {...LINHA} />
    </>
  ),
  // O funil: camadas que estreitam do clique ao resultado.
  landing: () => (
    <>
      {[
        [70, 250, 26],
        [92, 228, 48],
        [114, 206, 70],
        [136, 184, 92],
      ].map(([x1, x2, y], i) => (
        <path key={y} d={`M${x1} ${y} L ${x2} ${y} L ${x2 - 18} ${y + 16} L ${x1 + 18} ${y + 16} Z`} className={cn(i === 3 ? "fill-brand-aqua/80" : "fill-brand-cobalt/50", i === 3 ? CIANO : NEVOA)} strokeWidth={1} />
      ))}
      <circle cx={160} cy={124} r={4} className={CIANO_CHEIO} />
      <circle cx={160} cy={136} r={2.5} className={NEVOA_CHEIA} />
    </>
  ),
  // O calendário do mês, com os dias de publicação acesos.
  "content-plan": () => (
    <>
      {Array.from({ length: 28 }, (_, i) => {
        const x = 62 + (i % 7) * 30
        const y = 26 + Math.floor(i / 7) * 26
        const aceso = [2, 5, 9, 12, 16, 19, 23, 26].includes(i)
        return <rect key={i} x={x} y={y} width={20} height={18} rx={4} className={aceso ? (i % 3 === 0 ? CIANO_CHEIO : AZUL) : "fill-brand-cloud/10"} />
      })}
    </>
  ),
  // A oferta sob a lupa: a etiqueta e o anel de leitura.
  "offer-review": () => (
    <>
      <path d="M92 40 L 176 40 L 214 76 L 176 112 L 92 112 Z" className={cn("fill-brand-cobalt/30", NEVOA)} strokeWidth={1.5} />
      <circle cx={112} cy={76} r={6} className={NEVOA} {...LINHA} />
      <rect x={130} y={64} width={46} height={5} rx={2.5} className={NEVOA_CHEIA} />
      <rect x={130} y={80} width={30} height={5} rx={2.5} className="fill-brand-cloud/40" />
      <circle cx={222} cy={62} r={26} className={CIANO} {...LINHA} strokeWidth={2} />
      <path d="M241 81 L 262 102" className={CIANO} {...LINHA} strokeWidth={3} />
    </>
  ),
  // Os criativos em leque, um aceso, e a curva de saturação.
  creative: () => (
    <>
      <Quadro x={70} y={34} w={64} h={80} className="origin-center [transform:rotate(-8deg)] [transform-box:fill-box]" />
      <Quadro x={128} y={28} w={64} h={80} brilho />
      <Quadro x={186} y={34} w={64} h={80} className="origin-center [transform:rotate(8deg)] [transform-box:fill-box]" />
      <path d="M40 126 C 110 126, 150 120, 190 104 S 250 96, 282 118" className="stroke-chart-4" {...LINHA} />
    </>
  ),
  // As linhas do texto em três direções, com o cursor.
  content: () => (
    <>
      {[56, 128, 200].map((x, c) => (
        <g key={x}>
          {[30, 46, 62, 78].map((y, i) => (
            <rect key={y} x={x} y={y} width={[58, 46, 54, 30][(i + c) % 4]} height={6} rx={3} className={i === 0 ? NEVOA_CHEIA : "fill-brand-cloud/30"} />
          ))}
        </g>
      ))}
      <rect x={232} y={76} width={3} height={14} className={CIANO_CHEIO} />
      <path d="M56 112 L 264 112" className={NEVOA_FRACA} {...LINHA} />
    </>
  ),
  // O rastreamento: cada campanha ligada à origem por um elo.
  tracking: () => (
    <>
      {[
        [64, 40],
        [64, 76],
        [64, 112],
      ].map(([x, y], i) => (
        <g key={y}>
          <path d={`M${x + 10} ${y} C 140 ${y}, 150 76, 210 76`} className={i === 1 ? CIANO : NEVOA} {...LINHA} strokeDasharray={i === 2 ? "3 5" : undefined} />
          <circle cx={x} cy={y} r={8} className={cn("fill-brand-ocean-800", i === 2 ? NEVOA_FRACA : NEVOA)} strokeWidth={1.5} />
        </g>
      ))}
      <rect x={210} y={58} width={56} height={36} rx={8} className={cn("fill-brand-cobalt/40", CIANO)} strokeWidth={1.5} />
      <rect x={222} y={72} width={32} height={6} rx={3} className={CIANO_CHEIO} />
    </>
  ),
  // O crescimento em degraus, com a curva por cima.
  "growth-plan": () => (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={62 + i * 42} y={112 - i * 18} width={30} height={20 + i * 18} rx={4} className={i === 4 ? CIANO_CHEIO : "fill-brand-cobalt/60"} />
      ))}
      <path d="M52 108 C 120 104, 170 80, 270 26" className={CIANO} {...LINHA} strokeDasharray="2 5" />
      <circle cx={270} cy={26} r={5} className={VIOLETA} />
    </>
  ),
  // A loja: a vitrine de produtos e a receita que sobe.
  commerce: () => (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={58 + i * 58} y={36} width={46} height={46} rx={7} className={cn(i === 1 ? "fill-brand-cobalt/50" : "fill-brand-ocean-800", i === 1 ? CIANO : NEVOA)} strokeWidth={1.25} />
          <rect x={58 + i * 58} y={90} width={30} height={5} rx={2.5} className="fill-brand-cloud/40" />
        </g>
      ))}
      <path d="M58 122 L 120 116 L 170 118 L 230 100 L 268 86" className={CIANO} {...LINHA} />
      <circle cx={268} cy={86} r={4} className={CIANO_CHEIO} />
    </>
  ),
  // O CRM: o contato que anda pelas etapas, em órbita.
  crm: () => (
    <>
      <circle cx={160} cy={74} r={52} className={NEVOA_FRACA} {...LINHA} />
      <circle cx={160} cy={74} r={34} className={NEVOA} {...LINHA} strokeDasharray="4 6" />
      <circle cx={160} cy={74} r={14} className={AZUL} />
      <circle cx={212} cy={74} r={6} className={CIANO_CHEIO} />
      <circle cx={136} cy={48} r={4.5} className={NEVOA_CHEIA} />
      <circle cx={130} cy={110} r={4} className={VIOLETA} />
    </>
  ),
  // O relatório: a página com o gráfico e as linhas.
  "report-builder": () => (
    <>
      <rect x={104} y={18} width={112} height={112} rx={8} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.25} />
      <path d="M118 84 L 140 70 L 160 76 L 182 52 L 202 58" className={CIANO} {...LINHA} />
      {[96, 108, 118].map((y, i) => (
        <rect key={y} x={118} y={y} width={[84, 64, 72][i]} height={5} rx={2.5} className="fill-brand-cloud/35" />
      ))}
      <rect x={118} y={30} width={44} height={7} rx={3.5} className={NEVOA_CHEIA} />
    </>
  ),
  // O diagnóstico: um slide com o medidor.
  "exec-diagnosis": () => (
    <>
      <rect x={70} y={22} width={180} height={104} rx={8} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.25} />
      <path d="M120 100 A 40 40 0 0 1 200 100" className={NEVOA_FRACA} {...LINHA} strokeWidth={8} />
      <path d="M120 100 A 40 40 0 0 1 178 66" className={CIANO} {...LINHA} strokeWidth={8} />
      <path d="M160 100 L 178 72" className="stroke-brand-cloud" {...LINHA} strokeWidth={2} />
      <circle cx={160} cy={100} r={4} className={NEVOA_CHEIA} />
    </>
  ),
  // A apresentação de resultados: o palco com as barras.
  "results-deck": () => (
    <>
      <rect x={66} y={20} width={188} height={100} rx={8} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.25} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={98 + i * 34} y={96 - (i + 1) * 14} width={20} height={(i + 1) * 14} rx={3} className={i === 3 ? CIANO_CHEIO : "fill-brand-cobalt/70"} />
      ))}
      <path d="M140 132 L 180 132" className={NEVOA} {...LINHA} strokeWidth={2} />
    </>
  ),
  // O plano do trimestre: a linha do tempo com os marcos.
  "marketing-plan": () => (
    <>
      <path d="M40 92 C 90 62, 130 120, 180 84 S 250 54, 284 70" className={NEVOA} {...LINHA} />
      {[
        [70, 76, false],
        [152, 98, false],
        [236, 64, true],
      ].map(([x, y, aceso]) => (
        <g key={String(x)}>
          <path d={`M${x} ${Number(y) - 30} L ${x} ${y}`} className={NEVOA_FRACA} {...LINHA} />
          <circle cx={Number(x)} cy={Number(y)} r={aceso ? 7 : 5} className={aceso ? CIANO_CHEIO : AZUL} />
          <rect x={Number(x) - 16} y={Number(y) - 42} width={32} height={8} rx={4} className={aceso ? "fill-brand-aqua/50" : "fill-brand-cloud/25"} />
        </g>
      ))}
    </>
  ),
  // A campanha que se espalha: as ondas a partir de um ponto.
  "campaign-deck": () => (
    <>
      {[18, 36, 56, 78].map((r, i) => (
        <path key={r} d={`M${110 + r * 0.2} ${74 - r} A ${r} ${r} 0 0 1 ${110 + r * 0.2} ${74 + r}`} className={i === 1 ? CIANO : NEVOA} {...LINHA} opacity={1 - i * 0.18} transform={`translate(${r * 0.9} 0)`} />
      ))}
      <path d="M70 60 L 104 52 L 104 96 L 70 88 Z" className={cn("fill-brand-cobalt/70", NEVOA)} strokeWidth={1} />
      <rect x={60} y={62} width={12} height={24} rx={3} className={NEVOA_CHEIA} />
    </>
  ),
  // A proposta: dois lados que se encontram.
  "sales-proposal": () => (
    <>
      <circle cx={136} cy={74} r={42} className={cn("fill-brand-cobalt/35", NEVOA)} strokeWidth={1.5} />
      <circle cx={184} cy={74} r={42} className={cn("fill-brand-aqua/20", CIANO)} strokeWidth={1.5} />
      <path d="M152 74 L 168 74" className="stroke-brand-cloud" {...LINHA} strokeWidth={3} />
      <circle cx={160} cy={74} r={4} className={NEVOA_CHEIA} />
    </>
  ),
  // As peças nos formatos da Meta: 1:1, 4:5 e 9:16.
  "ad-images": () => (
    <>
      <Quadro x={64} y={50} w={56} h={56} />
      <Quadro x={134} y={38} w={56} h={70} brilho />
      <Quadro x={204} y={22} w={50} h={90} />
      <circle cx={162} cy={66} r={9} className={CIANO_CHEIO} opacity={0.85} />
    </>
  ),
  // As redes: o celular com os Stories.
  "social-pieces": () => (
    <>
      <rect x={128} y={14} width={64} height={120} rx={12} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.5} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={136 + i * 17} y={24} width={14} height={3} rx={1.5} className={i === 0 ? CIANO_CHEIO : "fill-brand-cloud/30"} />
      ))}
      <rect x={136} y={36} width={48} height={60} rx={6} className="fill-brand-cobalt/50" />
      <circle cx={92} cy={58} r={12} className={cn("fill-brand-ocean-800", CIANO)} strokeWidth={1.5} />
      <circle cx={228} cy={92} r={10} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.5} />
      <circle cx={92} cy={58} r={4} className={VIOLETA} />
    </>
  ),
  // As variações: o anúncio vencedor e os ramos do teste.
  "creative-variations": () => (
    <>
      <Quadro x={60} y={46} w={56} h={64} brilho />
      {[30, 62, 94].map((y, i) => (
        <g key={y}>
          <path d={`M116 78 C 150 78, 156 ${y + 16}, 190 ${y + 16}`} className={i === 1 ? CIANO : NEVOA} {...LINHA} />
          <Quadro x={190} y={y} w={40} h={32} />
        </g>
      ))}
      <circle cx={246} cy={78} r={4} className={VIOLETA} />
    </>
  ),
  // O briefing: a régua, as linhas e as amostras de cor.
  "design-brief": () => (
    <>
      <rect x={80} y={24} width={160} height={100} rx={8} className={cn("fill-brand-ocean-800", NEVOA)} strokeWidth={1.25} />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${96 + i * 16} 24 L ${96 + i * 16} ${i % 2 ? 30 : 34}`} className={NEVOA} {...LINHA} strokeWidth={1} />
      ))}
      {[52, 66, 80].map((y, i) => (
        <rect key={y} x={96} y={y} width={[96, 74, 84][i]} height={6} rx={3} className={i === 0 ? NEVOA_CHEIA : "fill-brand-cloud/30"} />
      ))}
      {["fill-brand-cobalt", "fill-brand-aqua", "fill-chart-4"].map((c, i) => (
        <circle key={c} cx={104 + i * 22} cy={106} r={7} className={c} />
      ))}
    </>
  ),
}

/** Onde o brilho fica em cada agente (alterna para a grade não repetir o mesmo desenho de luz). */
const BRILHO = ["80% 10%", "15% 20%", "70% 90%", "25% 85%", "90% 50%"]

/**
 * A arte do agente: o oceano, o brilho, a trama de pontos e o motivo dele. `compacta` para a abertura da conversa (mais
 * baixa). Sem motivo próprio (agente novo), fica só a luz.
 */
export function ArteDoAgente({ agente, indice = 0, apagada = false, className }: { agente: string; indice?: number; apagada?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "")
  const motivo = MOTIVOS[agente]
  return (
    <svg viewBox="0 0 320 148" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false" className={cn("block bg-brand-ocean", apagada && "opacity-60 saturate-50", className)}>
      <defs>
        <radialGradient id={`${id}-luz`} cx={BRILHO[indice % BRILHO.length].split(" ")[0]} cy={BRILHO[indice % BRILHO.length].split(" ")[1]} r="75%">
          <stop offset="0%" style={{ stopColor: "var(--brand-cobalt)", stopOpacity: 0.55 }} />
          <stop offset="55%" style={{ stopColor: "var(--brand-cobalt)", stopOpacity: 0.08 }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-ocean)", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`${id}-ciano`} cx="50%" cy="110%" r="60%">
          <stop offset="0%" style={{ stopColor: "var(--brand-aqua)", stopOpacity: 0.22 }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-aqua)", stopOpacity: 0 }} />
        </radialGradient>
        <pattern id={`${id}-trama`} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.8" className="fill-brand-cloud/15" />
        </pattern>
      </defs>
      <rect width="320" height="148" fill={`url(#${id}-luz)`} />
      <rect width="320" height="148" fill={`url(#${id}-ciano)`} />
      <rect width="320" height="148" fill={`url(#${id}-trama)`} />
      {motivo && <g className="transition-transform duration-500 ease-out motion-safe:group-hover:-translate-y-1">{motivo()}</g>}
    </svg>
  )
}
