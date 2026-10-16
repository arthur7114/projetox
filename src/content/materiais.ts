import type { Categoria } from "@/lib/conta/conteudo"

// Galeria de Processos (PD-072 · PD-094): os documentos para baixar, com a marca The Growth, em `public/materiais/`.
// É conteúdo do produto, o mesmo para toda empresa: trocar um arquivo pelo definitivo com o mesmo nome não muda nada
// aqui. Os ids são estáveis (o `?material=` do Marketing OS e o "baixado" da pessoa no banco usam eles). `temas` são as
// categorias de Formações em que o documento ajuda: a formação e a aula mostram os documentos do tema dela.

export const CATEGORIAS_DE_MATERIAL = [
  { id: "playbooks", rotulo: "Playbooks" },
  { id: "modelos", rotulo: "Modelos" },
  { id: "planilhas", rotulo: "Planilhas" },
  { id: "ferramentas", rotulo: "Ferramentas" },
  { id: "cargos", rotulo: "Cargos" },
] as const
export type CategoriaDeMaterial = (typeof CATEGORIAS_DE_MATERIAL)[number]["rotulo"]

export type Material = {
  id: string
  titulo: string
  /** Para que serve, em uma frase. */
  descricao: string
  categoria: CategoriaDeMaterial
  formato: "PDF" | "DOCX" | "XLSX"
  /** Tamanho do arquivo em bytes. */
  bytes: number
  /** Nome do arquivo em `public/materiais/`. */
  arquivo: string
  /** Categorias de Formações em que o documento ajuda. */
  temas: Categoria[]
  /** Agente do Marketing OS que aplica o documento ("Aplicar com agente" abre com `?material=`). */
  agente?: { id: string; nome: string }
}

const MIDIA = { id: "media-plan", nome: "Analista de mídia paga" }
const RASTREAMENTO = { id: "tracking", nome: "Especialista em rastreamento" }
const FUNIL = { id: "landing", nome: "Analista de funil" }
const TEXTO = { id: "content", nome: "Redator de anúncios e mensagens" }

export const materiais: Material[] = [
  { id: "planejamento-campanhas", titulo: "Planejamento de campanhas", descricao: "Começar o mês com a verba distribuída e a meta de cada campanha definida: seis etapas com checklist.", categoria: "Playbooks", formato: "PDF", bytes: 11240, arquivo: "playbook-planejamento-campanhas.pdf", temas: ["Tráfego Pago", "Growth"], agente: MIDIA },
  { id: "estruturacao-midia", titulo: "Estruturação de mídia paga", descricao: "Uma campanha por objetivo na Meta Ads e no Google Ads, com o resultado ligado a cada campanha.", categoria: "Playbooks", formato: "PDF", bytes: 11064, arquivo: "playbook-estruturacao-midia.pdf", temas: ["Tráfego Pago"], agente: RASTREAMENTO },
  { id: "revisao-funil", titulo: "Revisão do funil", descricao: "Achar a etapa entre a sessão e o pedido em que a venda se perde e corrigir antes de mexer na mídia.", categoria: "Playbooks", formato: "PDF", bytes: 10620, arquivo: "playbook-revisao-funil.pdf", temas: ["Growth", "E-commerce"], agente: FUNIL },
  { id: "analise-performance", titulo: "Análise de performance", descricao: "Ler o período com o mesmo critério e sair com uma decisão para cada campanha fora da meta.", categoria: "Playbooks", formato: "PDF", bytes: 10673, arquivo: "playbook-analise-performance.pdf", temas: ["Tráfego Pago", "Growth"] },
  { id: "experimentos", titulo: "Construção de experimentos", descricao: "Testar uma mudança por vez, com a métrica escolhida antes, e decidir pelo resultado.", categoria: "Playbooks", formato: "PDF", bytes: 10689, arquivo: "playbook-experimentos.pdf", temas: ["Growth"] },
  { id: "reuniao-resultados", titulo: "Reunião de resultados", descricao: "Sair da reunião com as decisões da semana, cada uma com dono e prazo.", categoria: "Playbooks", formato: "PDF", bytes: 6394, arquivo: "playbook-reuniao-resultados.pdf", temas: ["Growth"] },
  { id: "a4", titulo: "Modelos de texto para anúncios", descricao: "Seis fórmulas com exemplos e as regras de cada canal: Meta Ads, Google Ads, e-mail e WhatsApp.", categoria: "Modelos", formato: "DOCX", bytes: 38840, arquivo: "modelos-de-texto-para-anuncios.docx", temas: ["Tráfego Pago", "Gestão de CRM"], agente: TEXTO },
  { id: "relatorio-mensal", titulo: "Modelo de relatório mensal", descricao: "Sete seções para a reunião de resultados: número, leitura e decisão em duas páginas.", categoria: "Modelos", formato: "DOCX", bytes: 38633, arquivo: "modelo-de-relatorio-mensal.docx", temas: ["Growth"] },
  { id: "briefing", titulo: "Briefing de campanha", descricao: "Uma página com tudo que criação, texto e mídia precisam saber antes de começar.", categoria: "Modelos", formato: "DOCX", bytes: 38284, arquivo: "briefing-de-campanha.docx", temas: ["Tráfego Pago", "Tráfego Orgânico"], agente: TEXTO },
  { id: "a3", titulo: "Checagem de página de destino", descricao: "Dezenove pontos em cinco blocos, da primeira dobra à medição. Vinte minutos por página.", categoria: "Modelos", formato: "PDF", bytes: 6760, arquivo: "checagem-pagina-de-destino.pdf", temas: ["E-commerce", "Growth"], agente: FUNIL },
  { id: "organograma", titulo: "Modelo de organograma", descricao: "Três tamanhos de time de marketing, de 3 a 12 pessoas, com o que cada área responde.", categoria: "Modelos", formato: "PDF", bytes: 13516, arquivo: "modelo-de-organograma.pdf", temas: [] },
  { id: "a1", titulo: "Plano de mídia mensal", descricao: "Verba por campanha, custo alvo e resultado esperado calculado, com o acompanhamento semanal.", categoria: "Planilhas", formato: "XLSX", bytes: 7256, arquivo: "plano-de-midia-mensal.xlsx", temas: ["Tráfego Pago"], agente: MIDIA },
  { id: "a2", titulo: "Matriz de campanhas", descricao: "Etapa do funil, público e oferta em cada linha, com o nome da campanha já na convenção.", categoria: "Planilhas", formato: "XLSX", bytes: 6185, arquivo: "matriz-de-campanhas.xlsx", temas: ["Tráfego Pago"], agente: MIDIA },
  { id: "a5", titulo: "Convenção de UTM", descricao: "As regras das cinco UTMs e um gerador que monta o link pronto.", categoria: "Planilhas", formato: "XLSX", bytes: 7982, arquivo: "convencao-de-utm.xlsx", temas: ["Growth", "Tráfego Pago"], agente: RASTREAMENTO },
  { id: "a6", titulo: "Calendário comercial 2026", descricao: "As datas do varejo brasileiro em 2026 e quando começar a preparar cada uma.", categoria: "Planilhas", formato: "XLSX", bytes: 6797, arquivo: "calendario-comercial-2026.xlsx", temas: ["E-commerce"] },
  { id: "ferramentas", titulo: "150 ferramentas de marketing", descricao: "Analytics, mídia, SEO, CRM, automação, design, IA e mais: para que serve cada uma e o modelo de preço.", categoria: "Ferramentas", formato: "XLSX", bytes: 14685, arquivo: "150-ferramentas-de-marketing.xlsx", temas: [] },
  { id: "calculadora", titulo: "Calculadora de metas", descricao: "Da meta de receita ao investimento, ao CPA máximo e ao ROAS mínimo que fecham a conta.", categoria: "Ferramentas", formato: "XLSX", bytes: 5824, arquivo: "calculadora-de-metas.xlsx", temas: ["Growth", "Tráfego Pago"], agente: MIDIA },
  { id: "cargos", titulo: "Descrição de cargos de marketing", descricao: "Oito cargos com missão, responsabilidades, indicadores e competências.", categoria: "Cargos", formato: "DOCX", bytes: 40145, arquivo: "descricao-de-cargos-de-marketing.docx", temas: [] },
]

export const acharMaterial = (id: string | null | undefined) => materiais.find((m) => m.id === id)
/** Os documentos que ajudam numa categoria de Formações: primeiro os que têm o tema como principal (o primeiro). */
export const materiaisDoTema = (tema: Categoria) =>
  materiais
    .filter((m) => m.temas.includes(tema))
    .map((m, i) => ({ m, i, peso: m.temas.indexOf(tema) }))
    .sort((a, b) => a.peso - b.peso || a.i - b.i)
    .map((x) => x.m)
/** O documento destacado na galeria de Processos. */
export const enderecoNaGaleria = (id: string) => `/processes?item=${encodeURIComponent(id)}`
/** O arquivo para baixar. */
export const enderecoDoArquivo = (m: Pick<Material, "arquivo">) => `/materiais/${m.arquivo}`
/** "11 KB". */
export const tamanho = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`)
