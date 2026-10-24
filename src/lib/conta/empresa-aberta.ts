import { empresasDe, type EmpresaDaPessoa, type EspacoDaPessoa, type Eu, type Vocabulario } from "@/lib/conta/tipos"

// A empresa aberta (PD-087): sempre uma empresa real da pessoa, lida uma vez na carga. Nome, segmento, perfil e
// vocabulário vêm da última `/api/eu`, guardada neste navegador (CONTA_KEY) para a carga não esperar a rede; o id da
// empresa aberta fica em COMPANY_KEY. Trocar de empresa grava a escolha e recarrega a página (`switchCompany`): nenhuma
// tela mistura números de duas empresas.

/** Como a empresa chama o resultado da mídia e o custo dele (Q35 A · PD-048). */
export type ResultVocab = {
  /** Rótulo da métrica: "Conversões" · "Leads" · "Conversas" (PD-097). */
  resultado: string
  /** No meio da frase: "conversões" · "leads". */
  resultados: string
  /** Uma unidade: "conversão" · "lead". */
  resultadoSingular: string
  /** "conversão" é feminino, "lead" é masculino: "as mesmas conversões" · "os mesmos leads". */
  feminino: boolean
  /** Sigla do custo por resultado: "CPA" · "CPL". */
  custo: string
  /** Por extenso: "custo por aquisição" · "custo por lead". */
  custoExtenso: string
}

const VENDA: ResultVocab = { resultado: "Conversões", resultados: "conversões", resultadoSingular: "conversão", feminino: true, custo: "CPA", custoExtenso: "custo por aquisição" }
const LEAD: ResultVocab = { resultado: "Leads", resultados: "leads", resultadoSingular: "lead", feminino: false, custo: "CPL", custoExtenso: "custo por lead" }

const CONVERSA: ResultVocab = { resultado: "Conversas", resultados: "conversas", resultadoSingular: "conversa", feminino: true, custo: "Custo por conversa", custoExtenso: "custo por conversa" }

export const vocabDe = (v: Vocabulario): ResultVocab => (v === "lead" ? LEAD : v === "conversa" ? CONVERSA : VENDA)

/** Chave da empresa aberta (o id do banco). */
export const COMPANY_KEY = "growthco:v4:empresa"
/** A última `/api/eu`, para a carga não esperar a rede. */
export const CONTA_KEY = "growthco:v4:conta"

export type EmpresaReal = EmpresaDaPessoa & { espaco: EspacoDaPessoa }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** As páginas públicas (dashboard e relatório compartilhados, certificado): não abrem empresa, nem com a pessoa logada. */
export const ROTA_PUBLICA = /^\/(compartilhado|certificados|relatorio)\//

export function contaGuardada(): Eu | null {
  try {
    return JSON.parse(localStorage.getItem(CONTA_KEY) ?? "null") as Eu | null
  } catch {
    return null
  }
}

function lerEmpresaAberta(): EmpresaReal | null {
  if (ROTA_PUBLICA.test(window.location.pathname)) return null
  const minhas = empresasDe(contaGuardada())
  try {
    const id = JSON.parse(localStorage.getItem(COMPANY_KEY) ?? "null")
    if (typeof id === "string" && UUID.test(id)) {
      const e = minhas.find((x) => x.id === id)
      if (e) return e
    }
  } catch {
    /* sem armazenamento: a primeira empresa da pessoa */
  }
  return minhas[0] ?? null
}

/**
 * A empresa aberta nesta carga (nula só sem login ou antes da primeira empresa). `let` de propósito: quem importa lê o
 * valor vivo do módulo, e o Entrar abre a empresa sem recarregar (`abrirNaEntrada`, PD-183).
 */
export let empresaAberta: EmpresaReal | null = lerEmpresaAberta()

/** Vocabulário de resultado da empresa aberta ("Conversões" e CPA para quem vende · "Leads" e CPL para quem capta). */
export let vocab: ResultVocab = vocabDe(empresaAberta?.vocabulario ?? "venda")

const aoAbrir = new Set<() => void>()

/** Avisa quando a empresa abre sem recarga (a sessão e o sino leem de novo). Devolve o cancelamento. */
export function quandoAEmpresaAbrir(fn: () => void) {
  aoAbrir.add(fn)
  return () => void aoAbrir.delete(fn)
}

/**
 * A entrada no app sem recarregar (Entrar → Início com a transição · PD-183): lê de novo a conta e a empresa que o
 * Entrar acabou de gravar. Só vale antes de a shell montar, na tela de conta; trocar de empresa dentro do app continua
 * recarregando (`switchCompany` · PD-042).
 */
export function abrirNaEntrada() {
  empresaAberta = lerEmpresaAberta()
  vocab = vocabDe(empresaAberta?.vocabulario ?? "venda")
  aoAbrir.forEach((fn) => fn())
}

/**
 * Para onde a troca leva (PD-042): o mesmo módulo; um detalhe (campanha · achado · dashboard · conversa) volta à lista,
 * porque não existe na outra empresa. Formações, Processos, Configurações e as áreas beta não dependem da empresa.
 */
export function pathForSwitch(pathname: string, search: string): string {
  if (/^\/(learn|processes|settings|competitors|geo)(\/|$)/.test(pathname)) return pathname + search
  const modulo = pathname.match(/^\/(dashboards|performance|commerce|intelligence|goals|reports|services|integrations|onboarding|agents)/)
  if (modulo) return `/${modulo[1]}`
  return "/"
}

/** Abre outra empresa da pessoa e recarrega em `to`. */
export function switchCompany(id: string, to: string) {
  try {
    localStorage.setItem(COMPANY_KEY, JSON.stringify(id))
  } catch {
    /* sem armazenamento a troca não sobrevive à recarga: segue na empresa atual */
  }
  window.location.assign(to)
}
