// O catálogo de Integrações (PD-095 · PD-122): cada fonte com a categoria, o que traz e o que ela liga nas outras
// áreas. As que conectam de verdade dependem do app configurado no deploy (`disponiveis` da API); as outras aparecem
// "Em breve". Constantes fora dos componentes por causa do Fast Refresh.

export type IdDaFonte = "meta_ads" | "ga4" | "search_console" | "nuvemshop" | "rd_station_crm" | "hubspot" | "google_ads" | "shopify"
export type Categoria = "midia" | "site" | "ecommerce" | "crm"

/** Como a fonte conecta: o diálogo da Meta, o login no Google (com a escolha da propriedade ou do site), o login da
 *  loja ou do portal (a conta vem da autorização) ou o token colado. */
export type ComoConecta = "meta" | "google" | "oauth" | "token"

export type FonteDoCatalogo = {
  /** Sem `id`, a fonte não tem conector ainda ("Em breve"). */
  id?: IdDaFonte
  nome: string
  categoria: Categoria
  /** O que a fonte traz, em uma linha. */
  traz: string
  /** O que ela liga nas outras áreas (frase curta, sem pílula · PD-046). */
  liga: string
  como?: ComoConecta
  /** Como a conta se chama nesta fonte ("propriedade", "site", "loja"…), na linha e no conectar. */
  conta?: string
  /** "a Meta Ads", "a Nuvemshop"; o resto é "o" (o GA4, o HubSpot). */
  feminino?: boolean
}

/** O artigo com a preposição: `com(f, "d")` → "da Nuvemshop" · "do GA4"; `com(f, "n")` → "na"/"no"; `com(f)` → "a"/"o". */
export const com = (f: Pick<FonteDoCatalogo, "nome" | "feminino">, prep: "" | "d" | "n" = "") => `${prep}${f.feminino ? "a" : "o"} ${f.nome}`
/** "conectada" · "conectado". */
export const flexao = (f: Pick<FonteDoCatalogo, "feminino">, palavra: string) => `${palavra}${f.feminino ? "a" : "o"}`

export const GRUPOS: { id: Categoria; titulo: string; descricao: string; adicional?: boolean }[] = [
  { id: "midia", titulo: "Mídia", descricao: "Campanhas, investimento e resultados dos anúncios." },
  { id: "site", titulo: "Análise do site", descricao: "Tráfego, conversões do site e a busca orgânica no Google." },
  { id: "ecommerce", titulo: "E-commerce", descricao: "Pedidos, receita e produtos da loja.", adicional: true },
  { id: "crm", titulo: "CRM", descricao: "Negócios, etapas do funil e vendas.", adicional: true },
]

export const CATALOGO: FonteDoCatalogo[] = [
  { id: "meta_ads", nome: "Meta Ads", feminino: true, categoria: "midia", como: "meta", conta: "conta de anúncios", traz: "Campanhas, conjuntos, anúncios e o resultado de cada um, por dia.", liga: "Início, Desempenho, Metas, Achados, Dashboards, Relatórios e os Agentes." },
  // Google Ads e Shopify têm id mas não têm conector nem app (PD-095): "Em breve" para todos, menos quem tem a conexão
  // no banco, a conta de demonstração (PD-231).
  { id: "google_ads", nome: "Google Ads", categoria: "midia", traz: "Campanhas, investimento e conversões do Google.", liga: "O comparativo Meta Ads vs Google Ads." },
  { id: "ga4", nome: "GA4", categoria: "site", como: "google", conta: "propriedade", traz: "Sessões, engajamento, conversões e receita por canal e por campanha.", liga: "O dashboard Pago vs orgânico e os agentes de funil e de rastreamento." },
  { id: "search_console", nome: "Search Console", categoria: "site", como: "google", conta: "site", traz: "Cliques, impressões, CTR e posição por consulta e por página.", liga: "O dashboard Busca orgânica e a leitura da IA." },
  { id: "nuvemshop", nome: "Nuvemshop", feminino: true, categoria: "ecommerce", como: "oauth", conta: "loja", traz: "Pedidos, receita, ticket médio, produtos vendidos e clientes novos.", liga: "Os dashboards E-commerce e Produtos e o Analista de e-commerce." },
  { id: "shopify", nome: "Shopify", categoria: "ecommerce", traz: "Pedidos, receita e produtos da loja.", liga: "Os dashboards E-commerce e Produtos." },
  { id: "rd_station_crm", nome: "RD Station CRM", categoria: "crm", como: "token", conta: "conta", traz: "Negociações, etapas do funil, vendas e valor vendido.", liga: "O dashboard Vendas e o Gestor de CRM." },
  { id: "hubspot", nome: "HubSpot", categoria: "crm", como: "oauth", conta: "portal", traz: "Negócios, etapas do funil, vendas e contatos novos.", liga: "O dashboard Vendas e o Gestor de CRM." },
  { nome: "Pipedrive", categoria: "crm", traz: "Negócios e etapas do funil.", liga: "O dashboard Vendas." },
]

export const NOME_DA_FONTE: Record<IdDaFonte, string> = Object.fromEntries(CATALOGO.filter((f) => f.id).map((f) => [f.id, f.nome])) as Record<IdDaFonte, string>

export const fonteDoCatalogo = (id: string | null | undefined): (FonteDoCatalogo & { id: IdDaFonte }) | undefined =>
  CATALOGO.find((f) => f.id === id) as (FonteDoCatalogo & { id: IdDaFonte }) | undefined

/** A volta de um login (`?conectar=<fonte>`) é de uma fonte que conecta pela API (as que não são a Meta). */
export const ehFonteNova = (v: string | null): v is Exclude<IdDaFonte, "meta_ads"> => !!v && v !== "meta_ads" && !!fonteDoCatalogo(v)?.como
