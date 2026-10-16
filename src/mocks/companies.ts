// Empresas do espaço de trabalho (PD-040 · PD-041 · PD-042). O protótipo tem duas: a Norte, um
// e-commerce de vestuário, e a Clínica Aurora, que vive de lead e não tem loja. Trocar de empresa
// troca todos os números (T12): cada módulo de `src/mocks` escolhe o seed da empresa ativa quando carrega.
//
// A empresa ativa é lida uma vez, na carga. Trocar grava a escolha e recarrega a página (`switchCompany`):
// o seed de cada módulo é constante durante a sessão, e nenhuma tela mistura números de duas empresas.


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
export { COMPANY_KEY } from "@/lib/conta/empresa-aberta"
import { COMPANY_KEY } from "@/lib/conta/empresa-aberta"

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

// A empresa aberta é sempre a real (PD-087): o que era "empresa real" (PD-080) mora em `lib/conta/empresa-aberta.ts`.
// Este módulo sobra só para as telas que ainda leem o seed por baixo; ele sai inteiro na limpeza dos mocks.
import { empresaAberta } from "@/lib/conta/empresa-aberta"
export { CONTA_KEY, contaGuardada, pathForSwitch, switchCompany, type EmpresaReal } from "@/lib/conta/empresa-aberta"

export const empresaReal = empresaAberta
/** Id da empresa aberta: o valor do seletor. */
export const empresaAbertaId: string = empresaAberta?.id ?? activeCompanyId
