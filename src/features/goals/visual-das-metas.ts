import { unidadeDoWidget, type Melhor, type Widget } from "@shared/widgets/esquema"
import type { IdDaMeta, Somas } from "@/lib/conta/dados"
import { valorDe, type DefinicaoDaMetrica } from "@/lib/conta/metricas"

// O visual de Metas (PD-150 · contrato 07), na biblioteca de widgets: a cascata da meta principal (o desenho do William:
// Atual → Meta → MTD → Tendência → Previsão), o progresso de cada meta com o ritmo do mês, e a variação por dia contra a
// meta (requisitos do William, página 6): o acumulado contra a linha reta da meta nas de volume, e o valor de cada dia
// contra o alvo nas de custo e taxa.

type Meta = { metrica: IdDaMeta; alvo: number }
type Dia = Somas & { dia: string }
export type Mes = { mes: string; dia: number; diasNoMes: number; fracao: number }

const melhorDe = (d: DefinicaoDaMetrica): Melhor => (d.id === "spend" ? "neutro" : d.maiorMelhor ? "maior" : "menor")
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]

/** Os widgets das metas do mês; sem meta, nenhum (a tela convida a definir). */
export function widgetsDasMetas(metas: Meta[], defs: Record<IdDaMeta, DefinicaoDaMetrica>, doMes: Somas, dias: Dia[], mes: Mes, moeda: string): Widget[] {
  if (!metas.length) return []
  const rotuloDoMes = `${MESES[Number(mes.mes.slice(5, 7)) - 1]}, até o dia ${mes.dia}`
  const casca = { moeda, fonte: "Meta Ads", periodo: { rotulo: rotuloDoMes } }
  const out: Widget[] = []
  // A principal da cascata: o resultado; sem meta dele, o orçamento.
  const principal = metas.find((m) => m.metrica === "leads") ?? metas.find((m) => m.metrica === "spend")
  if (principal) {
    const d = defs[principal.metrica]
    out.push({
      ...casca,
      tipo: "cascata_meta",
      titulo: `${d.meta ?? d.rotulo}: cascata da meta`,
      unidade: unidadeDoWidget(d.unidade),
      largura: 6,
      dados: { atual: valorDe(principal.metrica, doMes) ?? 0, meta: principal.alvo, diaDoMes: Math.max(1, mes.dia), diasNoMes: mes.diasNoMes, melhor: principal.metrica === "spend" ? "neutro" : "maior" },
    })
  }
  out.push({
    ...casca,
    tipo: "progresso_meta",
    titulo: "Progresso de cada meta",
    largura: principal ? 6 : 12,
    dados: {
      itens: metas.slice(0, 8).map((m) => {
        const d = defs[m.metrica]
        return { rotulo: d.meta ?? d.rotulo, atual: valorDe(m.metrica, doMes), meta: m.alvo, unidade: unidadeDoWidget(d.unidade), melhor: melhorDe(d), ...(d.cumulativa ? { ritmo: mes.fracao } : {}) }
      }),
    },
  })
  const doMesDias = dias.filter((x) => x.dia >= mes.mes).sort((a, b) => a.dia.localeCompare(b.dia))
  if (doMesDias.length >= 2) {
    for (const m of metas) {
      const d = defs[m.metrica]
      if (d.cumulativa) {
        // O acumulado do mês contra a linha reta até a meta, com a projeção (investimento contra o orçamento, resultado
        // contra a meta).
        let soma = 0
        const acumulado = doMesDias.map((x) => (soma += valorDe(m.metrica, x) ?? 0))
        out.push({ ...casca, tipo: "ritmo_meta", titulo: `${d.meta ?? d.rotulo} por dia, contra a meta`, unidade: unidadeDoWidget(d.unidade), largura: 6, dados: { categorias: doMesDias.map((x) => x.dia), acumulado, meta: m.alvo, diasNoMes: mes.diasNoMes } })
      } else {
        out.push({
          ...casca,
          tipo: "linha",
          titulo: `${d.rotulo} por dia, contra a meta`,
          unidade: unidadeDoWidget(d.unidade),
          largura: 6,
          dados: { categorias: doMesDias.map((x) => x.dia), series: [{ rotulo: d.rotulo, valores: doMesDias.map((x) => valorDe(m.metrica, x)) }], meta: m.alvo },
        })
      }
    }
  }
  return out
}
