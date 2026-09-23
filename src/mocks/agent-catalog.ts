// Catálogo do Marketing OS (PD-058 · PRD § 21): copilotos especializados, apresentações e imagens e design.
// Cada agente tem a estrutura do PRD — nome · descrição · objetivo · categoria · entradas · instruções ·
// fontes de contexto · resultado esperado · consumo estimado — e o formato do Agent do Mastra (ADR-001):
// `instructions` e `tools` são o que vira `new Agent({ id, instructions, tools })` quando houver backend.
// As cinco capacidades da PD-039 continuam com o mesmo id (as rotas e as chamadas contextuais não mudam).

import type { AgentBase, AgentId } from "@/mocks/agents"
import { activeCompany, vocab } from "@/mocks/companies"
import type { PlanoNome } from "@/mocks/team"

export type AgentKind = "copiloto" | "apresentacao" | "design"
export type AgentArea = "Marketing" | "Vendas" | "Growth" | "CRM" | "E-commerce"

export const KIND_LABEL: Record<AgentKind, string> = { copiloto: "Copilotos", apresentacao: "Apresentações", design: "Imagens e design" }
export const AREAS: AgentArea[] = ["Marketing", "Vendas", "Growth", "CRM", "E-commerce"]

export type AgentIconKey =
  | "plan" | "chart" | "trend" | "doc" | "tag" | "report" | "deck" | "image" | "sparkles" | "route" | "funnel" | "pen" | "users" | "cart" | "calendar" | "brief" | "layers" | "handshake"

/** Ferramentas do mock. Cada uma vira um `createTool({ id, inputSchema, execute })` no Mastra (ADR-001). */
export type ToolId =
  | "contexto-da-empresa"
  | "consultar-campanhas"
  | "consultar-metas"
  | "consultar-funil"
  | "consultar-produtos"
  | "consultar-rastreamento"
  | "consultar-achados"
  | "buscar-metodos"
  | "consultar-crm"
  | "propor-redistribuicao"
  | "montar-apresentacao"
  | "compor-pecas"

export type AgentMeta = {
  kind: AgentKind
  area: AgentArea
  /** Rótulo sob o nome no cartão: "Planejamento" · "Análise" · "Conteúdo"… */
  category: string
  icon: AgentIconKey
  /** Entrada: o que a pessoa informa (ou a conversa descobre). */
  entrada: string[]
  /** O que o agente lê sozinho da empresa — o chip em destaque. */
  contexto: string
  /** Processo, numa frase. */
  processo: string
  /** Consumo estimado por entrega (PRD § 22 · hipótese). Pergunta de esclarecimento não cobra. */
  credits: number
  /** Plano mínimo (PRD § 13): apresentações e imagens a partir de Crescimento. */
  minPlan: PlanoNome
  tools: ToolId[]
  /** Instruções do agente — o `instructions` do Mastra. Aparecem em "Como ele trabalha". */
  instructions: string
  /** Primeiras sugestões da conversa. */
  starters: string[]
  /** Fonte sem a qual o agente não entrega: loja conectada (E-commerce) ou CRM (em breve, PD-044). */
  requires?: "loja" | "crm"
}

/** Custo por resultado no vocabulário da empresa (PD-048): CPA na Norte, que vende; CPL na clínica, que capta. */
const CUSTO = vocab.custo

const REGRAS = "Não invente dado ausente; diga quando faltar contexto. Separe DADO, INTERPRETAÇÃO, HIPÓTESE e RECOMENDAÇÃO. Estimativa sempre marcada como estimativa. Nenhuma ação é aplicada sem confirmação."

/** Agentes novos do PRD (os cinco da PD-039 estão em `agents.ts`). */
export const CATALOG_BASE: AgentBase[] = [
  { id: "campaign-plan", name: "Planejador de campanhas", shortName: "Planejamento de campanha", fixes: "Campanha nova sem estrutura, público ou orçamento definidos", tagline: "Estrutura uma campanha do objetivo ao orçamento.", description: "Parte da meta e do histórico da conta para propor objetivo, públicos, estrutura, orçamento e critério de sucesso.", usedIn: ["Metas", "Desempenho"], inputs: [], outputSections: ["Objetivo", "Públicos", "Estrutura", "Orçamento", "Critério de sucesso"] },
  { id: "content-plan", name: "Planejador de conteúdo", shortName: "Conteúdo", fixes: "Redes sociais sem pauta ou sem ligação com a venda", tagline: "Pauta de conteúdo de quatro semanas ligada à oferta.", description: "Monta uma pauta semanal por canal a partir da oferta, do público e do que já converte na mídia paga.", usedIn: ["Playbooks"], inputs: [], outputSections: ["Temas", "Calendário", "Formatos", "Ganchos"] },
  { id: "growth-plan", name: "Planejador de Growth", shortName: "Growth", fixes: "Muitas ideias e nenhuma prioridade", tagline: "Hipóteses priorizadas por impacto, confiança e esforço.", description: "Lê metas, achados abertos e funil para montar um backlog de experimentos priorizado (ICE).", usedIn: ["Metas", "Detalhe do achado"], inputs: [], outputSections: ["Meta em foco", "Hipóteses (ICE)", "Primeiro experimento", "Como medir"] },
  { id: "offer-review", name: "Revisor de oferta", shortName: "Oferta", fixes: "Oferta que não se diferencia ou não convence", tagline: "Revisa ofertas e aponta ajustes na proposta de valor.", description: "Compara a oferta atual com o público e com o histórico das campanhas e aponta o que ajustar na proposta de valor.", usedIn: ["Detalhe da campanha", "Detalhe do produto"], inputs: [], outputSections: ["Pontos fortes", "Pontos de melhoria", "Sugestões de ajuste"] },
  { id: "commerce", name: "Analista de e-commerce", shortName: "E-commerce", fixes: "Receita da loja parada sem saber onde o funil perde", tagline: "Lê a loja por produto, funil e canal.", description: "Cruza produtos, funil e mídia para mostrar onde a loja ganha e perde receita no período.", usedIn: ["E-commerce", "Detalhe do produto"], inputs: [], outputSections: ["Resumo da loja", "Produtos em destaque", "Onde o funil perde", "Recomendações"] },
  { id: "crm", name: "Gestor de CRM", shortName: "CRM", fixes: "Lead que chega e ninguém acompanha", tagline: "Cadência de acompanhamento de leads e clientes.", description: "Propõe etapas, cadência e mensagens de acompanhamento. Sem CRM conectado, entrega um modelo.", usedIn: ["CRM"], inputs: [], outputSections: ["Etapas do funil", "Cadência", "Mensagens", "O que medir"] },
  { id: "report-builder", name: "Construtor de relatórios", shortName: "Relatório", fixes: "Relatório mensal que toma o dia inteiro", tagline: "Monta o relatório do período a partir dos dados conectados.", description: "Escolhe as seções pelo público do relatório (diretoria, time, cliente) e escreve a leitura de cada uma.", usedIn: ["Relatórios"], inputs: [], outputSections: ["Resumo executivo", "Indicadores vs meta", "O que mudou", "Próximos passos"] },
  { id: "results-deck", name: "Criador de apresentação de resultados", shortName: "Apresentação de resultados", fixes: "Reunião de resultados sem material", tagline: "Slides do período com números, leitura e próximos passos.", description: "Gera o roteiro de slides do período: resultado vs meta, o que mudou, destaques e próximos passos.", usedIn: ["Relatórios"], inputs: [], outputSections: ["Resultado vs meta", "O que mudou", "Destaques", "Próximos passos"] },
  { id: "marketing-plan", name: "Criador de plano de marketing", shortName: "Plano de marketing", fixes: "Trimestre começando sem plano escrito", tagline: "Plano de marketing do trimestre em slides.", description: "Diagnóstico, metas, canais, orçamento e calendário do trimestre, em formato de apresentação.", usedIn: ["Metas"], inputs: [], outputSections: ["Diagnóstico", "Metas do trimestre", "Canais e orçamento", "Calendário"] },
  { id: "campaign-deck", name: "Criador de plano de campanha", shortName: "Plano de campanha", fixes: "Campanha para aprovar com o cliente ou a diretoria", tagline: "O plano da campanha pronto para apresentar.", description: "Transforma o objetivo da campanha em apresentação: contexto, estratégia, peças, orçamento e cronograma.", usedIn: ["Desempenho"], inputs: [], outputSections: ["Contexto", "Estratégia", "Peças", "Orçamento e cronograma"] },
  { id: "sales-proposal", name: "Criador de proposta comercial", shortName: "Proposta comercial", fixes: "Proposta que demora dias para sair", tagline: "Proposta comercial com escopo, prazos e investimento.", description: "Monta a proposta a partir do cliente, do escopo e do investimento, com a voz da empresa.", usedIn: ["CRM"], inputs: [], outputSections: ["Problema", "Solução e escopo", "Prazo", "Investimento"] },
  { id: "exec-diagnosis", name: "Criador de diagnóstico executivo", shortName: "Diagnóstico executivo", fixes: "Diretoria pedindo 'como estamos' em uma página", tagline: "Diagnóstico executivo da operação em poucos slides.", description: "Resume a operação para a diretoria: onde está, o que preocupa, o que decidir.", usedIn: ["Início", "Relatórios"], inputs: [], outputSections: ["Onde estamos", "O que preocupa", "O que decidir"] },
  { id: "ad-images", name: "Gerador de imagens para anúncios", shortName: "Imagens para anúncios", fixes: "Anúncio parado por falta de peça", tagline: "Composições de anúncio nos formatos da Meta Ads e do Google Ads.", description: "Propõe peças (título, apoio, chamada e formato) a partir da campanha e do criativo de melhor desempenho.", usedIn: ["Detalhe da campanha"], inputs: [], outputSections: ["Peças nos formatos pedidos", "Racional de cada peça"] },
  { id: "social-pieces", name: "Criador de peças para redes sociais", shortName: "Peças para redes", fixes: "Perfil sem constância de publicação", tagline: "Peças de feed e stories alinhadas à pauta.", description: "Gera peças para feed e stories a partir da pauta de conteúdo e da identidade da empresa.", usedIn: ["Playbooks"], inputs: [], outputSections: ["Peças de feed e stories", "Legendas"] },
  { id: "creative-variations", name: "Gerador de variações criativas", shortName: "Variações criativas", fixes: "Criativo vencedor saturando", tagline: "Variações do criativo que funciona, para testar sem começar do zero.", description: "Parte do anúncio de melhor CTR e varia gancho, prova e formato, mantendo o que funciona.", usedIn: ["Detalhe da campanha", "Detalhe do achado"], inputs: [], outputSections: ["Variações", "O que muda em cada uma"] },
  { id: "design-brief", name: "Redator de briefing de design", shortName: "Briefing de design", fixes: "Designer pedindo briefing e recebendo um áudio", tagline: "Briefing claro para designer ou agência.", description: "Escreve o briefing da peça: objetivo, público, mensagem, formato, referências e o que evitar.", usedIn: ["Detalhe da campanha", "Playbooks"], inputs: [], outputSections: ["Objetivo", "Público", "Mensagem", "Formatos", "Evitar"] },
]

const COPILOTO = { kind: "copiloto", minPlan: "Estruturação" } as const
const DECK_TOOLS: ToolId[] = ["contexto-da-empresa", "consultar-campanhas", "consultar-metas", "montar-apresentacao"]
const DECK = { kind: "apresentacao", area: "Growth", category: "Apresentações", icon: "deck", minPlan: "Crescimento", tools: DECK_TOOLS } as const
const DESIGN = { kind: "design", area: "Marketing", category: "Imagens e design", icon: "image", minPlan: "Crescimento" } as const

export const CATALOG_META: Record<AgentId, AgentMeta> = {
  // Os cinco da PD-039
  "media-plan": { ...COPILOTO, area: "Marketing", category: "Análise", icon: "chart", entrada: ["Orçamento do mês", "Meta principal", "Restrições"], contexto: "Campanhas, metas e ritmo de gasto", processo: "Analisar a distribuição entre plataformas e propor a redistribuição", credits: 4, tools: ["contexto-da-empresa", "consultar-campanhas", "consultar-metas", "propor-redistribuicao"], instructions: `Você é o analista de mídia paga da empresa. Compare investimento, retorno e ${CUSTO} por plataforma e campanha contra as metas e proponha a redistribuição com o menor risco. ${REGRAS}`, starters: ["Onde estou desperdiçando orçamento?", "Redistribuir o orçamento do mês", "Comparar Meta Ads e Google Ads"] },
  creative: { ...COPILOTO, area: "Marketing", category: "Análise", icon: "sparkles", entrada: ["Campanha", "Objetivo"], contexto: `Anúncios, CTR, ${CUSTO} e frequência`, processo: "Comparar os criativos da campanha e apontar o que renovar", credits: 3, tools: ["contexto-da-empresa", "consultar-campanhas"], instructions: `Você analisa criativos. Leia os anúncios da campanha, compare CTR, ${CUSTO} e participação no gasto e diga o que renovar primeiro. ${REGRAS}`, starters: ["Qual criativo está saturando?", `Por que o ${CUSTO} subiu nesta campanha?`] },
  landing: { ...COPILOTO, area: "Growth", category: "Análise", icon: "funnel", entrada: ["Página ou produto", "Objetivo"], contexto: activeCompany.hasStore ? "Funil do GA4 e da loja" : "Funil da página no GA4", processo: "Encontrar a etapa do funil que perde e levantar hipóteses", credits: 3, tools: ["contexto-da-empresa", "consultar-funil", "consultar-produtos"], instructions: `Você é o analista de funil. Leia o funil da página etapa a etapa, encontre a maior queda e proponha hipóteses de melhoria, sem afirmar causa. ${REGRAS}`, starters: ["Onde a página perde gente?", "Por que o formulário não converte?"] },
  content: { ...COPILOTO, area: "Marketing", category: "Conteúdo", icon: "pen", entrada: ["Produto ou oferta", "Canal", "Tom"], contexto: "Contexto da empresa e voz da marca", processo: "Escrever variações de texto para o canal escolhido", credits: 2, tools: ["contexto-da-empresa", "consultar-produtos", "consultar-campanhas"], instructions: `Você escreve anúncios, e-mails e mensagens de WhatsApp com a voz da empresa. Parta da oferta e do que já converte. ${REGRAS}`, starters: ["Textos para um anúncio da Meta Ads", "Mensagem de WhatsApp para quem não respondeu"] },
  tracking: { ...COPILOTO, area: "Marketing", category: "Dados", icon: "route", entrada: ["Campanha (opcional)", "Convenção de nomes"], contexto: "Campanhas, UTMs e eventos do GA4", processo: "Diagnosticar lacunas de rastreamento e gerar UTMs", credits: 2, tools: ["consultar-rastreamento", "consultar-campanhas"], instructions: `Você é o especialista em rastreamento. Encontre campanhas sem UTM, páginas sem evento de conversão e proponha a convenção. ${REGRAS}`, starters: ["Quais campanhas estão sem UTM?", "Gerar UTMs para todas as campanhas"] },
  // Copilotos do PRD
  "campaign-plan": { ...COPILOTO, area: "Marketing", category: "Planejamento", icon: "plan", entrada: ["Objetivo", "Orçamento", "Prazo"], contexto: "Metas e histórico de campanhas", processo: "Estruturar a campanha do objetivo ao critério de sucesso", credits: 6, tools: ["contexto-da-empresa", "consultar-metas", "consultar-campanhas", "buscar-metodos"], instructions: `Você planeja campanhas. Parta da meta, use o histórico da conta como referência de custo e proponha estrutura, públicos, orçamento e critério de sucesso. ${REGRAS}`, starters: ["Planejar a campanha do próximo mês", `Campanha para bater a meta de ${activeCompany.hasStore ? "receita" : "leads"}`] },
  "content-plan": { ...COPILOTO, area: "Marketing", category: "Conteúdo", icon: "calendar", entrada: ["Canais", "Oferta do mês", "Frequência"], contexto: "Contexto da empresa e criativos que convertem", processo: "Montar a pauta de quatro semanas por canal", credits: 4, tools: ["contexto-da-empresa", "consultar-campanhas", "buscar-metodos"], instructions: `Você planeja conteúdo orgânico ligado à venda. Use os ganchos que já funcionam na mídia paga. ${REGRAS}`, starters: ["Pauta do próximo mês para Instagram", "Conteúdo para a oferta do mês"] },
  "growth-plan": { ...COPILOTO, area: "Growth", category: "Planejamento", icon: "trend", entrada: ["Meta em foco", "Capacidade do time"], contexto: "Metas, achados abertos e funil", processo: "Priorizar hipóteses por impacto, confiança e esforço", credits: 6, tools: ["consultar-metas", "consultar-achados", "consultar-funil", "buscar-metodos"], instructions: `Você é o planejador de Growth. Transforme metas e achados em hipóteses testáveis e priorize por ICE. Cada hipótese tem métrica e prazo. ${REGRAS}`, starters: ["Backlog de experimentos para a meta do mês", "Qual o primeiro teste a rodar?"] },
  "offer-review": { ...COPILOTO, area: "Growth", category: "Growth", icon: "tag", entrada: ["Oferta atual", "Público", "Proposta de valor"], contexto: "Público ideal e histórico de campanhas", processo: "Revisar a oferta da campanha", credits: 3, tools: ["contexto-da-empresa", "consultar-campanhas", "consultar-produtos"], instructions: `Você revisa ofertas. Avalie clareza, diferencial, prova e risco percebido contra o público, e sugira ajustes concretos. ${REGRAS}`, starters: ["Revisar a oferta da campanha principal", "Minha oferta se diferencia?"] },
  commerce: { ...COPILOTO, area: "E-commerce", category: "Análise", icon: "cart", entrada: ["Período", "Categoria (opcional)"], contexto: "Loja, produtos e funil", processo: "Mostrar onde a loja ganha e perde receita", credits: 4, tools: ["consultar-produtos", "consultar-funil", "consultar-campanhas"], instructions: `Você é o analista de e-commerce. Leia receita, pedidos, ticket médio e taxa de conversão por produto e etapa do funil. ${REGRAS}`, starters: ["Resumo da loja no mês", "Quais produtos puxam a receita?"], requires: "loja" },
  crm: { ...COPILOTO, area: "CRM", category: "Relacionamento", icon: "users", entrada: ["Etapas do funil de vendas", "Canal de contato"], contexto: "Contexto da empresa (CRM em breve)", processo: "Propor a cadência de acompanhamento de leads e clientes", credits: 3, tools: ["consultar-crm", "contexto-da-empresa"], instructions: `Você organiza o acompanhamento comercial. Sem CRM conectado, diga isso e entregue um modelo, não números. ${REGRAS}`, starters: ["Cadência para lead que não respondeu", "Etapas do meu funil de vendas"], requires: "crm" },
  "report-builder": { ...COPILOTO, area: "Growth", category: "Relatórios", icon: "report", entrada: ["Público do relatório", "Período"], contexto: "Indicadores, metas e achados do período", processo: "Montar e escrever o relatório do período", credits: 4, tools: ["consultar-campanhas", "consultar-metas", "consultar-achados"], instructions: `Você monta relatórios. Escolha as seções pelo público e escreva a leitura de cada uma em linguagem de gestor. ${REGRAS}`, starters: ["Relatório do mês para a diretoria", "Resumo semanal para o time"] },
  // Apresentações (Crescimento e Performance)
  "results-deck": { ...DECK, entrada: ["Período", "Público"], contexto: "Indicadores, metas e achados do período", processo: "Roteirizar os slides de resultado", credits: 8, instructions: `Você cria apresentações de resultado: um número por slide, leitura em uma frase e próximos passos. ${REGRAS}`, starters: ["Apresentação de resultados de setembro", "Slides para a reunião de segunda"] },
  "marketing-plan": { ...DECK, entrada: ["Trimestre", "Meta principal", "Orçamento"], contexto: "Metas, campanhas e contexto da empresa", processo: "Escrever o plano do trimestre em slides", credits: 10, tools: [...DECK.tools, "buscar-metodos"], instructions: `Você escreve planos de marketing trimestrais: diagnóstico, metas, canais, orçamento e calendário. ${REGRAS}`, starters: ["Plano de marketing do quarto trimestre"] },
  "campaign-deck": { ...DECK, area: "Marketing", entrada: ["Objetivo da campanha", "Orçamento", "Período"], contexto: "Histórico de campanhas e metas", processo: "Transformar o plano da campanha em apresentação", credits: 8, instructions: `Você apresenta planos de campanha para aprovação: contexto, estratégia, peças, orçamento e cronograma. ${REGRAS}`, starters: ["Plano da campanha de Black Friday", "Apresentar a campanha do próximo mês"] },
  "sales-proposal": { ...DECK, area: "Vendas", entrada: ["Cliente", "Escopo", "Investimento"], contexto: "Contexto da empresa", processo: "Montar a proposta comercial", credits: 8, tools: ["contexto-da-empresa", "montar-apresentacao"], instructions: `Você escreve propostas comerciais objetivas: problema, solução, escopo, prazo, investimento e próximos passos. ${REGRAS}`, starters: ["Proposta para um cliente novo"] },
  "exec-diagnosis": { ...DECK, category: "Apresentações", icon: "report", entrada: ["Público", "Período"], contexto: "Indicadores, metas, achados e funil", processo: "Resumir a operação para a diretoria", credits: 8, tools: [...DECK.tools, "consultar-achados"], instructions: `Você escreve diagnósticos executivos: onde estamos, o que preocupa e o que decidir, em no máximo cinco slides. ${REGRAS}`, starters: ["Diagnóstico executivo do mês"] },
  // Imagens e design (Crescimento e Performance)
  "ad-images": { ...DESIGN, entrada: ["Campanha", "Formato"], contexto: "Criativo de melhor CTR e identidade da empresa", processo: "Compor peças de anúncio nos formatos das plataformas", credits: 10, tools: ["consultar-campanhas", "contexto-da-empresa", "compor-pecas"], instructions: `Você compõe peças de anúncio. Parta do criativo de melhor CTR: título curto, uma prova e uma chamada. ${REGRAS}`, starters: ["Peças para a campanha principal", "Stories para remarketing"] },
  "social-pieces": { ...DESIGN, entrada: ["Tema", "Formato"], contexto: "Pauta de conteúdo e identidade da empresa", processo: "Criar peças de feed e stories", credits: 10, tools: ["contexto-da-empresa", "compor-pecas"], instructions: `Você cria peças para redes sociais com a identidade da empresa, sem prometer resultado. ${REGRAS}`, starters: ["Três posts para esta semana", "Stories da oferta do mês"] },
  "creative-variations": { ...DESIGN, icon: "layers", entrada: ["Campanha", "O que variar"], contexto: "Anúncio de melhor CTR", processo: "Variar gancho, prova e formato do criativo vencedor", credits: 8, tools: ["consultar-campanhas", "compor-pecas"], instructions: `Você gera variações do criativo vencedor, mudando uma variável por vez para o teste ser legível. ${REGRAS}`, starters: ["Variações do melhor anúncio", "Testar outro gancho"] },
  "design-brief": { ...DESIGN, icon: "brief", entrada: ["Peça", "Objetivo", "Prazo"], contexto: "Identidade da empresa e campanha", processo: "Escrever o briefing para designer ou agência", credits: 3, tools: ["contexto-da-empresa", "consultar-campanhas"], instructions: `Você escreve briefings de design completos e curtos: objetivo, público, mensagem, formatos, referências e o que evitar. ${REGRAS}`, starters: ["Briefing para as peças do mês", "Briefing de uma página de destino"] },
}
