import type { AuthError } from "@supabase/supabase-js"
import { useEffect, useState } from "react"

import { chamarApi } from "@/lib/conta/api"
import { prepararEntrada, voltarSeguro } from "@/lib/conta/destino"
import { abrirNaEntrada } from "@/lib/conta/empresa-aberta"
import type { Eu } from "@/lib/conta/tipos"
import { enderecoDoApp } from "@/lib/endereco-do-app"

// Ajudas das telas de conta (20 a 20.3): erro do login, espera do reenviar, links do e-mail e o destino depois
// da sessão aberta.

/** Espera entre dois envios de e-mail (reenviar), em segundos: o botão diz quanto falta. */
export function useEspera(segundos = 60) {
  const [ate, setAte] = useState(0)
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (ate <= agora) return
    const t = window.setInterval(() => setAgora(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [ate, agora])
  const falta = Math.max(0, Math.ceil((ate - agora) / 1000))
  return { falta, iniciar: () => { const t = Date.now(); setAgora(t); setAte(t + segundos * 1000) } }
}

export type ErroDeLogin = "credenciais" | "nao-confirmado" | "tentativas" | "conexao" | "senha-fraca" | "link" | "email" | "mesma-senha" | "outro"

/** Erro do Supabase Auth → o caso da tela. O texto de cada caso fica na tela (contratos 20 a 20.3). */
export function casoDoErro(error: AuthError): ErroDeLogin {
  const code = error.code ?? ""
  if (code === "invalid_credentials") return "credenciais"
  if (code === "email_not_confirmed") return "nao-confirmado"
  if (code === "weak_password") return "senha-fraca"
  if (code === "same_password") return "mesma-senha"
  if (code === "email_address_invalid" || code === "validation_failed") return "email"
  if (code === "otp_expired" || code === "otp_disabled" || code === "flow_state_expired" || code === "flow_state_not_found") return "link"
  if (error.status === 429 || code.startsWith("over_")) return "tentativas"
  if (!error.status || error.name === "AuthRetryableFetchError") return "conexao"
  return "outro"
}

/** Endereço de volta dos links do e-mail: o endereço oficial do app (PD-103 · ADR-002 › Q74 A). */
export function linkDeConfirmacao(convite?: string | null) {
  return `${enderecoDoApp()}/confirmar?de=cadastro${convite ? `&convite=${encodeURIComponent(convite)}` : ""}`
}

/**
 * Depois da sessão aberta: o convite, se veio de um, ou o destino de sempre (contrato 20 › Next). Se a conta não
 * carregar (`/api/eu` falhou), segue assim mesmo: a sessão já vale, e a shell diz que a conta não abriu, com "Tentar
 * de novo", sem pedir a senha outra vez.
 *
 * `semRecarregar` (o Entrar, PD-183): com empresa, a conta e a empresa abrem no mesmo documento e quem chamou navega
 * até o destino (a transição do painel para a barra lateral). O convite, a falha da conta e a pessoa sem empresa
 * recarregam como antes.
 */
export async function seguirComSessao(voltar: string | null, convite: string | null, semRecarregar?: (destino: string) => void): Promise<boolean> {
  if (convite) {
    window.location.assign(`/convite/${encodeURIComponent(convite)}`)
    return true
  }
  const r = await chamarApi<Eu>("/api/eu")
  if (!r.ok) {
    window.location.assign(voltarSeguro(voltar) ?? "/")
    return true
  }
  const { destino, comEmpresa } = prepararEntrada(r.dados, voltar)
  if (semRecarregar && comEmpresa) {
    abrirNaEntrada()
    semRecarregar(destino)
  } else window.location.assign(destino)
  return true
}

// Um `token_hash` só vale uma vez. Em desenvolvimento o React roda o efeito duas vezes; a segunda conferência
// gastaria o link e a tela diria que ele venceu. As duas esperam a mesma promessa.
const conferidos = new Map<string, Promise<boolean>>()
export function conferirUmaVez(tokenHash: string, conferir: () => Promise<boolean>): Promise<boolean> {
  let p = conferidos.get(tokenHash)
  if (!p) {
    p = conferir()
    conferidos.set(tokenHash, p)
  }
  return p
}
