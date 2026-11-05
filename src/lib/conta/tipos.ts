// Formato de `GET /api/eu` (função `public.eu()` do banco): a pessoa, os espaços de trabalho e, em cada um, as
// empresas em que ela está, com o perfil (PD-053). `gerencia` diz se ela criou o espaço (PD-078).

export type Perfil = "administrador" | "membro"
export type Vocabulario = "venda" | "lead" | "conversa"

export type EmpresaDaPessoa = {
  id: string
  nome: string
  segmento: string | null
  vocabulario: Vocabulario
  perfil: Perfil
  /** A conta de demonstração (PD-231): esconde o que não tem conector, como os cartões "Em breve". */
  demonstracao?: boolean
}

export type EspacoDaPessoa = {
  id: string
  nome: string
  gerencia: boolean
  plano: { id: string; nome: string; empresas: number; pessoas: number; creditosMes: number }
  empresas: EmpresaDaPessoa[]
  /** Só para quem gerencia o espaço (PD-102): voltam com Desarquivar até `apagaEm`. */
  arquivadas?: { id: string; nome: string; arquivadaEm: string; apagaEm: string }[]
}

export type Eu = {
  pessoa: { id: string; nome: string; email: string } | null
  espacos: EspacoDaPessoa[]
}

export const PERFIL_LABEL: Record<Perfil, string> = { administrador: "Administrador", membro: "Membro" }

/** Como a empresa chama o resultado da mídia (PD-048), na Configuração inicial e em Adicionar empresa. */
export const VOCABULARIOS: { id: Vocabulario; titulo: string; nota: string }[] = [
  { id: "venda", titulo: "Vendas", nota: "Conversões e CPA, para quem vende." },
  { id: "lead", titulo: "Leads", nota: "Leads e CPL, para quem capta contato." },
  { id: "conversa", titulo: "Conversas", nota: "Conversas iniciadas e custo por conversa, para quem atende pelo WhatsApp ou Direct." },
]

/** Todas as empresas da pessoa, com o espaço de cada uma. */
export function empresasDe(eu: Eu | null): (EmpresaDaPessoa & { espaco: EspacoDaPessoa })[] {
  return (eu?.espacos ?? []).flatMap((espaco) => espaco.empresas.map((e) => ({ ...e, espaco })))
}
