// CRM de exemplo e lead qualificado (PD-065). Só a Clínica Aurora tem CRM (RD Station CRM desde agosto): o funil de
// setembro vai do lead que o site e a mídia trazem à avaliação agendada (a "reunião" da clínica) e ao tratamento
// fechado (a venda). Os leads são os mesmos 465 do Início e de Desempenho; o custo é o mesmo investimento de mídia.
// A Norte não tem CRM: conectar uma conta entra em primeira sincronização (PD-043), sem número.

import { activeCompanyId, type CompanyId } from "@/mocks/companies"

export type CrmFunnel = {
  leads: number
  mql: number
  reunioes: number
  vendas: number
  /** Investimento de mídia do período (o mesmo do Início), para custo por reunião e por venda. */
  investimento: number
  /** Nome das etapas no CRM da empresa. */
  nomes: { reunioes: string; vendas: string; /** Uma reunião e uma venda no meio da frase: "avaliação" · "tratamento". */ reuniao: string; venda: string }
  /** Agosto, para comparar (o CRM foi conectado em agosto: há um mês fechado). */
  anterior?: { leads: number; mql: number; reunioes: number; vendas: number }
  /** Leads por campanha que chegaram à reunião: é daqui que sai "os leads da campanha X estão ruins". */
  porCampanha: { campanha: string; leads: number; reunioes: number }[]
}

const FUNIS: Record<CompanyId, CrmFunnel | null> = {
  norte: null,
  aurora: {
    leads: 465,
    mql: 290,
    reunioes: 140,
    vendas: 38,
    investimento: 18_600,
    nomes: { reunioes: "Avaliações agendadas", vendas: "Tratamentos fechados", reuniao: "avaliação", venda: "tratamento" },
    anterior: { leads: 505, mql: 318, reunioes: 158, vendas: 41 },
    porCampanha: [
      { campanha: "Pesquisa | Implante Dentário", leads: 124, reunioes: 55 },
      { campanha: "Leads | Implante Dentário", leads: 118, reunioes: 30 },
      { campanha: "Leads | Alinhadores Invisíveis", leads: 96, reunioes: 12 },
      { campanha: "Remarketing | Visitantes 30d", leads: 66, reunioes: 21 },
      { campanha: "Pesquisa | Marca Clínica Aurora", leads: 55, reunioes: 21 },
      { campanha: "Performance Max | Clareamento", leads: 6, reunioes: 1 },
    ],
  },
}

/** Funil do CRM de exemplo da empresa ativa: existe só com a conta do seed conectada (quem chama confere a conexão). */
export const crmFunnel: CrmFunnel | null = FUNIS[activeCompanyId]

/** Critério de lead qualificado (MQL) da empresa: de onde vem e a regra em uma frase. Sem critério, MQL não existe. */
export type MqlCriterion = { origem: "Formulário do site" | "CRM"; regra: string; /** Definido nesta sessão: conta a partir do próximo lead. */ novo?: boolean }

export const MQL_SEED: Record<CompanyId, MqlCriterion | null> = {
  norte: null,
  aurora: { origem: "Formulário do site", regra: "Escolheu o tratamento e a unidade no formulário" },
}
