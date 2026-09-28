import type { IntelligenceItem } from "@/mocks/intelligence"

/**
 * Critério de verificação de uma decisão (PD-031 · análise de usabilidade 2026-09-22).
 *
 * "Verificar em 26 set" sem dizer **o quê** deixava o acompanhamento sem fim: ninguém sabia o que
 * contaria como sucesso. O critério sai da própria regra que abriu o achado — a métrica, a janela e o
 * limite — porque é ela que vai reler o dado na data: dentro do limite, o achado se resolve; fora,
 * volta para "Precisa de ação" (`detection-rules.md` › Ciclo).
 * O nome da métrica é o do achado (`detection.metric`): "CPA de 7 dias…" na Norte, "CPL…" na clínica (Q35 A).
 */
const COST = /CPL|CPA|CPM|Investimento/i

function format(value: number, sample: string): string {
  if (sample.trim().startsWith("R$")) return `R$\u00a0${Math.round(value).toLocaleString("pt-BR")}`
  if (/x$/.test(sample.trim())) return `${value.toFixed(1).replace(".", ",")}x`
  if (/%$/.test(sample.trim())) return `${Number.isInteger(value) ? value : value.toFixed(1).replace(".", ",")}%`
  return value.toLocaleString("pt-BR")
}

export function verificationOf(i: IntelligenceItem): string {
  const d = i.detection
  const janela = d.window.startsWith("7d") ? " de 7 dias" : ""
  if (d.threshold === undefined) return `${d.metric}${janela} comparada com ${d.reference.replace(/ \(.*\)$/, "")} · hoje ${d.current}`
  const custo = COST.test(d.metric)
  return `${d.metric}${janela} em ${custo ? "até" : "pelo menos"} ${format(d.threshold, d.current)} (limite) · hoje ${d.current}`
}
