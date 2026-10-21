// Rótulos da Meta Ads em português (PD-023) para as telas da empresa real (fase 3 · PD-083).

/** effective_status da Meta → status da tabela. Sem status (o nome veio só nas métricas): arquivada ou excluída. */
export function statusDaMeta(s: string | null): { rotulo: string; ativa: boolean } {
  switch (s) {
    case "ACTIVE":
      return { rotulo: "Ativa", ativa: true }
    case "PAUSED":
    case "CAMPAIGN_PAUSED":
    case "ADSET_PAUSED":
      return { rotulo: "Pausada", ativa: false }
    case "IN_PROCESS":
    case "PENDING_REVIEW":
    case "PREAPPROVED":
      return { rotulo: "Em análise", ativa: false }
    case "WITH_ISSUES":
    case "DISAPPROVED":
    case "PENDING_BILLING_INFO":
      return { rotulo: "Com problema", ativa: false }
    default:
      return { rotulo: "Arquivada", ativa: false }
  }
}

const OBJETIVOS: Record<string, string> = {
  OUTCOME_SALES: "Vendas",
  OUTCOME_LEADS: "Cadastros",
  OUTCOME_TRAFFIC: "Tráfego",
  OUTCOME_ENGAGEMENT: "Engajamento",
  OUTCOME_AWARENESS: "Reconhecimento",
  OUTCOME_APP_PROMOTION: "Promoção do app",
  CONVERSIONS: "Conversões",
  LINK_CLICKS: "Tráfego",
  LEAD_GENERATION: "Cadastros",
}

export const objetivoDaMeta = (o: string | null) => (o ? (OBJETIVOS[o] ?? "Outro") : null)

export const NIVEL = { campanha: "campanha", conjunto: "conjunto", anuncio: "anúncio" } as const

/**
 * Os agentes do Marketing OS que partem de uma campanha ou de um achado de mídia (ids do catálogo · PD-085 · PD-090):
 * o de mídia paga para orçamento, leilão e resultado; o de criativos quando o problema é o anúncio (CTR).
 */
export const AGENTES_DA_MIDIA = [
  { id: "media-plan", nome: "Analista de mídia paga" },
  { id: "creative", nome: "Analista de criativos" },
] as const

export type AgenteDaMidia = (typeof AGENTES_DA_MIDIA)[number]

/** "Conversões" → "conversão", "Leads" → "lead", "Conversas" → "conversa" (a contagem de 1). */
const singular = (s: string) => (s.endsWith("ões") ? `${s.slice(0, -3)}ão` : s.endsWith("s") ? s.slice(0, -1) : s)
/** "Compras" vira "compras"; sigla e nome com maiúscula no meio ("ThruPlays") ficam como estão. */
export const minuscula = (s: string) => (/[A-Z]/.test(s.slice(1)) ? s : s.charAt(0).toLowerCase() + s.slice(1))

/**
 * A frase de dado embaixo do título (direção visual de 20/10 › 3.8): o investimento, o resultado e o custo de cada um,
 * e o custo contra a comparação do topo quando há. Número antes do adjetivo; nunca explica a tela.
 * "Investimento de R$ 2.435 e 20 conversões a R$ 122 cada (CPA +22% vs período anterior)."
 */
export function resumoDoPeriodo(p: {
  investimento: string
  resultado: number
  rotuloDoResultado: string
  custo: string
  rotuloDoCusto: string
  deltaDoCusto: string | null
  comparacao: string | null
}): string {
  if (p.resultado <= 0) return `Investimento de ${p.investimento}, sem ${minuscula(p.rotuloDoResultado)} no período.`
  const nome = minuscula(p.resultado === 1 ? singular(p.rotuloDoResultado) : p.rotuloDoResultado)
  const delta = p.deltaDoCusto && p.comparacao ? ` (${p.rotuloDoCusto} ${p.deltaDoCusto} ${p.comparacao})` : ""
  return `Investimento de ${p.investimento} e ${p.resultado.toLocaleString("pt-BR")} ${nome} a ${p.custo} cada${delta}.`
}

/** "1 campanha pede ação." · "3 campanhas pedem ação." */
export const pedemAcao = (n: number, nome = "campanha") => (n <= 0 ? "" : n === 1 ? `1 ${nome} pede ação.` : `${n} ${nome}s pedem ação.`)
