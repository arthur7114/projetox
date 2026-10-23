import { haQuanto } from "@/features/integrations/conexoes-dados"
import { AGENTES_DA_MIDIA, type AgenteDaMidia } from "@/features/performance/midia-real-textos"
import type { Achado } from "@/lib/conta/dados"
import { formatar, metricas, REGRAS, type IdDaMetrica, type Unidade } from "@/lib/conta/metricas"
import { diaCurto } from "@/lib/conta/periodo"
import type { Vocabulario } from "@/lib/conta/tipos"

// Textos dos achados da empresa real (fase 3 · PD-083): o banco guarda números (detection-rules), a tela escreve a
// frase. Sem interpretação nem recomendação por IA até a fase 4 (Q80 A): só a detecção e o dado (PD-016).

export const ROTULO_DO_GRUPO = { action: "Precisa de ação", know: "Para saber", opportunity: "Oportunidades" } as const
export const ROTULO_DA_SEVERIDADE = { high: "Alta", medium: "Média", info: "Para saber", opportunity: "Oportunidade" } as const
export const ORDEM_DA_SEVERIDADE = { high: 0, medium: 1, info: 2, opportunity: 3 } as const

export const nomeDaRegra = (id: string) => REGRAS.find((r) => r.id === id)?.nome ?? id

/** Vivos (fora resolvidos e adiados), do mais grave ao menos, e do mais recente ao mais antigo. */
export function emOrdem(achados: Achado[]): Achado[] {
  return [...achados].sort((a, b) => ORDEM_DA_SEVERIDADE[a.severidade] - ORDEM_DA_SEVERIDADE[b.severidade] || b.abertoEm.localeCompare(a.abertoEm))
}

const dia = (iso: string) => diaCurto(iso.slice(0, 10))
export const desde = (a: Achado) => `desde ${dia(a.abertoEm)}`

function numero(a: Achado, chave: "atual" | "referencia" | "esperado" | "projecao", moeda: string, unidade?: Unidade) {
  const v = a.evidencia[chave]
  const u = unidade ?? a.evidencia.unidade ?? "int"
  return typeof v === "number" ? formatar(u, v, moeda) : "—"
}

/** O nome da métrica; o achado de meta por recorte (G4 · G5) traz o nome da meta na evidência ("Orçamento · só vendas"). */
const rotuloDaMetrica = (a: Achado, vocabulario: Vocabulario) =>
  (typeof a.evidencia.rotulo === "string" ? a.evidencia.rotulo : null) ?? metricas(vocabulario)[a.metrica as IdDaMetrica]?.rotulo ?? a.metrica

/** A linha de dado do achado ("CPA R$ 100,00 nos últimos 7 dias vs R$ 50,00 nos 7 anteriores"). */
export function dadoDoAchado(a: Achado, vocabulario: Vocabulario, moeda: string): string {
  const r = rotuloDaMetrica(a, vocabulario)
  const n = (k: "atual" | "referencia" | "esperado" | "projecao", u?: Unidade) => numero(a, k, moeda, u)
  switch (a.regra) {
    case "D1":
    case "D2":
    case "D3":
      return `${r} ${n("atual")} nos últimos 7 dias vs ${n("referencia")} nos 7 anteriores`
    case "G1":
      return a.metrica === "leads" ? `${n("atual")} até ontem, ${n("esperado")} esperado no ritmo da meta de ${n("referencia")}` : `${r} ${n("atual")} no mês, meta ${n("referencia")}`
    case "G2":
      return `${r} ${n("atual")} nos últimos 7 dias, meta ${n("referencia")}`
    case "G3":
      return `${n("atual")} até ontem, meta ${n("referencia")}`
    case "G4":
    case "G5":
      if (typeof a.evidencia.projecao === "number") return `${r} ${n("atual")} até ontem, projeção de ${n("projecao")} no mês para uma meta de ${n("referencia")}`
      return typeof a.evidencia.esperado === "number"
        ? `${r} ${n("atual")} até ontem, ${n("esperado")} esperado no ritmo da meta de ${n("referencia")}`
        : `${r} ${n("atual")} no mês, meta ${n("referencia")}`
    case "B1":
      return `${n("atual")} investidos até ontem, projeção de ${n("projecao")} no mês para um orçamento de ${n("referencia")}`
    case "B2":
      return `${n("atual")} investidos até ontem, ${n("esperado")} esperado no ritmo do orçamento de ${n("referencia")}`
    case "Q1":
      return `última sincronização ${haQuanto(String(a.evidencia.ultima ?? ""))}`
    case "Q2":
      return a.evidencia.sincronizadaAte ? `os dados param em ${diaCurto(String(a.evidencia.sincronizadaAte))}` : "sem dado importado"
    case "Q3":
      return a.evidencia.primeiroDia ? `primeiro dia com dado: ${diaCurto(String(a.evidencia.primeiroDia))}` : "a conta ainda não tem dia com dado"
    default:
      return ""
  }
}

/**
 * O critério de quando a decisão deu certo (PD-031 · Em acompanhamento): o limite da regra ou a meta, contra o valor
 * de hoje ("CPA de 7 dias ≤ R$ 60,00 (limite da regra) · hoje R$ 100,00").
 */
export function criterioDoAchado(a: Achado, vocabulario: Vocabulario, moeda: string): string | null {
  const e = a.evidencia
  const r = rotuloDaMetrica(a, vocabulario)
  const u = e.unidade ?? "int"
  const hoje = typeof e.atual === "number" ? ` · hoje ${formatar(u, e.atual, moeda)}` : ""
  if (typeof e.referencia !== "number") return null
  switch (a.regra) {
    case "D1":
      return `${r} de 7 dias ≥ ${formatar(u, e.referencia * 0.8, moeda)} (limite da regra)${hoje}`
    case "D2":
      return `${r} de 7 dias ≤ ${formatar(u, e.referencia * 1.2, moeda)} (limite da regra)${hoje}`
    case "G2":
      return `${r} de 7 dias ≤ ${formatar(u, e.referencia, moeda)} (meta)${hoje}`
    case "G1":
      return a.metrica === "leads" && typeof e.esperado === "number" ? `${r} no ritmo da meta de ${formatar(u, e.referencia, moeda)}${hoje}` : `${r} ≥ ${formatar(u, e.referencia, moeda)} (meta)${hoje}`
    case "B1":
      return `projeção do mês ≤ ${formatar("brl", e.referencia * 1.1, moeda)} (limite da regra)${typeof e.projecao === "number" ? ` · hoje ${formatar("brl", e.projecao, moeda)}` : ""}`
    case "G4":
      if (typeof e.projecao === "number") return `projeção do mês ≤ ${formatar(u, e.referencia, moeda)} (meta) · hoje ${formatar(u, e.projecao, moeda)}`
      return typeof e.esperado === "number"
        ? `${r} no ritmo da meta de ${formatar(u, e.referencia, moeda)}${hoje}`
        : `${r} ${typeof e.limite === "number" && e.limite > 0 ? "≤" : "≥"} ${formatar(u, e.referencia, moeda)} (meta)${hoje}`
    default:
      return null
  }
}

/** Para onde "Investigar" leva: a campanha do achado, Metas (a meta por recorte) ou o Desempenho da conta. */
export const destinoDoAchado = (a: Achado) =>
  a.nivel === "campanha" ? `/performance/campaigns/${encodeURIComponent(a.entidadeId)}` : a.nivel === "fonte" ? "/integrations" : a.metrica.startsWith("recorte:") ? "/goals" : "/performance"

/**
 * O agente do Marketing OS que parte do achado (PD-085 · PD-090): o de criativos quando a regra mediu o CTR (o anúncio
 * cansou), o de mídia paga para custo, resultado e ritmo do orçamento. Achado de fonte (Q1 a Q3) não tem agente: o
 * caminho é Integrações.
 */
export function agenteDoAchado(a: Achado): AgenteDaMidia | null {
  if (a.regra.startsWith("Q") || a.nivel === "fonte") return null
  return AGENTES_DA_MIDIA.find((x) => x.id === (a.metrica === "ctr" ? "creative" : "media-plan")) ?? null
}

