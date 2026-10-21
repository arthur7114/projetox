import { empresasDe, type Eu } from "@/lib/conta/tipos"
import { COMPANY_KEY, CONTA_KEY } from "@/lib/conta/empresa-aberta"

// Para onde a pessoa vai depois de entrar (contrato 20): sem empresa, a Configuração inicial; com empresa, o
// `voltar` (a tela onde a sessão acabou) ou o Início. A empresa aberta é gravada antes da recarga, porque cada
// módulo lê a empresa uma vez, na carga (PD-042).

/** As telas de conta (Entrar, Criar conta, Recuperar e Nova senha, Confirmar, Convite): fora da shell. */
export const ROTAS_DE_CONTA = /^\/(entrar|criar-conta|recuperar-senha|nova-senha|confirmar|convite)(\/|\?|$)/

/** As telas de conta (fora da shell): cada uma decide para onde vai depois de entrar (`abrirDepoisDeEntrar`). */
export const ehTelaDeConta = (caminho: string) => ROTAS_DE_CONTA.test(caminho)

/** Só caminho deste site ("/..."), nunca outro domínio ("//x.com") nem uma tela de conta. */
export function voltarSeguro(v: string | null | undefined): string | null {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || ROTAS_DE_CONTA.test(v)) return null
  return v
}

export function guardarConta(eu: Eu | null) {
  try {
    if (eu) localStorage.setItem(CONTA_KEY, JSON.stringify(eu))
    else localStorage.removeItem(CONTA_KEY)
  } catch {
    /* sem armazenamento a conta não sobrevive à recarga: a shell lê /api/eu de novo */
  }
}

/** Esquece a conta e a empresa guardadas neste navegador: são de quem saiu, não de quem vai entrar. */
export function esquecerConta() {
  guardarConta(null)
  try {
    localStorage.removeItem(COMPANY_KEY)
  } catch {
    /* nada a limpar */
  }
}

function empresaGuardada(): unknown {
  try {
    return JSON.parse(localStorage.getItem(COMPANY_KEY) ?? "null")
  } catch {
    return null
  }
}

/**
 * Grava a conta e a empresa e devolve o destino: sem empresa, a Configuração inicial; com empresa, o `voltar` ou o
 * Início. `empresa` força uma (o convite aceito); sem ela fica a que estava aberta, se ainda é da pessoa, e senão a
 * primeira empresa dela.
 */
export function prepararEntrada(eu: Eu, voltar?: string | null, empresa?: string): { destino: string; comEmpresa: boolean } {
  guardarConta(eu)
  const minhas = empresasDe(eu)
  if (minhas.length === 0) return { destino: "/onboarding", comEmpresa: false }
  const atual = empresaGuardada()
  const minha = minhas.some((e) => e.id === atual)
  const alvo = empresa ?? (minha ? (atual as string) : minhas[0].id)
  try {
    localStorage.setItem(COMPANY_KEY, JSON.stringify(alvo))
  } catch {
    /* segue na empresa guardada */
  }
  return { destino: voltarSeguro(voltar) ?? "/", comEmpresa: true }
}

/** Grava a conta e a empresa e recarrega no destino (`prepararEntrada`). */
export function abrirDepoisDeEntrar(eu: Eu, voltar?: string | null, empresa?: string) {
  window.location.assign(prepararEntrada(eu, voltar, empresa).destino)
}
