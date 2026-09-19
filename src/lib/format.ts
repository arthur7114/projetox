const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
const brlCompact = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 0 })
const int = new Intl.NumberFormat("pt-BR")

export const fmt = {
  brl: (v: number) => brl.format(v),
  brlCompact: (v: number) => brlCompact.format(v),
  int: (v: number) => int.format(v),
  pct: (v: number, digits = 1) => `${v.toFixed(digits).replace(".", ",")}%`,
  multiple: (v: number) => `${v.toFixed(1).replace(".", ",")}x`,
  /** Δ com sinal: +12% · -4% · +0,3pp */
  delta: (v: number, unit: "%" | "pp" = "%") =>
    `${v > 0 ? "+" : ""}${unit === "pp" ? v.toFixed(1).replace(".", ",") : Math.round(v)}${unit}`,
}
