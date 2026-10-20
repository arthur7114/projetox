import type { Tom } from "@shared/widgets/esquema"

// Cores e contexto do renderizador de widgets (PD-104): só tokens (globals.css) e a paleta do Tailwind; nada de hex solto.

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
export const COR_SOBE = "var(--color-emerald-600)"
export const COR_DESCE = "var(--destructive)"

export const TOM_TEXTO: Record<Tom, string> = { bom: "text-emerald-700", atencao: "text-amber-700", ruim: "text-destructive", neutro: "text-muted-foreground" }
export const TOM_FUNDO: Record<Tom, string> = { bom: "bg-emerald-600", atencao: "bg-amber-500", ruim: "bg-destructive", neutro: "bg-muted-foreground/50" }
export const TOM_BORDA: Record<Tom, string> = { bom: "border-l-emerald-600", atencao: "border-l-amber-500", ruim: "border-l-destructive", neutro: "border-l-border" }
/** A cor de cada tom num gráfico (o ponto da matriz de criativos). */
export const COR_DO_TOM: Record<Tom, string> = { bom: "var(--color-emerald-600)", atencao: "var(--color-amber-500)", ruim: "var(--destructive)", neutro: "var(--muted-foreground)" }
export const TOM_NOME: Record<Tom, string> = { bom: "Indo bem", atencao: "Pode melhorar", ruim: "Precisa de ação", neutro: "Sem conclusão" }

/** O anel de foco dos gráficos do Recharts (a superfície recebe foco pelo teclado). */
export const FOCO_DO_GRAFICO =
  "[&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring"
