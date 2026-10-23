import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"
import { diaCurto, hojeEmBrasilia, somarDias } from "@/lib/conta/periodo"

// Notificações da pessoa (PD-093), lidas da API (server/rotas/notificacoes.ts). O banco gera cada aviso quando o fato
// acontece (achado novo de Precisa de ação, falha de conexão, saldo baixo ou esgotado, convite aceito, relatório pronto,
// resumo da IA, coleta do GEO pronta · PD-223) e filtra os tipos que a pessoa desligou no aplicativo; a tela só lê, marca como lida e ajusta.

export type TipoDeNotificacao = "achado" | "conexao" | "creditos" | "convite" | "relatorio" | "resumo" | "geo" | "sistema"
/** Os tipos que a pessoa pode desligar: o aviso do sistema chega sempre. */
export type TipoAjustavel = Exclude<TipoDeNotificacao, "sistema">

export type Notificacao = {
  id: number
  /** Um dos tipos acima; um tipo novo de outra área chega como veio. */
  tipo: string
  titulo: string
  texto: string | null
  /** Caminho do app ("/intelligence/<id>"), nunca outro domínio. */
  link: string | null
  /** `null`: aviso do espaço, que aparece em qualquer empresa (o saldo de créditos). */
  empresa: string | null
  criadaEm: string
  lida: boolean
}

export type Preferencia = { tipo: TipoAjustavel; noApp: boolean; porEmail: boolean }

/** O sino: as da empresa aberta e as sem empresa, da mais nova para a mais antiga. */
export function lerNotificacoes(empresa: string | null, limite = 30) {
  const q = new URLSearchParams({ limite: String(limite) })
  if (empresa) q.set("empresa", empresa)
  return chamarApi<{ itens: Notificacao[]; naoLidas: number }>(`/api/notificacoes?${q}`)
}

/** Sem `ids`, marca todas as que a pessoa vê na empresa aberta (e as sem empresa). */
export const marcarComoLidas = (ids: number[] | null, empresa: string | null) =>
  chamarApi<{ marcadas: number }>("/api/notificacoes/lidas", { method: "POST", corpo: { ...(ids ? { ids } : {}), ...(empresa ? { empresa } : {}) } })

export const usePreferencias = () => useApi<{ preferencias: Preferencia[] }>("/api/notificacoes/preferencias")

export const salvarPreferencia = (tipo: TipoAjustavel, canal: { noApp?: boolean; porEmail?: boolean }) =>
  chamarApi<{ preferencias: Preferencia[] }>("/api/notificacoes/preferencias", { method: "PUT", corpo: { tipo, ...canal } })

/**
 * O envio por e-mail das notificações ainda não existe: a preferência fica guardada para quando existir, e a tela diz
 * "Em breve". Relatórios e resumos da IA têm a entrega por e-mail própria, escolhida em cada um.
 */
export const ENVIO_POR_EMAIL = false

/** Nome e explicação de cada tipo em Configurações › Notificações, na ordem do banco. */
export const TIPOS: Record<TipoAjustavel, { nome: string; quando: string }> = {
  achado: { nome: "Achados que precisam de ação", quando: "Quando um achado novo entra em Precisa de ação." },
  conexao: { nome: "Falha de conexão", quando: "Quando uma fonte falha ou pede nova autorização. Chega aos Administradores." },
  creditos: { nome: "Créditos de IA", quando: "Saldo baixo ou esgotado. Chega a quem gerencia o espaço de trabalho." },
  convite: { nome: "Convite aceito", quando: "Quando alguém entra na empresa por um convite seu ou da equipe." },
  relatorio: { nome: "Relatório pronto", quando: "Quando um relatório agendado é gerado." },
  resumo: { nome: "Resumo da IA", quando: "Quando um resumo da IA agendado é entregue." },
  geo: { nome: "Monitor de GEO/AEO", quando: "Quando uma coleta termina." },
}

const hora = (d: Date) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })
const diaDe = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })

/** "agora" · "há 12 min" · "hoje, 07:30" · "ontem, 07:30" · "12 out", no relógio de Brasília. */
export function quandoFoi(iso: string, agora = new Date()): string {
  const d = new Date(iso)
  const min = Math.floor((agora.getTime() - d.getTime()) / 60_000)
  if (min < 1) return "agora"
  if (min < 60) return `há ${min} min`
  const dia = diaDe(d)
  const hoje = hojeEmBrasilia(agora)
  if (dia === hoje) return `hoje, ${hora(d)}`
  if (dia === somarDias(hoje, -1)) return `ontem, ${hora(d)}`
  return diaCurto(dia)
}
