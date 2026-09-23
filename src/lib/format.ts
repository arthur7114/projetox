const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
const brlCompact = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 0 })
const brlCentavos = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 })
const int = new Intl.NumberFormat("pt-BR")

/** Número de um Δ do seed ("+12%" · "−4%" · "-4%" · "+0,1pp"), aceitando os dois sinais de menos. */
export const parseDelta = (d: string): number => Number(d.replace("−", "-").replace("%", "").replace("pp", "").replace(",", "."))

export const fmt = {
  brl: (v: number) => brl.format(v),
  brlCompact: (v: number) => brlCompact.format(v),
  /** Com centavos, para valor unitário ("R$ 0,45 por crédito"): em reais inteiros, 0,45 e 0,50 seriam o mesmo. */
  brlCentavos: (v: number) => brlCentavos.format(v),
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
  /** Δ com sinal: +12% · −4% · +0,3pp. O sinal de menos é o tipográfico (U+2212), o mesmo dos textos do seed. */
  delta: (v: number, unit: "%" | "pp" = "%") => {
    const n = unit === "pp" ? Math.abs(v).toFixed(1).replace(".", ",") : `${Math.abs(Math.round(v))}`
    const zero = unit === "pp" ? n === "0,0" : n === "0"
    return `${zero ? "" : v > 0 ? "+" : "−"}${n}${unit}`
  },
}
