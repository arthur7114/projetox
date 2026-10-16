import type { Vocabulario } from "../ia/textos.js"
import type { Metrica, Peca } from "./pecas.js"

// Os dashboards predefinidos (PD-070 · PD-091), montados com as peças da biblioteca sobre a Meta Ads. Cada um diz o
// que mostra, para quem serve e as fontes que exige; os que dependem de Google Ads, GA4, loja ou CRM aparecem com o
// conector que falta e sem peça calculada (PD-095), até haver o conector. Criativos não tem frequência: a Meta Ads não
// manda alcance na sincronização.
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

export type Fonte = "meta_ads" | "google_ads" | "ga4" | "loja" | "crm"

export const NOME_DA_FONTE: Record<Fonte, string> = { meta_ads: "Meta Ads", google_ads: "Google Ads", ga4: "GA4", loja: "loja", crm: "CRM" }

/** Para onde a lacuna leva (Integrações, na categoria do conector). */
export const CAMINHO_DA_FONTE: Record<Fonte, string> = {
  meta_ads: "/integrations?categoria=midia",
  google_ads: "/integrations?categoria=midia",
  ga4: "/integrations?categoria=site",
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
  numeros: [Metrica, Metrica] | []
  /** Sem conector, o que ele vai mostrar quando houver (a lacuna diz isso, sem número). */
  mostra?: string
}

type SemId = Omit<Peca, "id">
const pecas = (prefixo: string, lista: SemId[]): Peca[] => lista.map((p, i) => ({ ...p, id: `${prefixo}-${i + 1}` }))

const numeros = (titulo: string, metricas: Metrica[]): SemId => ({ tipo: "numeros", titulo, largura: 12, metricas, dimensao: null, ordem: null, limite: null })
const serie = (titulo: string, metrica: Metrica, largura: 6 | 12 = 6): SemId => ({ tipo: "serie", titulo, largura, metricas: [metrica], dimensao: "dia", ordem: null, limite: null })
const barras = (titulo: string, metrica: Metrica, dimensao: Peca["dimensao"], ordem: "asc" | "desc", limite: number, largura: 6 | 12 = 6): SemId => ({
  tipo: "barras",
  titulo,
  largura,
  metricas: [metrica],
  dimensao,
  ordem,
  limite,
})
const tabela = (titulo: string, dimensao: Peca["dimensao"], metricas: Metrica[], limite: number, ordem: "asc" | "desc" = "desc"): SemId => ({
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
  const R = venda ? "Conversões" : "Leads"
  const r = R.toLowerCase()
  const C = venda ? "CPA" : "CPL"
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
      descricao: "De onde vem o resultado e o tráfego do site, com as métricas de marca.",
      paraQuem: "Para quem cuida da marca e do site",
      fontes: ["ga4", "meta_ads", "google_ads"],
      exige: ["ga4"],
      numeros: [],
      pecas: [],
      mostra: `Sessões por canal, ${r} pagos e orgânicos e as métricas do site.`,
    },
    {
      id: "ecommerce",
      titulo: "E-commerce",
      descricao: "Receita, pedidos, ticket médio e conversão por produto e canal.",
      paraQuem: "Para quem cuida da loja",
      fontes: ["loja", "ga4"],
      exige: ["loja"],
      numeros: [],
      pecas: [],
      mostra: "Receita, pedidos, ticket médio e taxa de conversão da loja, por produto e por canal.",
    },
    {
      id: "produtos",
      titulo: "Produtos que mais vendem",
      descricao: "Receita, pedidos e conversão por produto, e o funil da loja.",
      paraQuem: "Para quem cuida do sortimento e das vitrines",
      fontes: ["loja", "ga4"],
      exige: ["loja"],
      numeros: [],
      pecas: [],
      mostra: "Receita e pedidos por produto, o funil da loja (sessões, carrinho, pagamento, pedidos) e a conversão de cada produto.",
    },
    {
      id: "vendas",
      titulo: "Vendas",
      descricao: "Do lead à venda no CRM: leads qualificados, reuniões, vendas e o custo de cada etapa.",
      paraQuem: "Para quem responde pela venda, não só pelo lead",
      fontes: ["crm", "meta_ads", "google_ads"],
      exige: ["crm"],
      numeros: [],
      pecas: [],
      mostra: "O funil do CRM (lead, reunião, venda), o custo por reunião e por venda e a taxa de cada campanha.",
    },
  ]
}

export const predefinidoPorId = (id: string, v: Vocabulario) => predefinidos(v).find((p) => p.id === id)

/** Ids dos predefinidos: minúsculas, números e hífen (o banco guarda o mesmo formato no link). */
export const ID_DE_PREDEFINIDO = /^[a-z][a-z0-9-]{1,39}$/
