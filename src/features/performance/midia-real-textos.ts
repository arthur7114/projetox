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
