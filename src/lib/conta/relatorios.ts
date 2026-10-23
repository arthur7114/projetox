import type { Widget } from "@shared/widgets/esquema"
import type { UIMessage } from "ai"
import { chamarApi } from "@/lib/conta/api"
import type { DadosDaPeca, Peca } from "@/lib/conta/dashboards"
import { useApi } from "@/lib/conta/dados"
import { diaCurto, faixa, hojeEmBrasilia, somarDias } from "@/lib/conta/periodo"
import type { Answer } from "@/lib/ia/resposta"

// Relatórios e Resumos da IA da empresa real (PD-092 · PD-066 · contrato 08), lidos e mudados pela API
// (server/rotas/relatorios.ts). O corpo é montado no servidor do dado da Meta Ads e guardado como retrato na execução:
// a tela só desenha o que ficou gravado, nunca recalcula. A agenda roda no banco, no horário de Brasília.

// ─── Domínio ─────────────────────────────────────────────────────────────────────────────────────────────────

/** As seções que a Meta Ads sustenta, na ordem do corpo. Produtos e Funil voltam com a loja (PD-095). */
export const SECOES = [
  { id: "resumo_do_dia", rotulo: "Resumo do dia", nota: "Investimento, resultado e custo do último dia" },
  { id: "resumo_executivo", rotulo: "Resumo executivo", nota: "O período numa frase, a leitura pelas metas e a principal recomendação" },
  { id: "indicadores_vs_meta", rotulo: "Indicadores vs meta", nota: "Cada indicador do mês contra a meta, com o acumulado" },
  { id: "o_que_mudou", rotulo: "O que mudou", nota: "A variação contra o período anterior e quem mais puxou" },
  { id: "precisa_de_acao", rotulo: "Precisa de ação", nota: "Os achados abertos que pedem decisão" },
  { id: "campanhas", rotulo: "Campanhas", nota: "Investimento, resultado e custo por campanha" },
  { id: "recomendacoes", rotulo: "Recomendações", nota: "O que a IA recomenda para os achados abertos" },
  { id: "proximas_acoes", rotulo: "Próximas ações", nota: "As decisões registradas em acompanhamento" },
] as const
export type Secao = (typeof SECOES)[number]["id"]
const ROTULO_DA_SECAO = new Map<string, Secao>(SECOES.map((s) => [s.rotulo.toLowerCase(), s.id]))
const IDS_DE_SECAO = new Set<string>(SECOES.map((s) => s.id))

/** A seção pelo id ou pelo rótulo ("Resumo executivo"); nula para a que não existe sem loja (Produtos, Funil). */
export function secaoDe(x: string): Secao | null {
  const t = x.trim()
  if (IDS_DE_SECAO.has(t)) return t as Secao
  return ROTULO_DA_SECAO.get(t.toLowerCase()) ?? null
}
export const rotuloDaSecao = (id: Secao) => SECOES.find((s) => s.id === id)?.rotulo ?? id

export type Escopo = "empresa" | "midia"
export const ESCOPOS: { id: Escopo; rotulo: string }[] = [
  { id: "empresa", rotulo: "Empresa" },
  { id: "midia", rotulo: "Mídia paga" },
]
export const rotuloDoEscopo = (e: Escopo | null) => ESCOPOS.find((x) => x.id === e)?.rotulo ?? "Empresa"

export type TipoDoPeriodo = "ontem" | "7d" | "mes_atual" | "mes_anterior" | "personalizado"
export type Periodo = { tipo: Exclude<TipoDoPeriodo, "personalizado"> } | { tipo: "personalizado"; de: string; ate: string }
/** Só dias fechados (o servidor conta até ontem): "Mês atual" vai do dia 1 até ontem. */
export const PERIODOS: { id: TipoDoPeriodo; rotulo: string }[] = [
  { id: "ontem", rotulo: "Ontem" },
  { id: "7d", rotulo: "Últimos 7 dias" },
  { id: "mes_atual", rotulo: "Mês atual" },
  { id: "mes_anterior", rotulo: "Mês anterior" },
  { id: "personalizado", rotulo: "Personalizado" },
]
export function rotuloDoPeriodo(p: Periodo): string {
  if (p.tipo === "personalizado") return faixa(p.de, p.ate)
  return PERIODOS.find((x) => x.id === p.tipo)?.rotulo ?? "Últimos 7 dias"
}

export type Frequencia = "diaria" | "semanal" | "mensal"
/** Semanal: dia 1 (segunda) a 7 (domingo); mensal: dia 1 a 28 (todo mês tem). Hora em Brasília. */
export type Agenda = { freq: "diaria"; hora: string } | { freq: "semanal"; dia: number; hora: string } | { freq: "mensal"; dia: number; hora: string }
export const DIAS_DA_SEMANA = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]
/** "segunda" é masculino ("Toda segunda"), "sábado" e "domingo" também pedem "Todo". */
const todo = (dia: number) => (dia >= 6 ? "Todo" : "Toda")

/** "Diária, 07:30" · "Toda segunda, 08:00" · "Todo dia 1, 09:00" · "Sem agenda". */
export function rotuloDaAgenda(a: Agenda | null): string {
  if (!a) return "Sem agenda"
  if (a.freq === "diaria") return `Diária, ${a.hora}`
  if (a.freq === "semanal") return `${todo(a.dia)} ${DIAS_DA_SEMANA[a.dia - 1]}, ${a.hora}`
  return `Todo dia ${a.dia}, ${a.hora}`
}


export type Entidade = { nivel: "campanha"; id: string; nome?: string | null }

export type UltimaExecucao = { id: string; estado: EstadoDaExecucao; iniciadaEm: string; concluidaEm: string | null; nota: string | null; por: "agenda" | "pessoa" }

export type Relatorio = {
  id: string
  empresa: string
  tipo: "relatorio" | "resumo_ia"
  nome: string
  escopo: Escopo | null
  secoes: Secao[]
  entidade: Entidade | null
  periodo: Periodo
  instrucao: string | null
  agenda: Agenda | null
  ativo: boolean
  /** Nula sem agenda ou com a agenda pausada. */
  proximaEm: string | null
  emails: string[]
  criadoPor: { id: string; nome: string } | null
  criadoEm: string
  atualizadoEm: string
  /** Quem criou ou um Administrador edita, pausa e exclui; os outros duplicam e geram. */
  podeMudar: boolean
  /** Quem criou saiu da empresa: a agenda pausa, e o Administrador que retoma ou edita passa a ser o dono. */
  criadorSaiu: boolean
  ultima: UltimaExecucao | null
}

export type EstadoDaExecucao = "rodando" | "ok" | "erro" | "sem_saldo"
export type Entrega = { canal: "app" | "email"; para?: string; estado: "ok" | "erro" | "nao_configurado"; erro?: string }

// O retrato gravado (server/relatorios/tipos.ts): a tela e o e-mail desenham o mesmo corpo.
export type Kpi = { rotulo: string; valor: string; nota?: string; variacao?: string; tom?: "bom" | "ruim" | "neutro" }
export type Grafico = { nome: string; unidade: "brl" | "int"; pontos: { dia: string; valor: number }[]; meta: number | null; diasNoMes: number }
/** Onde o bloco entra: as seções, a leitura para quem lê (no topo) e os criativos (foco do leitor) · PD-147. */
export type LugarDoBloco = Secao | "leitura" | "criativos" | "bloco"
/** Os gráficos do bloco, na biblioteca de widgets (PD-148); retrato antigo sem eles. */
type ComWidgets = { widgets?: Widget[] }
export type Bloco = ComWidgets &
  (
    | { tipo: "evidencia"; secao: LugarDoBloco; titulo: string; dado: string; interpretacao?: string; recomendacao?: string }
    | { tipo: "kpis"; secao: LugarDoBloco; titulo: string; subtitulo?: string; kpis: Kpi[]; grafico?: Grafico }
    | { tipo: "lista"; secao: LugarDoBloco; titulo: string; itens: string[]; vazio?: boolean }
    | { tipo: "tabela"; secao: LugarDoBloco; titulo: string; colunas: string[]; linhas: string[][] }
    | { tipo: "leitura"; secao: LugarDoBloco; titulo: string; texto: string; destaques: string[] }
    // Os blocos do documento (PD-211 · server/relatorios/tipos.ts).
    | { tipo: "titulo"; secao: "bloco"; titulo: string }
    | { tipo: "texto"; secao: "bloco"; titulo: string; texto: string; id?: string; destaque?: boolean; instrucao?: string; semTexto?: boolean }
    | { tipo: "peca"; secao: "bloco"; titulo: string; peca: Peca; dados: DadosDaPeca }
  )

/** Um bloco do documento como a pessoa monta (server/relatorios/blocos.ts · PD-211). */
export type BlocoDoDocumento =
  | { id: string; tipo: "titulo"; texto: string }
  | { id: string; tipo: "texto"; modo: "fixo" | "ia"; texto?: string; instrucao?: string; destaque?: boolean }
  | { id: string; tipo: "secao"; secao: Secao }
  | { id: string; tipo: "peca"; peca: Peca }

/** Para quem é o relatório (PD-147): quem lê, o que transmitir e para onde a leitura olha. */
export type Foco = "geral" | "diretoria" | "midia" | "criativos"
export type Leitor = { publico: string; objetivo: string | null; foco: Foco }
export const FOCOS: { id: Foco; rotulo: string }[] = [
  { id: "geral", rotulo: "O panorama" },
  { id: "diretoria", rotulo: "O resultado do negócio" },
  { id: "midia", rotulo: "A operação da mídia" },
  { id: "criativos", rotulo: "Os criativos" },
]
export type PeriodoDoCorpo = { de: string; ate: string; rotulo: string }
export type CorpoDoRelatorio = {
  versao: 1
  tipo: "relatorio"
  titulo: string
  escopo: Escopo
  entidade: { nivel: "campanha"; id: string; nome: string } | null
  periodo: PeriodoDoCorpo
  comparacao: PeriodoDoCorpo | null
  dadoAte: string | null
  /** A moeda da conta da Meta Ads (o gráfico formata nela, como os indicadores). */
  moeda?: string
  aviso?: string
  fontes: string
  blocos: Bloco[]
  leitor?: Leitor
  /** As metas que o retrato usou (o mês e quantas): a tela avisa quando foram criadas depois. */
  metas?: { mes: string; quantas: number }
}
export type CorpoDoResumo = { versao: 1; tipo: "resumo_ia"; titulo: string; instrucao: string; periodo: PeriodoDoCorpo; resposta: Answer; sugestoes?: string[] }
export type Corpo = CorpoDoRelatorio | CorpoDoResumo

export type Execucao = {
  id: string
  /** Nulo depois que o relatório foi excluído (o histórico fica, com o nome daquele dia). */
  relatorio: string | null
  empresa: string
  tipo: "relatorio" | "resumo_ia"
  nome: string
  por: "agenda" | "pessoa"
  pessoa: { id: string; nome: string } | null
  /** Envio de teste: só para quem pediu. */
  teste: boolean
  estado: EstadoDaExecucao
  periodo: { de: string; ate: string }
  dadoAte: string | null
  nota: string | null
  creditos: number
  /** Para quem o e-mail foi (vazio: só no aplicativo). */
  para?: string[]
  entregas: Entrega[]
  iniciadaEm: string
  concluidaEm: string | null
  /** Só na leitura de uma execução (`useExecucao`). */
  corpo?: Corpo | null
}

// ─── Leitura e escrita ───────────────────────────────────────────────────────────────────────────────────────

/** `email`: o deploy envia e-mail (Resend). `leitores`: para quem é cada relatório, pelo id (PD-147). */
/** `blocos`: por relatório em blocos, quantos e, no modelo Resumo da IA (um texto da IA só), a instrução (PD-211). */
export type ListaDeRelatorios = { relatorios: Relatorio[]; email: boolean; leitores?: Record<string, Leitor>; blocos?: Record<string, { blocos: number; resumo: string | null }> }

export const useRelatorios = (empresa: string | null) => useApi<ListaDeRelatorios>(empresa ? `/api/empresas/${empresa}/relatorios` : null)
export const useExecucoes = (empresa: string | null) => useApi<{ execucoes: Execucao[] }>(empresa ? `/api/empresas/${empresa}/relatorios/execucoes?limite=100` : null)
export const useExecucao = (id: string | null) => useApi<{ execucao: Execucao }>(id ? `/api/relatorios/execucoes/${encodeURIComponent(id)}` : null)

/** O que a pessoa escolhe no diálogo; o tipo vai à parte (não muda depois de criado). */
export type CamposDoRelatorio = {
  nome: string
  escopo: Escopo | null
  secoes: Secao[]
  entidade: Entidade | null
  periodo: Periodo
  instrucao: string | null
  agenda: Agenda | null
  emails: string[]
}

export const criarRelatorio = (empresa: string, tipo: Relatorio["tipo"], campos: CamposDoRelatorio) =>
  chamarApi<{ relatorio: Relatorio }>(`/api/empresas/${empresa}/relatorios`, { method: "POST", corpo: { tipo, ...campos } })
export const mudarRelatorio = (empresa: string, id: string, mudanca: Partial<CamposDoRelatorio> & { ativo?: boolean }) =>
  chamarApi<{ relatorio: Relatorio }>(`/api/empresas/${empresa}/relatorios/${id}`, { method: "PATCH", corpo: mudanca })
export const excluirRelatorio = (empresa: string, id: string) => chamarApi<{ ok: true }>(`/api/empresas/${empresa}/relatorios/${id}`, { method: "DELETE" })
/**
 * "Gerar agora": roda na hora (alguns segundos; o resumo da IA, até um minuto) e entrega no aplicativo. `enviar`
 * ("Enviar agora", depois de confirmar os destinatários) manda também por e-mail para a lista.
 */
export const gerarRelatorio = (id: string, enviar = false) =>
  chamarApi<{ execucao: Execucao | null }>(`/api/relatorios/${id}/gerar`, { method: "POST", corpo: { enviar } })
/** Para quem é o relatório (PD-147); público vazio tira o leitor. */
export const salvarLeitor = (empresa: string, id: string, l: { publico: string; objetivo?: string | null; foco: Foco }) =>
  chamarApi<{ ok: true }>(`/api/empresas/${empresa}/relatorios/${id}/leitor`, { method: "PUT", corpo: l })

/** O mesmo, por e-mail só para quem pediu. */
export const enviarTeste = (id: string) => chamarApi<{ execucao: Execucao | null }>(`/api/relatorios/${id}/teste`, { method: "POST" })

/** O texto de cada código de erro da API (a API responde o código; a tela escolhe o texto). */
export const TEXTO_DO_ERRO: Record<string, string> = {
  dados_invalidos: "Confira os campos e tente de novo.",
  email_invalido: "Confira os e-mails da entrega: um deles não é um endereço válido.",
  sem_destinatarios: "Este item não tem e-mails na entrega. Edite e adicione quem recebe.",
  limite_de_envios: "O espaço chegou ao limite de e-mails enviados à mão nas últimas 24 horas. A agenda segue entregando; o envio à mão volta em até um dia.",
  sem_dado_no_periodo: "A Meta Ads ainda não tem dado do período deste item. Espere a sincronização ou mude o período.",
  sem_permissao: "Só quem criou ou um Administrador da empresa muda ou envia este item.",
  nao_encontrado: "Este item não existe mais. A lista foi atualizada.",
  reenvio_recente: "Você fez o mesmo há menos de um minuto. Espere um minuto para repetir.",
  sem_dado: "A Meta Ads ainda não tem dado nesta empresa: conecte a conta em Integrações ou espere a primeira sincronização.",
  sem_saldo: "Sem créditos de IA no espaço para o resumo.",
  ia_sem_configuracao: "A IA não está configurada: conecte o OpenRouter em Integrações.",
  ia_sem_resposta: "A IA não respondeu desta vez. Tente de novo em instantes.",
  ia_chave_recusada: "O OpenRouter recusou a chave da IA. Quem gerencia o espaço conecta de novo em Integrações › Inteligência artificial.",
  ia_sem_saldo_openrouter: "A conta do OpenRouter está sem crédito. Quem gerencia o espaço põe saldo no OpenRouter ou troca a chave em Integrações › Inteligência artificial.",
  ia_modelo_indisponivel: "O modelo escolhido não está disponível no OpenRouter agora. Quem gerencia o espaço troca o modelo em Integrações › Inteligência artificial.",
  relatorios_sem_configuracao: "A geração de relatórios não está configurada neste ambiente.",
  email_sem_configuracao: "O envio por e-mail não está configurado neste ambiente.",
  sem_sessao: "Sua sessão terminou. Entre de novo.",
  sem_conexao: "Sem conexão com o servidor. Tente de novo.",
}
export const textoDoErro = (erro: string) => TEXTO_DO_ERRO[erro] ?? "Não deu para concluir agora. Tente de novo."

// ─── Datas (horário de Brasília) ─────────────────────────────────────────────────────────────────────────────

const FUSO = "America/Sao_Paulo"
const horaEmBrasilia = (d: Date) => d.toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit", hour12: false })

/** "hoje, 07:00" · "ontem, 18:00" · "amanhã, 08:00" · "13 out, 08:00". Sem hora: "hoje" · "13 out". */
export function quando(iso: string, comHora = true, agora = new Date()): string {
  const d = new Date(iso)
  const dia = hojeEmBrasilia(d)
  const hoje = hojeEmBrasilia(agora)
  const nome = dia === hoje ? "hoje" : dia === somarDias(hoje, -1) ? "ontem" : dia === somarDias(hoje, 1) ? "amanhã" : diaCurto(dia)
  return comHora ? `${nome}, ${horaEmBrasilia(d)}` : nome
}

/** Dia da semana ISO (1 = segunda … 7 = domingo) de "AAAA-MM-DD". */
const diaDaSemana = (dia: string) => {
  const d = new Date(`${dia}T12:00:00Z`).getUTCDay()
  return d === 0 ? 7 : d
}

/** A próxima vez que a agenda roda (a mesma conta de `interno.proxima_execucao`): "AAAA-MM-DD" e "HH:MM". */
export function proximaExecucao(a: Agenda | null, agora = new Date()): { dia: string; hora: string } | null {
  if (!a) return null
  const hoje = hojeEmBrasilia(agora)
  const agoraHm = horaEmBrasilia(agora)
  for (let i = 0; i <= 62; i++) {
    const dia = somarDias(hoje, i)
    if (i === 0 && a.hora <= agoraHm) continue
    const bate = a.freq === "diaria" || (a.freq === "semanal" ? diaDaSemana(dia) === a.dia : Number(dia.slice(8)) === a.dia)
    if (bate) return { dia, hora: a.hora }
  }
  return null
}

/** "segunda, 20 out, às 08:00" (a primeira execução no diálogo). */
export function proximaPorExtenso(a: Agenda | null, agora = new Date()): string | null {
  const p = proximaExecucao(a, agora)
  if (!p) return null
  const hoje = hojeEmBrasilia(agora)
  const nome = p.dia === hoje ? "hoje" : p.dia === somarDias(hoje, 1) ? "amanhã" : `${DIAS_DA_SEMANA[diaDaSemana(p.dia) - 1]}, ${diaCurto(p.dia)}`
  return `${nome}, às ${p.hora}`
}

/** O período de uma execução no dia de hoje, como o servidor conta (`interno.periodo_do_relatorio`). */
export function periodoDeHoje(p: Periodo, hoje = hojeEmBrasilia()): { de: string; ate: string } {
  const ontem = somarDias(hoje, -1)
  switch (p.tipo) {
    case "ontem":
      return { de: ontem, ate: ontem }
    case "mes_atual":
      return { de: `${ontem.slice(0, 8)}01`, ate: ontem }
    case "mes_anterior": {
      const fim = somarDias(`${hoje.slice(0, 8)}01`, -1)
      return { de: `${fim.slice(0, 8)}01`, ate: fim }
    }
    case "personalizado":
      return { de: p.de, ate: p.ate }
    default:
      return { de: somarDias(hoje, -7), ate: ontem }
  }
}

/**
 * A regra de e-mail da API (`z.email()` do zod) e do banco (`interno.email_valido`): sem acento e sem "_" no domínio.
 * A mesma nos três lados, para a tela nunca aceitar o que o servidor recusa.
 */
export const EMAIL = /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/

/** Endereços de e-mail digitados (vírgula, ponto e vírgula, espaço ou linha), sem repetir. */
export function lerEmails(texto: string): { validos: string[]; invalidos: string[] } {
  const partes = [...new Set(texto.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean))]
  const ok = (e: string) => e.length <= 254 && EMAIL.test(e)
  return { validos: partes.filter(ok), invalidos: partes.filter((e) => !ok(e)) }
}
export const MAXIMO_DE_EMAILS = 10

// ─── O documento em blocos (PD-211) ────────────────────────────────────────────────────────────────────────────

export const useBlocosDoRelatorio = (empresa: string, relatorio: string | null) =>
  useApi<{ blocos: BlocoDoDocumento[] | null }>(relatorio ? `/api/empresas/${empresa}/relatorios/${relatorio}/blocos` : null)
/** Grava o documento; nulo volta às seções. */
export const salvarBlocosDoRelatorio = (empresa: string, relatorio: string, blocos: BlocoDoDocumento[] | null) =>
  chamarApi<{ blocos: BlocoDoDocumento[] | null }>(`/api/empresas/${empresa}/relatorios/${relatorio}/blocos`, { method: "PUT", corpo: { blocos } })

/**
 * O documento de "Enviar como relatório" (PD-211): um texto da IA que lê o período no topo e as peças do dashboard, na
 * ordem dele (até 19, com o texto são 20 blocos).
 */
export function blocosDoDashboard(pecas: Peca[]): BlocoDoDocumento[] {
  return [
    { id: "leitura", tipo: "texto", modo: "ia", destaque: true, instrucao: "Leia o período destes números: o que puxou o resultado, o que mudou e o que fazer na próxima semana." },
    ...pecas.slice(0, 19).map((p): BlocoDoDocumento => ({ id: p.id, tipo: "peca", peca: p })),
  ]
}

/** A prévia do documento no editor (08.5): o corpo com o dado do período, sem gravar nem gastar IA. */
export const previaDoDocumento = (empresa: string, relatorio: string, blocos: BlocoDoDocumento[]) =>
  chamarApi<{ corpo: CorpoDoRelatorio; blocos: BlocoDoDocumento[] }>(`/api/empresas/${empresa}/relatorios/${relatorio}/previa`, { method: "POST", corpo: { blocos } })

/** A conversa do editor do relatório: o documento que a IA devolve e os pedidos prontos. */
export type MensagemDoEditorDeRelatorio = UIMessage<{ at?: string }, { documento: { blocos: BlocoDoDocumento[] }; suggestions: { items: string[] } }>

/** Os títulos das seções de sempre (os mesmos do corpo · server/relatorios/blocos.ts). */
export const TITULO_DA_SECAO: Record<Secao, string> = {
  resumo_do_dia: "Resumo do dia",
  resumo_executivo: "Resumo executivo",
  indicadores_vs_meta: "Indicadores vs meta",
  o_que_mudou: "O que mudou",
  precisa_de_acao: "Precisa de ação",
  campanhas: "Campanhas",
  recomendacoes: "Recomendações",
  proximas_acoes: "Próximas ações",
}

// ─── O link público do relatório (PD-211) ───────────────────────────────────────────────────────────────────────

export type LinkDoRelatorio = { id: string; criadoEm: string; criadoPor: string | null; aberturas: number }
export const useLinksDoRelatorio = (empresa: string, relatorio: string | null) =>
  useApi<{ links: LinkDoRelatorio[] }>(relatorio ? `/api/empresas/${empresa}/relatorios/${relatorio}/links` : null)
/** Cria o link: o endereço só aparece nesta resposta (o banco guarda o hash). */
export const criarLinkDoRelatorio = (empresa: string, relatorio: string) => chamarApi<{ url: string }>(`/api/empresas/${empresa}/relatorios/${relatorio}/link`, { method: "POST" })
export const pararLinksDoRelatorio = (empresa: string, relatorio: string) => chamarApi<{ revogados: number }>(`/api/empresas/${empresa}/relatorios/${relatorio}/link`, { method: "DELETE" })

/** O que quem tem o link vê: o relatório e a última versão gerada (nula se ainda não houve). */
export type RelatorioCompartilhado = {
  nome: string
  empresa: string
  compartilhadoPor: string | null
  execucao: { id: string; concluidaEm: string; periodo: { de: string; ate: string }; dadoAte: string | null; corpo: Corpo } | null
}
export const useRelatorioCompartilhado = (token: string | null) => useApi<RelatorioCompartilhado>(token ? `/api/relatorio-compartilhado/${encodeURIComponent(token)}` : null)
