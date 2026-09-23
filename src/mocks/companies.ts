// Empresas do espaço de trabalho (PD-040 · PD-041 · PD-042). O protótipo tem duas: a Norte, um
// e-commerce de vestuário, e a Clínica Aurora, que vive de lead e não tem loja. Trocar de empresa
// troca todos os números (T12): cada módulo de `src/mocks` escolhe o seed da empresa ativa quando carrega.
//
// A empresa ativa é lida uma vez, na carga. Trocar grava a escolha e recarrega a página (`switchCompany`):
// o seed de cada módulo é constante durante a sessão, e nenhuma tela mistura números de duas empresas.

export type CompanyId = "norte" | "aurora"

export type Company = {
  id: CompanyId
  name: string
  /** Segmento na linha do seletor e em Configurações. */
  segment: string
  /** Loja conectável (Shopify · Nuvemshop). Sem loja não há receita: E-commerce mostra "nenhuma loja conectada"
   *  e o ROAS sai de Desempenho em vez de aparecer como 0,0x. */
  hasStore: boolean
  /** Visão do Início quando a lembrada não se aplica à empresa (ex.: E-commerce numa empresa sem loja). */
  defaultView: "ecommerce" | "marketing" | "vendas" | "demanda"
  /** Papel de quem está logado nesta empresa (o mesmo usuário tem papéis diferentes em cada uma). */
  role: string
  /** Plano da empresa (PRD § 13 · hipótese): define a franquia de créditos e o que o Marketing OS libera (PD-046). */
  plan: Plan
}

export type Plan = "Estruturação" | "Crescimento" | "Performance"
export const PLANS: Plan[] = ["Estruturação", "Crescimento", "Performance"]
/** Franquia mensal de créditos de IA por plano — hipótese de trabalho do PRD (100 · 200 · 300). */
export const PLAN_CREDITS: Record<Plan, number> = { Estruturação: 100, Crescimento: 200, Performance: 300 }

export const COMPANIES: Company[] = [
  { id: "norte", name: "Norte", segment: "Vestuário · loja própria", hasStore: true, defaultView: "ecommerce", role: "Proprietário", plan: "Crescimento" },
  { id: "aurora", name: "Clínica Aurora", segment: "Odontologia · 3 unidades", hasStore: false, defaultView: "demanda", role: "Administrador", plan: "Estruturação" },
]

/** Chave da empresa ativa. Tem o prefixo do protótipo, então "Restaurar dados de exemplo" volta à Norte. */
export const COMPANY_KEY = "growthco:v1:empresa"

function stored(): CompanyId {
  try {
    const v = JSON.parse(localStorage.getItem(COMPANY_KEY) ?? "null")
    return COMPANIES.some((c) => c.id === v) ? (v as CompanyId) : "norte"
  } catch {
    return "norte"
  }
}

export const activeCompanyId: CompanyId = stored()
export const activeCompany: Company = COMPANIES.find((c) => c.id === activeCompanyId) ?? COMPANIES[0]
export const findCompany = (id: string) => COMPANIES.find((c) => c.id === id)

/**
 * Para onde a troca leva (PD-042): o mesmo módulo, porque a pergunta costuma ser a mesma nas duas
 * empresas; um detalhe (campanha · produto · achado) ou um item aberto pela URL volta à lista, porque não
 * existe na outra. Formações, Playbooks, Configurações e as áreas em breve não dependem da empresa e ficam
 * onde estavam.
 */
export function pathForSwitch(pathname: string, search: string): string {
  if (/^\/(learn|playbooks|settings|tools|crm|services)(\/|$)/.test(pathname)) return pathname + search
  const modulo = pathname.match(/^\/(dashboards|performance|commerce|intelligence|goals|reports|routines|integrations|onboarding)/)
  if (modulo) return `/${modulo[1]}`
  const agente = pathname.match(/^\/agents(\/[\w-]+)?/)
  if (agente) return agente[0]
  return "/"
}

export function switchCompany(id: CompanyId, to: string) {
  try {
    localStorage.setItem(COMPANY_KEY, JSON.stringify(id))
  } catch {
    /* sem armazenamento a troca não sobrevive à recarga: segue na empresa atual */
  }
  window.location.assign(to)
}
