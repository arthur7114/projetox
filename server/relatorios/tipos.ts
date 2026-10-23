// Relatórios e Resumos da IA (PD-092 · contrato 08): o que o banco entrega para rodar e o retrato que fica gravado na
// execução (`relatorio_execucoes.corpo`). A tela e o e-mail desenham o retrato; ninguém recalcula depois.

import type { Widget } from "../../shared/widgets/esquema.js"
import type { DadosDaPeca } from "../dashboards/dados.js"
import type { Peca } from "../dashboards/pecas.js"
import type { Vocabulario } from "../ia/textos.js"

export const SECOES = [
  "resumo_do_dia",
  "resumo_executivo",
  "indicadores_vs_meta",
  "o_que_mudou",
  "precisa_de_acao",
  "campanhas",
  "recomendacoes",
  "proximas_acoes",
] as const
export type Secao = (typeof SECOES)[number]

export type TipoDoPeriodo = "ontem" | "7d" | "mes_atual" | "mes_anterior" | "personalizado"
export type Periodo = { tipo: TipoDoPeriodo; de?: string; ate?: string }
export type Entidade = { nivel: "campanha"; id: string; nome?: string | null }

/** O que `relatorio_iniciar` devolve: a execução aberta e tudo o que o servidor precisa para montar o corpo. */
export type ContextoDaExecucao = {
  execucao: string
  porAgenda: boolean
  teste: boolean
  relatorio: {
    id: string
    tipo: "relatorio" | "resumo_ia"
    nome: string
    escopo: "empresa" | "midia" | null
    secoes: Secao[]
    entidade: Entidade | null
    periodo: Periodo
    instrucao: string | null
    emails: string[]
  }
  /** Em nome de quem roda: quem clicou ou, na agenda, quem criou. */
  pessoa: { id: string; nome: string; email: string }
  /**
   * Para quem vai o e-mail desta execução: a lista (agenda e "Enviar agora"), só quem pediu (teste) ou ninguém ("Gerar
   * agora" entrega no aplicativo). O banco já gravou o evento e contou no limite diário do espaço.
   */
  para: string[]
  /** O espaço passou do limite diário de e-mails: a agenda entrega só no aplicativo. */
  limite: boolean
  /** Quem configurou o relatório: o rodapé do e-mail diz quem, e a resposta vai para ela. Nulo se a conta foi apagada. */
  criador: { nome: string; email: string } | null
  empresa: { id: string; nome: string; segmento: string | null; vocabulario: Vocabulario; espaco: string }
  conta: { nome: string | null; moeda: string | null; estado: string; sincronizadaAte: string | null; atualizadaEm: string | null } | null
  periodo: { de: string; ate: string }
  /** Créditos por execução: 1 no resumo da IA, 0 no relatório. */
  custo: number
  /**
   * O resumo reservou o crédito ao abrir (duas execuções não dividem o mesmo crédito): a conclusão confirma com a
   * resposta com dado e devolve nos outros casos. Falso sem saldo (só na agenda; quem clica recebe `sem_saldo`).
   */
  reservado: boolean
}

export type Kpi = { rotulo: string; valor: string; nota?: string; variacao?: string; tom?: "bom" | "ruim" | "neutro" }

/** Acumulado do mês da métrica principal com a linha da meta (Q39 A): a tela desenha, o e-mail não. */
export type Grafico = { nome: string; unidade: "brl" | "int"; pontos: { dia: string; valor: number }[]; meta: number | null; diasNoMes: number }

/**
 * Onde o bloco entra no corpo: as seções escolhidas, a leitura para quem lê (a IA, no topo, quando o relatório tem
 * leitor · PD-147) e os criativos (quando o foco do leitor é criativos). As duas últimas não são seções do banco.
 */
export type LugarDoBloco = Secao | "leitura" | "criativos" | "bloco"

/** Os gráficos do bloco, na biblioteca de widgets (PD-104 · PD-148): a tela desenha, o e-mail fica com o texto. */
type ComWidgets = { widgets?: Widget[] }

export type Bloco = ComWidgets &
  (
    | { tipo: "evidencia"; secao: LugarDoBloco; titulo: string; dado: string; interpretacao?: string; recomendacao?: string }
    | { tipo: "kpis"; secao: LugarDoBloco; titulo: string; subtitulo?: string; kpis: Kpi[]; grafico?: Grafico }
    | { tipo: "lista"; secao: LugarDoBloco; titulo: string; itens: string[]; vazio?: boolean }
    | { tipo: "tabela"; secao: LugarDoBloco; titulo: string; colunas: string[]; linhas: string[][] }
    | { tipo: "leitura"; secao: LugarDoBloco; titulo: string; texto: string; destaques: string[] }
    // Os blocos do documento (PD-211): o título, o texto (fixo ou da IA, com a instrução; `semTexto` quando a IA não
    // escreveu neste envio) e a peça de dado com o dado calculado no período do retrato.
    | { tipo: "titulo"; secao: "bloco"; titulo: string }
    | { tipo: "texto"; secao: "bloco"; titulo: string; texto: string; id?: string; destaque?: boolean; instrucao?: string; semTexto?: boolean }
    | { tipo: "peca"; secao: "bloco"; titulo: string; peca: Peca; dados: DadosDaPeca }
  )

/** Para quem é o relatório (PD-147): quem lê, o que transmitir e para onde a leitura olha. */
export type Leitor = { publico: string; objetivo: string | null; foco: "geral" | "diretoria" | "midia" | "criativos" }

export type PeriodoDoCorpo = { de: string; ate: string; rotulo: string }

export type CorpoDoRelatorio = {
  versao: 1
  tipo: "relatorio"
  titulo: string
  escopo: "empresa" | "midia"
  entidade: { nivel: "campanha"; id: string; nome: string } | null
  periodo: PeriodoDoCorpo
  comparacao: PeriodoDoCorpo | null
  dadoAte: string | null
  /** A moeda da conta da Meta Ads (os valores já vêm formatados nela; o gráfico também usa). */
  moeda: string
  /** "A Meta Ads tem dado até 12 out." quando o período vai além. */
  aviso?: string
  fontes: string
  blocos: Bloco[]
  /** Para quem foi escrito (o retrato guarda o leitor daquele dia). */
  leitor?: Leitor
  /** As metas que o retrato usou: o mês e quantas havia (a tela avisa quando foram criadas depois do retrato). */
  metas?: { mes: string; quantas: number }
  /** O dado do período em texto, que o texto da IA do documento lê (PD-211); a tela não mostra. */
  dadoParaIa?: string
}

/** A resposta no padrão de evidência, no mesmo formato da parte `data-answer` do Perguntar à IA (src/lib/ia/resposta.ts). */
export type Answer = {
  note?: string
  evidence: { dado?: string; interpretacao?: string; hipotese?: string; recomendacao?: string }
  kpis?: { label: string; value: string; delta?: string }[]
  table?: { columns: string[]; rows: string[][] }
  sources: string
  semDado?: true
}

export type CorpoDoResumo = {
  versao: 1
  tipo: "resumo_ia"
  titulo: string
  instrucao: string
  periodo: PeriodoDoCorpo
  resposta: Answer
  sugestoes?: string[]
}

export type Corpo = CorpoDoRelatorio | CorpoDoResumo

export type Entrega = { canal: "app" | "email"; para?: string; estado: "ok" | "erro" | "nao_configurado"; erro?: string }
