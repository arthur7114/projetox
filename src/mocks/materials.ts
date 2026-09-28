// Galeria de Processos (PD-072): documentos para baixar, com a marca The Growth, em `public/materiais/`. Gerados por
// `scripts/materiais/gerar.py` e trocáveis pelos definitivos com o mesmo nome de arquivo. O conteúdo é o mesmo para
// as duas empresas. Os ids `a1`…`a6` são os dos antigos materiais (a Formação e o `?material=` do agente seguem
// apontando para eles) e os seis playbooks mantêm o id do playbook interativo (`/playbooks/:id` leva ao item).

import type { AgentId } from "@/mocks/agents"

export const MATERIAL_CATEGORIES = [
  { id: "playbooks", label: "Playbooks" },
  { id: "modelos", label: "Modelos" },
  { id: "planilhas", label: "Planilhas" },
  { id: "ferramentas", label: "Ferramentas" },
  { id: "cargos", label: "Cargos" },
] as const
export type MaterialCategory = (typeof MATERIAL_CATEGORIES)[number]["label"]

export type Material = {
  id: string
  title: string
  /** Para que serve, em uma frase. */
  description: string
  category: MaterialCategory
  format: "PDF" | "DOCX" | "XLSX"
  /** Tamanho do arquivo, como aparece no cartão. */
  size: string
  /** Nome do arquivo em `public/materiais/`. */
  file: string
  /** Formação que usa o material (id de `learn.ts`). */
  relatedCourse?: string
  /** Agente do Marketing OS que aplica o material ("Aplicar com …", abre com `?material=`). */
  agent?: AgentId
}

export const materials: Material[] = [
  { id: "planejamento-campanhas", title: "Planejamento de campanhas", description: "Começar o mês com a verba distribuída e a meta de cada campanha definida: seis etapas com checklist.", category: "Playbooks", format: "PDF", size: "11 KB", file: "playbook-planejamento-campanhas.pdf", agent: "media-plan" },
  { id: "estruturacao-midia", title: "Estruturação de mídia paga", description: "Uma campanha por objetivo na Meta Ads e no Google Ads, com o resultado ligado a cada campanha.", category: "Playbooks", format: "PDF", size: "11 KB", file: "playbook-estruturacao-midia.pdf", agent: "tracking" },
  { id: "revisao-funil", title: "Revisão do funil", description: "Achar a etapa entre a sessão e o pedido em que a venda se perde e corrigir antes de mexer na mídia.", category: "Playbooks", format: "PDF", size: "10 KB", file: "playbook-revisao-funil.pdf", agent: "landing" },
  { id: "analise-performance", title: "Análise de performance", description: "Ler o período com o mesmo critério e sair com uma decisão para cada campanha fora da meta.", category: "Playbooks", format: "PDF", size: "10 KB", file: "playbook-analise-performance.pdf" },
  { id: "experimentos", title: "Construção de experimentos", description: "Testar uma mudança por vez, com a métrica escolhida antes, e decidir pelo resultado.", category: "Playbooks", format: "PDF", size: "10 KB", file: "playbook-experimentos.pdf" },
  { id: "reuniao-resultados", title: "Reunião de resultados", description: "Sair da reunião com as decisões da semana, cada uma com dono e prazo.", category: "Playbooks", format: "PDF", size: "6 KB", file: "playbook-reuniao-resultados.pdf" },
  { id: "a4", title: "Modelos de texto para anúncios", description: "Seis fórmulas com exemplos e as regras de cada canal: Meta Ads, Google Ads, e-mail e WhatsApp.", category: "Modelos", format: "DOCX", size: "38 KB", file: "modelos-de-texto-para-anuncios.docx", agent: "content" },
  { id: "relatorio-mensal", title: "Modelo de relatório mensal", description: "Sete seções para a reunião de resultados: número, leitura e decisão em duas páginas.", category: "Modelos", format: "DOCX", size: "38 KB", file: "modelo-de-relatorio-mensal.docx" },
  { id: "briefing", title: "Briefing de campanha", description: "Uma página com tudo que criação, texto e mídia precisam saber antes de começar.", category: "Modelos", format: "DOCX", size: "37 KB", file: "briefing-de-campanha.docx", agent: "content" },
  { id: "a3", title: "Checagem de página de destino", description: "Dezenove pontos em cinco blocos, da primeira dobra à medição. Vinte minutos por página.", category: "Modelos", format: "PDF", size: "7 KB", file: "checagem-pagina-de-destino.pdf", relatedCourse: "c4", agent: "landing" },
  { id: "organograma", title: "Modelo de organograma", description: "Três tamanhos de time de marketing, de 3 a 12 pessoas, com o que cada área responde.", category: "Modelos", format: "PDF", size: "13 KB", file: "modelo-de-organograma.pdf" },
  { id: "a1", title: "Plano de mídia mensal", description: "Verba por campanha, custo alvo e resultado esperado calculado, com o acompanhamento semanal.", category: "Planilhas", format: "XLSX", size: "7 KB", file: "plano-de-midia-mensal.xlsx", relatedCourse: "c2", agent: "media-plan" },
  { id: "a2", title: "Matriz de campanhas", description: "Etapa do funil, público e oferta em cada linha, com o nome da campanha já na convenção.", category: "Planilhas", format: "XLSX", size: "6 KB", file: "matriz-de-campanhas.xlsx", relatedCourse: "c2", agent: "media-plan" },
  { id: "a5", title: "Convenção de UTM", description: "As regras das cinco UTMs e um gerador que monta o link pronto.", category: "Planilhas", format: "XLSX", size: "8 KB", file: "convencao-de-utm.xlsx", relatedCourse: "c5", agent: "tracking" },
  { id: "a6", title: "Calendário comercial 2026", description: "As datas do varejo brasileiro em 2026 e quando começar a preparar cada uma.", category: "Planilhas", format: "XLSX", size: "7 KB", file: "calendario-comercial-2026.xlsx" },
  { id: "ferramentas", title: "150 ferramentas de marketing", description: "Analytics, mídia, SEO, CRM, automação, design, IA e mais: para que serve cada uma e o modelo de preço.", category: "Ferramentas", format: "XLSX", size: "14 KB", file: "150-ferramentas-de-marketing.xlsx" },
  { id: "calculadora", title: "Calculadora de metas", description: "Da meta de receita ao investimento, ao CPA máximo e ao ROAS mínimo que fecham a conta.", category: "Ferramentas", format: "XLSX", size: "6 KB", file: "calculadora-de-metas.xlsx", relatedCourse: "c1", agent: "media-plan" },
  { id: "cargos", title: "Descrição de cargos de marketing", description: "Oito cargos com missão, responsabilidades, indicadores e competências.", category: "Cargos", format: "DOCX", size: "39 KB", file: "descricao-de-cargos-de-marketing.docx" },
]

export const findMaterial = (id: string | null | undefined) => materials.find((m) => m.id === id)
export const materialHref = (id: string) => `/processes?item=${encodeURIComponent(id)}`
export const materialUrl = (m: Pick<Material, "file">) => `/materiais/${m.file}`
