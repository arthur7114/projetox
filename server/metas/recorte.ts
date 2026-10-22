import type { SupabaseClient } from "@supabase/supabase-js"

import { calcularPecas, leitorDaPessoa, type Valores } from "../dashboards/dados.js"
import type { Metrica, Peca, TIPOS_DE_CAMPANHA } from "../dashboards/pecas.js"
import { somarDias } from "../fontes/meta.js"
import type { Vocabulario } from "../ia/textos.js"

// O valor das metas por recorte e das métricas personalizadas (PD-213), pelo mesmo cálculo dos dashboards: cada meta
// vira uma peça de números com o filtro do recorte (o tipo de campanha da taxonomia ou do objetivo, e o "nome contém"),
// lida no mês até ontem (o dado da Meta Ads chega até ontem). A fórmula da personalizada roda aqui, sobre as somas.

export type Base = "investimento" | "resultados" | "impressoes" | "cliques" | "cliques_no_link" | "receita"
export type TipoDeCampanha = (typeof TIPOS_DE_CAMPANHA)[number]
export type Unidade = "int" | "brl" | "pct" | "x"

export type MetricaPersonalizada = {
  id: string
  nome: string
  a: Base
  operacao: "dividir" | "subtrair" | null
  b: Base | null
  unidade: Unidade
  maiorMelhor: boolean
  filtroTipo: TipoDeCampanha | null
  filtroNome: string | null
  arquivada: boolean
  metas: number
}

export type MetaPorRecorte = {
  id: string
  mes: string
  metrica: "spend" | "leads" | "cpl" | "roas" | "ctr" | "cpm" | null
  recorteTipo: TipoDeCampanha | null
  alvo: number
  atualizadaEm: string
  personalizada: MetricaPersonalizada | null
}

/** A métrica da meta na língua dos dashboards (server/dashboards/pecas.ts › METRICAS). */
const DA_META: Record<NonNullable<MetaPorRecorte["metrica"]>, Metrica> = { spend: "investimento", leads: "resultados", cpl: "custo", roas: "roas", ctr: "ctr", cpm: "cpm" }
const UNIDADE_DA_META: Record<NonNullable<MetaPorRecorte["metrica"]>, Unidade> = { spend: "brl", leads: "int", cpl: "brl", roas: "x", ctr: "pct", cpm: "brl" }

/** A conta da fórmula sobre as somas; `null` quando ela não fecha (divide por zero, sem dado). */
export function valorDaFormula(m: Pick<MetricaPersonalizada, "a" | "operacao" | "b" | "unidade">, v: Valores | null): number | null {
  if (!v) return null
  const a = v[m.a] ?? null
  if (a === null) return null
  if (!m.operacao || !m.b) return a
  const b = v[m.b] ?? null
  if (b === null) return null
  if (m.operacao === "subtrair") return a - b
  if (b === 0) return null
  return m.unidade === "pct" ? (a / b) * 100 : a / b
}

/** Se a métrica soma ao longo do mês (lida pelo ritmo), como investimento e resultado; razões não somam. */
export const cumulativa = (m: { operacao: MetricaPersonalizada["operacao"]; unidade: Unidade }) => m.operacao !== "dividir" && (m.unidade === "int" || m.unidade === "brl")

export type ValorDaMeta = MetaPorRecorte & {
  atual: number | null
  unidade: Unidade
  maiorMelhor: boolean
  cumulativa: boolean
  /** Quanto do mês já fechou (até ontem), para o ritmo das cumulativas. */
  fracao: number
  ate: string | null
}

const diasDoMes = (mes: string) => new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0)).getUTCDate()

/** O valor de cada meta no mês, até ontem; o mês que ainda não começou fica sem valor. */
export async function valoresDasMetas(db: SupabaseClient, empresa: string, vocabulario: Vocabulario, metas: MetaPorRecorte[], hoje: string): Promise<ValorDaMeta[]> {
  const ontem = somarDias(hoje, -1)
  const mes = metas[0]?.mes
  const fim = mes ? `${mes.slice(0, 8)}${String(diasDoMes(mes)).padStart(2, "0")}` : null
  const ate = mes && fim ? (ontem < mes ? null : ontem > fim ? fim : ontem) : null
  const pecas: Peca[] = metas.map((m) => {
    const p = m.personalizada
    const metricas: Metrica[] = p ? [p.a, ...(p.b ? [p.b] : [])] : [DA_META[m.metrica!]]
    const filtro = p ? { ...(p.filtroTipo ? { tipo: p.filtroTipo } : {}), ...(p.filtroNome ? { nomeContem: p.filtroNome } : {}) } : m.recorteTipo ? { tipo: m.recorteTipo } : {}
    return { id: m.id, tipo: "numeros", titulo: p?.nome ?? m.metrica!, largura: 12, metricas, dimensao: null, ordem: null, limite: null, filtro }
  })
  const dados = ate && mes && pecas.length ? await calcularPecas(pecas, leitorDaPessoa(db, empresa), vocabulario, { de: mes, ate }, null) : []
  const porId = new Map(dados.map((d) => [d.id, d]))
  const fechados = ate && mes ? Number(ate.slice(8, 10)) : 0
  return metas.map((m) => {
    const d = porId.get(m.id)
    // Só a peça de números da mídia (as de fonte têm outros nomes de métrica).
    const v = d && d.tipo === "numeros" && "atual" in d ? (d.atual as Valores) : null
    const p = m.personalizada
    const unidade = p ? p.unidade : UNIDADE_DA_META[m.metrica!]
    const atual = p ? valorDaFormula(p, v) : (v?.[DA_META[m.metrica!]] ?? null)
    return {
      ...m,
      atual,
      unidade,
      maiorMelhor: p ? p.maiorMelhor : !["spend", "cpl", "cpm"].includes(m.metrica!),
      cumulativa: p ? cumulativa(p) : m.metrica === "spend" || m.metrica === "leads",
      fracao: mes ? fechados / diasDoMes(mes) : 0,
      ate,
    }
  })
}
