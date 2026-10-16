import type { Session } from "@supabase/supabase-js"
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"

import { ContaContext, type ContaValue } from "@/app/conta-context"
import { chamarApi } from "@/lib/conta/api"
import { supabase } from "@/lib/conta/cliente"
import { guardarConta } from "@/lib/conta/destino"
import { empresasDe, type Eu } from "@/lib/conta/tipos"
import { COMPANY_KEY, contaGuardada, empresaReal, switchCompany } from "@/mocks/companies"

/**
 * Sessão do Supabase Auth e a conta da pessoa (PD-079). A última `/api/eu` fica guardada neste navegador para a
 * empresa real abrir na carga sem esperar a rede (`mocks/companies.ts` · PD-080); a cada sessão ela é lida de novo e,
 * se a empresa aberta saiu da conta (a pessoa foi removida), o app volta para outra.
 */
export function ContaProvider({ children }: { children: ReactNode }) {
  // `undefined`: o Supabase ainda não respondeu se há sessão.
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined)
  const [eu, setEu] = useState<Eu | null>(() => (supabase ? contaGuardada() : null))

  useEffect(() => {
    if (!supabase) return
    let vivo = true
    supabase.auth.getSession().then(({ data }) => {
      if (vivo) setSessao(data.session)
    })
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSessao(s))
    return () => {
      vivo = false
      data.subscription.unsubscribe()
    }
  }, [])

  const aplicar = useCallback((dados: Eu) => {
    // Só uma conta lida por inteiro decide a troca: sem a pessoa ou a lista de espaços, nada muda.
    if (!dados?.pessoa || !Array.isArray(dados.espacos)) return
    guardarConta(dados)
    setEu(dados)
    const aberta = empresaReal?.id
    if (aberta && !empresasDe(dados).some((e) => e.id === aberta)) {
      switchCompany(empresasDe(dados)[0]?.id ?? "norte", "/")
    }
  }, [])

  const recarregar = useCallback(async () => {
    const r = await chamarApi<Eu>("/api/eu")
    if (!r.ok) return null
    aplicar(r.dados)
    return r.dados
  }, [aplicar])

  const usuarioId = sessao?.user.id
  useEffect(() => {
    if (!usuarioId) return
    let vivo = true
    chamarApi<Eu>("/api/eu").then((r) => {
      if (vivo && r.ok) aplicar(r.dados)
    })
    return () => {
      vivo = false
    }
  }, [usuarioId, aplicar])

  const sair = useCallback(async () => {
    await supabase?.auth.signOut()
    guardarConta(null)
    try {
      if (empresaReal) localStorage.removeItem(COMPANY_KEY)
    } catch {
      /* nada a limpar */
    }
    window.location.assign("/entrar")
  }, [])

  const valor = useMemo<ContaValue>(() => {
    if (!supabase) return { modo: "exemplo" }
    if (sessao === undefined) return { modo: "carregando" }
    if (sessao === null) return { modo: "fora" }
    // A conta guardada pode ser de outra pessoa que usou este navegador: só vale a da sessão.
    const minha = eu?.pessoa?.id === sessao.user.id ? eu : null
    return { modo: "dentro", usuario: { id: sessao.user.id, email: sessao.user.email ?? "" }, eu: minha, recarregar, sair }
  }, [sessao, eu, recarregar, sair])

  return <ContaContext.Provider value={valor}>{children}</ContaContext.Provider>
}
