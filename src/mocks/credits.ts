// Créditos de IA (PD-057 · PRD § 22). O PRD deixa em aberto o valor do crédito, o consumo por agente e a regra de
// renovação (§ 22 · § 39): os custos abaixo são proporcionais ao trabalho de cada execução e foram confirmados pelo usuário.
// O saldo é da conta: o plano é do espaço de trabalho (PD-053) e as duas empresas gastam da mesma franquia, por isso
// o histórico de setembro soma o seed da Norte e o da Clínica Aurora.
//
// Gasta crédito o que a IA escreve: a resposta do Perguntar à IA, a execução de um agente do Marketing OS e a
// execução de uma rotina (que é uma pergunta ou um agente numa agenda · PD-027). Relatórios, achados, metas e
// dashboards são montados a partir do dado, por regra, e não gastam.

import { findAgent, recentRunsFor, type AgentId, type RecentRun } from "@/mocks/agents"
import { COMPANIES, type CompanyId } from "@/mocks/companies"
import { routinesFor, type Routine } from "@/mocks/routines"
import { HOJE, PLANO } from "@/mocks/team"

export type Funcionalidade = "perguntar" | "agentes" | "rotinas" | "dashboards"
export const FUNCIONALIDADES: { id: Funcionalidade; nome: string }[] = [
  { id: "rotinas", nome: "Resumos da IA" },
  { id: "agentes", nome: "Marketing OS" },
  { id: "perguntar", nome: "Perguntar à IA" },
  { id: "dashboards", nome: "Criar dashboard" },
]

/** Uma resposta do Perguntar à IA. */
export const CUSTO_RESPOSTA = 1
/** Um dashboard gerado por prompt (PD-066): a régua "análise" da PD-058. Refazer gasta de novo; salvar não gasta. */
export const CUSTO_DASHBOARD = 5
/**
 * Uma entrega de agente (a primeira, refazer ou ajustar): mais dado lido e mais texto escrito, mais caro. As perguntas
 * que o agente faz antes de entregar não gastam (PD-058). Os cinco primeiros foram confirmados pelo usuário (PD-057);
 * os do catálogo do PRD (PD-058) seguem a mesma régua, também confirmada: 3 texto curto · 5 análise · 8 plano ·
 * 10 peças · 12 apresentação · 15 plano de marketing.
 */
export const CUSTO_AGENTE: Record<AgentId, number> = {
  creative: 5,
  landing: 5,
  "media-plan": 8,
  content: 3,
  tracking: 3,
  "campaign-plan": 8,
  "content-plan": 5,
  "growth-plan": 8,
  "offer-review": 5,
  commerce: 5,
  crm: 3,
  "report-builder": 5,
  "results-deck": 12,
  "marketing-plan": 15,
  "campaign-deck": 12,
  "sales-proposal": 12,
  "exec-diagnosis": 12,
  "ad-images": 10,
  "social-pieces": 10,
  "creative-variations": 8,
  "design-brief": 3,
}
/** A rotina custa o que custa quem a executa: o Copiloto (uma resposta) ou o agente. */
export const custoRotina = (r: Pick<Routine, "agentId">) => (r.agentId ? CUSTO_AGENTE[r.agentId] : CUSTO_RESPOSTA)

/** Franquia do plano Performance (PRD § 29), renovada no dia 1. */
export const FRANQUIA = PLANO.creditosIA
/** Saldo baixo: um quinto da franquia. */
export const SALDO_BAIXO = 60
export const RENOVA_EM = "1 out"
export const MES = "setembro"
/**
 * Preço do crédito (PD-059): o PRD deixa em aberto o valor do crédito e o preço dos pacotes (§ 22 · § 39). R$ 0,50 no
 * pacote de 100, com 10% e 20% de desconto nos maiores. Na plataforma o crédito é a unidade; o real só aparece na compra.
 */
export type Pacote = { creditos: number; preco: number }
export const PACOTES: Pacote[] = [
  { creditos: 100, preco: 50 },
  { creditos: 300, preco: 135 },
  { creditos: 500, preco: 200 },
]
/** Preço de um crédito no pacote: R$ 0,50 · R$ 0,45 · R$ 0,40. */
export const precoPorCredito = (p: Pacote) => p.preco / p.creditos

/** "1 crédito" · "5 créditos". */
export const creditos = (n: number) => `${new Intl.NumberFormat("pt-BR").format(n)} ${Math.abs(n) === 1 ? "crédito" : "créditos"}`

/** Execuções por mês de cada agenda. "A cada hora" não tem conta fixa: confere o dado sem IA e só gasta quando avisa. */
const POR_MES: Record<string, number> = { "Diária · 07:30": 30, "Toda segunda · 08:00": 4, "Toda sexta · 18:00": 4, "Dia 1 · 09:00": 1 }
export const execucoesNoMes = (schedule: string): number | null => POR_MES[schedule] ?? null

export type Lancamento = {
  id: string
  /** franquia e recarga entram; consumo sai; ajuste (Dados de exemplo) move o saldo sem ser uso. */
  kind: "franquia" | "recarga" | "consumo" | "ajuste"
  /** Positivo entra, negativo sai. */
  amount: number
  /** "21 set · 07:30"; o que acontece na sessão, "21 set · agora". */
  when: string
  /** O que gastou ou entrou: a rotina, a pergunta, o agente, o pacote. */
  title: string
  feature?: Funcionalidade
  company?: CompanyId
  /** Recarga: quanto foi pago, em reais (PD-059). */
  valor?: number
  /** Quem: a pessoa, "agenda" (rotina no horário marcado), o plano ou "Dados de exemplo". */
  by: string
}

/** Quem executa pela agenda: a rotina roda sozinha, no horário marcado (o mesmo "pela agenda" de Relatórios). */
export const AGENDA = "agenda"
export const AGORA = `${HOJE} · agora`

/** "21 set · 09:20" → "hoje, 09:20"; "20 set · 17:40" → "ontem, 17:40"; "12 set · 08:05" → "12 set, 08:05"; a franquia, "1 set". */
export function quandoCurto(when: string): string {
  if (/agora/.test(when)) return "agora"
  const m = when.match(/^(\d{1,2}) set · (\d{2}:\d{2})$/)
  if (!m) return when
  const dia = Number(m[1])
  if (m[2] === "00:00") return `${dia} set`
  return dia === 21 ? `hoje, ${m[2]}` : dia === 20 ? `ontem, ${m[2]}` : `${dia} set, ${m[2]}`
}

export type Saldo = {
  total: number
  /** O que resta da franquia do mês: gasta primeiro, porque não passa para o mês seguinte. */
  franquia: number
  /** O que resta do que foi comprado: passa para o mês seguinte. */
  comprados: number
  /** Tudo o que entrou no mês (franquia, recargas e ajustes para cima): a régua da barra. */
  entradas: number
  /** Consumo do mês (sem ajustes). */
  usados: number
  /** Ajustes para baixo (Dados de exemplo). */
  ajustado: number
}

/** Saldo a partir do histórico (mais recente primeiro): a franquia é gasta antes do comprado. */
export function saldoDe(lancamentos: Lancamento[]): Saldo {
  let franquia = 0
  let comprados = 0
  let entradas = 0
  let usados = 0
  let ajustado = 0
  for (const l of [...lancamentos].reverse()) {
    if (l.amount >= 0) {
      if (l.kind === "franquia") franquia += l.amount
      else comprados += l.amount
      entradas += l.amount
      continue
    }
    const gasto = -l.amount
    if (l.kind === "consumo") usados += gasto
    else ajustado += gasto
    const daFranquia = Math.min(franquia, gasto)
    franquia -= daFranquia
    comprados = Math.max(0, comprados - (gasto - daFranquia))
  }
  return { total: franquia + comprados, franquia, comprados, entradas, usados, ajustado }
}

/**
 * O lançamento que levou o saldo ao limite, enquanto ele durar: "esgotado" com saldo zero e "baixo" até 60 (PRD § 31).
 * Uma compra que devolve o saldo acima do limite encerra o aviso; cair de novo é outro aviso.
 */
export function alertaDe(lancamentos: Lancamento[]): { kind: "baixo" | "esgotado"; lancamento: Lancamento } | null {
  let total = 0
  let baixo: Lancamento | null = null
  let esgotado: Lancamento | null = null
  for (const l of [...lancamentos].reverse()) {
    const antes = total
    total += l.amount
    if (total > SALDO_BAIXO) baixo = null
    else if (antes > SALDO_BAIXO) baixo = l
    if (total > 0) esgotado = null
    else if (antes > 0) esgotado = l
  }
  if (total <= 0 && esgotado) return { kind: "esgotado", lancamento: esgotado }
  if (total <= SALDO_BAIXO && baixo) return { kind: "baixo", lancamento: baixo }
  return null
}

/** Consumo do mês por chave (funcionalidade, pessoa ou empresa), maior primeiro. */
export function consumoPor<K extends string>(lancamentos: Lancamento[], chave: (l: Lancamento) => K | undefined): [K, number][] {
  const soma = new Map<K, number>()
  for (const l of lancamentos) {
    if (l.kind !== "consumo") continue
    const k = chave(l)
    if (k !== undefined) soma.set(k, (soma.get(k) ?? 0) - l.amount)
  }
  return [...soma.entries()].sort((a, b) => b[1] - a[1])
}

// ─── Histórico de setembro (seed) ────────────────────────────────────────────────────────────────────────────────
// Montado das próprias rotinas, execuções de agente e conversas do seed das duas empresas, para o consumo concordar
// com o que as telas mostram. Hoje é 21 set (segunda), 07:45; as horas "de hoje" do seed seguem como estão.

const SET = (d: number, hm: string) => `${d} set · ${hm}`
const chave = (when: string) => {
  const m = when.match(/^(\d{1,2}) set · (\d{2}):(\d{2})$/)
  return m ? Number(m[1]) * 1e4 + Number(m[2]) * 100 + Number(m[3]) : 0
}

/** Execuções de setembro até hoje pela agenda; "a cada hora" gastou só nos avisos (o último é o `lastRun`). */
function execucoesAteHoje(r: Routine): string[] {
  switch (r.schedule) {
    case "Diária · 07:30":
      return Array.from({ length: 21 }, (_, i) => SET(i + 1, "07:30"))
    case "Toda segunda · 08:00":
      return [SET(7, "08:00"), SET(14, "08:00")]
    case "Toda sexta · 18:00":
      return [SET(4, "18:00"), SET(11, "18:00"), SET(18, "18:00")]
    case "Dia 1 · 09:00":
      return [SET(1, "09:00")]
    default:
      return r.lastRun ? [r.lastRun] : []
  }
}

/** Quem executou cada agente do seed (execuções recentes do Marketing OS). */
const QUEM_EXECUTOU: Record<string, string> = { r1: "Agência Norte", r2: "Arthur Brito", r3: "Marina Souza", ar1: "Helena Prado", ar2: "Arthur Brito" }

/** "hoje, 09:20" → "21 set · 09:20"; "12 set, 11:05" → "12 set · 11:05". */
function quandoDoAgente(r: RecentRun): string {
  const [dia, hm] = r.when.split(", ")
  return SET(dia === "hoje" ? 21 : dia === "ontem" ? 20 : Number(dia.replace(/\D/g, "")), hm)
}

/** Perguntas respondidas no mês: as conversas salvas do seed (ask.ts › THREADS) e as que não foram salvas. */
const PERGUNTAS: { company: CompanyId; by: string; when: string; q: string }[] = [
  { company: "norte", by: "Arthur Brito", when: SET(21, "09:12"), q: "por que o CPA subiu?" },
  { company: "norte", by: "Arthur Brito", when: SET(20, "17:40"), q: "onde está o gargalo do funil?" },
  { company: "norte", by: "Marina Souza", when: SET(18, "10:20"), q: "quais campanhas estão acima da meta de CPA?" },
  { company: "norte", by: "Agência Norte", when: SET(16, "15:30"), q: "onde o ROAS caiu?" },
  { company: "norte", by: "Marina Souza", when: SET(14, "09:05"), q: "o que mudou esta semana?" },
  { company: "norte", by: "Arthur Brito", when: SET(12, "08:05"), q: "estou atingindo minhas metas?" },
  { company: "norte", by: "Agência Norte", when: SET(10, "11:45"), q: "vou estourar o orçamento do mês?" },
  { company: "aurora", by: "Arthur Brito", when: SET(21, "08:50"), q: "onde a página perde lead?" },
  { company: "aurora", by: "Helena Prado", when: SET(19, "19:40"), q: "por que os leads caíram?" },
  { company: "aurora", by: "Helena Prado", when: SET(15, "20:10"), q: "vou bater a meta de leads?" },
  { company: "aurora", by: "Arthur Brito", when: SET(12, "08:10"), q: "estou atingindo minhas metas?" },
  { company: "aurora", by: "Helena Prado", when: SET(8, "18:30"), q: "o que mudou esta semana?" },
]

export function lancamentosIniciais(): Lancamento[] {
  const out: Lancamento[] = []
  for (const c of COMPANIES) {
    for (const r of routinesFor(c.id)) {
      for (const when of execucoesAteHoje(r)) out.push({ id: `s-${r.id}-${chave(when)}`, kind: "consumo", amount: -custoRotina(r), when, title: r.name, feature: "rotinas", company: c.id, by: AGENDA })
    }
    for (const r of recentRunsFor(c.id)) {
      const when = quandoDoAgente(r)
      out.push({ id: `s-${r.id}`, kind: "consumo", amount: -CUSTO_AGENTE[r.agent], when, title: `${findAgent(r.agent)?.name ?? r.agent} · ${r.entity}`, feature: "agentes", company: c.id, by: QUEM_EXECUTOU[r.id] ?? "Arthur Brito" })
    }
  }
  PERGUNTAS.forEach((p, i) => out.push({ id: `s-q${i}`, kind: "consumo", amount: -CUSTO_RESPOSTA, when: p.when, title: `“${p.q}”`, feature: "perguntar", company: p.company, by: p.by }))
  out.sort((a, b) => chave(b.when) - chave(a.when))
  return [...out, { id: "s-franquia", kind: "franquia", amount: FRANQUIA, when: SET(1, "00:00"), title: `Franquia de ${MES}`, by: `Plano ${PLANO.nome}` }]
}
