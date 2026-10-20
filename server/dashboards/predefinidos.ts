import { nomes, type Vocabulario } from "../ia/textos.js"
import type { MetricaDeFonte } from "./fontes.js"
import type { Metrica, Peca } from "./pecas.js"

// Os dashboards predefinidos (PD-070 · PD-091 · PD-127), montados com as peças da biblioteca sobre a Meta Ads e as
// fontes novas (GA4, Search Console, loja e CRM). Cada um diz o que mostra, para quem serve e as fontes que exige; o
// que depende de uma fonte que a empresa não conectou aparece com ela faltando, sem número (PD-095). Meta Ads vs Google
// Ads segue sem peça: o Google Ads não tem conector. Criativos não tem frequência: a Meta Ads não manda alcance na
// sincronização.
//
// O id é estável: a URL, os links públicos e a contagem de links usam ele, inclusive quando a empresa troca de
// vocabulário ("campanhas" é Campanhas que vendem ou que convertem). O link de um predefinido guarda as leituras das
// peças do dia em que foi criado (`links_de_dashboard.leituras`), e o banco só deixa o link ler essas. Mudou o nível ou o
// filtro de uma peça (ou entrou peça com leitura nova): uma migration atualiza as leituras dos links ativos dele, com o
// `leiturasDe(pecas)` novo:
//
//   update public.links_de_dashboard set leituras = '[{"nivel":"campanha","nome":null,"ativas":false}, …]'::jsonb
//   where predefinido = '<id>' and revogado_em is null;
//
// Sem ela, os links antigos seguem abrindo, só sem as peças de leitura nova (a API tira do link o que ele não lê).

export type Fonte = "meta_ads" | "google_ads" | "ga4" | "search_console" | "loja" | "crm"

export const NOME_DA_FONTE: Record<Fonte, string> = { meta_ads: "Meta Ads", google_ads: "Google Ads", ga4: "GA4", search_console: "Search Console", loja: "loja", crm: "CRM" }

/** As conexões que atendem cada fonte de dashboard (a loja e o CRM podem vir de mais de uma). */
export const CONEXOES_DA_FONTE: Record<Fonte, string[]> = {
  meta_ads: ["meta_ads"],
  google_ads: [],
  ga4: ["ga4"],
  search_console: ["search_console"],
  loja: ["nuvemshop"],
  crm: ["hubspot", "rd_station_crm"],
}

/** Para onde a lacuna leva (Integrações, na categoria do conector). */
export const CAMINHO_DA_FONTE: Record<Fonte, string> = {
  meta_ads: "/integrations?categoria=midia",
  google_ads: "/integrations?categoria=midia",
  ga4: "/integrations?categoria=site",
  search_console: "/integrations?categoria=site",
  loja: "/integrations?categoria=ecommerce",
  crm: "/integrations?categoria=crm",
}

export type Predefinido = {
  id: string
  titulo: string
  descricao: string
  paraQuem: string
  /** As fontes que o dashboard mostra (a linha "Meta Ads e Google Ads"). */
  fontes: Fonte[]
  /** As que precisam estar conectadas para ele abrir com número. */
  exige: Fonte[]
  pecas: Peca[]
  /** Os dois números da linha na central (contrato 16). */
  numeros: [Metrica, Metrica] | [MetricaDeFonte, MetricaDeFonte] | []
  /** Sem conector, o que ele vai mostrar quando houver (a lacuna diz isso, sem número). */
  mostra?: string
}

type SemId = Omit<Peca, "id">
const pecas = (prefixo: string, lista: SemId[]): Peca[] => lista.map((p, i) => ({ ...p, id: `${prefixo}-${i + 1}` }))

type Qualquer = Metrica | MetricaDeFonte
const numeros = (titulo: string, metricas: Qualquer[]): SemId => ({ tipo: "numeros", titulo, largura: 12, metricas, dimensao: null, ordem: null, limite: null })
const serie = (titulo: string, metrica: Qualquer, largura: 6 | 12 = 6): SemId => ({ tipo: "serie", titulo, largura, metricas: [metrica], dimensao: "dia", ordem: null, limite: null })
const barras = (titulo: string, metrica: Qualquer, dimensao: Peca["dimensao"], ordem: "asc" | "desc", limite: number, largura: 6 | 12 = 6): SemId => ({
  tipo: "barras",
  titulo,
  largura,
  metricas: [metrica],
  dimensao,
  ordem,
  limite,
})
const tabela = (titulo: string, dimensao: Peca["dimensao"], metricas: Qualquer[], limite: number, ordem: "asc" | "desc" = "desc"): SemId => ({
  tipo: "tabela",
  titulo,
  largura: 12,
  metricas,
  dimensao,
  ordem,
  limite,
})

/**
 * Os predefinidos da empresa, no vocabulário dela (PD-048). E-commerce e Produtos aparecem para todas, com a loja que
 * falta (PD-074 · PD-095: a loja é conector adicional, e a central diz isso em vez de esconder).
 */
export function predefinidos(v: Vocabulario): Predefinido[] {
  const venda = v === "venda"
  const { Resultado: R, Custo: C } = nomes(v)
  const r = R.toLowerCase()
  const midia: Fonte[] = ["meta_ads", "google_ads"]
  return [
    {
      id: "marketing",
      titulo: "Marketing",
      descricao: `Investimento, ${r} e ${C} por campanha, com a evolução no período.`,
      paraQuem: "Para quem acompanha a verba da mídia",
      fontes: midia,
      exige: ["meta_ads"],
      numeros: ["investimento", venda ? "roas" : "custo"],
      pecas: pecas("marketing", [
        numeros("Resumo do período", ["investimento", "resultados", "custo", venda ? "roas" : "ctr"]),
        serie("Investimento por dia", "investimento"),
        serie(`${R} por dia`, "resultados"),
        tabela("Campanhas", "campanha", ["investimento", "resultados", "custo", venda ? "roas" : "ctr"], 10),
      ]),
    },
    {
      id: "midia",
      titulo: "Mídia paga",
      descricao: "Impressões, cliques, CTR e CPM por campanha.",
      paraQuem: "Para quem opera as campanhas no dia a dia",
      fontes: midia,
      exige: ["meta_ads"],
      numeros: ["ctr", "cpm"],
      pecas: pecas("midia", [
        numeros("Entrega", ["impressoes", "cliques", "ctr", "cpm"]),
        barras("CTR por campanha", "ctr", "campanha", "desc", 8),
        barras("CPM por campanha, do menor ao maior", "cpm", "campanha", "asc", 8),
        tabela("Campanhas", "campanha", ["impressoes", "cliques_no_link", "ctr", "cpc"], 12),
      ]),
    },
    {
      id: "demanda",
      titulo: "Geração de demanda",
      descricao: `De onde vem a demanda e quanto custa: ${r} e ${C} por campanha e por conjunto.`,
      paraQuem: "Para quem responde pela geração de demanda",
      fontes: midia,
      exige: ["meta_ads"],
      numeros: ["resultados", "custo"],
      pecas: pecas("demanda", [
        numeros("Demanda no período", ["resultados", "custo", "investimento", "cliques_no_link"]),
        serie(`${R} por dia`, "resultados", 12),
        barras(`${R} por campanha`, "resultados", "campanha", "desc", 8),
        barras(`${C} por conjunto, do menor ao maior`, "custo", "conjunto", "asc", 8),
      ]),
    },
    venda
      ? {
          id: "campanhas",
          titulo: "Campanhas que vendem",
          descricao: "Receita atribuída, ROAS e conversões de cada campanha, da que mais vende à que menos vende.",
          paraQuem: "Para quem responde pela receita da mídia",
          fontes: midia,
          exige: ["meta_ads"],
          numeros: ["roas", "resultados"],
          pecas: pecas("vendem", [
            barras("Receita atribuída por campanha", "receita", "campanha", "desc", 8, 12),
            tabela("Campanhas", "campanha", ["receita", "roas", "resultados", "custo"], 12),
          ]),
        }
      : {
          id: "campanhas",
          titulo: "Campanhas que convertem",
          descricao: "Leads, CPL e CTR de cada campanha, da que mais converte à que menos converte.",
          paraQuem: "Para quem precisa encher a agenda",
          fontes: midia,
          exige: ["meta_ads"],
          numeros: ["resultados", "custo"],
          pecas: pecas("convertem", [
            barras("Leads por campanha", "resultados", "campanha", "desc", 8, 12),
            tabela("Campanhas", "campanha", ["resultados", "custo", "ctr", "investimento"], 12),
          ]),
        },
    {
      id: "criativos",
      titulo: "Criativos",
      descricao: `Anúncios por CTR, ${C} e CPM: os que seguram e os que cansaram.`,
      paraQuem: "Para quem cuida dos criativos",
      fontes: midia,
      exige: ["meta_ads"],
      numeros: ["ctr", "cpm"],
      pecas: pecas("criativos", [
        numeros("Entrega", ["ctr", "cpm", "cpc", "impressoes"]),
        tabela("Anúncios de maior CTR", "anuncio", ["ctr", "custo", "investimento", "impressoes"], 10),
        barras("CTR mais baixo", "ctr", "anuncio", "asc", 6, 12),
      ]),
    },
    {
      id: "meta-vs-google",
      titulo: "Meta Ads vs Google Ads",
      descricao: venda ? `As duas plataformas lado a lado: investimento, ${r}, ${C} e ROAS.` : `As duas plataformas lado a lado: investimento, ${r} e ${C}.`,
      paraQuem: "Para quem decide para onde vai a próxima verba",
      fontes: midia,
      exige: ["meta_ads", "google_ads"],
      numeros: [],
      pecas: [],
      mostra: `Por plataforma: investimento, ${r}, ${C}${venda ? ", ROAS" : ""}, CTR e CPM; investimento e ${C} por campanha.`,
    },
    {
      id: "pago-organico",
      titulo: "Pago vs orgânico",
      descricao: "De onde vem o tráfego do site: sessões, engajamento e conversões por canal e por campanha.",
      paraQuem: "Para quem cuida da marca e do site",
      fontes: ["ga4", "meta_ads", "google_ads"],
      exige: ["ga4"],
      numeros: ["site_sessoes", "site_taxa_conversao"],
      pecas: pecas("site", [
        numeros("Site no período", ["site_sessoes", "site_novos_usuarios", "site_conversoes", "site_taxa_conversao"]),
        serie("Sessões por dia", "site_sessoes", 12),
        barras("Sessões por canal", "site_sessoes", "canal", "desc", 10),
        barras("Conversões por canal", "site_conversoes", "canal", "desc", 10),
        tabela("Canais", "canal", venda ? ["site_sessoes", "site_taxa_engajamento", "site_conversoes", "site_receita"] : ["site_sessoes", "site_taxa_engajamento", "site_conversoes", "site_taxa_conversao"], 12),
        tabela("Campanhas no site (UTM)", "campanha_site", venda ? ["site_sessoes", "site_conversoes", "site_receita"] : ["site_sessoes", "site_conversoes"], 12),
      ]),
    },
    {
      id: "busca-organica",
      titulo: "Busca orgânica",
      descricao: "Cliques, impressões, CTR e posição no Google, por consulta e por página.",
      paraQuem: "Para quem cuida do SEO e do conteúdo",
      fontes: ["search_console"],
      exige: ["search_console"],
      numeros: ["busca_cliques", "busca_posicao"],
      pecas: pecas("busca", [
        numeros("Busca no período", ["busca_cliques", "busca_impressoes", "busca_ctr", "busca_posicao"]),
        serie("Cliques por dia", "busca_cliques", 12),
        tabela("Consultas", "consulta", ["busca_cliques", "busca_impressoes", "busca_ctr", "busca_posicao"], 15),
        tabela("Páginas", "pagina", ["busca_cliques", "busca_impressoes", "busca_ctr", "busca_posicao"], 15),
      ]),
    },
    {
      id: "ecommerce",
      titulo: "E-commerce",
      descricao: "Receita, pedidos, ticket médio e clientes novos da loja, com os produtos que puxam a receita.",
      paraQuem: "Para quem cuida da loja",
      fontes: ["loja", "ga4"],
      exige: ["loja"],
      numeros: ["loja_receita", "loja_ticket"],
      pecas: pecas("loja", [
        numeros("Loja no período", ["loja_receita", "loja_pedidos_pagos", "loja_ticket", "loja_clientes_novos"]),
        serie("Receita por dia", "loja_receita"),
        serie("Pedidos pagos por dia", "loja_pedidos_pagos"),
        tabela("Produtos", "produto", ["loja_receita", "loja_unidades", "loja_pedidos"], 10),
      ]),
    },
    {
      id: "produtos",
      titulo: "Produtos que mais vendem",
      descricao: "Receita, unidades e pedidos por produto, do que mais vende ao que menos vende.",
      paraQuem: "Para quem cuida do sortimento e das vitrines",
      fontes: ["loja"],
      exige: ["loja"],
      numeros: ["loja_unidades", "loja_receita"],
      pecas: pecas("produtos", [
        barras("Receita por produto", "loja_receita", "produto", "desc", 10, 12),
        barras("Unidades por produto", "loja_unidades", "produto", "desc", 10, 12),
        tabela("Produtos", "produto", ["loja_receita", "loja_unidades", "loja_pedidos"], 20),
      ]),
    },
    {
      id: "vendas",
      titulo: "Vendas",
      descricao: "Do negócio criado à venda no CRM: negócios, vendas, taxa de ganho e o funil aberto por etapa.",
      paraQuem: "Para quem responde pela venda, não só pelo lead",
      fontes: ["crm", "meta_ads", "google_ads"],
      exige: ["crm"],
      numeros: ["crm_ganhos", "crm_valor_ganho"],
      pecas: pecas("vendas", [
        numeros("Vendas no período", ["crm_negocios", "crm_ganhos", "crm_valor_ganho", "crm_taxa_ganho"]),
        serie("Negócios criados por dia", "crm_negocios"),
        serie("Vendas por dia", "crm_ganhos"),
        barras("Negócios em andamento por etapa", "crm_abertos", "etapa", "desc", 12, 12),
        tabela("Funil hoje", "etapa", ["crm_abertos", "crm_valor_aberto"], 20),
      ]),
    },
  ]
}

export const predefinidoPorId = (id: string, v: Vocabulario) => predefinidos(v).find((p) => p.id === id)

/** Ids dos predefinidos: minúsculas, números e hífen (o banco guarda o mesmo formato no link). */
export const ID_DE_PREDEFINIDO = /^[a-z][a-z0-9-]{1,39}$/
