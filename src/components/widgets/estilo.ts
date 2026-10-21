import type { Tom } from "@shared/widgets/esquema"

// Cores e contexto do renderizador de widgets (PD-104 · PD-162): só tokens de globals.css; nada de hex solto.

/** Onde o widget está: a moeda, se leva para dentro do app (o link público não leva) e se o espaço é estreito (chat). */
export type ContextoDoWidget = {
  moeda: string
  somenteLeitura: boolean
  /** No chat e em painéis estreitos: gráficos mais baixos, menos rótulos. */
  compacto: boolean
}

export const CONTEXTO_PADRAO: ContextoDoWidget = { moeda: "BRL", somenteLeitura: false, compacto: false }

/** Séries: 5 = atual (azul), 3 e 4 = extras, 1 = ênfase (oceano). O período anterior é sempre o 2, tracejado. */
export const CORES_DAS_SERIES = ["var(--chart-5)", "var(--chart-3)", "var(--chart-4)", "var(--chart-1)"]
export const COR_DO_ANTERIOR = "var(--chart-2)"
export const COR_DA_META = "var(--chart-1)"
/** Fatias da rosca e da pizza; da sétima em diante vira "Outros". */
export const CORES_DAS_FATIAS = ["var(--chart-5)", "var(--chart-3)", "var(--chart-4)", "var(--chart-1)", "var(--chart-2)", "var(--brand-slate)"]
export const COR_SOBE = "var(--good-mark)"
export const COR_DESCE = "var(--bad-mark)"

// Semântica de dado (PD-162): o tom é sempre cor + forma (✓ ● ✕ −) + palavra; azul nunca é tom. Três partes por tom:
// o texto (AA no papel e no fundo do tom), a marca (ícone, ponto, barra: 3:1 no papel) e o fundo suave.
export const TOM_TEXTO: Record<Tom, string> = { bom: "text-good", atencao: "text-warn", ruim: "text-bad", neutro: "text-muted-foreground" }
/** Texto sobre o fundo do tom (`TOM_SUAVE`): na atenção, o âmbar mais fundo. */
export const TOM_TEXTO_NO_FUNDO: Record<Tom, string> = { bom: "text-good", atencao: "text-warn-strong", ruim: "text-bad", neutro: "text-muted-foreground" }
/** A marca do tom em fundo (ponto, barra de progresso). */
export const TOM_FUNDO: Record<Tom, string> = { bom: "bg-good-mark", atencao: "bg-warn-mark", ruim: "bg-bad-mark", neutro: "bg-neutral-mark" }
/** A marca do tom em traço (o ícone ✓ ● ✕ −). */
export const TOM_MARCA: Record<Tom, string> = { bom: "text-good-mark", atencao: "text-warn-mark", ruim: "text-bad-mark", neutro: "text-neutral-mark" }
/** O fundo suave do tom (tag de variação, cabeçalho tingido dos insights). */
export const TOM_SUAVE: Record<Tom, string> = { bom: "bg-good-subtle", atencao: "bg-warn-subtle", ruim: "bg-bad-subtle", neutro: "bg-muted" }
/** A cor de cada tom num gráfico (o ponto da matriz de criativos). */
export const COR_DO_TOM: Record<Tom, string> = { bom: "var(--good-mark)", atencao: "var(--warn-mark)", ruim: "var(--bad-mark)", neutro: "var(--neutral-mark)" }
export const TOM_NOME: Record<Tom, string> = { bom: "Indo bem", atencao: "Pode melhorar", ruim: "Precisa de ação", neutro: "Sem conclusão" }
/** O tom do Δ das telas da conta (`good` · `bad` · `neutral`) no tom da biblioteca de widgets. */
export const TOM_DO_DELTA = { good: "bom", bad: "ruim", neutral: "neutro" } as const satisfies Record<string, Tom>
/** A ordem de leitura dos tons: o que pede ação primeiro. */
export const ORDEM_DOS_TONS: Tom[] = ["ruim", "atencao", "bom", "neutro"]

/** O cursor dos gráficos: 1px de oceano a 30%; nas barras, a coluna em muted. */
export const CURSOR_DE_LINHA = { stroke: "color-mix(in oklab, var(--foreground) 30%, transparent)", strokeWidth: 1 }
export const CURSOR_DE_BARRA = { fill: "color-mix(in oklab, var(--muted) 70%, transparent)" }
/** O ponto ativo: 4px na cor da série, com anel branco. */
export const pontoAtivo = (cor: string) => ({ r: 4, fill: cor, stroke: "var(--card)", strokeWidth: 2 })

/** O anel de foco dos gráficos do Recharts (a superfície recebe foco pelo teclado). */
export const FOCO_DO_GRAFICO =
  "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"
