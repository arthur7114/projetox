import type { IdDaFonte } from "./conector.js"

// As fontes que conectam de verdade, com o nome da marca e a categoria de Integrações (PD-095 · PD-122). A tela tem a
// lista completa (com as "Em breve") em src/features/integrations/fontes.ts; aqui, o que a API devolve em "Sistemas
// integrados" (PD-127) e nos avisos.

export type Categoria = "midia" | "site" | "ecommerce" | "crm"

export const FONTES: Record<IdDaFonte, { nome: string; categoria: Categoria }> = {
  meta_ads: { nome: "Meta Ads", categoria: "midia" },
  ga4: { nome: "GA4", categoria: "site" },
  search_console: { nome: "Search Console", categoria: "site" },
  nuvemshop: { nome: "Nuvemshop", categoria: "ecommerce" },
  rd_station_crm: { nome: "RD Station CRM", categoria: "crm" },
  hubspot: { nome: "HubSpot", categoria: "crm" },
  google_ads: { nome: "Google Ads", categoria: "midia" },
  shopify: { nome: "Shopify", categoria: "ecommerce" },
}

export const ehFonte = (f: string): f is IdDaFonte => f in FONTES
