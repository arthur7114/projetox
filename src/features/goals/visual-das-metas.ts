import { unidadeDoWidget, type Widget } from "@shared/widgets/esquema"
import type { IdDaMeta, Somas } from "@/lib/conta/dados"
import { valorDe, type DefinicaoDaMetrica } from "@/lib/conta/metricas"

// O visual de Metas (PD-150 · contrato 07), na biblioteca de widgets: a cascata da meta principal (o desenho do William:
// Atual → Meta → MTD → Tendência → Previsão) e a variação por dia contra a meta (requisitos do William, página 6): o
// acumulado contra a linha reta da meta nas de volume, e o valor de cada dia contra o alvo nas de custo e taxa. O
// progresso de cada meta com o ritmo do mês está no cartão da meta (PD-171 · `cartao-da-meta.tsx`).

type Meta = { metrica: IdDaMeta; alvo: number }
type Dia = Somas & { dia: string }
export type Mes = { mes: string; dia: number; diasNoMes: number; fracao: number }

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]

/**
 * A meta Principal do mês (PD-213): a que a pessoa marcou; sem marca, a regra de antes (o resultado; sem meta dele, o
 * orçamento; sem os dois, a primeira).
 */
export function metaPrincipal<T extends Meta & { principal?: boolean }>(metas: T[]): T | undefined {
  return metas.find((m) => m.principal) ?? metas.find((m) => m.metrica === "leads") ?? metas.find((m) => m.metrica === "spend") ?? metas[0]
}

/** Os widgets das metas do mês; sem meta, nenhum (a tela convida a definir). A Principal vem primeiro. */
export function widgetsDasMetas(metas: Meta[], principalId: IdDaMeta | undefined, defs: Record<IdDaMeta, DefinicaoDaMetrica>, doMes: Somas, dias: Dia[], mes: Mes, moeda: string): Widget[] {
  if (!metas.length) return []
  const rotuloDoMes = `${MESES[Number(mes.mes.slice(5, 7)) - 1]}, até o dia ${mes.dia}`
  const casca = { moeda, fonte: "Meta Ads", periodo: { rotulo: rotuloDoMes } }
  const out: Widget[] = []
  // A cascata (Atual → Meta → Tendência → Previsão) só faz sentido no que acumula no mês: numa taxa ou num custo
  // médio, a Principal só abre os gráficos.
  const principal = metas.find((m) => m.metrica === principalId)
  if (principal && defs[principal.metrica].cumulativa) {
    const d = defs[principal.metrica]
    out.push({
      ...casca,
      tipo: "cascata_meta",
      titulo: `${d.meta ?? d.rotulo}: cascata da meta principal`,
      unidade: unidadeDoWidget(d.unidade),
      largura: 6,
      dados: { atual: valorDe(principal.metrica, doMes) ?? 0, meta: principal.alvo, diaDoMes: Math.max(1, mes.dia), diasNoMes: mes.diasNoMes, melhor: principal.metrica === "spend" ? "neutro" : "maior" },
    })
  }
  // O progresso de cada meta saiu daqui para o cartão da meta (PD-171): a régua com o ritmo, em cima dos visuais.
  const doMesDias = dias.filter((x) => x.dia >= mes.mes).sort((a, b) => a.dia.localeCompare(b.dia))
  if (doMesDias.length >= 2) {
    const emOrdem = principal ? [principal, ...metas.filter((m) => m !== principal)] : metas
    for (const m of emOrdem) {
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
  // Em número ímpar, o último ocupa a linha inteira (a grade não fica com meia linha vazia).
  const ultimo = out[out.length - 1]
  if (ultimo && out.length % 2 === 1) out[out.length - 1] = { ...ultimo, largura: 12 }
  return out
}
