import type { RascunhoDaAgenda } from "@/features/reports/rascunho"
import { vocab } from "@/lib/conta/empresa-aberta"
import type { Escopo, Foco, Secao, TipoDoPeriodo } from "@/lib/conta/relatorios"

// Os modelos prontos de relatório (PRD § 2.2 · Q39 A · PD-147): preenchem nome, escopo, seções, período, agenda e para
// quem é; tudo segue editável. A lista de Relatórios recomenda os que respondem ao que a pessoa escreve na conversa
// (src/features/dashboards/recomendar.ts), pelas perguntas de cada um. "Do zero" começa sem seção: a pessoa escolhe no
// passo 2 e o relatório sai só com elas (o antigo "Em branco" saía com as do padrão, defeito 6).

export type ModeloDeRelatorio = {
  id: string
  titulo: string
  descricao: string
  perguntas: string[]
  escopo: Escopo
  secoes: Secao[]
  periodo: TipoDoPeriodo
  agenda: RascunhoDaAgenda
  /** Para quem o modelo é pensado; vazio no geral. */
  publico: string
  foco: Foco
  objetivo: string
}

export const MODELOS_DE_RELATORIO: ModeloDeRelatorio[] = [
  {
    id: "dia",
    titulo: "Resumo do dia",
    descricao: `Investimento de ontem e ${vocab.resultados}, curto`,
    perguntas: ["como foi ontem?", "resumo diário", "todo dia de manhã"],
    escopo: "empresa",
    secoes: ["resumo_do_dia"],
    periodo: "ontem",
    agenda: { freq: "diaria", dia: 1, hora: "07:00" },
    publico: "",
    foco: "geral",
    objetivo: "",
  },
  {
    id: "executivo",
    titulo: "Executivo semanal",
    descricao: "Resumo, indicadores e o que pede ação",
    perguntas: ["resumo da semana", "relatório semanal", "toda segunda"],
    escopo: "empresa",
    secoes: ["resumo_executivo", "indicadores_vs_meta", "o_que_mudou", "precisa_de_acao", "recomendacoes"],
    periodo: "7d",
    agenda: { freq: "semanal", dia: 1, hora: "08:00" },
    publico: "",
    foco: "geral",
    objetivo: "",
  },
  {
    id: "diretoria",
    titulo: "Para a diretoria",
    descricao: "O mês contra a meta, o que mudou e as decisões, para quem decide",
    perguntas: ["relatório para o diretor", "para a diretoria", "o mês fecha na meta?"],
    escopo: "empresa",
    secoes: ["resumo_executivo", "indicadores_vs_meta", "o_que_mudou", "proximas_acoes"],
    periodo: "mes_atual",
    agenda: { freq: "semanal", dia: 1, hora: "08:00" },
    publico: "Diretoria",
    foco: "diretoria",
    objetivo: "Mostrar se o mês fecha na meta e a decisão que cabe.",
  },
  {
    id: "cliente",
    titulo: "Resultados do mês para o cliente",
    descricao: "O mês que fechou, contra o anterior, com as campanhas",
    perguntas: ["relatório para o cliente", "fechamento do mês", "mandar para o cliente"],
    escopo: "empresa",
    secoes: ["resumo_executivo", "indicadores_vs_meta", "o_que_mudou", "campanhas"],
    periodo: "mes_anterior",
    agenda: { freq: "mensal", dia: 1, hora: "09:00" },
    publico: "Cliente",
    foco: "diretoria",
    objetivo: "Mostrar o resultado do mês e o que vem a seguir.",
  },
  {
    id: "midia",
    titulo: "Mídia paga do mês",
    descricao: "Investimento, campanhas e o que mudou",
    perguntas: ["campanhas do mês", "relatório de mídia", "para o gestor de tráfego"],
    escopo: "midia",
    secoes: ["resumo_executivo", "indicadores_vs_meta", "campanhas", "o_que_mudou", "recomendacoes"],
    periodo: "mes_atual",
    agenda: { freq: "mensal", dia: 1, hora: "09:00" },
    publico: "Gestor de mídia",
    foco: "midia",
    objetivo: "Mostrar o que ajustar nas campanhas.",
  },
  {
    id: "criativos",
    titulo: "Criativos da semana",
    descricao: "Os anúncios que seguram o resultado, com a miniatura, e o que testar",
    perguntas: ["relatório de criativos", "para o analista de criativos", "quais anúncios funcionam?"],
    escopo: "midia",
    secoes: ["o_que_mudou", "campanhas", "recomendacoes"],
    periodo: "7d",
    agenda: { freq: "semanal", dia: 1, hora: "08:00" },
    publico: "Analista de criativos",
    foco: "criativos",
    objetivo: "Mostrar quais criativos escalar, quais trocar e o que testar.",
  },
  {
    id: "metas",
    titulo: "Metas do mês",
    descricao: "Cada meta, o ritmo e as próximas ações",
    perguntas: ["acompanhar as metas", "estamos no ritmo?", "meta do mês"],
    escopo: "empresa",
    secoes: ["indicadores_vs_meta", "o_que_mudou", "precisa_de_acao", "proximas_acoes"],
    periodo: "mes_atual",
    agenda: { freq: "semanal", dia: 1, hora: "08:00" },
    publico: "",
    foco: "geral",
    objetivo: "",
  },
  {
    id: "reuniao",
    titulo: "Reunião de resultados",
    descricao: "Resumo, campanhas, decisões e próximas ações",
    perguntas: ["reunião do mês", "apresentação de resultados", "para a reunião"],
    escopo: "empresa",
    secoes: ["resumo_executivo", "indicadores_vs_meta", "o_que_mudou", "campanhas", "precisa_de_acao", "proximas_acoes"],
    periodo: "mes_anterior",
    agenda: { freq: "nenhuma", dia: 1, hora: "08:00" },
    publico: "",
    foco: "geral",
    objetivo: "",
  },
]

export const DO_ZERO: ModeloDeRelatorio = {
  id: "zero",
  titulo: "Do zero",
  descricao: "Você escolhe as seções no passo 2; sai só com elas",
  perguntas: [],
  escopo: "empresa",
  secoes: [],
  periodo: "7d",
  agenda: { freq: "semanal", dia: 1, hora: "08:00" },
  publico: "",
  foco: "geral",
  objetivo: "",
}

export const modeloPorId = (id: string) => [...MODELOS_DE_RELATORIO, DO_ZERO].find((m) => m.id === id)
