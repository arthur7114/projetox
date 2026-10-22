import type { FileUIPart, UIMessage } from "ai"
import { useEffect, useState } from "react"

import type { Widget } from "@shared/widgets/esquema"
import { materiais } from "@/content/materiais"

import { chamarApi } from "@/lib/conta/api"
import { useApi, type Achado, type LinhaDeMidia } from "@/lib/conta/dados"
import type { EstadoDaIa } from "@/lib/conta/ia"
import { hojeEmBrasilia, somarDias } from "@/lib/conta/periodo"
import type { Answer, Feedback } from "@/lib/ia/resposta"

// Marketing OS de verdade (PD-085 · PD-090): o catálogo, a barra de conversas e o que a conversa com o agente troca com a
// API (server/rotas/agentes.ts). Os tipos espelham os do servidor; o custo que vale é sempre o do catálogo do servidor.

// ─── Catálogo ────────────────────────────────────────────────────────────────────────────────────────────────────

export type TipoDeAgente = "copiloto" | "apresentacao" | "design"
export type CategoriaDeAgente = "Copilotos" | "Apresentações" | "Imagens e design"
export const CATEGORIAS: CategoriaDeAgente[] = ["Copilotos", "Apresentações", "Imagens e design"]

/** A fonte sem a qual o agente não roda na empresa: GA4 ou loja (sem a Meta Ads, ele trabalha com o print · PD-089). */
export type FaltaDoAgente = "ga4" | "loja"

export type AgenteNaTela = {
  id: string
  nome: string
  nomeCurto: string
  tipo: TipoDeAgente
  categoria: CategoriaDeAgente
  area: string
  rotulo: string
  icone: string
  /** O problema que o agente resolve, na língua de quem usa. */
  resolve: string
  /** O que faz, em uma linha. */
  resumo: string
  /** A entrega concreta, sem preço (PD-140). */
  entrega: string
  descricao: string
  paraQuem: string
  oQuePedir: string[]
  leSozinho: string
  processo: string
  saida: string[]
  starters: string[]
  /** Créditos por entrega (PD-057). */
  custo: number
  rotuloGerar: string
  requer: "ga4" | "loja" | "crm" | null
  precisaDeMidia: boolean
  disponivel?: boolean
  precisa?: FaltaDoAgente | null
  /** Lê campanhas e a Meta Ads não tem dado nesta empresa: a tela avisa que ele trabalha com o print. */
  semMidia?: boolean
  /** Sem CRM conectado, o Gestor de CRM entrega o modelo sem número (PD-090). */
  semNumero?: boolean
  /** Sem a fonte, quem faz o trabalho parecido e roda nesta empresa (PD-142). */
  alternativa?: string | null
}

export type CatalogoDeAgentes = {
  agentes: AgenteNaTela[]
  /** A resposta com dado depois da entrega (PD-063). */
  custoResposta: number
  saldo?: number
  /** A Meta Ads da empresa: com dado, importando o histórico ou sem conexão. */
  meta?: EstadoDaMeta
  midia?: { conta: string | null; atualizadaEm: string | null } | null
}

export type EstadoDaMeta = "com_dado" | "sincronizando" | "sem_conexao"

export const useCatalogoDeAgentes = (empresa: string | null | undefined) => useApi<CatalogoDeAgentes>(empresa ? `/api/agentes?empresa=${empresa}` : null)

/** O estado da IA da empresa (`useIa`), com o modelo escolhido pelo espaço (PD-088): `imagem` diz se ele lê print. */
export type EstadoDaIaDoAgente = EstadoDaIa & { modelo?: { id: string; nome: string; imagem: boolean } | null }


// ─── A entrega ───────────────────────────────────────────────────────────────────────────────────────────────────

export type Kpi = { rotulo: string; valor: string; variacao?: string }
export type BlocoDaEntrega =
  | { tipo: "texto"; texto: string }
  | { tipo: "lista"; itens: string[]; numerada?: boolean }
  | { tipo: "tabela"; colunas: string[]; linhas: string[][] }
  | { tipo: "kpis"; kpis: Kpi[] }
export type FormatoDePeca = "1:1" | "4:5" | "9:16" | "1,91:1"

/** A entrega como o servidor manda (`data-deliverable`) e a conversa guarda. */
export type Entrega = {
  titulo: string
  resumo: string
  nota?: string
  evidencia: { dado: string; interpretacao?: string; hipotese?: string; recomendacao?: string }
  secoes: { titulo: string; blocos: BlocoDaEntrega[] }[]
  slides?: { titulo: string; topicos: string[]; fala?: string }[]
  pecas?: { formato: FormatoDePeca; titulo: string; apoio: string; chamada?: string }[]
  proximosPassos: string[]
  /** As fontes que a API viu o agente ler. */
  fontes: string
  ajuste?: string
}

// ─── A conversa ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Sugestão na conversa (PD-061): `pedir` não gasta · `perguntar` custa 1 com dado · `gerar` custa o do agente. */
export type SugestaoDoAgente = { text: string; acao: "pedir" | "perguntar" | "gerar"; ajuste?: string }

export type DestinoDaProposta = { tipo: "achado"; id: string; titulo: string } | { tipo: "conversa" }
export type PropostaNaTela = {
  id: string
  de: { id: string; nome: string }
  para: { id: string; nome: string }
  valorPorDia: number
  motivo: string
  estimativa: string | null
  destino: DestinoDaProposta
  /** A resposta da pessoa fica gravada no próprio cartão. */
  estado: "pendente" | "registrada" | "recusada"
  /** Registrada no achado de orçamento: anotada no histórico, o achado segue aberto (PD-062). */
  anotada?: boolean
}

export type PartesDoAgente = {
  /** `anexada`: a tela anexou a entrega ao histórico do achado de origem. */
  deliverable: { agente: string; custo: number; entrega: Entrega; anexada?: boolean }
  gerar: { rotulo: string; custo: number; resumo: string; ajuste?: string }
  notice: { texto: string; to?: string; rotulo?: string; icone?: "fonte" | "saldo" }
  answer: Answer
  suggestions: { items: SugestaoDoAgente[] }
  proposta: PropostaNaTela
  titulo: { titulo: string }
  /** Gráfico ou cartões de criativo com miniatura, da biblioteca de widgets (PD-104 · PD-141). */
  widget: Widget
}

export type MetadadosDoAgente = {
  at?: string
  /** Créditos cobrados por esta resposta, no servidor. */
  creditos?: number
  /** A mensagem é o gesto com preço (o botão "Gerar … · N créditos"). */
  gerar?: boolean
  ajuste?: string
  feedback?: Feedback
}

export type MensagemDoAgente = UIMessage<MetadadosDoAgente, PartesDoAgente>

/** O que a conversa carrega da tela de onde veio (PD-018): a campanha, o achado ou o material de Processos. */
export type ContextoFixado = {
  campanha?: { id: string; nome?: string }
  achado?: { id: string; titulo?: string }
  material?: { id: string; titulo?: string }
}

export const urlDaConversa = (empresa: string, agente: string) => `/api/empresas/${empresa}/agentes/${encodeURIComponent(agente)}/conversar`

// ─── Barra de conversas ──────────────────────────────────────────────────────────────────────────────────────────

export type ConversaNaLista = { id: string; titulo: string; agente: string; atualizada: string; criada: string; fixada: boolean; salva: boolean }

export const listarConversasDosAgentes = (empresa: string, busca?: string) =>
  chamarApi<{ conversas: ConversaNaLista[] }>(`/api/empresas/${empresa}/agentes/conversas${busca ? `?busca=${encodeURIComponent(busca)}` : ""}`)

export type ConversaAberta = {
  id: string
  empresa: string
  agente: string | null
  titulo: string
  contexto: ({ agente?: string } & ContextoFixado) | null
  salva: boolean
  fixada: boolean
  mensagens: MensagemDoAgente[]
  criadaEm: string
  atualizadaEm: string
}
export const abrirConversaDoAgente = (id: string) => chamarApi<ConversaAberta>(`/api/conversas/${encodeURIComponent(id)}`)

/** Útil ou Não útil numa resposta: muda só a avaliação da mensagem, no banco. */
export const avaliarMensagem = (conversa: string, mensagem: string, feedback: Feedback | null) =>
  chamarApi(`/api/conversas/${encodeURIComponent(conversa)}/mensagens/${encodeURIComponent(mensagem)}`, { method: "PATCH", corpo: { feedback } })

export const renomearConversa = (id: string, titulo: string) => chamarApi(`/api/conversas/${encodeURIComponent(id)}`, { method: "PATCH", corpo: { titulo } })
export const fixarConversa = (id: string, fixada: boolean) => chamarApi(`/api/conversas/${encodeURIComponent(id)}`, { method: "PATCH", corpo: { fixada } })
export const excluirConversa = (id: string) => chamarApi(`/api/conversas/${encodeURIComponent(id)}`, { method: "DELETE" })

export type ResultadoDaProposta = { destino: DestinoDaProposta; anotada: boolean; decidido: boolean }
/**
 * A resposta à proposta de verba, gravada no cartão pelo servidor: confirmar registra no achado (anotação, no de orçamento)
 * ou, sem achado aberto, na conversa. Proposta já respondida (outra aba): `ja_registrada`.
 */
export const responderProposta = (empresa: string, r: { conversa: string; mensagem: string; proposta: string; aceita: boolean }) =>
  chamarApi<ResultadoDaProposta>(`/api/empresas/${empresa}/agentes/propostas`, { method: "POST", corpo: r })

/** Anexa a entrega ao histórico do achado de onde a conversa veio (contrato 06.1 · U6); uma vez por entrega. */
export const anexarEntregaAoAchado = (empresa: string, conversa: string, e: { mensagem: string; parte: number }) =>
  chamarApi<{ achado: string; titulo: string }>(`/api/empresas/${empresa}/agentes/conversas/${encodeURIComponent(conversa)}/entregas`, { method: "POST", corpo: e })

// ─── Contexto vindo da URL ───────────────────────────────────────────────────────────────────────────────────────

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ID = /^[\w.-]{1,40}$/

/**
 * O contexto que outra tela passou na URL (`?campanha=` · `?achado=` · `?material=`; `?campaign=` também vale). Só entra
 * o que o servidor aceita: achado é um id do banco, campanha e material são ids curtos.
 */
export function contextoDaUrl(params: URLSearchParams): ContextoFixado {
  const campanha = params.get("campanha") ?? params.get("campaign")
  const achado = params.get("achado")
  const material = params.get("material")
  return {
    ...(campanha && ID.test(campanha) ? { campanha: { id: campanha } } : {}),
    ...(achado && UUID.test(achado) ? { achado: { id: achado } } : {}),
    ...(material && /^[\w-]{1,80}$/.test(material) ? { material: { id: material } } : {}),
  }
}

export const temContexto = (c: ContextoFixado | null | undefined) => !!c && !!(c.campanha || c.achado || c.material)

/** Os parâmetros da URL que levam o contexto adiante (do catálogo para a conversa). */
export function paramsDoContexto(c: ContextoFixado): string {
  const p = new URLSearchParams()
  if (c.campanha) p.set("campanha", c.campanha.id)
  if (c.achado) p.set("achado", c.achado.id)
  if (c.material) p.set("material", c.material.id)
  return p.toString()
}

/** Dá nome ao contexto da URL: o nome da campanha (último ano da Meta Ads) e o título do achado. */
export function useNomesDoContexto(empresa: string, c: ContextoFixado): ContextoFixado {
  const campanha = c.campanha?.nome ? null : (c.campanha?.id ?? null)
  const achado = c.achado?.titulo ? null : (c.achado?.id ?? null)
  const [nomes, setNomes] = useState<{ campanha?: { id: string; nome: string }; achado?: { id: string; titulo: string } }>({})

  useEffect(() => {
    if (!campanha) return
    let vivo = true
    const ate = hojeEmBrasilia()
    const q = new URLSearchParams({ nivel: "campanha", de: somarDias(ate, -364), ate, comparar: "nenhum", id: campanha })
    void chamarApi<{ linhas: LinhaDeMidia[] }>(`/api/empresas/${empresa}/midia/entidades?${q}`).then((r) => {
      const nome = r.ok ? r.dados.linhas.find((l) => l.id === campanha)?.nome : undefined
      if (vivo && nome) setNomes((n) => ({ ...n, campanha: { id: campanha, nome } }))
    })
    return () => {
      vivo = false
    }
  }, [empresa, campanha])

  useEffect(() => {
    if (!achado) return
    let vivo = true
    void chamarApi<{ achados: Achado[] }>(`/api/empresas/${empresa}/achados`).then((r) => {
      const titulo = r.ok ? r.dados.achados.find((a) => a.id === achado)?.titulo : undefined
      if (vivo && titulo) setNomes((n) => ({ ...n, achado: { id: achado, titulo } }))
    })
    return () => {
      vivo = false
    }
  }, [empresa, achado])

  // O título do material vem do catálogo de Conhecimento: o chip diz qual documento, desde o primeiro instante.
  const material = c.material ? { id: c.material.id, titulo: c.material.titulo ?? materiais.find((m) => m.id === c.material?.id)?.titulo } : undefined
  return {
    ...(c.campanha ? { campanha: nomes.campanha?.id === c.campanha.id ? nomes.campanha : c.campanha } : {}),
    ...(c.achado ? { achado: nomes.achado?.id === c.achado.id ? nomes.achado : c.achado } : {}),
    ...(material ? { material } : {}),
  }
}

/** Os chips do contexto, no campo e no catálogo. */
export function chipsDoContexto(c: ContextoFixado): { chave: keyof ContextoFixado; texto: string }[] {
  return [
    c.campanha && { chave: "campanha" as const, texto: c.campanha.nome ? `Campanha: ${c.campanha.nome}` : "Campanha da Meta Ads" },
    c.achado && { chave: "achado" as const, texto: c.achado.titulo ? `Achado: ${c.achado.titulo}` : "Achado de origem" },
    c.material && { chave: "material" as const, texto: c.material.titulo ? `Material: ${c.material.titulo}` : "Material de Conhecimento" },
  ].filter((x): x is { chave: keyof ContextoFixado; texto: string } => !!x)
}

// ─── Encaminhar e aplicar ────────────────────────────────────────────────────────────────────────────────────────

/** O pedido da primeira tela (PD-141): o agente que roda nesta empresa, ou o copiloto para pergunta de número. */
export type Encaminhamento = { destino: "agente"; agente: string } | { destino: "copiloto" }
export const encaminharPedido = (empresa: string, texto: string) => chamarApi<Encaminhamento>(`/api/empresas/${empresa}/agentes/encaminhar`, { method: "POST", corpo: { texto } })

/** O pedido que a primeira tela passa à conversa pelo estado da navegação (não vai na URL). */
/** O pedido da primeira tela (PD-141), com as imagens já enviadas (`anexo:<id>` · PD-209). */
export type EstadoDaAbertura = { pedido?: string; encaminhado?: boolean; arquivos?: FileUIPart[] }

/**
 * Para onde "Aplicar com agente" leva (PD-142): o próprio agente quando ele roda; sem a fonte (GA4, loja), o que faz o
 * trabalho parecido; sem nenhum, o que falta. Sem o catálogo ainda, o próprio agente (a conversa diz se falta algo).
 */
export type DestinoDoAgente = { tipo: "agente"; agente: { id: string; nome: string } } | { tipo: "falta"; falta: FaltaDoAgente; nome: string }
export function destinoDoAgente(catalogo: CatalogoDeAgentes | null, agente: { id: string; nome: string }): DestinoDoAgente {
  const a = catalogo?.agentes.find((x) => x.id === agente.id)
  if (!a || !a.precisa) return { tipo: "agente", agente: a ? { id: a.id, nome: a.nome } : agente }
  const alt = a.alternativa ? catalogo?.agentes.find((x) => x.id === a.alternativa && !x.precisa) : undefined
  return alt ? { tipo: "agente", agente: { id: alt.id, nome: alt.nome } } : { tipo: "falta", falta: a.precisa, nome: a.nome }
}

/** Onde conectar a fonte que falta, e como chamar ela. */
export const FONTE_QUE_FALTA: Record<FaltaDoAgente, { nome: string; to: string }> = {
  ga4: { nome: "GA4", to: "/integrations?categoria=site" },
  loja: { nome: "loja", to: "/integrations?categoria=ecommerce" },
}
