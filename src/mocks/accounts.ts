// Contas que o login de cada provedor enxerga no passo "Escolher conta" do conectar (PD-043). O login é da
// pessoa: a lista é a mesma nas duas empresas e cada conta pertence a uma delas (PD-042) — a da outra
// empresa aparece, mas não se escolhe. Uma conta por fonte em cada empresa (Q32 A).
//
// Só a conta do seed da empresa (`historico`) tem dado. Qualquer outra entra em primeira sincronização e
// fica nela (Q33 A): o protótipo nunca finge que o histórico chegou.
//
// O rótulo leva o id entre parênteses ("Norte Meta (1123)") e é o mesmo de `connections` (misc.ts) e de
// `detection.account` (intelligence.ts): `hasHistory` compara rótulos.

import type { CompanyId } from "@/mocks/companies"

export type AccountOption = {
  label: string
  detail: string
  /** Empresa dona da conta: só ela pode conectá-la. */
  empresa: CompanyId
  /** A conta de onde vêm os números do seed desta empresa. */
  historico?: true
  /** Conta de administrador (Google): agrupa contas de anúncios, não tem campanha própria. */
  administrador?: true
}

export const ACCOUNTS: Record<string, AccountOption[]> = {
  meta: [
    { label: "Norte Meta (1123)", detail: "conta de anúncios · BRL", empresa: "norte", historico: true },
    { label: "Norte Outlet (7781)", detail: "conta de anúncios · BRL", empresa: "norte" },
    { label: "Aurora Meta (5520)", detail: "conta de anúncios · BRL", empresa: "aurora", historico: true },
  ],
  google: [
    { label: "Norte Google (884-221)", detail: "conta de anúncios · BRL", empresa: "norte", historico: true },
    { label: "Agência Norte (120-004)", detail: "conta de administrador", empresa: "norte", administrador: true },
    { label: "Aurora Google (310-775)", detail: "conta de anúncios · BRL", empresa: "aurora", historico: true },
  ],
  ga4: [
    { label: "norte.com.br (3 fluxos)", detail: "propriedade GA4", empresa: "norte", historico: true },
    { label: "blog.norte.com.br (1 fluxo)", detail: "propriedade GA4", empresa: "norte" },
    { label: "clinicaaurora.com.br (1 fluxo)", detail: "propriedade GA4", empresa: "aurora", historico: true },
  ],
  shopify: [
    { label: "Loja Norte (lojanorte.myshopify.com)", detail: "loja Shopify", empresa: "norte", historico: true },
    { label: "Aurora Clareamento (aurora-clareamento.myshopify.com)", detail: "loja Shopify aberta em setembro, sem pedidos", empresa: "aurora" },
  ],
  nuvemshop: [{ label: "Norte Outlet (outlet.lojanorte.com.br)", detail: "loja Nuvemshop", empresa: "norte" }],
  // CRM (PD-069): só a clínica tem histórico; a conta da Norte é nova e entra em primeira sincronização.
  rdcrm: [
    { label: "Clínica Aurora (RD Station CRM)", detail: "conta do RD Station CRM · 3 funis", empresa: "aurora", historico: true },
    { label: "Norte Vendas (RD Station CRM)", detail: "conta do RD Station CRM · criada em setembro", empresa: "norte" },
  ],
  hubspot: [{ label: "Norte (portal 4410982)", detail: "portal HubSpot · plano gratuito", empresa: "norte" }],
  pipedrive: [{ label: "norte.pipedrive.com", detail: "empresa Pipedrive", empresa: "norte" }],
}

export const accountsOf = (source: string): AccountOption[] => ACCOUNTS[source] ?? []

/** A conta tem histórico nesta empresa: conectar traz o dado de volta na hora (Q33 A). */
export const hasHistory = (source: string, account: string, company: CompanyId) =>
  accountsOf(source).some((a) => a.label === account && a.empresa === company && a.historico)
