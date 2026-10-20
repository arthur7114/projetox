import type { Categoria } from "@/lib/conta/conteudo"

// Galeria de Conhecimento, era Processos (PD-072 · PD-094 · PD-157): os documentos para baixar, com a marca The Growth, em `public/materiais/`.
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
const GROWTH = { id: "growth-plan", nome: "Planejador de Growth" }

export const materiais: Material[] = [
  { id: "planejamento-campanhas", titulo: "Planejamento de campanhas", descricao: "Como fechar o plano do mês: meta, datas, verba por campanha e pedido de criativo, com um exemplo preenchido e o checklist.", categoria: "Playbooks", formato: "PDF", bytes: 105278, arquivo: "playbook-planejamento-campanhas.pdf", temas: ["Tráfego Pago", "Growth"], agente: MIDIA },
  { id: "estruturacao-midia", titulo: "Estruturação de mídia paga", descricao: "Como organizar a conta de anúncios: uma campanha por objetivo, nomes e UTMs padronizados e cada venda ligada à campanha que a trouxe.", categoria: "Playbooks", formato: "PDF", bytes: 119148, arquivo: "playbook-estruturacao-midia.pdf", temas: ["Tráfego Pago"], agente: MIDIA },
  { id: "revisao-funil", titulo: "Revisão do funil", descricao: "Como achar a etapa em que a venda se perde, do clique ao pedido, e corrigir antes de pôr mais verba na mídia.", categoria: "Playbooks", formato: "PDF", bytes: 114342, arquivo: "playbook-revisao-funil.pdf", temas: ["Growth", "E-commerce"], agente: FUNIL },
  { id: "analise-performance", titulo: "Análise de performance", descricao: "Como ler a semana sempre com o mesmo critério e sair com uma decisão para cada campanha fora da meta.", categoria: "Playbooks", formato: "PDF", bytes: 114064, arquivo: "playbook-analise-performance.pdf", temas: ["Tráfego Pago", "Growth"], agente: MIDIA },
  { id: "experimentos", titulo: "Construção de experimentos", descricao: "Como testar uma mudança por vez (teste A/B), com a métrica escolhida antes, e decidir pelo resultado e não pela opinião.", categoria: "Playbooks", formato: "PDF", bytes: 115416, arquivo: "playbook-experimentos.pdf", temas: ["Growth"], agente: GROWTH },
  { id: "reuniao-resultados", titulo: "Reunião de resultados", descricao: "Como conduzir a reunião semanal em uma hora e sair com cada decisão com dono e prazo.", categoria: "Playbooks", formato: "PDF", bytes: 112540, arquivo: "playbook-reuniao-resultados.pdf", temas: ["Growth"] },
  { id: "a4", titulo: "Modelos de texto para anúncios", descricao: "Seis fórmulas de copy com exemplos prontos e as regras de cada canal: Meta Ads, Google Ads, e-mail e WhatsApp.", categoria: "Modelos", formato: "DOCX", bytes: 92893, arquivo: "modelos-de-texto-para-anuncios.docx", temas: ["Tráfego Pago", "Gestão de CRM"], agente: TEXTO },
  { id: "briefing", titulo: "Briefing de campanha", descricao: "O documento para preencher antes de pedir criativo, texto ou página: os campos, um exemplo preenchido e o que costuma faltar.", categoria: "Modelos", formato: "DOCX", bytes: 91728, arquivo: "briefing-de-campanha.docx", temas: ["Tráfego Pago", "Tráfego Orgânico"], agente: TEXTO },
  { id: "a3", titulo: "Checagem de página de destino", descricao: "Como revisar uma página antes de mandar tráfego: dezenove pontos em cinco blocos, da primeira dobra à medição, em vinte minutos.", categoria: "Modelos", formato: "PDF", bytes: 119701, arquivo: "checagem-pagina-de-destino.pdf", temas: ["E-commerce", "Growth"], agente: FUNIL },
  { id: "organograma", titulo: "Modelo de organograma", descricao: "Qual time de marketing montar em cada momento da empresa, de 3 a 12 pessoas, com o que cada cargo faz e quem contratar primeiro.", categoria: "Modelos", formato: "PDF", bytes: 118749, arquivo: "modelo-de-organograma.pdf", temas: [] },
  { id: "a1", titulo: "Plano de mídia mensal", descricao: "Planilha para dividir a verba do mês por campanha, calcular o resultado esperado e acompanhar o ritmo semana a semana.", categoria: "Planilhas", formato: "XLSX", bytes: 14244, arquivo: "plano-de-midia-mensal.xlsx", temas: ["Tráfego Pago"], agente: MIDIA },
  { id: "a2", titulo: "Mapa de campanhas do funil", descricao: "Planilha para decidir que campanha fala com quem em cada etapa do funil (descoberta, consideração, decisão e retenção), com a oferta, a verba e o nome pronto.", categoria: "Planilhas", formato: "XLSX", bytes: 14074, arquivo: "matriz-de-campanhas.xlsx", temas: ["Tráfego Pago"], agente: MIDIA },
  { id: "a5", titulo: "Convenção de UTM", descricao: "As regras das cinco UTMs, exemplos por canal e um gerador que monta o link pronto, para saber de onde veio cada venda.", categoria: "Planilhas", formato: "XLSX", bytes: 13438, arquivo: "convencao-de-utm.xlsx", temas: ["Growth", "Tráfego Pago"], agente: RASTREAMENTO },
  { id: "ferramentas", titulo: "150 ferramentas de marketing", descricao: "Uma lista de 150 ferramentas (analytics, mídia, SEO, CRM, automação, design, IA e mais), com o que cada uma faz, o modelo de preço e por onde começar.", categoria: "Ferramentas", formato: "XLSX", bytes: 21639, arquivo: "150-ferramentas-de-marketing.xlsx", temas: [] },
  { id: "calculadora", titulo: "Calculadora de investimento pela meta", descricao: "Você diz quanto quer vender no mês; a planilha diz quantas vendas faltam, quanto investir em mídia, o custo máximo por venda e o ROAS mínimo para não ter prejuízo.", categoria: "Ferramentas", formato: "XLSX", bytes: 12155, arquivo: "calculadora-de-metas.xlsx", temas: ["Growth", "Tráfego Pago"], agente: MIDIA },
  { id: "cargo-gerente-marketing", titulo: "Gerente de marketing", descricao: "O que faz quem responde pelo resultado de marketing, quando contratar, como avaliar na entrevista e os primeiros 90 dias.", categoria: "Cargos", formato: "PDF", bytes: 112979, arquivo: "cargo-gerente-de-marketing.pdf", temas: [] },
  { id: "cargo-midia-paga", titulo: "Analista de mídia paga", descricao: "O que faz quem opera Meta Ads e Google Ads, os indicadores do cargo, a carreira, a entrevista e o anúncio de vaga pronto.", categoria: "Cargos", formato: "PDF", bytes: 113668, arquivo: "cargo-analista-de-midia-paga.pdf", temas: [] },
  { id: "cargo-growth", titulo: "Analista de growth (CRO)", descricao: "O que faz quem aumenta a conversão do que já recebe tráfego, quando ele vale mais que outro de mídia e como avaliar.", categoria: "Cargos", formato: "PDF", bytes: 112842, arquivo: "cargo-analista-de-growth.pdf", temas: [] },
  { id: "cargo-crm", titulo: "Analista de CRM", descricao: "O que faz quem transforma a base de contatos em venda recorrente (e-mail, WhatsApp, recompra), os indicadores e a entrevista.", categoria: "Cargos", formato: "PDF", bytes: 112176, arquivo: "cargo-analista-de-crm.pdf", temas: [] },
  { id: "cargo-redator", titulo: "Redator (copywriter)", descricao: "O que faz quem escreve anúncios, páginas e mensagens que vendem, como medir o trabalho e o teste prático para contratar.", categoria: "Cargos", formato: "PDF", bytes: 114005, arquivo: "cargo-redator.pdf", temas: [] },
  { id: "cargo-designer", titulo: "Designer de marketing", descricao: "O que faz quem cria os criativos e as páginas, a rotina com mídia e texto, os indicadores e como avaliar o portfólio.", categoria: "Cargos", formato: "PDF", bytes: 113535, arquivo: "cargo-designer.pdf", temas: [] },
  { id: "cargo-social-media", titulo: "Social media", descricao: "O que faz quem cuida das redes, como o trabalho dele alimenta a mídia paga, os indicadores e a carreira.", categoria: "Cargos", formato: "PDF", bytes: 112661, arquivo: "cargo-social-media.pdf", temas: [] },
  { id: "cargo-dados", titulo: "Analista de dados de marketing", descricao: "O que faz quem garante que o time decide com número confiável (rastreamento, dashboards, testes) e quando contratar.", categoria: "Cargos", formato: "PDF", bytes: 112761, arquivo: "cargo-analista-de-dados.pdf", temas: [] },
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
