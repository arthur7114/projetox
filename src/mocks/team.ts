// Pessoas, convites e plano (Q40 A · PD-053 · PRD § 9–11 e § 29). O plano é do espaço de trabalho: o limite de
// pessoas conta as das duas empresas, uma vez cada (Arthur está nas duas), e o convite pendente já ocupa vaga.
// Pessoas e convites são da empresa (`usePersistentState("equipe", …, "empresa")`); os pedidos de adicional são
// da pessoa (`"plano:pedidos"`, escopo "pessoa"), porque o plano é um só.

import type { CompanyId } from "@/mocks/companies"
import { usersFor } from "@/mocks/misc"

/** Hoje no protótipo: o mesmo 21 set de Rotinas, Relatórios e do sino. */
export const HOJE = "21 set"

/** Perfis do PRD (§ 10). */
export type Perfil = "Administrador" | "Membro"
export const PERFIS: { id: Perfil; faz: string }[] = [
  { id: "Administrador", faz: "Gerencia assinatura, pessoas, integrações e configurações." },
  { id: "Membro", faz: "Acessa conteúdos e funcionalidades autorizadas." },
]

export type Pessoa = {
  name: string
  email: string
  perfil: Perfil
  /** O seed diz "Administradora": o rótulo do perfil concorda com a pessoa. */
  feminino?: boolean
}
export type Convite = { email: string; perfil: Perfil; enviadoEm: string }
export type Equipe = { pessoas: Pessoa[]; convites: Convite[] }

/** Equipe de fábrica de uma empresa, a partir das pessoas do seed (`usersFor` em misc.ts). */
export function equipeInicial(id: CompanyId): Equipe {
  return {
    pessoas: usersFor(id).map((u) => ({ name: u.name, email: u.email, perfil: u.role === "Membro" ? "Membro" : "Administrador", ...(u.role === "Administradora" ? { feminino: true } : {}) })),
    convites: [],
  }
}

/** "Administradora" para quem o seed trata no feminino; nos demais, o nome do perfil. */
export const perfilLabel = (perfil: Perfil, feminino?: boolean) => (perfil === "Administrador" && feminino ? "Administradora" : perfil)

/** Planos do PRD (§ 13 · § 29), do menor para o maior: o Marketing OS libera apresentações, imagens e design a
 *  partir do Crescimento (PD-058). O da conta é o Performance (PD-053). */
export const PLANOS = ["Estruturação", "Crescimento", "Performance"] as const
export type PlanoNome = (typeof PLANOS)[number]

/** Plano Performance com os números de hipótese do PRD (§ 29). Sem preço: o PRD o deixa "em avaliação". */
export const PLANO = { nome: "Performance" as PlanoNome, empresas: 3, pessoas: 5, creditosIA: 300 } as const

const email = (e: string) => e.trim().toLowerCase()
export const mesmoEmail = (a: string, b: string) => email(a) === email(b)

/** Pessoas únicas nas equipes, pelo e-mail, com os convites pendentes. */
export function pessoasNoPlano(equipes: Equipe[]): number {
  const todos = new Set<string>()
  for (const q of equipes) {
    q.pessoas.forEach((p) => todos.add(email(p.email)))
    q.convites.forEach((c) => todos.add(email(c.email)))
  }
  return todos.size
}

/** Adicionais do PRD (§ 11): "Solicitar" registra o pedido de empresa e de pessoa; créditos se compram na hora (PD-057). */
export type Adicional = "empresa" | "pessoa" | "creditos"
export const ADICIONAIS: { id: Adicional; nome: string; /** No meio da frase ("Pedido de créditos de IA adicionais…"). */ frase: string; detalhe: string }[] = [
  { id: "empresa", nome: "Empresa adicional", frase: "empresa adicional", detalhe: `Além das ${PLANO.empresas} do plano.` },
  { id: "pessoa", nome: "Pessoa adicional", frase: "pessoa adicional", detalhe: `Além das ${PLANO.pessoas} do plano.` },
  { id: "creditos", nome: "Créditos de IA adicionais", frase: "créditos de IA adicionais", detalhe: "A partir de R$\u00a050 por 100 créditos, que passam para o mês seguinte." },
]
/** Pedido registrado por adicional: a data ("21 set"). */
export type Pedidos = Partial<Record<Adicional, string>>
