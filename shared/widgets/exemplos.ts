import type { Widget } from "./esquema.js"

// Um exemplo válido de cada tipo da biblioteca (PD-104): o teste do formato (scripts/widgets/conferir.ts) e a
// referência para as frentes que montam widgets. Não vai para a tela nem para a IA como dado: é só a forma.

const dias = Array.from({ length: 14 }, (_, i) => `2026-10-${String(i + 1).padStart(2, "0")}`)
const serie = (base: number, passo: number) => dias.map((_, i) => Math.round((base + passo * i + (i % 3) * passo) * 100) / 100)
const fonte = "Meta Ads"
const periodo = { rotulo: "1–14 out" }
const comparacao = { rotulo: "vs período anterior" }

export const EXEMPLOS: Widget[] = [
  { tipo: "numero", titulo: "Conversas", unidade: "int", fonte, periodo, comparacao, largura: 3, dados: { valor: 133, anterior: 151, meta: 242, melhor: "maior", ritmo: 0.65, sparkline: serie(6, 0.6) } },
  {
    tipo: "numeros",
    titulo: "Resumo do período",
    fonte,
    periodo,
    comparacao,
    dados: {
      itens: [
        { rotulo: "Investimento", valor: 1007.37, unidade: "brl", anterior: 980, melhor: "neutro" },
        { rotulo: "Conversas", valor: 133, unidade: "int", anterior: 151 },
        { rotulo: "Custo por conversa", valor: 7.57, unidade: "brl", anterior: 6.49, melhor: "menor" },
        { rotulo: "CTR", valor: 2.9, unidade: "pct", anterior: 3.6 },
      ],
    },
  },
  { tipo: "linha", titulo: "Custo por conversa por dia", unidade: "brl", fonte, periodo, comparacao, largura: 6, dados: { categorias: dias, series: [{ rotulo: "Custo por conversa", valores: serie(6, 0.1) }], anterior: serie(5.5, 0.05), meta: 7 } },
  { tipo: "area", titulo: "Investimento por dia", unidade: "brl", fonte, periodo, comparacao, largura: 6, dados: { categorias: dias, series: [{ rotulo: "Investimento", valores: serie(60, 2) }], anterior: serie(55, 1.5) } },
  { tipo: "area_empilhada", titulo: "Investimento por campanha", unidade: "brl", fonte, periodo, largura: 6, dados: { categorias: dias, series: [{ rotulo: "WhatsApp", valores: serie(40, 1) }, { rotulo: "Perfil", valores: serie(20, 0.5) }] } },
  { tipo: "barras", titulo: "Conversas por dia", unidade: "int", fonte, periodo, largura: 6, dados: { categorias: dias, series: [{ rotulo: "Conversas", valores: serie(8, 0.4) }] } },
  { tipo: "barras_agrupadas", titulo: "Cliques e conversas", unidade: "int", fonte, periodo, largura: 6, dados: { categorias: ["Cobertas", "Perfil", "Remarketing"], series: [{ rotulo: "Cliques", valores: [420, 310, 120] }, { rotulo: "Conversas", valores: [80, 35, 18] }] } },
  { tipo: "barras_empilhadas", titulo: "Resultado por formato", unidade: "int", fonte, periodo, largura: 6, dados: { categorias: ["Semana 1", "Semana 2"], series: [{ rotulo: "Vídeo", valores: [30, 41] }, { rotulo: "Imagem", valores: [22, 19] }] } },
  { tipo: "barras_horizontais", titulo: "Investimento por campanha", unidade: "brl", fonte, periodo, largura: 6, dados: { itens: [{ rotulo: "GD | WhatsApp | Cobertas", valor: 775 }, { rotulo: "GD | Instagram | Visitas ao perfil", valor: 232 }] } },
  { tipo: "combinado", titulo: "Investimento e conversas", fonte, periodo, largura: 12, dados: { categorias: dias, barras: [{ rotulo: "Investimento", valores: serie(60, 2), unidade: "brl" }], linhas: [{ rotulo: "Conversas", valores: serie(8, 0.4), unidade: "int" }] } },
  { tipo: "rosca", titulo: "Participação no investimento", unidade: "brl", fonte, periodo, largura: 6, dados: { fatias: [{ rotulo: "Cobertas", valor: 775 }, { rotulo: "Perfil", valor: 232 }], centro: { rotulo: "Total" } } },
  { tipo: "pizza", titulo: "Conversas por campanha", unidade: "int", fonte, periodo, largura: 6, dados: { fatias: [{ rotulo: "Cobertas", valor: 110 }, { rotulo: "Perfil", valor: 23 }] } },
  { tipo: "funil", titulo: "Do anúncio à conversa", unidade: "int", fonte, periodo, largura: 6, dados: { etapas: [{ rotulo: "Impressões", valor: 173650 }, { rotulo: "Cliques", valor: 5038 }, { rotulo: "Cliques no link", valor: 2900 }, { rotulo: "Conversas", valor: 133 }] } },
  { tipo: "cascata_meta", titulo: "Cascata da meta de conversas", unidade: "int", fonte, periodo: { rotulo: "outubro" }, largura: 6, dados: { atual: 200, meta: 300, diaDoMes: 20, diasNoMes: 30, tendencia: 280 } },
  { tipo: "cascata", titulo: "Do mês passado a este", unidade: "brl", largura: 6, dados: { passos: [{ rotulo: "Mês passado", valor: 900, total: true }, { rotulo: "Cobertas", valor: 140 }, { rotulo: "Perfil", valor: -33 }, { rotulo: "Este mês", valor: 1007, total: true }] } },
  { tipo: "progresso_meta", titulo: "Metas do mês", fonte, largura: 6, dados: { itens: [{ rotulo: "Conversas", atual: 133, meta: 242, unidade: "int", ritmo: 0.63 }, { rotulo: "Custo por conversa", atual: 7.57, meta: 8, unidade: "brl", melhor: "menor" }] } },
  { tipo: "medidor", titulo: "CTR", unidade: "pct", largura: 4, dados: { valor: 2.9, maximo: 5, meta: 3 } },
  { tipo: "ritmo_meta", titulo: "Ritmo das conversas", unidade: "int", largura: 8, dados: { categorias: dias, acumulado: serie(8, 9), meta: 242, diasNoMes: 31 } },
  { tipo: "mapa_de_calor", titulo: "Conversas por dia da semana", unidade: "int", largura: 6, dados: { linhas: ["seg", "ter", "qua"], colunas: ["sem 1", "sem 2", "sem 3"], valores: [[10, 12, 8], [7, 9, 14], [11, 5, null]] } },
  {
    tipo: "dispersao",
    titulo: "Custo × volume por campanha",
    largura: 6,
    dados: { eixoX: { rotulo: "Investimento", unidade: "brl" }, eixoY: { rotulo: "Custo por conversa", unidade: "brl" }, pontos: [{ rotulo: "Cobertas", x: 775, y: 7.04, tamanho: 110 }, { rotulo: "Perfil", x: 232, y: 10.1, tamanho: 23 }] },
  },
  {
    tipo: "ranking",
    titulo: "Anúncios com menor custo por conversa",
    unidade: "brl",
    comparacao,
    largura: 6,
    dados: { melhor: "menor", itens: [{ rotulo: "Vídeo cobertas 01", valor: 5.2, anterior: 6, miniatura: null, detalhe: "GD | WhatsApp | Cobertas" }, { rotulo: "Carrossel 03", valor: 7.9, anterior: 7.1, miniatura: null }] },
  },
  {
    tipo: "tabela",
    titulo: "Campanhas",
    largura: 12,
    dados: {
      colunas: [
        { id: "nome", rotulo: "Campanha", unidade: "texto" },
        { id: "investimento", rotulo: "Investimento", unidade: "brl" },
        { id: "resultado", rotulo: "Conversas", unidade: "int" },
      ],
      linhas: [
        { id: "1", celulas: { nome: "GD | WhatsApp | Cobertas", investimento: 775, resultado: 110 }, link: "/performance/campaigns/1" },
        { id: "2", celulas: { nome: "GD | Perfil", investimento: 232, resultado: 23 } },
      ],
    },
  },
  {
    tipo: "grade_criativos",
    titulo: "Os 3 criativos com menor custo por conversa",
    fonte,
    periodo,
    largura: 12,
    dados: {
      criativos: [
        {
          id: "a1",
          nome: "Vídeo cobertas 01",
          formato: "video",
          miniatura: null,
          selo: { tom: "bom", texto: "Melhor" },
          metricas: [
            { rotulo: "Custo/conversa", valor: 5.2, unidade: "brl" },
            { rotulo: "Conversas", valor: 48, unidade: "int" },
          ],
          sparkline: [5, 6, 5.4, 5.1, 5.6, 5, 5.2],
        },
        { id: "a2", nome: "Carrossel 03", formato: "carrossel", miniatura: null, selo: { tom: "atencao", texto: "Na média" }, metricas: [{ rotulo: "Custo/conversa", valor: 7.9, unidade: "brl" }, { rotulo: "Conversas", valor: 20, unidade: "int" }] },
        { id: "a3", nome: "Imagem promo", formato: "imagem", miniatura: null, selo: { tom: "neutro", texto: "Pouco investimento" }, metricas: [{ rotulo: "Custo/conversa", valor: null, unidade: "brl" }, { rotulo: "Conversas", valor: 0, unidade: "int" }] },
      ],
    },
  },
  {
    tipo: "criativo",
    titulo: "Melhor criativo da semana",
    largura: 6,
    dados: {
      id: "a1",
      nome: "Vídeo cobertas 01",
      formato: "video",
      miniatura: null,
      detalhe: "GD | WhatsApp | Cobertas",
      metricas: [
        { rotulo: "Investimento", valor: 250, unidade: "brl" },
        { rotulo: "Conversas", valor: 48, unidade: "int" },
        { rotulo: "CTR", valor: 3.1, unidade: "pct" },
      ],
    },
  },
  {
    tipo: "comparacao",
    titulo: "Cobertas vs Perfil",
    largura: 6,
    dados: {
      itens: [
        { titulo: "Cobertas", metricas: [{ rotulo: "Conversas", valor: 110, unidade: "int" }, { rotulo: "Custo/conversa", valor: 7.04, unidade: "brl", melhor: "menor" }] },
        { titulo: "Perfil", metricas: [{ rotulo: "Conversas", valor: 23, unidade: "int" }, { rotulo: "Custo/conversa", valor: 10.1, unidade: "brl", melhor: "menor" }] },
      ],
    },
  },
  {
    tipo: "antes_depois",
    titulo: "O que mudou",
    comparacao,
    largura: 6,
    dados: {
      itens: [
        { rotulo: "Conversas", antes: 151, depois: 133, unidade: "int" },
        { rotulo: "Custo por conversa", antes: 6.49, depois: 7.57, unidade: "brl", melhor: "menor" },
      ],
    },
  },
  { tipo: "leitura_ia", titulo: "Leitura do período", largura: 12, dados: { texto: "O custo por conversa subiu 17% com o mesmo investimento.", destaques: ["Cobertas segura 83% das conversas."] } },
  {
    tipo: "insights",
    titulo: "Insights",
    largura: 12,
    dados: {
      itens: [
        { titulo: "Custo por conversa 17% maior", tom: "ruim", link: "/intelligence" },
        { titulo: "CTR abaixo da meta", tom: "atencao" },
        { titulo: "Cobertas no ritmo", tom: "bom" },
      ],
    },
  },
  { tipo: "lista", titulo: "Conta", largura: 4, dados: { itens: [{ rotulo: "Conta", valor: "Grand Design" }, { rotulo: "Campanhas ativas", valor: 2, unidade: "int" }] } },
  { tipo: "sparkline", titulo: "CPM", unidade: "brl", largura: 3, dados: { valores: serie(5, 0.1) } },
]
