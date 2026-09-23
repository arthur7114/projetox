// Formações (mock): catálogo → formação → aula. Contratos 09 · 09.1 · 09.2 (screen-contracts.md · PD-035).
// Conteúdo fictício. O player toca um vídeo de exemplo real, o mesmo para todas as aulas (PD-035 revisão).
// Professor único: William Brito (PRD vigente, docs/source/PRD-demand-intelligence).

/**
 * Vídeo de exemplo (18 min, slides da marca, sem áudio), gerado para o protótipo e servido de
 * `public/media`. Cada aula termina na própria duração; o arquivo cobre a aula mais longa (17:50).
 */
export const SAMPLE_VIDEO = [
  { src: "/media/aula-exemplo.webm", type: "video/webm" },
  { src: "/media/aula-exemplo.mp4", type: "video/mp4" },
]

/** Categorias do PRD v2 (§ 4 Formações), na ordem do PRD. */
export const CATEGORIES = ["Tráfego Pago", "Tráfego Orgânico", "Growth", "E-commerce", "Gestão de CRM"] as const
export type Category = (typeof CATEGORIES)[number]

export type Lesson = {
  id: string
  title: string
  /** Duração em segundos. */
  seconds: number
  summary: string
}
export type Module = { title: string; lessons: Lesson[] }
export type Course = {
  id: string
  title: string
  description: string
  category: Category
  level: "Básico" | "Intermediário" | "Avançado"
  instructor: string
  outcomes: string[]
  modules: Module[]
  /** Aulas concluídas no seed, sempre as primeiras na ordem do curso. */
  done: number
  /** Data de conclusão das formações já concluídas no seed. */
  completedAt?: string
  featured?: boolean
}

const l = (id: string, title: string, mmss: string, summary: string): Lesson => {
  const [m, s] = mmss.split(":").map(Number)
  return { id, title, seconds: m * 60 + s, summary }
}

export const courses: Course[] = [
  {
    id: "c2",
    title: "Estrutura de campanhas na Meta Ads",
    description: "Como organizar campanhas, conjuntos e anúncios para o algoritmo aprender rápido e o orçamento ir para o que converte.",
    category: "Tráfego Pago",
    level: "Intermediário",
    instructor: "William Brito",
    outcomes: ["Escolher o objetivo de campanha pelo resultado que importa", "Montar públicos sem sobreposição", "Testar criativos com volume suficiente", "Aumentar a verba sem reiniciar a fase de aprendizado"],
    done: 5,
    modules: [
      {
        title: "Fundamentos da conta",
        lessons: [
          l("c2-1", "Objetivos de campanha e o que cada um otimiza", "14:00", "Cada objetivo faz a Meta Ads buscar um tipo de pessoa. Escolha pelo resultado do negócio."),
          l("c2-2", "Campanha, conjunto e anúncio: quem decide o quê", "15:30", "Em que nível fica cada decisão e por que misturar níveis confunde a leitura."),
          l("c2-3", "Orçamento na campanha ou no conjunto", "13:20", "Quando deixar a Meta Ads distribuir o orçamento e quando travar por conjunto para proteger um teste."),
        ],
      },
      {
        title: "Públicos e criativos",
        lessons: [
          l("c2-4", "Públicos amplos, semelhantes e remarketing", "16:10", "Como usar cada temperatura de público no funil sem que elas disputem o mesmo leilão."),
          l("c2-5", "Criativos: quantos testar e por quanto tempo", "15:40", "Volume mínimo de dados para declarar um vencedor e o erro de trocar criativo antes da hora."),
          l("c2-6", "Fase de aprendizado: o que não mexer", "14:50", "Como ler os resultados enquanto o aprendizado não termina e o que reinicia essa fase."),
        ],
      },
      {
        title: "Crescimento",
        lessons: [
          l("c2-7", "Aumentar o orçamento sem reiniciar o aprendizado", "16:20", "Como aumentar a verba aos poucos e perceber cedo quando ela começa a derrubar o ROAS."),
          l("c2-8", "Matriz de campanhas para a sua conta", "14:10", "Juntar tudo numa matriz de campanhas, partindo do playbook desta formação."),
        ],
      },
    ],
  },
  {
    id: "c3",
    title: "Diagnóstico de CPL alto",
    description: "Um roteiro de uma semana para achar onde o custo por lead subiu e corrigir.",
    category: "Tráfego Pago",
    level: "Intermediário",
    instructor: "William Brito",
    outcomes: ["Decompor o CPL em custo do clique e taxa de conversão", "Reconhecer fadiga de criativo pela frequência", "Montar um plano de correção de 7 dias"],
    done: 0,
    featured: true,
    modules: [
      {
        title: "Onde o custo sobe",
        lessons: [
          l("c3-1", "CPL subiu: custo do clique ou conversão?", "9:30", "Todo diagnóstico começa separando o que acontece no leilão do que acontece depois do clique."),
          l("c3-2", "Frequência, fadiga e CPM", "10:40", "Como a mesma pessoa vendo o mesmo anúncio encarece o lead, e o que a frequência diz sobre isso."),
          l("c3-3", "Página de destino e formulário", "10:10", "Como formulário longo, página lenta ou promessa desalinhada derrubam a conversão depois do clique."),
        ],
      },
      {
        title: "Do diagnóstico à ação",
        lessons: [
          l("c3-4", "Separar sinal de ruído em 7 dias", "9:50", "Quanto dado é preciso para confiar numa variação e quando esperar antes de agir."),
          l("c3-5", "Plano de correção em uma semana", "10:00", "Um plano dia a dia com o que ajustar primeiro e como medir se funcionou."),
        ],
      },
    ],
  },
  {
    id: "c9",
    title: "Google Ads: pesquisa e Performance Max",
    description: "Como separar a pesquisa por intenção e montar a Performance Max a partir do feed e dos sinais de público.",
    category: "Tráfego Pago",
    level: "Avançado",
    instructor: "William Brito",
    outcomes: ["Agrupar palavras-chave por intenção", "Escolher a estratégia de lance pelo dado disponível", "Estruturar grupos de recursos da Performance Max", "Ler a página Insights do Google Ads"],
    done: 0,
    modules: [
      {
        title: "Pesquisa",
        lessons: [
          l("c9-1", "Palavras-chave por intenção", "16:00", "Separar quem pesquisa para comparar de quem pesquisa para comprar, e dar lance diferente para cada um."),
          l("c9-2", "Anúncios responsivos e extensões", "15:20", "Como escrever anúncios que aumentam a taxa de clique sem prometer o que a página não entrega."),
          l("c9-3", "Lances: CPA desejado e ROAS desejado", "17:10", "Quando cada estratégia funciona e quantas conversões por mês ela precisa para não oscilar."),
        ],
      },
      {
        title: "Performance Max",
        lessons: [
          l("c9-4", "Grupos de recursos e sinais de público", "17:00", "Como organizar recursos por coleção e usar sinais de público sem restringir a campanha."),
          l("c9-5", "Feed do Merchant Center", "16:40", "O que no feed decide em quais buscas o produto aparece."),
          l("c9-6", "Ler a página Insights", "17:50", "Como completar no GA4 o que a Performance Max não mostra."),
        ],
      },
    ],
  },
  {
    id: "c7",
    title: "SEO para e-commerce de moda",
    description: "Base técnica e conteúdo para a loja aparecer nas buscas por categoria e por produto, sem depender de mídia.",
    category: "Tráfego Orgânico",
    level: "Intermediário",
    instructor: "William Brito",
    outcomes: ["Organizar categorias e filtros com URLs limpas", "Escrever descrição de produto que ranqueia e vende", "Acompanhar o orgânico no Search Console"],
    done: 0,
    modules: [
      {
        title: "Base técnica",
        lessons: [
          l("c7-1", "Como o Google lê uma loja", "12:10", "O caminho de uma página de produto até aparecer na busca."),
          l("c7-2", "Categorias, filtros e URLs", "13:00", "Evitar páginas duplicadas por filtro e escolher quais combinações merecem indexar."),
        ],
      },
      {
        title: "Conteúdo que vende",
        lessons: [
          l("c7-3", "Descrição de produto que ranqueia", "11:40", "Estrutura de descrição que responde às dúvidas de quem compra e usa os termos de quem busca."),
          l("c7-4", "Guias de estilo e intenção de busca", "12:20", "Conteúdo editorial que leva tráfego para categorias, sem virar blog desconectado da loja."),
          l("c7-5", "Medindo orgânico no Search Console", "10:50", "Como ler a evolução do orgânico e ligá-la ao faturamento."),
        ],
      },
    ],
  },
  {
    id: "c1",
    title: "ROAS, CPL e taxa de conversão",
    description: "O que cada métrica responde e como ler metas pelo ritmo do mês.",
    category: "Growth",
    level: "Básico",
    instructor: "William Brito",
    outcomes: ["Explicar ROAS, CPL, CPA e taxa de conversão", "Ler meta cumulativa por ritmo", "Comparar períodos com o mesmo critério"],
    done: 6,
    completedAt: "2 set 2026",
    modules: [
      {
        title: "O que cada métrica responde",
        lessons: [
          l("c1-1", "Receita, investimento e ROAS", "9:40", "ROAS como relação entre receita atribuída e investimento, e por que ele sozinho não fecha a conta."),
          l("c1-2", "CPL e CPA: quando cada um manda", "11:20", "Custo por lead para quem vende por contato, custo por aquisição para quem vende no site."),
          l("c1-3", "Três taxas de conversão", "12:05", "Por que a conversão da sessão, a do carrinho e a do pagamento contam histórias diferentes."),
        ],
      },
      {
        title: "Lendo as métricas juntas",
        lessons: [
          l("c1-4", "Meta acumulada se lê pelo ritmo", "10:30", "No dia 19 de 30, compare o acumulado com o esperado para a data."),
          l("c1-5", "Comparar períodos com o mesmo critério", "13:10", "O que distorce uma comparação entre períodos e como corrigir antes de concluir."),
          l("c1-6", "Montando o painel da semana", "14:15", "As poucas métricas que merecem olhar toda segunda-feira e o que fazer com cada uma."),
        ],
      },
    ],
  },
  {
    id: "c5",
    title: "Rastreamento e UTMs na prática",
    description: "Uma convenção de UTM que o time segue e a conferência no GA4 para a origem de cada venda não sumir.",
    category: "Growth",
    level: "Básico",
    instructor: "William Brito",
    outcomes: ["Definir uma convenção de UTM única", "Aplicar UTMs em Meta Ads e Google Ads", "Conferir a atribuição no GA4"],
    done: 0,
    modules: [
      {
        title: "Rastreamento de ponta a ponta",
        lessons: [
          l("c5-1", "Por que a origem some", "9:20", "Como redirecionamentos, links sem parâmetro e aplicativos apagam a origem da visita."),
          l("c5-2", "Convenção de UTM que o time segue", "10:40", "Por que a convenção precisa de poucos valores, só minúsculas e um dono."),
          l("c5-3", "UTMs em Meta Ads e Google Ads", "10:10", "Como usar parâmetros dinâmicos e a codificação automática sem que um sobrescreva o outro."),
          l("c5-4", "Conferindo no GA4", "9:50", "A checagem semanal no relatório de aquisição que pega cedo o erro de origem e mídia."),
        ],
      },
    ],
  },
  {
    id: "c6",
    title: "Como ler uma recomendação de IA",
    description: "Como avaliar o que a IA propõe antes de aplicar, camada por camada.",
    category: "Growth",
    level: "Básico",
    instructor: "William Brito",
    outcomes: ["Separar dado de interpretação", "Reconhecer quando desconfiar", "Aplicar com prévia e registro"],
    done: 3,
    completedAt: "14 set 2026",
    modules: [
      {
        title: "Evidência antes de opinião",
        lessons: [
          l("c6-1", "Dado, interpretação, hipótese e recomendação", "10:10", "As quatro camadas de todo achado e por que a hipótese nunca é apresentada como causa."),
          l("c6-2", "Quando desconfiar de uma recomendação", "9:40", "Os sinais de que vale investigar antes de aplicar, como pouco dado ou fonte fora do ar."),
          l("c6-3", "Da recomendação à ação com prévia", "10:10", "Como a prévia mostra o que muda antes da confirmação."),
        ],
      },
    ],
  },
  {
    id: "c4",
    title: "Funil de e-commerce e pagamento",
    description: "Onde a loja perde o pedido entre a sessão e o pagamento aprovado, e como medir cada etapa no GA4.",
    category: "E-commerce",
    level: "Básico",
    instructor: "William Brito",
    outcomes: ["Mapear as etapas do funil da loja", "Reduzir abandono no carrinho e no pagamento", "Medir o funil com eventos de e-commerce"],
    done: 2,
    modules: [
      {
        title: "O funil da loja",
        lessons: [
          l("c4-1", "Da sessão ao pedido: as cinco etapas", "12:00", "Como medir a taxa de cada passagem entre sessão, produto, carrinho, pagamento e pedido."),
          l("c4-2", "Onde o carrinho é abandonado", "13:30", "Os três motivos mais comuns de abandono e como descobrir qual é o da sua loja."),
          l("c4-3", "Frete e prazo como fator de conversão", "12:40", "O efeito do frete e do prazo na conversão, e quando mostrar cada um."),
        ],
      },
      {
        title: "Pagamento",
        lessons: [
          l("c4-4", "Finalização de compra em uma página ou em etapas", "13:10", "Prós e contras de cada formato e o que testar primeiro."),
          l("c4-5", "Pix, cartão e boleto: aprovação e desistência", "14:20", "Taxa de aprovação por meio de pagamento e o custo de cada pedido que não fecha."),
        ],
      },
      {
        title: "Medição",
        lessons: [
          l("c4-6", "Funil no GA4 com eventos de e-commerce", "12:50", "Os quatro eventos do GA4 sem os quais o funil não existe (view_item, add_to_cart, begin_checkout e purchase)."),
          l("c4-7", "Metas de taxa de conversão por etapa", "11:30", "Transformar o funil em metas acompanháveis, com a checagem de página de destino desta formação."),
        ],
      },
    ],
  },
  {
    id: "c8",
    title: "Réguas de relacionamento no CRM",
    description: "Como montar réguas de e-mail e WhatsApp que trazem recompra sem desgastar a base.",
    category: "Gestão de CRM",
    level: "Básico",
    instructor: "William Brito",
    outcomes: ["Segmentar clientes por recência, frequência e valor", "Montar as réguas de boas-vindas, carrinho e recompra", "Medir a receita atribuída ao CRM"],
    done: 0,
    modules: [
      {
        title: "Base de clientes",
        lessons: [
          l("c8-1", "Segmentar por recência, frequência e valor", "13:00", "A matriz RFV em planilha e os segmentos que merecem régua própria."),
          l("c8-2", "Consentimento e higiene da base", "11:30", "Pedir consentimento, tratar descadastro e limpar a base para a entrega não cair."),
        ],
      },
      {
        title: "Réguas",
        lessons: [
          l("c8-3", "Boas-vindas e primeira compra", "12:20", "A sequência dos primeiros sete dias e a oferta que converte sem viciar em desconto."),
          l("c8-4", "Carrinho abandonado por e-mail e WhatsApp", "13:10", "Quanto esperar entre mensagens e quando trocar de canal ou parar."),
          l("c8-5", "Recompra e reativação", "12:40", "Janela de recompra por categoria e a régua para quem sumiu."),
          l("c8-6", "Medindo receita atribuída ao CRM", "12:20", "Como medir a receita do CRM com grupo de controle e chegar a um número defensável."),
        ],
      },
    ],
  },
]

// ── helpers ────────────────────────────────────────────────────────────────────────────────────

export const findCourse = (id: string | undefined) => courses.find((c) => c.id === id)
export const lessonsOf = (c: Course) => c.modules.flatMap((m) => m.lessons)
export const lessonCount = (c: Course) => lessonsOf(c).length
export const courseSeconds = (c: Course) => lessonsOf(c).reduce((a, x) => a + x.seconds, 0)
/** Posição 1-based da aula no curso e o módulo a que ela pertence. */
export function lessonPosition(c: Course, lessonId: string) {
  const all = lessonsOf(c)
  const index = all.findIndex((x) => x.id === lessonId)
  const moduleIndex = c.modules.findIndex((m) => m.lessons.some((x) => x.id === lessonId))
  return { index, number: index + 1, total: all.length, lesson: all[index], prev: all[index - 1], next: all[index + 1], moduleIndex, module: c.modules[moduleIndex] }
}

/** "1h10" · "50min" — a duração de curso, arredondada ao minuto. */
export function fmtCourseDuration(seconds: number) {
  const min = Math.round(seconds / 60)
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m}min`
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`
}
/** "14:05" — relógio do player e duração de aula. */
export function fmtClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}
/** Código de validação do certificado: estável por formação; prefixo da marca (TG = The Growth · PD-045). */
export const certificateCode = (c: Course) => `TG-${c.id.toUpperCase()}-${(c.title.length * 7919).toString(36).toUpperCase().slice(-4)}`
