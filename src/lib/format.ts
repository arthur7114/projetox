const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
const brlCompact = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 0 })
const int = new Intl.NumberFormat("pt-BR")

export const fmt = {
  brl: (v: number) => brl.format(v),
  brlCompact: (v: number) => brlCompact.format(v),
  int: (v: number) => int.format(v),
  /** Eixos: 0 · 450 · 900 · 1,4k · 1,8k · 12k · 250k */
  compact: (v: number) => {
    if (v === 0) return "0"
    if (Math.abs(v) < 1000) return `${Math.round(v)}`
    const k = v / 1000
    const s = Math.abs(k) < 10 ? k.toFixed(1).replace(/\.0$/, "") : `${Math.round(k)}`
    return `${s.replace(".", ",")}k`
  },
  pct: (v: number, digits = 1) => `${v.toFixed(digits).replace(".", ",")}%`,
  multiple: (v: number) => `${v.toFixed(1).replace(".", ",")}x`,
  /** Δ com sinal: +12% · -4% · +0,3pp */
  delta: (v: number, unit: "%" | "pp" = "%") =>
    `${v > 0 ? "+" : ""}${unit === "pp" ? v.toFixed(1).replace(".", ",") : Math.round(v)}${unit}`,
}
