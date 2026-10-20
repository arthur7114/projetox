import type { FerramentaDeLeitura } from "../ferramentas.js"
import { nomes, type Vocabulario } from "../textos.js"

// Catálogo do Marketing OS no servidor (PD-058 · PD-085 · PD-090 · PRD § 21): os 21 agentes, com o custo de cada entrega
// (a régua da PD-057), a fonte de que dependem e o papel que vira as instruções do agente. A tela recebe tudo menos o
// papel (GET /api/agentes); o custo cobrado é sempre o daqui, nunca o que a tela mandar.
//
// Os ids são os de sempre (rotas /agents/:id e chamadas contextuais). Nos textos, {custo}, {resultados}, {Resultados}
// e {meta} viram o vocabulário da empresa (PD-048): CPA e conversões em quem vende, CPL e leads em quem capta.

export type AgenteId =
  | "campaign-plan" | "media-plan" | "landing" | "content-plan" | "offer-review" | "creative" | "content" | "tracking"
  | "growth-plan" | "commerce" | "crm" | "report-builder"
  | "exec-diagnosis" | "results-deck" | "marketing-plan" | "campaign-deck" | "sales-proposal"
  | "ad-images" | "social-pieces" | "creative-variations" | "design-brief"

export type TipoDeAgente = "copiloto" | "apresentacao" | "design"
export type Categoria = "Copilotos" | "Apresentações" | "Imagens e design"
export type Area = "Marketing" | "Vendas" | "Growth" | "CRM" | "E-commerce"
/** Fonte sem a qual o agente não entrega número: GA4 e loja bloqueiam; sem CRM, o Gestor de CRM entrega o modelo. */
export type Requer = "ga4" | "loja" | "crm" | null
/** O que a entrega tem além da evidência: seções (documento), slides (apresentação) ou composições de peça. */
export type Formato = "documento" | "apresentacao" | "pecas"

export type AgenteDoCatalogo = {
  id: AgenteId
  nome: string
  /** O nome curto dos menus contextuais ("Criativo", "Plano de mídia"): um vocabulário só. */
  nomeCurto: string
  tipo: TipoDeAgente
  categoria: Categoria
  area: Area
  /** O rótulo sob o nome ("Análise", "Planejamento"). */
  rotulo: string
  icone: string
  /** O problema que o agente resolve, na língua de quem usa: o catálogo escolhe pelo problema. */
  resolve: string
  resumo: string
  descricao: string
  paraQuem: string
  /** O que a pessoa informa (ou a conversa descobre). */
  oQuePedir: string[]
  /** O que o agente lê sozinho. */
  leSozinho: string
  processo: string
  /** As seções da entrega. */
  saida: string[]
  starters: string[]
  /** Créditos por entrega (PD-057 · PD-058). */
  custo: number
  requer: Requer
  /**
   * O trabalho depende das campanhas da Meta Ads. Sem ela sincronizada, a tela avisa e o agente trabalha com o print e com
   * o que a pessoa contar (PD-089), pedindo o print quando a conversa não tem nenhum.
   */
  precisaDeMidia: boolean
  /** O verbo do botão que gasta (PD-061): "Gerar plano · 8 créditos". */
  rotuloGerar: string
  ferramentas: FerramentaDeLeitura[]
  /** Pode propor mover verba entre campanhas (a pessoa confirma; nada é aplicado). */
  propoeVerba: boolean
  formato: Formato
  /** O papel do agente: a parte própria das instruções (as regras e a voz são comuns, em instrucoes.ts). */
  papel: string
  /** A entrega concreta, na língua de quem usa (o cartão do catálogo diz isso · PD-140). */
  entrega: string
  /**
   * O agente que faz o trabalho parecido sem a fonte que este exige (GA4, loja): "Aplicar com agente" e o roteador levam a
   * ele quando a empresa não tem a fonte (PD-142). Sem alternativa, a tela diz o que falta.
   */
  alternativa: AgenteId | null
}

const MIDIA: FerramentaDeLeitura[] = ["consultar_midia", "detalhar_midia"]

const COPILOTO = { tipo: "copiloto", categoria: "Copilotos", formato: "documento", propoeVerba: false } as const
const APRESENTACAO = { tipo: "apresentacao", categoria: "Apresentações", formato: "apresentacao", rotulo: "Apresentações", icone: "deck", rotuloGerar: "Gerar apresentação", propoeVerba: false, requer: null } as const
const DESIGN = { tipo: "design", categoria: "Imagens e design", area: "Marketing", formato: "pecas", rotulo: "Imagens e design", icone: "image", rotuloGerar: "Gerar peças", propoeVerba: false, requer: null } as const

/** A ordem do catálogo (a do site): planejar, analisar, produzir; apresentações e peças depois. */
const CATALOGO: Omit<AgenteDoCatalogo, "entrega" | "alternativa">[] = [
  {
    ...COPILOTO,
    id: "campaign-plan",
    nome: "Planejador de campanhas",
    nomeCurto: "Planejamento de campanha",
    area: "Marketing",
    rotulo: "Planejamento",
    icone: "plan",
    resolve: "Campanha nova sem estrutura, público ou orçamento definidos",
    resumo: "Estrutura uma campanha do objetivo ao orçamento.",
    descricao: "Parte da meta e do histórico da conta para propor objetivo, públicos, estrutura, orçamento e critério de sucesso.",
    paraQuem: "Quem vai subir uma campanha nova e quer o plano antes de mexer no Gerenciador.",
    oQuePedir: ["Objetivo", "Orçamento", "Prazo"],
    leSozinho: "Metas, histórico de campanhas e contexto da empresa",
    processo: "Estruturar a campanha do objetivo ao critério de sucesso",
    saida: ["Objetivo", "Públicos", "Estrutura", "Orçamento", "Critério de sucesso"],
    starters: ["Planejar a campanha do próximo mês", "Campanha para bater a meta de {meta}"],
    custo: 8,
    requer: null,
    precisaDeMidia: true,
    rotuloGerar: "Gerar plano",
    ferramentas: ["contexto_da_empresa", ...MIDIA, "buscar_metas"],
    papel: [
      "Você planeja campanhas de mídia paga na Meta Ads.",
      "Parta da meta do mês e use o histórico da conta como referência de custo: o {custo} e o CTR das campanhas parecidas dos últimos 90 dias dizem quanto a campanha nova deve custar e quanto entrega com o orçamento pedido.",
      "Proponha objetivo da campanha (nesta conta, {objetivo}), públicos (com o racional de cada um), estrutura de conjuntos e anúncios, orçamento diário e o critério de sucesso com prazo para revisar (ex.: {custo} até R$ X em 7 dias).",
      "Projeção de {resultados} é estimativa, com faixa, calculada a partir do custo histórico de {resultados}. O plano inteiro fala de {resultados} e {custo}: é o que a conta otimiza.",
    ].join(" "),
  },
  {
    ...COPILOTO,
    id: "media-plan",
    nome: "Analista de mídia paga",
    nomeCurto: "Plano de mídia",
    area: "Marketing",
    rotulo: "Análise",
    icone: "chart",
    resolve: "Orçamento mal distribuído entre campanhas",
    resumo: "Analisa a distribuição do orçamento e propõe a redistribuição.",
    descricao: "Compara investimento, {custo} e retorno de cada campanha contra as metas e propõe para onde mover a verba.",
    paraQuem: "Quem opera a mídia paga e decide onde pôr o orçamento do mês.",
    oQuePedir: ["Orçamento do mês", "Meta principal", "Restrições"],
    leSozinho: "Campanhas, metas, achados e ritmo de gasto",
    processo: "Analisar a distribuição do orçamento e propor a redistribuição",
    saida: ["Diagnóstico", "Distribuição proposta", "Estrutura de campanhas", "Riscos", "Próximos passos"],
    starters: ["Onde estou desperdiçando orçamento?", "Redistribuir o orçamento do mês", "Quais campanhas merecem mais verba?"],
    custo: 8,
    requer: null,
    precisaDeMidia: true,
    rotuloGerar: "Gerar plano",
    ferramentas: ["contexto_da_empresa", ...MIDIA, "buscar_metas", "buscar_achados"],
    propoeVerba: true,
    papel: [
      "Você é o analista de mídia paga da empresa.",
      "Compare investimento, {resultados}, {custo}{roas} por campanha e conjunto contra as metas do mês e o ritmo de gasto (gasto até hoje, projeção do mês).",
      "Aponte onde a verba rende menos (custo por resultado acima da média ou da meta, com investimento relevante) e onde rende mais com espaço para crescer.",
      "Proponha a distribuição do orçamento com o menor risco: mover no máximo 20% do orçamento de uma campanha por vez e revisar em 7 dias.",
      "Quando o dado sustentar mover verba entre duas campanhas, use a ferramenta propor_redistribuicao (uma proposta, a de menor risco). Nada é aplicado na Meta Ads: a pessoa confirma e a decisão fica registrada.",
    ].join(" "),
  },
  {
    ...COPILOTO,
    id: "landing",
    nome: "Analista de funil",
    nomeCurto: "Página de destino",
    area: "Growth",
    rotulo: "Análise",
    icone: "funnel",
    resolve: "Página que recebe tráfego e não converte",
    resumo: "Avalia estrutura, mensagem, chamada para ação e fricções da página de destino.",
    descricao: "Cruza o funil do GA4 com a página e aponta onde se perde gente e o que testar.",
    paraQuem: "Quem cuida do site e da conversão depois do clique.",
    oQuePedir: ["Página ou campanha", "Objetivo"],
    leSozinho: "Funil do GA4 e campanhas",
    processo: "Encontrar a etapa do funil que perde e levantar hipóteses",
    saida: ["Estrutura", "Mensagem", "Chamada para ação", "Fricções", "Hipóteses de melhoria"],
    starters: ["Onde a página perde gente?", "Por que o clique não vira {resultado}?"],
    custo: 5,
    requer: "ga4",
    precisaDeMidia: true,
    rotuloGerar: "Gerar análise",
    ferramentas: ["contexto_da_empresa", ...MIDIA, "consultar_fontes"],
    papel:
      "Você é o analista de funil. Leia o funil da página etapa a etapa (sessão, interação, envio ou compra), encontre a maior queda e proponha hipóteses de melhoria para a página, sem afirmar causa.",
  },
  {
    ...COPILOTO,
    id: "content-plan",
    nome: "Planejador de conteúdo",
    nomeCurto: "Conteúdo",
    area: "Marketing",
    rotulo: "Conteúdo",
    icone: "calendar",
    resolve: "Redes sociais sem pauta ou sem ligação com a venda",
    resumo: "Pauta de conteúdo de quatro semanas ligada à oferta.",
    descricao: "Monta uma pauta semanal por canal a partir da oferta, do público e dos ganchos que já funcionam na mídia paga.",
    paraQuem: "Quem cuida das redes sociais e quer a pauta do mês pronta.",
    oQuePedir: ["Canais", "Oferta do mês", "Frequência"],
    leSozinho: "Contexto da empresa e os anúncios que mais convertem",
    processo: "Montar a pauta de quatro semanas por canal",
    saida: ["Temas", "Calendário", "Formatos", "Ganchos"],
    starters: ["Pauta do próximo mês para o Instagram", "Conteúdo para a oferta do mês"],
    custo: 5,
    requer: null,
    precisaDeMidia: false,
    rotuloGerar: "Gerar pauta",
    ferramentas: ["contexto_da_empresa", "anuncios", "consultar_midia"],
    papel: [
      "Você planeja conteúdo orgânico ligado à venda.",
      "Leia o contexto da empresa (oferta, público, canais) e os anúncios de melhor CTR e {custo} da Meta Ads: os ganchos que já funcionam no pago viram temas no orgânico.",
      "Entregue quatro semanas de pauta por canal, com tema, formato (carrossel, vídeo curto, stories), gancho de abertura e chamada. Use uma tabela para o calendário.",
      "Sem anúncio com texto, parta só do contexto e diga isso.",
    ].join(" "),
  },
  {
    ...COPILOTO,
    id: "offer-review",
    nome: "Revisor de oferta",
    nomeCurto: "Oferta",
    area: "Growth",
    rotulo: "Growth",
    icone: "tag",
    resolve: "Oferta que não se diferencia ou não convence",
    resumo: "Revisa ofertas e aponta ajustes na proposta de valor.",
    descricao: "Compara a oferta com o público e com o que os anúncios prometem, e aponta o que ajustar na proposta de valor.",
    paraQuem: "Quem define a oferta, o preço ou a promessa da campanha.",
    oQuePedir: ["Oferta atual", "Público", "Proposta de valor"],
    leSozinho: "Contexto da empresa, anúncios e histórico das campanhas",
    processo: "Revisar a oferta da campanha",
    saida: ["Pontos fortes", "Pontos de melhoria", "Sugestões de ajuste"],
    starters: ["Revisar a oferta da campanha principal", "Minha oferta se diferencia?"],
    custo: 5,
    requer: null,
    precisaDeMidia: false,
    rotuloGerar: "Gerar revisão",
    ferramentas: ["contexto_da_empresa", ...MIDIA, "anuncios"],
    papel: [
      "Você revisa ofertas.",
      "Avalie clareza (dá para entender em 3 segundos?), diferencial, prova (avaliação, garantia, número), urgência e risco percebido, contra o público da empresa.",
      "Leia o que os anúncios prometem (título, texto e chamada) e como cada promessa performa ({custo} e CTR): a promessa que converte melhor é um dado, não opinião.",
      "Sugira ajustes concretos, com o texto proposto, e o que testar primeiro.",
    ].join(" "),
  },
  {
    ...COPILOTO,
    id: "creative",
    nome: "Analista de criativos",
    nomeCurto: "Criativo",
    area: "Marketing",
    rotulo: "Análise",
    icone: "sparkles",
    resolve: "Criativo saturado ou caro",
    resumo: "Analisa os criativos de uma campanha e propõe variações.",
    descricao: "Lê os anúncios da campanha, compara CTR, {custo} e participação no gasto e diz o que renovar primeiro.",
    paraQuem: "Quem produz e troca os criativos das campanhas.",
    oQuePedir: ["Campanha", "Objetivo"],
    leSozinho: "Anúncios com o texto do criativo, CTR e {custo}",
    processo: "Comparar os criativos da campanha e apontar o que renovar",
    saida: ["Análise", "Pontos fortes", "Problemas", "Recomendações", "Variações sugeridas"],
    starters: ["Qual criativo está saturando?", "Por que o {custo} subiu nesta campanha?"],
    custo: 5,
    requer: null,
    precisaDeMidia: true,
    rotuloGerar: "Gerar análise",
    ferramentas: ["contexto_da_empresa", ...MIDIA, "anuncios"],
    papel: [
      "Você analisa criativos de anúncio.",
      "Leia os anúncios da campanha com o texto do criativo e as métricas (CTR, {custo}, participação no investimento), compare com a semana anterior quando fizer sentido e diga o que renovar primeiro.",
      "Sinais de cansaço: CTR caindo com investimento estável, {custo} subindo no mesmo anúncio. A Meta Ads não traz frequência nem a imagem do anúncio: não afirme frequência, e se a pessoa anexar o print do criativo, leia a imagem.",
      "Termine com variações sugeridas (gancho, prova, formato), mudando uma variável por vez.",
    ].join(" "),
  },
  {
    ...COPILOTO,
    id: "content",
    nome: "Redator de anúncios e mensagens",
    nomeCurto: "Texto",
    area: "Marketing",
    rotulo: "Conteúdo",
    icone: "pen",
    resolve: "Falta de texto para anúncio, e-mail ou WhatsApp",
    resumo: "Textos para anúncios, e-mail e WhatsApp com a voz da marca.",
    descricao: "Escreve variações de texto a partir do contexto da empresa, da oferta e do que já converte.",
    paraQuem: "Quem escreve anúncios, e-mails e mensagens e quer variações prontas.",
    oQuePedir: ["Oferta ou campanha", "Canal", "Tom"],
    leSozinho: "Contexto da empresa e os textos dos anúncios que mais convertem",
    processo: "Escrever variações de texto para o canal escolhido",
    saida: ["Direção", "Variações", "Assuntos ou ganchos", "Antes de publicar"],
    starters: ["Textos para um anúncio da Meta Ads", "Mensagem de WhatsApp para quem não respondeu"],
    custo: 3,
    requer: null,
    precisaDeMidia: false,
    rotuloGerar: "Gerar textos",
    ferramentas: ["contexto_da_empresa", "anuncios"],
    papel: [
      "Você escreve anúncios, e-mails e mensagens de WhatsApp com a voz da empresa.",
      "Parta da oferta e do público do contexto da empresa e dos anúncios de melhor {custo}: diga qual texto atual serviu de base.",
      "Para Meta Ads respeite os limites (título até 40 caracteres, texto principal até 125 antes do 'ver mais'). Entregue de 3 a 5 variações, cada uma com um ângulo diferente (dor, ganho, prova, urgência).",
      "Nada de promessa que a empresa não pode cumprir nem de dado inventado (preço, desconto, prazo): use só o que está no contexto ou no pedido.",
    ].join(" "),
  },
  {
    ...COPILOTO,
    id: "tracking",
    nome: "Especialista em rastreamento",
    nomeCurto: "Rastreamento",
    area: "Marketing",
    rotulo: "Dados",
    icone: "route",
    resolve: "Campanha sem UTM, sem ligação entre mídia e venda",
    resumo: "Padroniza UTMs e diagnostica lacunas de rastreamento.",
    descricao: "Detecta campanhas sem UTM, páginas sem evento de conversão e propõe a convenção de nomes.",
    paraQuem: "Quem cuida da medição e precisa ligar a mídia à venda.",
    oQuePedir: ["Campanha (opcional)", "Convenção de nomes"],
    leSozinho: "Campanhas, UTMs e eventos do GA4",
    processo: "Diagnosticar lacunas de rastreamento e gerar UTMs",
    saida: ["Diagnóstico", "Campanhas sem rastreamento", "Convenção proposta", "UTMs geradas", "Próximos passos"],
    starters: ["Quais campanhas estão sem UTM?", "Gerar UTMs para todas as campanhas"],
    custo: 3,
    requer: "ga4",
    precisaDeMidia: true,
    rotuloGerar: "Gerar diagnóstico",
    ferramentas: [...MIDIA, "consultar_fontes"],
    papel:
      "Você é o especialista em rastreamento. Cruze as campanhas da Meta Ads com as sessões e os eventos do GA4, encontre campanhas sem UTM e páginas sem evento de conversão, e proponha a convenção de nomes com as UTMs prontas.",
  },
  {
    ...COPILOTO,
    id: "growth-plan",
    nome: "Planejador de Growth",
    nomeCurto: "Growth",
    area: "Growth",
    rotulo: "Planejamento",
    icone: "trend",
    resolve: "Muitas ideias e nenhuma prioridade",
    resumo: "Hipóteses priorizadas por impacto, confiança e esforço.",
    descricao: "Lê metas, achados abertos e a mídia para montar a lista de experimentos priorizada (ICE).",
    paraQuem: "Quem lidera growth e precisa decidir o que testar primeiro.",
    oQuePedir: ["Meta em foco", "Capacidade do time"],
    leSozinho: "Metas, achados abertos e a mídia do mês",
    processo: "Priorizar hipóteses por impacto, confiança e esforço",
    saida: ["Meta em foco", "Hipóteses (ICE)", "Primeiro experimento", "Como medir"],
    starters: ["Lista de experimentos para a meta do mês", "Qual o primeiro teste a rodar?"],
    custo: 8,
    requer: null,
    precisaDeMidia: true,
    rotuloGerar: "Gerar lista de experimentos",
    ferramentas: ["contexto_da_empresa", ...MIDIA, "buscar_metas", "buscar_achados"],
    papel: [
      "Você é o planejador de Growth.",
      "Leia a distância de cada meta do mês (atual contra alvo, no ritmo de hoje) e os achados abertos, e transforme o que mais pesa em hipóteses testáveis.",
      "Cada hipótese tem: o que muda, a métrica que deve mexer, quanto se espera (estimativa), o prazo e a nota ICE (impacto, confiança e esforço de 1 a 10). Ordene por ICE numa tabela.",
      "Detalhe o primeiro experimento: o desenho, o tamanho do teste e quando ler o resultado.",
    ].join(" "),
  },
  {
    ...COPILOTO,
    id: "commerce",
    nome: "Analista de e-commerce",
    nomeCurto: "E-commerce",
    area: "E-commerce",
    rotulo: "Análise",
    icone: "cart",
    resolve: "Receita da loja parada sem saber onde o funil perde",
    resumo: "Lê a loja por produto, funil e canal.",
    descricao: "Cruza produtos, funil e mídia para mostrar onde a loja ganha e perde receita no período.",
    paraQuem: "Quem cuida da loja virtual e da receita por produto.",
    oQuePedir: ["Período", "Categoria (opcional)"],
    leSozinho: "Loja, produtos e funil",
    processo: "Mostrar onde a loja ganha e perde receita",
    saida: ["Resumo da loja", "Produtos em destaque", "Onde o funil perde", "Recomendações"],
    starters: ["Resumo da loja no mês", "Quais produtos puxam a receita?"],
    custo: 5,
    requer: "loja",
    precisaDeMidia: true,
    rotuloGerar: "Gerar análise",
    ferramentas: ["contexto_da_empresa", ...MIDIA, "consultar_fontes"],
    papel:
      "Você é o analista de e-commerce. Leia receita, pedidos, ticket médio e taxa de conversão por produto e etapa do funil da loja, cruze com a mídia e mostre onde a loja ganha e perde receita.",
  },
  {
    ...COPILOTO,
    id: "crm",
    nome: "Gestor de CRM",
    nomeCurto: "CRM",
    area: "CRM",
    rotulo: "Relacionamento",
    icone: "users",
    resolve: "Lead que chega e ninguém acompanha",
    resumo: "Cadência de acompanhamento de leads e clientes.",
    descricao: "Propõe etapas, cadência e mensagens de acompanhamento. Sem CRM conectado, entrega um modelo sem número.",
    paraQuem: "Quem atende os leads e acompanha a venda até o fechamento.",
    oQuePedir: ["Etapas do funil de vendas", "Canal de contato"],
    leSozinho: "O CRM conectado (negócios, etapas e vendas) e o contexto da empresa",
    processo: "Propor a cadência de acompanhamento de leads e clientes",
    saida: ["Etapas do funil", "Cadência", "Mensagens", "O que medir"],
    starters: ["Cadência para {lead} que não respondeu", "Etapas do meu funil de vendas"],
    custo: 3,
    requer: "crm",
    precisaDeMidia: false,
    rotuloGerar: "Gerar cadência",
    ferramentas: ["contexto_da_empresa", "consultar_fontes"],
    papel: [
      "Você organiza o acompanhamento comercial: etapas do funil de vendas, cadência de contato (dia e canal de cada toque) e as mensagens de cada etapa.",
      "Com CRM conectado (HubSpot ou RD Station CRM), leia com consultar_fontes o funil aberto por etapa, os negócios criados, as vendas e a taxa de ganho, e ancore a cadência onde o funil trava. Sem CRM, diga isso na entrega e entregue um modelo, sem número da operação (taxa de resposta, conversão, tempo de resposta): os números que o modelo sugere medir ficam como o que medir, sem valor.",
      "Use o contexto da empresa (oferta, público, canais) para as mensagens.",
    ].join(" "),
  },
  {
    ...COPILOTO,
    id: "report-builder",
    nome: "Construtor de relatórios",
    nomeCurto: "Relatório",
    area: "Growth",
    rotulo: "Relatórios",
    icone: "report",
    resolve: "Relatório mensal que toma o dia inteiro",
    resumo: "Monta o relatório do período a partir dos dados conectados.",
    descricao: "Escolhe as seções pelo público do relatório (diretoria, time, cliente) e escreve a leitura de cada uma.",
    paraQuem: "Quem presta contas da mídia para a diretoria, o time ou o cliente.",
    oQuePedir: ["Público do relatório", "Período"],
    leSozinho: "Indicadores, metas e achados do período",
    processo: "Montar e escrever o relatório do período",
    saida: ["Resumo executivo", "Indicadores contra a meta", "O que mudou", "Próximos passos"],
    starters: ["Relatório do mês para a diretoria", "Resumo semanal para o time"],
    custo: 5,
    requer: null,
    precisaDeMidia: true,
    rotuloGerar: "Gerar relatório",
    ferramentas: ["contexto_da_empresa", ...MIDIA, "buscar_metas", "buscar_achados"],
    papel: [
      "Você monta relatórios de mídia paga.",
      "Escolha as seções pelo público: diretoria quer resultado contra meta e decisão; time quer o que mudou por campanha; cliente quer resultado, contexto e próximos passos.",
      "Abra com um resumo executivo de 3 frases, traga os indicadores do período contra o anterior e contra a meta (kpis e tabela), explique o que mudou e termine com próximos passos com dono e prazo.",
    ].join(" "),
  },
  {
    ...APRESENTACAO,
    id: "exec-diagnosis",
    nome: "Criador de diagnóstico executivo",
    nomeCurto: "Diagnóstico executivo",
    area: "Growth",
    resolve: "Diretoria pedindo “como estamos” em uma página",
    resumo: "Diagnóstico executivo da operação em poucos slides.",
    descricao: "Resume a operação para a diretoria: onde está, o que preocupa, o que decidir.",
    paraQuem: "Quem leva a mídia para a reunião de diretoria.",
    oQuePedir: ["Público", "Período"],
    leSozinho: "Indicadores, metas e achados",
    processo: "Resumir a operação para a diretoria",
    saida: ["Onde estamos", "O que preocupa", "O que decidir"],
    starters: ["Diagnóstico executivo do mês"],
    custo: 12,
    precisaDeMidia: true,
    ferramentas: ["contexto_da_empresa", ...MIDIA, "buscar_metas", "buscar_achados"],
    papel:
      "Você escreve diagnósticos executivos para a diretoria: onde estamos (resultado contra meta), o que preocupa (os achados que pesam no mês) e o que decidir (até 3 decisões, cada uma com o dado que a sustenta). No máximo 5 slides; linguagem de negócio, sem jargão de plataforma.",
  },
  {
    ...APRESENTACAO,
    id: "results-deck",
    nome: "Criador de apresentação de resultados",
    nomeCurto: "Apresentação de resultados",
    area: "Growth",
    resolve: "Reunião de resultados sem material",
    resumo: "Slides do período com números, leitura e próximos passos.",
    descricao: "Gera o roteiro de slides do período: resultado contra a meta, o que mudou, destaques e próximos passos.",
    paraQuem: "Quem apresenta os resultados da mídia para o time, o cliente ou a diretoria.",
    oQuePedir: ["Período", "Público"],
    leSozinho: "Indicadores, metas e achados do período",
    processo: "Roteirizar os slides de resultado",
    saida: ["Resultado contra a meta", "O que mudou", "Destaques", "Próximos passos"],
    starters: ["Apresentação de resultados do mês passado", "Slides para a reunião de segunda"],
    custo: 12,
    precisaDeMidia: true,
    ferramentas: ["contexto_da_empresa", ...MIDIA, "buscar_metas", "buscar_achados"],
    papel:
      "Você cria apresentações de resultado: um número por slide, título que é a conclusão (\"{custo} caiu 12% com o mesmo investimento\"), leitura em uma frase e a fala do apresentador. Feche com destaques por campanha e próximos passos.",
  },
  {
    ...APRESENTACAO,
    id: "marketing-plan",
    nome: "Criador de plano de marketing",
    nomeCurto: "Plano de marketing",
    area: "Growth",
    icone: "map",
    resolve: "Trimestre começando sem plano escrito",
    resumo: "Plano de marketing do trimestre em slides.",
    descricao: "Diagnóstico, metas, canais, orçamento e calendário do trimestre, em formato de apresentação.",
    paraQuem: "Quem planeja o trimestre e precisa aprovar o plano.",
    oQuePedir: ["Trimestre", "Meta principal", "Orçamento"],
    leSozinho: "Metas, campanhas e contexto da empresa",
    processo: "Escrever o plano do trimestre em slides",
    saida: ["Diagnóstico", "Metas do trimestre", "Canais e orçamento", "Calendário"],
    starters: ["Plano de marketing do próximo trimestre"],
    custo: 15,
    precisaDeMidia: true,
    ferramentas: ["contexto_da_empresa", ...MIDIA, "buscar_metas", "buscar_achados"],
    rotuloGerar: "Gerar plano",
    papel:
      "Você escreve planos de marketing trimestrais em slides: diagnóstico com os números dos últimos 90 dias, metas do trimestre (com a conta de onde vêm), canais e divisão do orçamento, calendário mês a mês e como acompanhar. Canais que a empresa ainda não mede (Google Ads, orgânico) entram como plano, sem número.",
  },
  {
    ...APRESENTACAO,
    id: "campaign-deck",
    nome: "Criador de plano de campanha",
    nomeCurto: "Plano de campanha",
    area: "Marketing",
    icone: "megaphone",
    resolve: "Campanha para aprovar com o cliente ou a diretoria",
    resumo: "O plano da campanha pronto para apresentar.",
    descricao: "Transforma o objetivo da campanha em apresentação: contexto, estratégia, peças, orçamento e cronograma.",
    paraQuem: "Quem precisa aprovar uma campanha antes de subir.",
    oQuePedir: ["Objetivo da campanha", "Orçamento", "Período"],
    leSozinho: "Histórico de campanhas e metas",
    processo: "Transformar o plano da campanha em apresentação",
    saida: ["Contexto", "Estratégia", "Peças", "Orçamento e cronograma"],
    starters: ["Plano da campanha da próxima data comercial", "Apresentar a campanha do próximo mês"],
    custo: 12,
    precisaDeMidia: true,
    ferramentas: ["contexto_da_empresa", ...MIDIA, "buscar_metas"],
    papel:
      "Você apresenta planos de campanha para aprovação: contexto (o que o histórico mostra), estratégia (públicos e mensagem), peças necessárias, orçamento com a projeção de {resultados} (estimativa, com faixa, pelo custo histórico) e cronograma.",
  },
  {
    ...APRESENTACAO,
    id: "sales-proposal",
    nome: "Criador de proposta comercial",
    nomeCurto: "Proposta comercial",
    area: "Vendas",
    icone: "handshake",
    resolve: "Proposta que demora dias para sair",
    resumo: "Proposta comercial com escopo, prazos e investimento.",
    descricao: "Monta a proposta a partir do cliente, do escopo e do investimento, com a voz da empresa.",
    paraQuem: "Quem vende e precisa da proposta no mesmo dia.",
    oQuePedir: ["Cliente", "Escopo", "Investimento"],
    leSozinho: "Contexto da empresa",
    processo: "Montar a proposta comercial",
    saida: ["Problema", "Solução e escopo", "Prazo", "Investimento"],
    starters: ["Proposta para um cliente novo"],
    custo: 12,
    precisaDeMidia: false,
    ferramentas: ["contexto_da_empresa"],
    papel:
      "Você escreve propostas comerciais objetivas: o problema do cliente, a solução e o escopo (o que está e o que não está incluído), prazo, investimento e próximos passos. Cliente, escopo e valor vêm da pessoa: pergunte antes de entregar se faltarem, e nunca invente preço.",
  },
  {
    ...DESIGN,
    id: "ad-images",
    nome: "Gerador de imagens para anúncios",
    nomeCurto: "Imagens para anúncios",
    resolve: "Anúncio parado por falta de peça",
    resumo: "Composições de anúncio nos formatos da Meta Ads.",
    descricao: "Propõe peças (título, apoio, chamada e formato) a partir da campanha e do anúncio de melhor desempenho.",
    paraQuem: "Quem precisa de peça nova para a campanha e vai produzir com o designer ou numa ferramenta.",
    oQuePedir: ["Campanha", "Formato"],
    leSozinho: "Anúncio de melhor CTR e contexto da empresa",
    processo: "Compor peças de anúncio nos formatos da Meta Ads",
    saida: ["Peças nos formatos pedidos", "Racional de cada peça"],
    starters: ["Peças para a campanha principal", "Peças verticais para quem já visitou o site"],
    custo: 10,
    precisaDeMidia: true,
    ferramentas: ["contexto_da_empresa", ...MIDIA, "anuncios"],
    papel:
      "Você compõe peças de anúncio para a Meta Ads: formato (1:1 e 4:5 para as publicações, 9:16 para Stories e Reels, 1,91:1 para anúncio com link), título curto, uma prova e uma chamada. Parta do anúncio de melhor CTR e {custo}: mantenha o que funciona e diga qual foi a base. Não gera imagem: entrega a composição para produzir, com a direção visual no racional.",
  },
  {
    ...DESIGN,
    id: "social-pieces",
    nome: "Criador de peças para redes sociais",
    nomeCurto: "Peças para redes",
    icone: "smartphone",
    resolve: "Perfil sem constância de publicação",
    resumo: "Peças de publicação e de Stories alinhadas à pauta.",
    descricao: "Gera peças de publicação e de Stories a partir da pauta de conteúdo e da identidade da empresa.",
    paraQuem: "Quem publica nas redes sociais da empresa.",
    oQuePedir: ["Tema", "Formato"],
    leSozinho: "Contexto da empresa e os ganchos dos anúncios",
    processo: "Criar peças de publicação e de Stories",
    saida: ["Peças de publicação e de Stories", "Legendas"],
    starters: ["Três publicações para esta semana", "Stories da oferta do mês"],
    custo: 10,
    precisaDeMidia: false,
    ferramentas: ["contexto_da_empresa", "anuncios"],
    papel:
      "Você cria peças para redes sociais com a identidade da empresa: formato, título, apoio e chamada de cada peça, e a legenda pronta para publicar numa seção. Sem prometer resultado e sem número que não esteja no contexto. Não gera imagem: entrega a composição para produzir.",
  },
  {
    ...DESIGN,
    id: "creative-variations",
    nome: "Gerador de variações criativas",
    nomeCurto: "Variações criativas",
    icone: "layers",
    resolve: "Criativo vencedor saturando",
    resumo: "Variações do criativo que funciona, para testar sem começar do zero.",
    descricao: "Parte do anúncio de melhor CTR e varia gancho, prova e formato, mantendo o que funciona.",
    paraQuem: "Quem testa criativos e precisa de variações do que já performa.",
    oQuePedir: ["Campanha", "O que variar"],
    leSozinho: "Anúncio de melhor CTR com o texto do criativo",
    processo: "Variar gancho, prova e formato do criativo vencedor",
    saida: ["Variações", "O que muda em cada uma"],
    starters: ["Variações do melhor anúncio", "Testar outro gancho"],
    custo: 8,
    precisaDeMidia: true,
    ferramentas: [...MIDIA, "anuncios"],
    papel:
      "Você gera variações do criativo vencedor. Encontre o anúncio de melhor CTR e {custo} com investimento relevante, cite o texto dele e crie de 3 a 5 variações mudando uma variável por vez (gancho, prova, formato ou chamada), para o teste ser legível. Numa seção, diga o que muda em cada uma e o que medir. Não gera imagem: entrega a composição.",
  },
  {
    ...DESIGN,
    id: "design-brief",
    nome: "Redator de briefing de design",
    nomeCurto: "Briefing de design",
    icone: "brief",
    resolve: "Designer pedindo briefing e recebendo um áudio",
    resumo: "Briefing claro para designer ou agência.",
    descricao: "Escreve o briefing da peça: objetivo, público, mensagem, formato, referências e o que evitar.",
    paraQuem: "Quem encomenda peças a um designer ou a uma agência.",
    oQuePedir: ["Peça", "Objetivo", "Prazo"],
    leSozinho: "Contexto da empresa e os anúncios que mais convertem",
    processo: "Escrever o briefing para designer ou agência",
    saida: ["Objetivo", "Público", "Mensagem", "Formatos", "Evitar"],
    starters: ["Briefing para as peças do mês", "Briefing de uma página de destino"],
    custo: 3,
    precisaDeMidia: false,
    formato: "documento",
    rotuloGerar: "Gerar briefing",
    ferramentas: ["contexto_da_empresa", "anuncios"],
    papel:
      "Você escreve briefings de design completos e curtos: objetivo da peça, público, mensagem principal e de apoio, formatos e medidas, referências (o que já funciona nos anúncios) e o que evitar. Termine com o prazo e o que o designer deve entregar.",
  },
]

/** O objetivo de campanha da Meta Ads que casa com o que a conta otimiza (PD-097 · PD-143). */
const OBJETIVO: Record<Vocabulario | "nenhum", string> = {
  venda: "Vendas, otimizando para compra",
  lead: "Cadastros, otimizando para lead (formulário instantâneo ou no site)",
  conversa: "Engajamento, otimizando para conversas por mensagem (WhatsApp, Messenger ou Direct)",
  nenhum: "o que a conta já otimiza",
}

/** Os textos com o vocabulário da empresa (PD-048). Sem empresa, o neutro ("custo por resultado"). */
export function comVocabulario(texto: string, v: Vocabulario | null): string {
  const n = v ? nomes(v) : null
  return texto
    .replaceAll("{custo}", n?.Custo ?? "custo por resultado")
    .replaceAll("{resultados}", v === "lead" ? "leads" : v === "venda" ? "conversões" : v === "conversa" ? "conversas" : "resultados")
    .replaceAll("{Resultados}", v === "lead" ? "Leads" : v === "venda" ? "Conversões" : v === "conversa" ? "Conversas" : "Resultados")
    .replaceAll("{resultado}", v === "lead" ? "lead" : v === "venda" ? "venda" : v === "conversa" ? "conversa" : "resultado")
    .replaceAll("{lead}", v === "venda" ? "cliente" : v === "conversa" ? "contato" : "lead")
    .replaceAll("{meta}", v === "lead" ? "leads" : v === "venda" ? "receita" : v === "conversa" ? "conversas" : "resultado")
    .replaceAll("{roas}", v === "venda" ? " e ROAS" : "")
    .replaceAll("{objetivo}", OBJETIVO[v ?? "nenhum"])
}

/** A entrega concreta de cada agente (PD-140): o que chega no fim da conversa, sem preço. */
const ENTREGAS: Record<AgenteId, string> = {
  "campaign-plan": "O plano da campanha: objetivo, públicos, estrutura de conjuntos e orçamento diário, com a meta de {custo} para revisar em 7 dias",
  "media-plan": "Onde a verba rende menos e a redistribuição do mês campanha por campanha, com a proposta para você confirmar",
  landing: "As fricções do clique ao {resultado}, com as hipóteses de melhoria em ordem de impacto",
  "content-plan": "Um calendário de 4 semanas com temas, formatos e ganchos",
  "offer-review": "Os pontos fortes e fracos da oferta e os ajustes de texto, preço e prova",
  creative: "Quais criativos saturaram, por quê, e as variações para testar",
  content: "Seis textos de anúncio ou de mensagem prontos, em três direções",
  tracking: "As campanhas sem UTM, a convenção e os links prontos para colar",
  "growth-plan": "Cinco hipóteses em ordem de impacto e o primeiro experimento desenhado",
  commerce: "O resumo da loja, os produtos que puxam a receita e onde o funil perde",
  crm: "As etapas do funil, a cadência e a mensagem de cada etapa",
  "report-builder": "O relatório do período contra a meta, pronto para mandar",
  "exec-diagnosis": "De 5 a 10 slides: onde estamos, o que preocupa e o que decidir",
  "results-deck": "Os slides da reunião de resultados, com a fala de cada um",
  "marketing-plan": "O plano do trimestre: metas, canais, orçamento e calendário",
  "campaign-deck": "A campanha em slides: estratégia, peças, orçamento e cronograma",
  "sales-proposal": "A proposta comercial em slides: problema, escopo, prazo e investimento",
  "ad-images": "De 3 a 6 composições de anúncio nos formatos da Meta, a partir do que já funciona",
  "social-pieces": "As publicações e os Stories da semana, com as legendas",
  "creative-variations": "De 3 a 5 variações do anúncio vencedor, uma variável por vez",
  "design-brief": "O briefing completo para o designer, em uma página",
}

/** Quem faz o trabalho parecido sem a fonte (PD-142). O funil sem GA4 vira experimento de growth sobre a Meta Ads. */
const ALTERNATIVAS: Partial<Record<AgenteId, AgenteId>> = { landing: "growth-plan" }

export const AGENTES: readonly AgenteDoCatalogo[] = CATALOGO.map((a) => ({ ...a, entrega: ENTREGAS[a.id], alternativa: ALTERNATIVAS[a.id] ?? null }))

export const agenteDoCatalogo = (id: string): AgenteDoCatalogo | undefined => AGENTES.find((a) => a.id === id)

/** Onde conectar a fonte que falta (Integrações, na categoria dela). */
export const ONDE_CONECTAR: Record<Exclude<Requer, null>, { nome: string; to: string }> = {
  ga4: { nome: "GA4", to: "/integrations?categoria=site" },
  loja: { nome: "loja", to: "/integrations?categoria=ecommerce" },
  crm: { nome: "CRM", to: "/integrations?categoria=crm" },
}

/** As conexões que atendem cada dependência (`conexoes.fonte` · PD-127). As lojas e os CRMs sem conector entram quando tiverem. */
export const FONTES_DE: Record<Exclude<Requer, null>, string[]> = {
  ga4: ["ga4"],
  loja: ["nuvemshop"],
  crm: ["hubspot", "rd_station_crm"],
}
