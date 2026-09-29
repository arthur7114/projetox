// Empresas do espaço de trabalho (PD-040 · PD-041 · PD-042). O protótipo tem duas: a Norte, um
// e-commerce de vestuário, e a Clínica Aurora, que vive de lead e não tem loja. Trocar de empresa
// troca todos os números (T12): cada módulo de `src/mocks` escolhe o seed da empresa ativa quando carrega.
//
// A empresa ativa é lida uma vez, na carga. Trocar grava a escolha e recarrega a página (`switchCompany`):
// o seed de cada módulo é constante durante a sessão, e nenhuma tela mistura números de duas empresas.

import { empresasDe, type EmpresaDaPessoa, type Eu, type EspacoDaPessoa } from "@/lib/conta/tipos"

export type CompanyId = "norte" | "aurora"

/**
 * Como a empresa chama o resultado da mídia e o custo dele (Q35 A · PD-048). A Norte vende: a conversão é a
 * compra atribuída à campanha e o custo é o CPA. A clínica capta: a conversão é o lead e o custo é o CPL. Os ids
 * internos (`conversions` · `leads` · `cpl`) não mudam; muda o nome na tela e no texto do seed.
 */
export type ResultVocab = {
  /** Rótulo da métrica: "Conversões" · "Leads". */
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

export type Company = {
  id: CompanyId
  name: string
  /** Segmento na linha do seletor e em Configurações. */
  segment: string
  /** Loja conectável (Shopify · Nuvemshop). Sem loja não há receita: E-commerce mostra "nenhuma loja conectada"
   *  e o ROAS sai de Desempenho em vez de aparecer como 0,0x. */
  hasStore: boolean
  /** Visão do Início quando a lembrada não se aplica à empresa (ex.: E-commerce numa empresa sem loja). */
  defaultView: "ecommerce" | "marketing" | "vendas" | "demanda"
  /** Perfil de quem está logado nesta empresa: Administrador ou Membro, os dois do PRD (§ 10 · Q40 A). */
  role: string
  vocab: ResultVocab
}

const VENDA: ResultVocab = { resultado: "Conversões", resultados: "conversões", resultadoSingular: "conversão", feminino: true, custo: "CPA", custoExtenso: "custo por aquisição" }
const LEAD: ResultVocab = { resultado: "Leads", resultados: "leads", resultadoSingular: "lead", feminino: false, custo: "CPL", custoExtenso: "custo por lead" }

export const COMPANIES: Company[] = [
  { id: "norte", name: "Norte", segment: "Vestuário · loja própria", hasStore: true, defaultView: "ecommerce", role: "Administrador", vocab: VENDA },
  { id: "aurora", name: "Clínica Aurora", segment: "Odontologia · 3 unidades", hasStore: false, defaultView: "demanda", role: "Administrador", vocab: LEAD },
]

/** Chave da empresa ativa. Tem o prefixo do protótipo, então "Restaurar dados de exemplo" volta à Norte. */
export const COMPANY_KEY = "growthco:v4:empresa"

function stored(): CompanyId {
  try {
    // Dashboard compartilhado (PD-070 · 16.3): a empresa vem do link, não da escolha guardada neste navegador.
    const m = window.location.pathname.match(/^\/compartilhado\/([^/]+)/)
    if (m) {
      const json = new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))
      const c = (JSON.parse(json) as { c?: string }).c
      if (COMPANIES.some((x) => x.id === c)) return c as CompanyId
    }
  } catch {
    /* link inválido: a página diz isso; a empresa segue a guardada */
  }
  try {
    const v = JSON.parse(localStorage.getItem(COMPANY_KEY) ?? "null")
    return COMPANIES.some((c) => c.id === v) ? (v as CompanyId) : "norte"
  } catch {
    return "norte"
  }
}

export const activeCompanyId: CompanyId = stored()
export const activeCompany: Company = COMPANIES.find((c) => c.id === activeCompanyId) ?? COMPANIES[0]
export const findCompany = (id: string) => COMPANIES.find((c) => c.id === id)
/** Vocabulário de resultado da empresa ativa ("Conversões" e CPA na Norte · "Leads" e CPL na Aurora). */
export const vocab: ResultVocab = activeCompany.vocab

/**
 * Empresa real da pessoa (PD-078). Com login, COMPANY_KEY guarda o id da empresa do banco que está aberta; nome,
 * segmento e perfil vêm da última `/api/eu`, guardada neste navegador (CONTA_KEY) para a carga não esperar a rede.
 * Com uma empresa real aberta, os módulos de `src/mocks` seguem lendo o seed da Norte, mas a shell não monta tela de
 * dado: a lacuna de fonte fica no lugar (`empresa-sem-fonte.tsx`), e nenhum número de exemplo passa por dela.
 */
export const CONTA_KEY = "growthco:v4:conta"
export type EmpresaReal = EmpresaDaPessoa & { espaco: EspacoDaPessoa }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function contaGuardada(): Eu | null {
  try {
    return JSON.parse(localStorage.getItem(CONTA_KEY) ?? "null") as Eu | null
  } catch {
    return null
  }
}

function storedReal(): EmpresaReal | null {
  if (window.location.pathname.startsWith("/compartilhado/")) return null
  try {
    const id = JSON.parse(localStorage.getItem(COMPANY_KEY) ?? "null")
    if (typeof id !== "string" || !UUID.test(id)) return null
    return empresasDe(contaGuardada()).find((e) => e.id === id) ?? null
  } catch {
    return null
  }
}

export const empresaReal: EmpresaReal | null = storedReal()
/** Id da empresa aberta, real ou de exemplo: o valor do seletor. */
export const empresaAbertaId: string = empresaReal?.id ?? activeCompanyId

/**
 * Para onde a troca leva (PD-042): o mesmo módulo, porque a pergunta costuma ser a mesma nas duas
 * empresas; um detalhe (campanha · produto · achado) ou um item aberto pela URL volta à lista, porque não
 * existe na outra (um dashboard personalizado também volta à lista). Formações, Processos, Configurações e as
 * áreas em breve não dependem da empresa e ficam onde estavam.
 */
export function pathForSwitch(pathname: string, search: string): string {
  if (/^\/(learn|processes|settings|competitors|geo)(\/|$)/.test(pathname)) return pathname + search
  const modulo = pathname.match(/^\/(dashboards|performance|commerce|intelligence|goals|reports|services|integrations|onboarding)/)
  if (modulo) return `/${modulo[1]}`
  const agente = pathname.match(/^\/agents(\/[\w-]+)?/)
  if (agente) return agente[0]
  return "/"
}

/** Troca para uma empresa de exemplo (`CompanyId`) ou real (id do banco · PD-078) e recarrega em `to`. */
export function switchCompany(id: CompanyId | string, to: string) {
  try {
    localStorage.setItem(COMPANY_KEY, JSON.stringify(id))
  } catch {
    /* sem armazenamento a troca não sobrevive à recarga: segue na empresa atual */
  }
  window.location.assign(to)
}
