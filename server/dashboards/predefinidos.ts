import { nomes, type Vocabulario } from "../ia/textos.js"
import type { MetricaDeFonte } from "./fontes.js"
import type { Metrica, MetricaDeAcao, Peca, TipoDeCampanha, Visual } from "./pecas.js"

// Os dashboards predefinidos (PD-070 · PD-091 · PD-127 · PD-145), montados com as peças da biblioteca sobre a Meta Ads
// e as fontes novas (GA4, Search Console, loja e CRM). Cada um diz o que mostra, para quem serve, as perguntas que
// responde (a recomendação enquanto a pessoa escreve, na lista) e as fontes que exige; o que depende de uma fonte que a
// empresa não conectou aparece com ela faltando, sem número (PD-095). Meta Ads vs Google Ads segue sem peça: o Google
// Ads não tem conector. Criativos não tem frequência: a Meta Ads não manda alcance na sincronização.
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
// Sem ela, os links antigos seguem abrindo, só sem as peças de leitura nova (a API tira do link o que ele não lê). O
// visual (rosca, ranking, combinado, área, funil, antes e depois · PD-145) não muda a leitura: trocar só o desenho de uma
// peça não pede migration.

export type Fonte = "meta_ads" | "google_ads" | "ga4" | "search_console" | "loja" | "crm"

export const NOME_DA_FONTE: Record<Fonte, string> = { meta_ads: "Meta Ads", google_ads: "Google Ads", ga4: "GA4", search_console: "Search Console", loja: "loja", crm: "CRM" }

/** As conexões que atendem cada fonte de dashboard (a loja e o CRM podem vir de mais de uma). */
export const CONEXOES_DA_FONTE: Record<Fonte, string[]> = {
  meta_ads: ["meta_ads"],
  google_ads: ["google_ads"],
  ga4: ["ga4"],
  search_console: ["search_console"],
  loja: ["nuvemshop", "shopify"],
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

/** O grupo do modelo na galeria (PD-145). */
export type Tema = "Visão geral" | "Mídia paga" | "Resultado" | "Funil" | "Públicos" | "Criativos" | "Site e busca" | "Loja" | "Vendas"
export const TEMAS: Tema[] = ["Visão geral", "Resultado", "Funil", "Mídia paga", "Públicos", "Criativos", "Site e busca", "Loja", "Vendas"]

export type Predefinido = {
  id: string
  titulo: string
  descricao: string
  paraQuem: string
  tema: Tema
  /** "O que você quer saber?": as perguntas que este modelo responde, como a pessoa escreveria (recomendação na lista). */
  perguntas: string[]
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

type Qualquer = Metrica | MetricaDeAcao | MetricaDeFonte
const numeros = (titulo: string, metricas: Qualquer[]): SemId => ({ tipo: "numeros", titulo, largura: 12, metricas, dimensao: null, ordem: null, limite: null })
const serie = (titulo: string, metrica: Qualquer, largura: 6 | 12 = 6): SemId => ({ tipo: "serie", titulo, largura, metricas: [metrica], dimensao: "dia", ordem: null, limite: null })
const serie2 = (titulo: string, metricas: [Qualquer, Qualquer], largura: 6 | 12 = 12): SemId => ({ tipo: "serie", titulo, largura, metricas, dimensao: "dia", ordem: null, limite: null })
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
/** O mesmo cálculo com outro desenho (PD-145): a rosca e o ranking das barras, o combinado e a área da série, o funil e o antes e depois dos números. */
const com = (visual: Visual, p: SemId): SemId => ({ ...p, visual })
const ativas = (p: SemId): SemId => ({ ...p, filtro: { status: "ativas" } })
/** Só as campanhas de um tipo (a tag da taxonomia ou o objetivo da Meta · PD-151). */
const doTipo = (tipo: TipoDeCampanha, p: SemId): SemId => ({ ...p, filtro: { ...p.filtro, tipo } })

/**
 * Os predefinidos da empresa, no vocabulário dela (PD-048). E-commerce e Produtos aparecem para todas, com a loja que
 * falta (PD-074 · PD-095: a loja é conector adicional, e a central diz isso em vez de esconder). Retorno da mídia só
 * para quem vende (sem valor de compra não há ROAS).
 */
export function predefinidos(v: Vocabulario): Predefinido[] {
  const venda = v === "venda"
  const { Resultado: R, Custo: C } = nomes(v)
  const r = R.toLowerCase()
  const midia: Fonte[] = ["meta_ads", "google_ads"]
  const soMeta: Fonte[] = ["meta_ads"]
  const lista: (Predefinido | null)[] = [
    {
      id: "visao-geral",
      titulo: "Visão geral",
      descricao: `O período em um minuto: investimento, ${r} e ${C}, com o dia a dia e a divisão da verba.`,
      paraQuem: "Para quem quer o resumo antes de abrir o resto",
      tema: "Visão geral",
      perguntas: ["como está o mês?", `quanto investi e quantos ${r} vieram?`, "resumo do período"],
      fontes: midia,
      exige: soMeta,
      numeros: ["investimento", "resultados"],
      pecas: pecas("geral", [
        numeros("Resumo do período", ["investimento", "resultados", "custo", venda ? "roas" : "ctr"]),
        com("combinado", serie2(`Investimento e ${r} por dia`, ["investimento", "resultados"])),
        com("rosca", barras("Investimento por campanha", "investimento", "campanha", "desc", 8)),
        com("ranking", barras(`${C} por campanha, do menor ao maior`, "custo", "campanha", "asc", 8)),
      ]),
    },
    {
      id: "marketing",
      titulo: "Marketing",
      descricao: `Investimento, ${r} e ${C} por campanha, com a evolução no período.`,
      paraQuem: "Para quem acompanha a verba da mídia",
      tema: "Visão geral",
      perguntas: ["quanto gastei por campanha?", `${C.toLowerCase()} de cada campanha`, "evolução do investimento"],
      fontes: midia,
      exige: soMeta,
      numeros: ["investimento", venda ? "roas" : "custo"],
      pecas: pecas("marketing", [
        numeros("Resumo do período", ["investimento", "resultados", "custo", venda ? "roas" : "ctr"]),
        serie("Investimento por dia", "investimento"),
        serie(`${R} por dia`, "resultados"),
        tabela("Campanhas", "campanha", ["investimento", "resultados", "custo", venda ? "roas" : "ctr"], 10),
      ]),
    },
    {
      id: "diretoria",
      titulo: "Para a diretoria",
      descricao: `Cada número contra o período anterior, a tendência de ${r} e de onde eles vêm.`,
      paraQuem: "Para quem decide e quer o resultado, não o detalhe",
      tema: "Visão geral",
      perguntas: ["estamos melhor que o mês passado?", "comparar com o período anterior", "o que mostrar para o diretor?"],
      fontes: midia,
      exige: soMeta,
      numeros: ["resultados", "custo"],
      pecas: pecas("diretoria", [
        com("antes_depois", numeros("Antes e depois", ["investimento", "resultados", "custo", venda ? "roas" : "ctr"])),
        com("area", serie(`${R} por dia`, "resultados", 12)),
        com("rosca", barras(`${R} por campanha`, "resultados", "campanha", "desc", 6)),
        com("ranking", barras(`${C} por campanha`, "custo", "campanha", "asc", 6)),
      ]),
    },
    {
      id: "comparativo",
      titulo: "Antes e depois",
      descricao: "O período contra o anterior, número a número, e as campanhas que mais mudaram.",
      paraQuem: "Para quem quer saber o que melhorou e o que piorou",
      tema: "Resultado",
      perguntas: ["o que mudou?", "o que piorou em relação à semana passada?", "comparação com o período anterior"],
      fontes: midia,
      exige: soMeta,
      numeros: ["resultados", "custo"],
      pecas: pecas("comparativo", [
        com("antes_depois", numeros("Cada número antes e depois", ["investimento", "resultados", "custo", "ctr", "cpm"])),
        com("ranking", barras(`${R} por campanha`, "resultados", "campanha", "desc", 8)),
        com("ranking", barras(`${C} por campanha`, "custo", "campanha", "asc", 8)),
      ]),
    },
    {
      id: "demanda",
      titulo: "Geração de demanda",
      descricao: `De onde vem a demanda e quanto custa: ${r} e ${C} por campanha e por conjunto.`,
      paraQuem: "Para quem responde pela geração de demanda",
      tema: "Resultado",
      perguntas: [`de onde vêm os ${r}?`, `quantos ${r} por campanha?`, "quanto custa cada resultado?"],
      fontes: midia,
      exige: soMeta,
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
          tema: "Resultado",
          perguntas: ["qual campanha mais vende?", "receita por campanha", "melhores campanhas"],
          fontes: midia,
          exige: soMeta,
          numeros: ["roas", "resultados"],
          pecas: pecas("vendem", [
            barras("Receita atribuída por campanha", "receita", "campanha", "desc", 8, 12),
            tabela("Campanhas", "campanha", ["receita", "roas", "resultados", "custo"], 12),
          ]),
        }
      : {
          id: "campanhas",
          titulo: "Campanhas que convertem",
          descricao: `${R}, ${C} e CTR de cada campanha, da que mais converte à que menos converte.`,
          paraQuem: "Para quem precisa encher a agenda",
          tema: "Resultado",
          perguntas: ["qual campanha mais converte?", `melhores campanhas em ${r}`, "campanhas que trazem resultado"],
          fontes: midia,
          exige: soMeta,
          numeros: ["resultados", "custo"],
          pecas: pecas("convertem", [
            barras(`${R} por campanha`, "resultados", "campanha", "desc", 8, 12),
            tabela("Campanhas", "campanha", ["resultados", "custo", "ctr", "investimento"], 12),
          ]),
        },
    {
      id: "custo",
      titulo: `${C} e eficiência`,
      descricao: `${C}, CPM e CPC no período, com as campanhas e os conjuntos do mais barato ao mais caro.`,
      paraQuem: "Para quem precisa baixar o custo por resultado",
      tema: "Resultado",
      perguntas: [`por que o ${C.toLowerCase()} subiu?`, "qual campanha está mais cara?", "custo por resultado por conjunto"],
      fontes: midia,
      exige: soMeta,
      numeros: ["custo", "cpm"],
      pecas: pecas("custo", [
        numeros("Custos do período", ["custo", "cpm", "cpc", "ctr"]),
        com("area", serie(`${C} por dia`, "custo", 12)),
        com("ranking", barras(`${C} por campanha, do menor ao maior`, "custo", "campanha", "asc", 8)),
        barras(`${C} por conjunto, do menor ao maior`, "custo", "conjunto", "asc", 8),
      ]),
    },
    venda
      ? {
          id: "retorno",
          titulo: "Retorno da mídia",
          descricao: "Receita atribuída, ROAS e investimento, por dia e por campanha.",
          paraQuem: "Para quem cobra o retorno de cada real investido",
          tema: "Resultado",
          perguntas: ["qual o roas?", "quanto volta de cada real investido?", "receita contra investimento"],
          fontes: midia,
          exige: soMeta,
          numeros: ["receita", "roas"],
          pecas: pecas("retorno", [
            numeros("Retorno no período", ["receita", "roas", "investimento", "resultados"]),
            com("combinado", serie2("Investimento e receita por dia", ["investimento", "receita"])),
            com("ranking", barras("ROAS por campanha", "roas", "campanha", "desc", 8)),
            tabela("Conjuntos", "conjunto", ["receita", "roas", "custo", "investimento"], 12),
          ]),
        }
      : null,
    {
      id: "verba",
      titulo: "Para onde vai a verba",
      descricao: "A divisão do investimento por campanha e por conjunto, e o que cada parte traz.",
      paraQuem: "Para quem decide onde pôr o próximo real",
      tema: "Mídia paga",
      perguntas: ["para onde vai o dinheiro?", "divisão da verba por campanha", "quanto cada conjunto gasta?"],
      fontes: midia,
      exige: soMeta,
      numeros: ["investimento", "custo"],
      pecas: pecas("verba", [
        com("rosca", barras("Investimento por campanha", "investimento", "campanha", "desc", 8)),
        com("rosca", barras("Investimento por conjunto", "investimento", "conjunto", "desc", 8)),
        com("area", serie("Investimento por dia", "investimento", 12)),
        tabela("Campanhas", "campanha", ["investimento", "resultados", "custo", "cpm"], 12),
      ]),
    },
    {
      id: "midia",
      titulo: "Mídia paga",
      descricao: "Impressões, cliques, CTR e CPM por campanha.",
      paraQuem: "Para quem opera as campanhas no dia a dia",
      tema: "Mídia paga",
      perguntas: ["ctr por campanha", "cpm das campanhas", "como está a entrega?"],
      fontes: midia,
      exige: soMeta,
      numeros: ["ctr", "cpm"],
      pecas: pecas("midia", [
        numeros("Entrega", ["impressoes", "cliques", "ctr", "cpm"]),
        barras("CTR por campanha", "ctr", "campanha", "desc", 8),
        barras("CPM por campanha, do menor ao maior", "cpm", "campanha", "asc", 8),
        tabela("Campanhas", "campanha", ["impressoes", "cliques_no_link", "ctr", "cpc"], 12),
      ]),
    },
    {
      id: "funil",
      titulo: "Funil da mídia",
      descricao: `De quem viu o anúncio a quem virou ${R.toLowerCase()}: impressões, cliques, cliques no link e ${r}.`,
      paraQuem: "Para quem quer achar onde o funil perde gente",
      tema: "Mídia paga",
      perguntas: ["onde o funil perde gente?", "taxa de clique até o resultado", "funil de impressões a resultados"],
      fontes: midia,
      exige: soMeta,
      numeros: ["ctr", "resultados"],
      pecas: pecas("funil", [
        com("funil", numeros("Funil do período", ["impressoes", "cliques", "cliques_no_link", "resultados"])),
        serie("CTR por dia", "ctr"),
        barras("CTR por campanha", "ctr", "campanha", "desc", 8),
        tabela("Campanhas", "campanha", ["impressoes", "cliques_no_link", "ctr", "resultados"], 12),
      ]),
    },
    {
      id: "ritmo-diario",
      titulo: "Dia a dia",
      descricao: `Investimento, ${r}, ${C} e CTR de cada dia do período.`,
      paraQuem: "Para quem acompanha a conta todo dia",
      tema: "Mídia paga",
      perguntas: ["como foi ontem?", "evolução por dia", `qual dia teve mais ${r}?`],
      fontes: midia,
      exige: soMeta,
      numeros: ["investimento", "resultados"],
      pecas: pecas("dia", [
        com("combinado", serie2(`Investimento e ${r} por dia`, ["investimento", "resultados"])),
        serie(`${C} por dia`, "custo"),
        serie("CTR por dia", "ctr"),
        tabela("Por dia", "dia", ["investimento", "resultados", "custo", "ctr"], 20),
      ]),
    },
    {
      id: "entrega",
      titulo: "Entrega e leilão",
      descricao: "Impressões, CPM e CPC: quanto custa aparecer e onde o leilão está mais caro.",
      paraQuem: "Para quem cuida do lance e do público",
      tema: "Mídia paga",
      perguntas: ["por que o cpm subiu?", "quanto custa aparecer?", "conjuntos com cpm mais alto"],
      fontes: midia,
      exige: soMeta,
      numeros: ["cpm", "cpc"],
      pecas: pecas("entrega", [
        numeros("Entrega no período", ["impressoes", "cpm", "cpc", "ctr"]),
        com("area", serie("CPM por dia", "cpm", 12)),
        barras("CPM por conjunto, do menor ao maior", "cpm", "conjunto", "asc", 8),
        barras("CPC por campanha, do menor ao maior", "cpc", "campanha", "asc", 8),
      ]),
    },
    {
      id: "trafego",
      titulo: "Tráfego para o site",
      descricao: "Cliques no link, CPC e CTR: quanto a mídia leva para o site ou para a conversa.",
      paraQuem: "Para quem cuida da página de destino",
      tema: "Mídia paga",
      perguntas: ["quantos cliques no link?", "quanto custa cada clique?", "tráfego da mídia para o site"],
      fontes: midia,
      exige: soMeta,
      numeros: ["cliques_no_link", "cpc"],
      pecas: pecas("trafego", [
        numeros("Tráfego no período", ["cliques_no_link", "cpc", "ctr", "investimento"]),
        serie("Cliques no link por dia", "cliques_no_link", 12),
        barras("Cliques no link por campanha", "cliques_no_link", "campanha", "desc", 8),
        tabela("Anúncios", "anuncio", ["cliques_no_link", "cpc", "ctr"], 10),
      ]),
    },
    {
      id: "ativas",
      titulo: "Só o que está rodando",
      descricao: `As campanhas ativas agora: investimento, ${r} e ${C}, sem o que já foi pausado.`,
      paraQuem: "Para quem só quer ver o que está no ar",
      tema: "Mídia paga",
      perguntas: ["campanhas ativas", "o que está rodando agora?", "sem as campanhas pausadas"],
      fontes: midia,
      exige: soMeta,
      numeros: ["investimento", "resultados"],
      pecas: pecas("ativas", [
        ativas(numeros("Campanhas ativas no período", ["investimento", "resultados", "custo", "ctr"])),
        ativas(serie(`${R} por dia, só as ativas`, "resultados", 12)),
        ativas(tabela("Campanhas ativas", "campanha", ["investimento", "resultados", "custo", "ctr"], 12)),
      ]),
    },
    {
      id: "funil-leads",
      titulo: "Funil de captação de leads",
      descricao: "Das impressões ao lead: cliques, page views e leads, com o custo de cada etapa e a passagem entre elas.",
      paraQuem: "Para quem capta cadastros pela mídia",
      tema: "Funil",
      perguntas: ["funil de leads", "quanto custa cada etapa até o lead?", "onde perco gente antes do cadastro?"],
      fontes: midia,
      exige: soMeta,
      numeros: ["ctr", "cpc"],
      pecas: pecas("funil-leads", [
        doTipo("leads", com("funil", numeros("Funil das campanhas de leads", ["impressoes", "cliques_no_link", "pageviews", "leads_meta"]))),
        doTipo("leads", numeros("Custo de cada etapa", ["cpm", "cpc", "cpv", "custo_lead"])),
        doTipo("leads", com("ranking", barras("CPL por campanha, do menor ao maior", "custo_lead", "campanha", "asc", 8))),
        doTipo("leads", tabela("Conjuntos", "conjunto", ["leads_meta", "custo_lead", "pageviews", "cpv"], 12, "desc")),
      ]),
    },
    {
      id: "funil-conversas",
      titulo: "Funil de conversas",
      descricao: "Das impressões à conversa no WhatsApp ou no Direct: cliques, page views e conversas, com o custo de cada etapa.",
      paraQuem: "Para quem atende por mensagem e tráfego local",
      tema: "Funil",
      perguntas: ["funil de conversas", "quanto custa cada conversa no whatsapp?", "tráfego local até a conversa"],
      fontes: midia,
      exige: soMeta,
      numeros: ["ctr", "cpc"],
      pecas: pecas("funil-conversas", [
        com("funil", numeros("Funil até a conversa", ["impressoes", "cliques_no_link", "pageviews", "conversas"])),
        numeros("Custo de cada etapa", ["cpm", "cpc", "cpv", "custo_conversa"]),
        com("ranking", barras("Conversas por campanha", "conversas", "campanha", "desc", 8)),
        tabela("Conjuntos", "conjunto", ["conversas", "custo_conversa", "cliques_no_link", "cpc"], 12, "desc"),
      ]),
    },
    {
      id: "funil-ecommerce",
      titulo: "Funil do e-commerce",
      descricao: "Das impressões à compra: page view, produto visto, carrinho, pagamento e compra, com o custo de cada etapa.",
      paraQuem: "Para quem vende na loja on-line pela mídia",
      tema: "Funil",
      perguntas: ["funil de vendas da loja", "quanto custa cada carrinho?", "onde o funil do e-commerce perde gente?"],
      fontes: midia,
      exige: soMeta,
      numeros: ["ctr", "cpc"],
      pecas: pecas("funil-loja", [
        com("funil", numeros("Funil do e-commerce", ["impressoes", "cliques_no_link", "pageviews", "view_content", "carrinhos", "pagamentos", "compras"])),
        numeros("Custo de cada etapa", ["cpm", "cpc", "cpv", "custo_carrinho", "custo_pagamento", "custo_compra"]),
        com("ranking", barras("Custo por compra por campanha", "custo_compra", "campanha", "asc", 8)),
        tabela("Campanhas", "campanha", ["carrinhos", "custo_carrinho", "compras", "custo_compra"], 12, "desc"),
      ]),
    },
    {
      id: "variacao-diaria",
      titulo: "Variação por dia",
      descricao: `Investimento, ${r} e ${C} de cada dia, e o padrão dos melhores e dos piores dias da semana.`,
      paraQuem: "Para quem acompanha a conta todo dia e ajusta a verba",
      tema: "Resultado",
      perguntas: ["variação por dia", "qual o melhor dia da semana?", "padrão dos piores dias"],
      fontes: midia,
      exige: soMeta,
      numeros: ["investimento", "custo"],
      pecas: pecas("variacao", [
        com("combinado", serie2(`Investimento e ${r} por dia`, ["investimento", "resultados"])),
        com("area", serie(`${C} por dia`, "custo", 12)),
        com("dias_da_semana", barras(`${R} por dia da semana`, "resultados", "dia", "desc", 20)),
        com("dias_da_semana", barras(`${C} por dia da semana`, "custo", "dia", "asc", 20)),
        tabela("Por dia", "dia", ["investimento", "resultados", "custo", "ctr"], 20),
      ]),
    },
    {
      id: "publicos",
      titulo: "Públicos",
      descricao: `Cada conjunto (o público) com a % da verba, ${r}, ${C} e a avaliação: acima, na média ou abaixo.`,
      paraQuem: "Para quem decide quais públicos manter, parar ou testar",
      tema: "Públicos",
      perguntas: ["quais públicos funcionam?", "quais públicos parar?", "investimento por público"],
      fontes: midia,
      exige: soMeta,
      numeros: ["resultados", "custo"],
      pecas: pecas("publicos", [
        com("cartoes", tabela("Públicos", "conjunto", ["investimento", "resultados", "custo", "ctr"], 12)),
        com("dispersao", tabela("Investimento × resultado por público", "conjunto", ["investimento", "resultados"], 20)),
        com("rosca", barras("Investimento por público", "investimento", "conjunto", "desc", 8)),
        com("ranking", barras(`${R} por público`, "resultados", "conjunto", "desc", 8)),
        com("avaliacao", tabela("Avaliação dos públicos", "conjunto", ["investimento", "resultados", "custo", "cpm", "ctr", "cpc"], 20)),
      ]),
    },
    {
      id: "criativos",
      titulo: "Criativos",
      descricao: `Anúncios por CTR, ${C} e CPM: os que seguram e os que cansaram.`,
      paraQuem: "Para quem cuida dos criativos",
      tema: "Criativos",
      perguntas: ["melhores criativos", "anúncios com ctr mais baixo", "quais anúncios cansaram?"],
      fontes: midia,
      exige: soMeta,
      numeros: ["ctr", "cpm"],
      // Os criativos em cartões, com a miniatura (PD-160): o pronto de criativos mostra o criativo, não só o nome.
      pecas: pecas("criativos", [
        numeros("Entrega", ["ctr", "cpm", "cpc", "impressoes"]),
        com("cartoes", tabela("Os criativos do período", "anuncio", ["investimento", "ctr", "custo", "cpm"], 12)),
        tabela("Anúncios de maior CTR", "anuncio", ["ctr", "custo", "investimento", "impressoes"], 10),
        com("ranking", barras("CTR mais baixo", "ctr", "anuncio", "asc", 6, 12)),
      ]),
    },
    {
      id: "anuncios",
      titulo: "Anúncios que trazem resultado",
      descricao: `Os anúncios por ${r} e por ${C}: onde vale pôr mais verba e o que trocar.`,
      paraQuem: "Para quem decide qual criativo escalar",
      tema: "Criativos",
      perguntas: [`qual anúncio traz mais ${r}?`, "melhores anúncios", "qual criativo escalar?"],
      fontes: midia,
      exige: soMeta,
      numeros: ["resultados", "custo"],
      pecas: pecas("anuncios", [
        com("ranking", barras(`${R} por anúncio`, "resultados", "anuncio", "desc", 8)),
        com("ranking", barras(`${C} por anúncio, do menor ao maior`, "custo", "anuncio", "asc", 8)),
        tabela("Anúncios", "anuncio", ["resultados", "custo", "ctr", "investimento"], 12),
      ]),
    },
    {
      id: "conjuntos",
      titulo: "Conjuntos de anúncios",
      descricao: `Cada conjunto com investimento, ${r}, ${C} e CTR: os públicos que funcionam.`,
      paraQuem: "Para quem testa públicos",
      tema: "Criativos",
      perguntas: ["qual público funciona melhor?", "conjuntos por resultado", `${C.toLowerCase()} por conjunto`],
      fontes: midia,
      exige: soMeta,
      numeros: ["resultados", "custo"],
      pecas: pecas("conjuntos", [
        com("ranking", barras(`${R} por conjunto`, "resultados", "conjunto", "desc", 8)),
        com("rosca", barras("Investimento por conjunto", "investimento", "conjunto", "desc", 8)),
        tabela("Conjuntos", "conjunto", ["investimento", "resultados", "custo", "ctr"], 12),
      ]),
    },
    {
      id: "meta-vs-google",
      titulo: "Meta Ads vs Google Ads",
      descricao: venda ? `As duas plataformas lado a lado: investimento, ${r}, ${C} e ROAS.` : `As duas plataformas lado a lado: investimento, ${r} e ${C}.`,
      paraQuem: "Para quem decide para onde vai a próxima verba",
      tema: "Mídia paga",
      perguntas: ["meta ou google?", "comparar as plataformas", "google ads contra meta ads"],
      fontes: midia,
      exige: ["meta_ads", "google_ads"],
      numeros: ["google_investimento", venda ? "google_roas" : "google_cpa"],
      pecas: pecas("meta-google", [
        numeros("Meta Ads no período", venda ? ["investimento", "resultados", "custo", "roas"] : ["investimento", "resultados", "custo", "ctr"]),
        numeros("Google Ads no período", venda ? ["google_investimento", "google_conversoes", "google_cpa", "google_roas"] : ["google_investimento", "google_conversoes", "google_cpa", "google_ctr"]),
        serie("Investimento na Meta Ads por dia", "investimento"),
        serie("Investimento no Google Ads por dia", "google_investimento"),
        tabela("Campanhas da Meta Ads", "campanha", venda ? ["investimento", "resultados", "custo", "roas"] : ["investimento", "resultados", "custo"], 10),
        tabela("Campanhas do Google Ads", "campanha_google", venda ? ["google_investimento", "google_conversoes", "google_cpa", "google_roas"] : ["google_investimento", "google_conversoes", "google_cpa"], 10),
      ]),
      mostra: `Por plataforma: investimento, ${r}, ${C}${venda ? ", ROAS" : ""}, CTR e CPM; investimento e ${C} por campanha.`,
    },
    {
      id: "pago-organico",
      titulo: "Pago vs orgânico",
      descricao: "De onde vem o tráfego do site: sessões, engajamento e conversões por canal e por campanha.",
      paraQuem: "Para quem cuida da marca e do site",
      tema: "Site e busca",
      perguntas: ["de onde vem o tráfego do site?", "pago contra orgânico", "sessões por canal"],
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
      tema: "Site e busca",
      perguntas: ["como estou no google?", "palavras que trazem cliques", "posição na busca"],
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
      tema: "Loja",
      perguntas: ["quanto a loja vendeu?", "ticket médio", "pedidos por dia"],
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
      tema: "Loja",
      perguntas: ["produtos mais vendidos", "qual produto puxa a receita?", "vendas por produto"],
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
      tema: "Vendas",
      perguntas: ["quantas vendas no crm?", "taxa de ganho", "funil de vendas por etapa"],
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
  return lista.filter((p): p is Predefinido => p !== null)
}

export const predefinidoPorId = (id: string, v: Vocabulario) => predefinidos(v).find((p) => p.id === id)

/** Ids dos predefinidos: minúsculas, números e hífen (o banco guarda o mesmo formato no link). */
export const ID_DE_PREDEFINIDO = /^[a-z][a-z0-9-]{1,39}$/
