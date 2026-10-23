import type { Motor } from "@/lib/conta/geo"

// As abas da área do Monitor de GEO/AEO (PD-220 · contrato 17G): Visão geral, Perguntas e Ações, sobre a mesma coleta.
// Fora dos componentes por causa do Fast Refresh, com os ajudantes que as três telas usam.

export const ABAS_DO_GEO = [
  { to: "/geo", rotulo: "Visão geral" },
  { to: "/geo/perguntas", rotulo: "Perguntas" },
  { to: "/geo/acoes", rotulo: "Ações" },
] as const

/** O site de cada IA, para o logotipo (o ícone do site, PD-177). */
export const SITE_DO_MOTOR: Record<Motor, string> = {
  chatgpt: "chatgpt.com",
  gemini: "gemini.google.com",
  google_resumo: "google.com",
  google_modo_ia: "google.com",
}

const PCT = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 })
/** "37,5%": a presença com uma casa, quando tem. */
export const pct = (v: number | null) => (v === null ? "—" : `${PCT.format(v)}%`)

/** A diferença em pontos percentuais para a coleta anterior, como tag: "9 p.p." com a seta do sentido. */
export function pontos(atual: number | null, anterior: number | null): { texto: string; tom: "bom" | "ruim" | "neutro"; nome: string } | null {
  if (atual === null || anterior === null) return null
  const d = Math.round(atual - anterior)
  if (d === 0) return { texto: "igual", tom: "neutro", nome: "igual à coleta anterior" }
  return { texto: `${Math.abs(d)} p.p.`, tom: d > 0 ? "bom" : "ruim", nome: `${d > 0 ? "subiu" : "caiu"} ${Math.abs(d)} pontos percentuais desde a coleta anterior` }
}

/** Mantém a coleta escolhida (`?coleta=`) ao trocar de aba. */
export const comColeta = (to: string, coleta: string | null) => (coleta ? `${to}?coleta=${encodeURIComponent(coleta)}` : to)
