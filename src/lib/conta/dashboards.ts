import type { UIMessage } from "ai"
import { useCallback, useEffect, useState } from "react"

import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"
import type { Unidade } from "@/lib/conta/metricas"
import type { Comparar, IdDoPeriodo } from "@/lib/conta/periodo"
import type { Vocabulario } from "@/lib/conta/tipos"

// Dashboards reais (PD-091 · PD-070 · contratos 16 a 16.3), lidos da API (server/rotas/dashboards.ts): os predefinidos
// com o que falta e dois números, os personalizados da empresa, o dado das peças num período, o link público e o criar
// por prompt (a conversa fala com `/dashboards/compor`). Os tipos espelham os do servidor (server/dashboards/*).

/** As da mídia e as das fontes novas (GA4 `site_*`, Search Console `busca_*`, loja `loja_*`, CRM `crm_*` · PD-127). */
export type Metrica =
  | "investimento"
  | "resultados"
  | "custo"
  | "receita"
  | "roas"
  | "ctr"
  | "cpm"
  | "cpc"
  | "impressoes"
  | "cliques"
  | "cliques_no_link"
  // As etapas do funil, das ações da Meta (PD-151)
  | "pageviews"
  | "view_content"
  | "carrinhos"
  | "checkouts"
  | "pagamentos"
  | "compras"
  | "leads_meta"
  | "conversas"
  | "cpv"
  | `custo_${string}`
  | `${"site" | "busca" | "loja" | "crm"}_${string}`
export type Dimensao = "campanha" | "conjunto" | "anuncio" | "dia" | "canal" | "campanha_site" | "consulta" | "pagina" | "produto" | "etapa"
export type TipoDePeca = "numeros" | "barras" | "tabela" | "serie"
/** O desenho além do padrão do tipo (PD-145 · server/dashboards/pecas.ts › VISUAIS). */
export type Visual = "rosca" | "ranking" | "combinado" | "area" | "funil" | "antes_depois" | "dispersao" | "cartoes" | "avaliacao" | "dias_da_semana"

/** O tipo da campanha (a tag da taxonomia ou o objetivo da Meta · PD-151). */
export type TipoDeCampanha = "leads" | "vendas" | "mensagens" | "trafego" | "engajamento" | "reconhecimento" | "app" | "outro"
export const TIPOS_DE_CAMPANHA: { id: TipoDeCampanha; rotulo: string }[] = [
  { id: "leads", rotulo: "Captação de leads" },
  { id: "vendas", rotulo: "Vendas" },
  { id: "mensagens", rotulo: "Mensagens" },
  { id: "trafego", rotulo: "Tráfego" },
  { id: "engajamento", rotulo: "Engajamento" },
  { id: "reconhecimento", rotulo: "Reconhecimento" },
  { id: "app", rotulo: "App" },
  { id: "outro", rotulo: "Outro" },
]
export const rotuloDoTipo = (t: string | null | undefined) => TIPOS_DE_CAMPANHA.find((x) => x.id === t)?.rotulo ?? null

export type Peca = {
  id: string
  tipo: TipoDePeca
  titulo: string
  largura: 4 | 6 | 12
  metricas: Metrica[]
  dimensao: Dimensao | null
  ordem: "asc" | "desc" | null
  limite: number | null
  filtro?: { nomeContem?: string; status?: "ativas" | "todas"; tipo?: TipoDeCampanha }
  visual?: Visual
  /** A métrica sua (PD-213): a peça mostra só ela, numa coluna `formula`; `metricas` são as bases da fórmula. */
  formula?: { id: string; nome: string; a: string; operacao: "dividir" | "subtrair" | null; b: string | null; unidade: "int" | "brl" | "pct" | "x"; maiorMelhor: boolean }
}

export const ROTULO_DA_DIMENSAO: Record<Dimensao, string> = {
  campanha: "Campanha",
  conjunto: "Conjunto",
  anuncio: "Anúncio",
  dia: "Dia",
  canal: "Canal",
  campanha_site: "Campanha (UTM)",
  consulta: "Consulta",
  pagina: "Página",
  produto: "Produto",
  etapa: "Etapa",
}

/** A fonte de uma peça, pelo prefixo da primeira métrica (o rodapé diz de onde vem o número). */
export function fonteDaPeca(p: Pick<Peca, "metricas">): string {
  const m = p.metricas[0] ?? ""
  if (m.startsWith("site_")) return "GA4"
  if (m.startsWith("busca_")) return "Search Console"
  // A loja pode ser a Nuvemshop ou a Shopify (PD-231): o rodapé diz só "Loja".
  if (m.startsWith("loja_")) return "Loja"
  if (m.startsWith("crm_")) return "CRM"
  if (m.startsWith("google_")) return "Google Ads"
  return "Meta Ads"
}

export type IdDaFonte = "meta_ads" | "google_ads" | "ga4" | "search_console" | "loja" | "crm"
export type Fonte = { id: IdDaFonte; nome: string; caminho: string }

/** Abre com número, está importando a Meta Ads ou precisa de um conector que a empresa não tem (PD-095). */
export type EstadoDoDashboard = "pronto" | "sincronizando" | "precisa"

/** Até onde vai o dado: o dia da última sincronização e quando ela rodou. */
export type DadoAte = { dia: string; em: string | null } | null

export type MetaDaEmpresa = { estado: string; contaNome: string | null; moeda: string | null; sincronizadaAte: string | null; atualizadaEm: string | null }
export type FonteDaEmpresa = { estado: "pronto" | "sincronizando" | "ausente"; meta: MetaDaEmpresa | null }

export type NumeroDaLinha = { metrica: Metrica; rotulo: string; unidade: Unidade; maiorMelhor: boolean; atual: number | null; anterior: number | null }

export type TemaDoModelo = "Visão geral" | "Mídia paga" | "Resultado" | "Funil" | "Públicos" | "Criativos" | "Site e busca" | "Loja" | "Vendas"
export const TEMAS_DOS_MODELOS: TemaDoModelo[] = ["Visão geral", "Resultado", "Funil", "Mídia paga", "Públicos", "Criativos", "Site e busca", "Loja", "Vendas"]

export type PredefinidoNaLista = {
  id: string
  titulo: string
  descricao: string
  paraQuem: string
  tema: TemaDoModelo
  /** As perguntas que o modelo responde ("o que você quer saber?"), para a recomendação enquanto a pessoa escreve. */
  perguntas: string[]
  fontes: Fonte[]
  estado: EstadoDoDashboard
  falta: Fonte[]
  /** Sem conector: o que ele vai mostrar quando houver. */
  mostra?: string
  links: number
  numeros: NumeroDaLinha[]
}

export type DashboardSalvo = {
  id: string
  titulo: string
  descricao: string | null
  pedido: string | null
  pecas: number
  criadoEm: string
  atualizadoEm: string
  autor: string | null
  links: number
}

export type CentralDeDashboards = {
  empresa: { nome: string; vocabulario: Vocabulario }
  fonte: FonteDaEmpresa
  dadoAte: DadoAte
  predefinidos: PredefinidoNaLista[]
  salvos: DashboardSalvo[]
}

export const PERIODOS_DO_LINK = ["7d", "30d", "mes", "mes_anterior"] as const
export type PeriodoDoLink = (typeof PERIODOS_DO_LINK)[number]
export const ROTULO_DO_PERIODO_DO_LINK: Record<PeriodoDoLink, string> = { "7d": "Últimos 7 dias", "30d": "Últimos 30 dias", mes: "Este mês", mes_anterior: "Mês passado" }

/** O período do link que corresponde ao do topo (o link abre no mesmo recorte que a pessoa olha). */
export const periodoDoLinkDe = (p: IdDoPeriodo): PeriodoDoLink => (p === "mes_passado" ? "mes_anterior" : p)

/** Um link ativo; `comIa` (PD-146): quem recebe conversa com a IA do espaço, até `limite` perguntas (já `feitas`). */
export type LinkAtivo = { id: string; periodo: PeriodoDoLink; por: string | null; em: string; comIa?: boolean; limite?: number; feitas?: number }

/**
 * "Enviar como relatório" (contratos 16 e 16.1 · PD-092): o Novo relatório abre com o dashboard de origem, no escopo de
 * mídia (Relatórios lê `?dashboard=` e preenche nome e seções).
 */
export const relatorioDoDashboard = (id: string) => `/reports?${new URLSearchParams({ novo: "1", escopo: "midia", dashboard: id }).toString()}`

type Comum = { id: string; titulo: string; descricao: string | null; fontes: Fonte[]; estado: EstadoDoDashboard; falta: Fonte[]; pecas: Peca[] }
export type DashboardDaEmpresa =
  | (Comum & { tipo: "predefinido"; paraQuem: string; mostra?: string })
  | (Comum & { tipo: "personalizado"; pedido: string | null; autor: string | null; criadoEm: string; atualizadoEm: string })

export type DashboardAberto = {
  dashboard: DashboardDaEmpresa
  empresa: { nome: string; vocabulario: Vocabulario }
  fonte: FonteDaEmpresa
  dadoAte: DadoAte
  links: LinkAtivo[]
}

// ─── Dado das peças ────────────────────────────────────────────────────────────────────────────────────────────

export type Coluna = { metrica: Metrica; rotulo: string; unidade: Unidade; maiorMelhor: boolean }
export type Valores = Partial<Record<Metrica, number | null>>
/** Por anúncio, com a miniatura do criativo (`null`: o quadro neutro com o formato · PD-160). */
export type LinhaDaPeca = {
  id: string
  nome: string
  status: string | null
  tipo?: string | null
  atual: Valores
  anterior: Valores | null
  miniatura?: string | null
  formato?: "imagem" | "video" | "carrossel" | null
}

export type DadosDaPeca =
  | { id: string; tipo: "numeros"; colunas: Coluna[]; atual: Valores; anterior: Valores | null }
  | { id: string; tipo: "barras" | "tabela"; colunas: Coluna[]; linhas: LinhaDaPeca[]; total: number }
  | { id: string; tipo: "serie"; colunas: Coluna[]; pontos: { dia: string; atual: Valores; anterior: Valores | null }[] }
  | { id: string; tipo: TipoDePeca; erro: "sem_dado" }

export type DadosDoDashboard = {
  periodo: { de: string; ate: string }
  comparacao: { de: string; ate: string } | null
  dadoAte: DadoAte
  moeda: string
  pecas: DadosDaPeca[]
}

/** O que quem tem o link vê (16.3): o dashboard vivo no período móvel do link. */
export type DashboardCompartilhado = {
  titulo: string
  descricao: string | null
  paraQuem?: string
  empresa: string
  vocabulario: Vocabulario
  periodo: { id: PeriodoDoLink; de: string; ate: string; rotulo: string }
  comparacao: { de: string; ate: string }
  dadoAte: DadoAte
  moeda: string
  fonte: { estado: FonteDaEmpresa["estado"] }
  compartilhadoPor: string | null
  em: string
  pecas: Peca[]
  dados: DadosDaPeca[]
  /** A leitura curta do período, montada do dado das peças (PD-146). */
  leitura?: { texto: string; destaques: string[] } | null
  /** O chat de quem recebe, com a IA do dono do link (PD-146). */
  ia?: { ligada: boolean; restantes: number }
}

/** Uma pergunta de quem tem o link (PD-146): a resposta da IA e quantas perguntas restam no link. */
export const perguntarNoLink = (token: string, pergunta: string, historico: { role: "user" | "assistant"; texto: string }[]) =>
  chamarApi<{ resposta: string; restantes: number }>(`/api/compartilhado/${encodeURIComponent(token)}/perguntar`, { method: "POST", corpo: { pergunta, historico } })

// ─── Criar por prompt (16.2) ───────────────────────────────────────────────────────────────────────────────────

/** O dashboard que a IA montou: o que a prévia mostra e o que Salvar grava. */
export type DashboardGerado = { titulo: string; descricao: string; pecas: Peca[] }

/**
 * A mensagem da conversa de `/dashboards/compor`: a prévia (`de`: o personalizado que ela substitui), o aviso de fonte
 * que falta (com o caminho de Integrações) e as sugestões; na metadata, a hora e os créditos cobrados no servidor.
 */
export type MensagemDoCompositor = UIMessage<
  { at?: string; creditos?: number },
  { preview: { spec: DashboardGerado; de: string | null }; notice: { texto: string; to?: string; rotulo?: string }; suggestions: { items: string[] } }
>

// ─── Leituras ──────────────────────────────────────────────────────────────────────────────────────────────────

const consulta = (p: Record<string, string>) => new URLSearchParams(p).toString()

/** A central (16): os predefinidos com os dois números do período e os personalizados. */
export function useCentralDeDashboards(empresa: string, de: string, ate: string, comparar: Comparar) {
  return useApi<CentralDeDashboards>(`/api/empresas/${empresa}/dashboards?${consulta({ de, ate, comparar })}`)
}

/** Um dashboard (16.1): predefinido pelo id do catálogo ou personalizado pelo uuid, com os links ativos. */
export function useDashboard(empresa: string, id: string | null) {
  return useApi<DashboardAberto>(id ? `/api/empresas/${empresa}/dashboards/${encodeURIComponent(id)}` : null)
}

/** O dashboard do link público (16.3), sem login. */
export const useDashboardCompartilhado = (token: string | null) => useApi<DashboardCompartilhado>(token ? `/api/compartilhado/${encodeURIComponent(token)}` : null)

/**
 * O dado das peças num período, calculado no servidor (`POST /dados`). Lê de novo quando as peças, o período ou a
 * comparação mudam, e em `recarregar` (o "Tentar de novo" do erro); enquanto a resposta nova não chega, nada da anterior.
 */
export function useDadosDoDashboard(empresa: string, pecas: Peca[] | null, de: string, ate: string, comparar: Comparar) {
  const [leitura, setLeitura] = useState(0)
  const pedido = pecas?.length ? JSON.stringify({ pecas, de, ate, comparar }) : null
  const chave = pedido ? `${leitura}|${pedido}` : null
  const [estado, setEstado] = useState<{ chave: string | null; dados: DadosDoDashboard | null; erro: string | null }>({ chave: null, dados: null, erro: null })
  useEffect(() => {
    if (!chave || !pedido) return
    let vivo = true
    void chamarApi<DadosDoDashboard>(`/api/empresas/${empresa}/dashboards/dados`, { method: "POST", corpo: JSON.parse(pedido) as unknown }).then((r) => {
      if (vivo) setEstado(r.ok ? { chave, dados: r.dados, erro: null } : { chave, dados: null, erro: r.erro })
    })
    return () => {
      vivo = false
    }
  }, [empresa, chave, pedido])
  const recarregar = useCallback(() => setLeitura((n) => n + 1), [])
  const atual = estado.chave === chave
  return { dados: atual ? estado.dados : null, erro: atual ? estado.erro : null, carregando: Boolean(chave) && !atual, recarregar }
}

// ─── Mudanças ──────────────────────────────────────────────────────────────────────────────────────────────────

export type NovoDashboard = { titulo: string; descricao?: string; pedido?: string; pecas: Peca[]; substitui?: string }

/** Grava o que a IA montou; com `substitui`, a nova versão de um personalizado (o pedido original fica). */
export const salvarDashboard = (empresa: string, d: NovoDashboard) => chamarApi<{ id: string }>(`/api/empresas/${empresa}/dashboards`, { method: "POST", corpo: d })

export const renomearDashboard = (empresa: string, id: string, titulo: string) =>
  chamarApi<{ ok: true }>(`/api/empresas/${empresa}/dashboards/${encodeURIComponent(id)}`, { method: "PATCH", corpo: { titulo } })

/** Uma versão guardada de um personalizado (PD-210): as 10 últimas, sem as peças. */
export type VersaoDoDashboard = { id: string; titulo: string; pecas: number; salvaEm: string; substituidaEm: string; por: string | null }
export const useVersoesDoDashboard = (empresa: string, id: string | null) =>
  useApi<{ versoes: VersaoDoDashboard[] }>(id ? `/api/empresas/${empresa}/dashboards/${encodeURIComponent(id)}/versoes` : null)
/** Volta o dashboard àquela versão; a de agora vira versão. */
export const restaurarVersao = (empresa: string, id: string, versao: string) =>
  chamarApi<{ id: string }>(`/api/empresas/${empresa}/dashboards/${encodeURIComponent(id)}/versoes/${encodeURIComponent(versao)}/restaurar`, { method: "POST" })

/** Editar (PD-210): o editor parte do dashboard; num predefinido, salvar cria a cópia. */
export const editarDashboard = (id: string) => `/dashboards/${encodeURIComponent(id)}/editar`

export const excluirDashboard = (empresa: string, id: string) => chamarApi<{ ok: true }>(`/api/empresas/${empresa}/dashboards/${encodeURIComponent(id)}`, { method: "DELETE" })

export type LinkCriado = { id: string; url: string; caminho: string; periodo: PeriodoDoLink; rotulo: string; comIa?: boolean; limite?: number }

/** Limite padrão de perguntas de um link com IA (PD-146). */
export const LIMITE_DE_PERGUNTAS = 20

/**
 * Cria um link público; o endereço só aparece nesta resposta (o banco guarda o hash do token). `comIa`: "Compartilhar
 * com acesso à IA", com o limite de perguntas do link.
 */
export const criarLink = (empresa: string, dashboard: string, periodo: PeriodoDoLink, ia?: { limite: number }) =>
  chamarApi<LinkCriado>(`/api/empresas/${empresa}/dashboards/${encodeURIComponent(dashboard)}/link`, { method: "POST", corpo: { periodo, ...(ia ? { comIa: true, limite: ia.limite } : {}) } })

/** Para de compartilhar: um link (`link`) ou todos os do dashboard. Vale para todos na hora. */
export const revogarLink = (empresa: string, dashboard: string, link?: string) =>
  chamarApi<{ revogados: number }>(`/api/empresas/${empresa}/dashboards/${encodeURIComponent(dashboard)}/link${link ? `?link=${encodeURIComponent(link)}` : ""}`, { method: "DELETE" })

// ─── Taxonomia das campanhas (PD-151) ──────────────────────────────────────────────────────────────────────────

/** `tipo` é o que vale: a tag, depois o nome pelo padrão (`tipoDoNome` · PD-213), depois o objetivo. */
export type CampanhaDaTaxonomia = {
  id: string
  nomeDaMeta: string
  status: string | null
  objetivo: string | null
  tipoDoObjetivo: TipoDeCampanha | null
  tipoDoNome?: TipoDeCampanha | null
  tipo: TipoDeCampanha | null
  nome: string | null
  tag: boolean
}
export type ItemDaTaxonomia = { id: string; nome: string | null; tipo: TipoDeCampanha | null }

export const useTaxonomia = (empresa: string, ligado: boolean) => useApi<{ campanhas: CampanhaDaTaxonomia[]; comPadrao?: boolean }>(ligado ? `/api/empresas/${empresa}/campanhas/taxonomia` : null)
/** A IA propõe o nome normalizado e o tipo de cada campanha; nada é gravado. */
export const sugerirTaxonomia = (empresa: string) => chamarApi<{ itens: { id: string; nome: string; tipo: TipoDeCampanha }[] }>(`/api/empresas/${empresa}/campanhas/taxonomia/sugerir`, { method: "POST" })
/** Grava o que a pessoa aceitou (nome nulo volta ao da Meta; tipo nulo, ao do objetivo). */
export const salvarTaxonomia = (empresa: string, itens: ItemDaTaxonomia[]) => chamarApi<{ gravados: number }>(`/api/empresas/${empresa}/campanhas/taxonomia`, { method: "PUT", corpo: { itens } })

// ─── Padrão de nomes (PD-213) ──────────────────────────────────────────────────────────────────────────────────

/** O pedaço `posicao` (a partir de 1) do nome, cortado pelo `separador`, procurado nos `termos` (em minúscula). */
export type PadraoDeNomes = { separador: string; posicao: number; termos: Record<string, TipoDeCampanha>; atualizadoEm?: string }

export const usePadraoDeNomes = (empresa: string) => useApi<{ padrao: PadraoDeNomes | null }>(`/api/empresas/${empresa}/campanhas/padrao`)
export const salvarPadraoDeNomes = (empresa: string, padrao: Omit<PadraoDeNomes, "atualizadoEm">) =>
  chamarApi<{ padrao: PadraoDeNomes }>(`/api/empresas/${empresa}/campanhas/padrao`, { method: "PUT", corpo: padrao })
/** Os padrões das outras empresas do espaço que a pessoa vê (copiar · PD-212). */
export const usePadroesDoEspaco = (empresa: string, ligado: boolean) =>
  useApi<{ padroes: (PadraoDeNomes & { empresa: string; nome: string })[] }>(ligado ? `/api/empresas/${empresa}/campanhas/padroes-do-espaco` : null)
export const tirarPadraoDeNomes = (empresa: string) => chamarApi<{ padrao: null }>(`/api/empresas/${empresa}/campanhas/padrao`, { method: "DELETE" })

/**
 * As campanhas ativas que o aviso do Início conta (PD-212): com padrão, as sem tag cujo pedaço o padrão não conhece (a
 * campanha nova com um termo novo); sem padrão, as que ficam sem tipo nenhum.
 */
export function campanhasParaClassificar(campanhas: CampanhaDaTaxonomia[], comPadrao: boolean) {
  return campanhas.filter((c) => c.status === "ACTIVE" && !c.tag && (comPadrao ? !c.tipoDoNome : !c.tipo))
}

/** O pedaço do nome que o padrão lê, como o banco (`split_part`, sem espaço nas pontas, em minúscula); vazio se não há. */
export const pedacoDoNome = (nome: string, separador: string, posicao: number) => (nome.split(separador)[posicao - 1] ?? "").trim().toLowerCase()
