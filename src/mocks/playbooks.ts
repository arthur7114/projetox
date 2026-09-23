// Playbooks (Q37 A · PD-050): processo em etapas, não mais arquivo para baixar. Cada etapa diz o que fazer, tem
// itens marcáveis e, quando cabe, o material de `assets` (misc.ts), o agente do Marketing OS e a tela da
// plataforma onde a etapa se faz. PRD § 14 (Playbooks) e § 6 do catálogo: objetivo, quando usar, categoria,
// etapas, duração estimada, progresso, formações e agentes relacionados.
//
// O conteúdo é o mesmo para as duas empresas e se adapta a quem não tem loja (PD-040): as etapas são as mesmas,
// na mesma ordem, para a âncora `#etapa-N` que outras telas usam apontar para a mesma etapa nas duas empresas;
// muda o texto (pedido → lead, CPA → CPL) e a tela (E-commerce só com loja).

import type { AgentId } from "@/mocks/agents"
import { activeCompanyId, COMPANIES, findCompany, type CompanyId } from "@/mocks/companies"

/** Ids fixos: Início, Perguntar à IA e Marketing OS linkam para eles (`/playbooks/<id>#etapa-<n>`). */
export const PLAYBOOK_IDS = ["planejamento-campanhas", "estruturacao-midia", "revisao-funil", "analise-performance", "experimentos", "reuniao-resultados"] as const
export type PlaybookId = (typeof PLAYBOOK_IDS)[number]

/** Categorias do filtro, na ordem do catálogo. `id` vai na URL (`?categoria=conversao`). */
export const PLAYBOOK_CATEGORIES = [
  { id: "planejamento", label: "Planejamento" },
  { id: "midia", label: "Mídia" },
  { id: "conversao", label: "Conversão" },
  { id: "analise", label: "Análise" },
  { id: "rotina", label: "Rotina" },
] as const
export type PlaybookCategory = (typeof PLAYBOOK_CATEGORIES)[number]["label"]

/** Item marcável. O id é estável e igual nas duas empresas: é ele que o progresso guarda. */
export type ChecklistItem = { id: string; label: string }

export type PlaybookStep = {
  title: string
  /** O que fazer, em uma ou duas frases. */
  todo: string
  items: ChecklistItem[]
  /** Id de `assets` (misc.ts): o arquivo para baixar nesta etapa. */
  material?: string
  /** Agente do Marketing OS ("Aplicar com …"); com material, abre com `?material=`. */
  agent?: AgentId
  /** Tela da plataforma onde a etapa se faz. */
  screen?: { label: string; to: string }
}

export type Playbook = {
  id: PlaybookId
  title: string
  objective: string
  whenToUse: string
  category: PlaybookCategory
  /** Duração estimada do processo inteiro. */
  duration: string
  /** Formações relacionadas (ids de `learn.ts`). */
  courses: string[]
  /** Agentes relacionados do Marketing OS. */
  agents: AgentId[]
  steps: PlaybookStep[]
}

/** Progresso de um playbook na empresa: itens marcados, início (primeiro item) e conclusão (último item). */
export type PlaybookProgress = { startedAt: string; checked: string[]; finishedAt?: string }

/**
 * Playbooks de uma empresa. A Norte vende (conversão · CPA · pedido); a Clínica Aurora capta lead (lead · CPL ·
 * formulário) e não tem loja. Clínica odontológica: nenhum texto sugere preço ou promessa de resultado.
 */
export function playbooksFor(id: CompanyId): Playbook[] {
  const empresa = findCompany(id) ?? COMPANIES[0]
  const { custo, resultados } = empresa.vocab
  const porLoja = <T>(comLoja: T, semLoja: T): T => (empresa.hasStore ? comLoja : semLoja)

  return [
    {
      id: "planejamento-campanhas",
      title: "Planejamento de campanhas",
      objective: "Começar o mês com a verba distribuída e a meta de cada campanha definida.",
      whenToUse: "Na virada do mês, antes de a verba nova entrar. Também antes de uma campanha nova ou de uma data forte do calendário comercial.",
      category: "Planejamento",
      duration: "1 semana",
      courses: ["c2", "c1"],
      agents: ["media-plan", "content"],
      steps: [
        {
          title: "Ler o mês que terminou",
          todo: "Compare cada campanha com a meta e decida o que segue no plano novo.",
          items: [
            { id: "pc-1a", label: "Resultado de cada meta anotado" },
            { id: "pc-1b", label: `Campanhas acima do ${custo} máximo listadas` },
            { id: "pc-1c", label: "Decisão anotada para cada campanha" },
          ],
          screen: { label: "Abrir Desempenho", to: "/performance?visao=por-campanha" },
        },
        {
          title: "Definir as metas",
          todo: porLoja(
            "Parta da receita que o mês precisa e chegue ao ROAS mínimo e ao CPA máximo que fecham a conta.",
            "Parta de quantas avaliações a agenda comporta e chegue ao volume de leads e ao CPL máximo que fecham a conta."
          ),
          items: [
            { id: "pc-2a", label: porLoja("Receita e ROAS mínimo do mês", "Leads do mês pela capacidade da agenda") },
            { id: "pc-2b", label: `${custo} máximo e orçamento total` },
            { id: "pc-2c", label: "Metas do mês cadastradas" },
          ],
          screen: { label: "Abrir Metas", to: "/goals" },
        },
        {
          title: "Marcar as datas do mês",
          todo: "Liste as datas comerciais e os eventos próprios que pedem campanha específica ou mais verba.",
          items: [
            { id: "pc-3a", label: "Datas comerciais do mês marcadas" },
            { id: "pc-3b", label: porLoja("Lançamentos e coleções no calendário", "Férias e agenda dos dentistas conferidas") },
            { id: "pc-3c", label: "Semanas de verba maior definidas" },
          ],
          material: "a6",
        },
        {
          title: "Distribuir a verba",
          todo: porLoja(
            "Divida o orçamento por plataforma e por campanha pelo ROAS e pelo CPA de cada uma, e separe uma parte para teste.",
            "Divida o orçamento por plataforma e por campanha pelo CPL e pelo volume de leads de cada uma, e separe uma parte para teste."
          ),
          items: [
            { id: "pc-4a", label: "Verba por plataforma" },
            { id: "pc-4b", label: "Orçamento diário por campanha" },
            { id: "pc-4c", label: "Verba de teste separada" },
          ],
          material: "a1",
          agent: "media-plan",
        },
        {
          title: "Preparar o pedido de criativo",
          todo: "Defina público e oferta de cada campanha antes de pedir o criativo.",
          items: [
            { id: "pc-5a", label: "Público e oferta de cada campanha" },
            { id: "pc-5b", label: "Mensagem principal e chamada para ação" },
            { id: "pc-5c", label: porLoja("Mesma oferta no anúncio e na página", "Texto sem preço nem promessa de resultado") },
          ],
          material: "a4",
          agent: "content",
        },
        {
          title: "Programar o acompanhamento",
          todo: "Agende a leitura semanal do ritmo do orçamento, para corrigir a verba antes do fim do mês.",
          items: [
            { id: "pc-6a", label: "Leitura semanal do orçamento programada" },
            { id: "pc-6b", label: `Alerta de ${custo} acima da meta ligado` },
          ],
          screen: { label: "Abrir Programação", to: "/routines" },
        },
      ],
    },
    {
      id: "estruturacao-midia",
      title: "Estruturação de mídia paga",
      objective: "Deixar Meta Ads e Google Ads com uma campanha por objetivo e o resultado ligado à campanha que o trouxe.",
      whenToUse: "Ao abrir ou herdar uma conta de anúncios. Também quando não dá para dizer qual campanha trouxe o resultado.",
      category: "Mídia",
      duration: "2 semanas",
      courses: ["c2", "c9"],
      agents: ["tracking", "media-plan"],
      steps: [
        {
          title: "Padronizar nomes e UTMs",
          todo: "Defina uma convenção de nome e de UTM e aplique nas campanhas ativas antes de criar as novas.",
          items: [
            { id: "em-1a", label: "Convenção de nome de campanha definida" },
            { id: "em-1b", label: "UTM em todos os anúncios ativos" },
            { id: "em-1c", label: "Codificação automática ligada no Google Ads" },
          ],
          material: "a5",
          agent: "tracking",
        },
        {
          title: "Conferir o que cada plataforma otimiza",
          todo: porLoja(
            "Confirme que Meta Ads e Google Ads recebem a compra com o valor do pedido, contada uma vez só.",
            "Confirme que Meta Ads e Google Ads recebem o envio do formulário e o clique no WhatsApp, cada um contado uma vez só."
          ),
          items: porLoja(
            [
              { id: "em-2a", label: "Compra chegando às duas plataformas" },
              { id: "em-2b", label: "Valor do pedido enviado com a compra" },
              { id: "em-2c", label: "Nenhuma compra contada em dobro" },
            ],
            [
              { id: "em-2a", label: "Envio do formulário marcado como conversão" },
              { id: "em-2b", label: "Clique no WhatsApp marcado como conversão" },
              { id: "em-2c", label: "Nenhum lead contado em dobro" },
            ]
          ),
          screen: { label: "Abrir Integrações", to: "/integrations" },
        },
        {
          title: "Montar a matriz de campanhas",
          todo: "Separe as campanhas por objetivo e por temperatura de público, sem dois conjuntos disputando as mesmas pessoas.",
          items: [
            { id: "em-3a", label: "Uma campanha por objetivo" },
            { id: "em-3b", label: "Públicos sem sobreposição entre conjuntos" },
            { id: "em-3c", label: "Pesquisa de marca separada da genérica" },
          ],
          material: "a2",
          agent: "media-plan",
        },
        {
          title: "Subir os criativos",
          todo: "Coloque mais de uma variação em cada conjunto, para a plataforma ter o que comparar.",
          items: [
            { id: "em-4a", label: "Variações de gancho em cada conjunto" },
            { id: "em-4b", label: "Versão em vídeo vertical" },
          ],
          agent: "creative",
        },
        {
          title: "Esperar a fase de aprendizado",
          todo: `Acompanhe a primeira semana sem editar as campanhas e decida pelo ${custo} depois dela.`,
          items: [
            { id: "em-5a", label: "Nenhuma edição grande na primeira semana" },
            { id: "em-5b", label: "Aumentos de verba feitos aos poucos" },
          ],
          screen: { label: "Abrir Desempenho", to: "/performance?visao=por-campanha" },
        },
      ],
    },
    {
      id: "revisao-funil",
      title: "Revisão do funil",
      objective: porLoja(
        "Achar a etapa entre a sessão e o pedido em que a compra se perde e corrigir antes de mexer na mídia.",
        "Achar a etapa entre a sessão e o lead em que o contato se perde e corrigir antes de mexer na mídia."
      ),
      whenToUse: `Quando a taxa de conversão cai com o tráfego estável. Também quando o ${custo} sobe e o custo por clique não.`,
      category: "Conversão",
      duration: "1 semana",
      // Sem loja, o funil é o da página com formulário: a formação de funil de e-commerce não serve à clínica.
      courses: porLoja(["c4"], ["c3"]),
      agents: ["landing"],
      steps: [
        {
          title: "Medir cada etapa",
          todo: porLoja(
            "Monte o funil da sessão ao pedido e compare cada etapa com o período anterior.",
            "Monte o funil da sessão ao lead enviado e compare cada etapa com o período anterior."
          ),
          items: [
            { id: "rf-1a", label: porLoja("Sessões, carrinho, pagamento e pedidos", "Sessões, formulários iniciados e leads enviados") },
            { id: "rf-1b", label: "Taxa de cada etapa sobre a anterior" },
            { id: "rf-1c", label: "Mesma leitura no celular e no computador" },
          ],
          screen: porLoja({ label: "Abrir E-commerce", to: "/commerce" }, { label: "Abrir Desempenho", to: "/performance" }),
        },
        {
          title: "Isolar a queda",
          todo: porLoja(
            "Fique com a etapa que mais caiu e veja se a queda é da loja toda ou de alguns produtos.",
            "Fique com a etapa que mais caiu e veja se a queda é do site todo ou de uma página."
          ),
          items: [
            { id: "rf-2a", label: "Etapa que mais caiu identificada" },
            { id: "rf-2b", label: porLoja("Comparação com produtos sem queda", "Comparação com as outras páginas de campanha") },
          ],
          screen: { label: "Abrir Achados", to: "/intelligence" },
        },
        {
          title: "Testar como cliente",
          todo: porLoja(
            "Faça uma compra de teste do produto ao pagamento aprovado e anote cada atrito.",
            "Envie o formulário da página como um paciente faria e anote cada campo que trava."
          ),
          items: porLoja(
            [
              { id: "rf-3a", label: "Compra de teste no celular" },
              { id: "rf-3b", label: "Compra de teste no computador" },
              { id: "rf-3c", label: "Frete e prazo visíveis antes do pagamento" },
            ],
            [
              { id: "rf-3a", label: "Envio de teste no celular" },
              { id: "rf-3b", label: "Envio de teste no computador" },
              { id: "rf-3c", label: "Lead de teste recebido pela equipe" },
            ]
          ),
          material: "a3",
          agent: "landing",
        },
        {
          title: "Corrigir o maior atrito",
          todo: "Corrija primeiro o que trava mais gente e anote a data da mudança.",
          items: [
            { id: "rf-4a", label: "Correção publicada" },
            { id: "rf-4b", label: "Data da mudança anotada" },
          ],
        },
        {
          title: "Medir de novo em 7 dias",
          todo: "Compare a etapa corrigida nos 7 dias seguintes com os 7 anteriores, sem outra mudança na página nesse intervalo.",
          items: [
            { id: "rf-5a", label: "Leitura programada para 7 dias depois" },
            { id: "rf-5b", label: "Resultado comparado com a semana anterior à correção" },
          ],
          screen: { label: "Abrir Programação", to: "/routines" },
        },
      ],
    },
    {
      id: "analise-performance",
      title: "Análise de performance",
      objective: "Ler o período com o mesmo critério e sair com uma decisão para cada campanha fora da meta.",
      whenToUse: "Toda semana, antes da reunião de resultados. Também quando um achado de custo aparece no Início.",
      category: "Análise",
      duration: "2 horas",
      courses: ["c1", "c6"],
      agents: ["creative", "media-plan"],
      steps: [
        {
          title: "Conferir os dados",
          todo: "Veja se as fontes sincronizaram e se os dois períodos têm o mesmo número de dias.",
          items: [
            { id: "ap-1a", label: "Fontes sincronizadas" },
            { id: "ap-1b", label: "Períodos com o mesmo número de dias" },
          ],
          screen: { label: "Abrir Integrações", to: "/integrations" },
        },
        {
          title: "Comparar com a meta",
          todo: "Leia as metas que acumulam pelo ritmo do mês e as de custo pela distância ao teto.",
          items: [
            { id: "ap-2a", label: "Metas acumuladas lidas pelo ritmo" },
            { id: "ap-2b", label: porLoja("ROAS e CPA comparados com a meta", "CPL comparado com a meta") },
          ],
          screen: { label: "Abrir Metas", to: "/goals" },
        },
        {
          title: "Separar leilão e pós-clique",
          todo: `Se o ${custo} subiu, veja se foi o CPM ou o CTR, que vêm antes do clique, ou a taxa de conversão, que vem depois.`,
          items: [
            { id: "ap-3a", label: "CPM e CTR por campanha" },
            { id: "ap-3b", label: "Taxa de conversão por campanha" },
            { id: "ap-3c", label: "Alta localizada antes ou depois do clique" },
          ],
          agent: "creative",
          screen: { label: "Abrir Desempenho", to: "/performance?visao=midia" },
        },
        {
          title: "Decidir por campanha",
          todo: "Escolha uma ação para cada campanha fora da meta e leve as mudanças de verba para o plano de mídia.",
          items: [
            { id: "ap-4a", label: "Uma ação por campanha fora da meta" },
            { id: "ap-4b", label: "Plano de mídia atualizado" },
          ],
          material: "a1",
          agent: "media-plan",
        },
        {
          title: "Registrar a decisão",
          todo: "Anote em cada achado o que foi decidido, para a próxima análise partir dali.",
          items: [
            { id: "ap-5a", label: "Decisão registrada em cada achado" },
            { id: "ap-5b", label: "Próxima análise na agenda" },
          ],
          screen: { label: "Abrir Achados", to: "/intelligence" },
        },
      ],
    },
    {
      id: "experimentos",
      title: "Construção de experimentos",
      objective: "Testar uma mudança por vez, com a métrica de sucesso escolhida antes, e decidir pelo resultado.",
      whenToUse: "Antes de levar uma mudança de página ou de criativo para a conta toda. Também quando o time discorda entre duas opções.",
      category: "Análise",
      duration: "3 semanas",
      courses: ["c2"],
      agents: ["content", "landing"],
      steps: [
        {
          title: "Escrever a hipótese",
          todo: "Diga numa frase o que muda, o que deve acontecer com a métrica e por quê.",
          items: [
            { id: "ex-1a", label: "Hipótese escrita numa frase" },
            { id: "ex-1b", label: "Métrica de sucesso escolhida" },
            { id: "ex-1c", label: `Limite de ${custo} que o teste não pode passar` },
          ],
        },
        {
          title: "Desenhar o teste",
          todo: "Mude uma coisa só e rode as versões ao mesmo tempo, para a data não pesar no resultado.",
          items: [
            { id: "ex-2a", label: "Uma variável por teste" },
            { id: "ex-2b", label: "Versões no ar ao mesmo tempo" },
            { id: "ex-2c", label: `Volume mínimo de ${resultados} por versão` },
          ],
        },
        {
          title: "Preparar as versões",
          todo: "Produza a versão nova com a mesma oferta e o mesmo público da atual, mudando só o que a hipótese pede.",
          items: [
            { id: "ex-3a", label: "Versão nova revisada" },
            { id: "ex-3b", label: "Oferta e público iguais nas versões" },
          ],
          material: "a4",
          agent: "content",
        },
        {
          title: "Rodar sem mexer",
          todo: "Deixe o teste correr até o volume combinado, sem trocar verba ou público no meio.",
          items: [
            { id: "ex-4a", label: "Volume combinado atingido" },
            { id: "ex-4b", label: "Nenhuma mudança durante o teste" },
          ],
          screen: { label: "Abrir Desempenho", to: "/performance" },
        },
        {
          title: "Ler e decidir",
          todo: "Compare as versões na métrica de sucesso e confira o limite de custo antes de declarar a vencedora.",
          items: [
            { id: "ex-5a", label: "Diferença lida com o volume combinado" },
            { id: "ex-5b", label: `Limite de ${custo} conferido` },
            { id: "ex-5c", label: "Vencedora aplicada ou teste encerrado" },
          ],
        },
      ],
    },
    {
      id: "reuniao-resultados",
      title: "Reunião de resultados",
      objective: "Sair da reunião com as decisões da semana, cada uma com dono e prazo.",
      whenToUse: "Toda semana, no mesmo dia e horário. No fim do mês, a mesma pauta serve para o fechamento.",
      category: "Rotina",
      duration: "1 hora",
      courses: ["c1"],
      agents: ["media-plan"],
      steps: [
        {
          title: "Gerar o relatório da semana",
          todo: "Use o mesmo relatório toda semana, com os indicadores contra a meta e o que mudou desde a última reunião.",
          items: [
            { id: "rr-1a", label: "Relatório da semana gerado" },
            { id: "rr-1b", label: "Indicadores lidos contra a meta" },
            { id: "rr-1c", label: "Relatório agendado para a véspera da reunião" },
          ],
          screen: { label: "Abrir Relatórios", to: "/reports" },
        },
        {
          title: "Montar a pauta",
          todo: "Leve só o que pede decisão: metas fora do ritmo e achados de alta severidade.",
          items: [
            { id: "rr-2a", label: "Metas fora do ritmo na pauta" },
            { id: "rr-2b", label: "Achados de alta severidade na pauta" },
          ],
          screen: { label: "Abrir Achados", to: "/intelligence" },
        },
        {
          title: "Conduzir a reunião",
          todo: "Comece pelo que foi decidido na semana anterior e feche cada assunto com uma ação.",
          items: [
            { id: "rr-3a", label: "Decisões da semana anterior revisadas" },
            { id: "rr-3b", label: "Cada assunto fechado com uma ação" },
          ],
          agent: "media-plan",
        },
        {
          title: "Registrar dono e prazo",
          todo: "Anote para cada ação uma pessoa responsável e uma data, no lugar que o time consulta.",
          items: [
            { id: "rr-4a", label: "Dono e prazo em cada ação" },
            { id: "rr-4b", label: "Resumo enviado a quem não participou" },
          ],
        },
      ],
    },
  ]
}

export const playbooks: Playbook[] = playbooksFor(activeCompanyId)

export const findPlaybook = (id: string | undefined) => playbooks.find((p) => p.id === id)
export const itemsOf = (p: Playbook) => p.steps.flatMap((s) => s.items)
/** Detalhe do playbook e, com `etapa` (a partir de 1), a âncora da etapa. */
export const playbookHref = (id: string, etapa?: number) => `/playbooks/${id}${etapa ? `#etapa-${etapa}` : ""}`
/** Primeira etapa de playbook que usa o material (id de `assets`): Formações apontam o arquivo para o processo dele. */
export function materialStep(assetId: string): { playbook: Playbook; etapa: number } | undefined {
  for (const p of playbooks) {
    const i = p.steps.findIndex((s) => s.material === assetId)
    if (i >= 0) return { playbook: p, etapa: i + 1 }
  }
  return undefined
}

// Progresso do seed, por empresa (o processo roda na empresa · Q37 A). As duas revisões de funil seguem a
// história de cada uma (intelligence.ts): a da Norte começou no dia seguinte ao achado do Vestido Midi Linho
// (conversão −40% em 14 set, queda entre o carrinho e o pagamento) e falta comparar com os produtos sem queda;
// a da Aurora começou no dia do achado do Implante (17 set, envios −27%, quase todos no celular) e o próximo
// passo é o envio de teste.
const PROGRESS: Record<CompanyId, Record<string, PlaybookProgress>> = {
  norte: { "revisao-funil": { startedAt: "15 set", checked: ["rf-1a", "rf-1b", "rf-1c", "rf-2a"] } },
  aurora: { "revisao-funil": { startedAt: "17 set", checked: ["rf-1a", "rf-1b", "rf-1c", "rf-2a", "rf-2b"] } },
}
export const playbookProgressSeed: Record<string, PlaybookProgress> = PROGRESS[activeCompanyId]
