import type { Session } from "@supabase/supabase-js"
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"

import { ContaContext, type ContaValue } from "@/app/conta-context"
import { chamarApi } from "@/lib/conta/api"
import { supabase } from "@/lib/conta/cliente"
import { esquecerConta, guardarConta, ROTAS_DE_CONTA } from "@/lib/conta/destino"
import { empresasDe, type Eu } from "@/lib/conta/tipos"
import { COMPANY_KEY, contaGuardada, empresaAberta, quandoAEmpresaAbrir, ROTA_PUBLICA, switchCompany } from "@/lib/conta/empresa-aberta"

/**
 * Sessão do Supabase Auth e a conta da pessoa (PD-079 · PD-087). A última `/api/eu` fica guardada neste navegador para
 * a empresa abrir na carga sem esperar a rede (`lib/conta/empresa-aberta.ts`); a cada sessão ela é lida de novo. Se a
 * empresa aberta saiu da conta (a pessoa foi removida), o app abre outra; se a carga não tinha conta guardada (outro
 * navegador, dados limpos), abre a primeira empresa da pessoa no mesmo endereço. Nas telas de conta e nas páginas
 * públicas a conta só fica guardada: nada troca de empresa nem recarrega ali.
 */
export function ContaProvider({ children }: { children: ReactNode }) {
  // `undefined`: o Supabase ainda não respondeu se há sessão.
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined)
  const [eu, setEu] = useState<Eu | null>(() => (supabase ? contaGuardada() : null))
  // A última leitura de /api/eu que falhou: sem conta guardada, a shell mostra a falha em vez de abrir vazia.
  const [falhou, setFalhou] = useState<string | null>(null)

  // O Entrar abriu a empresa sem recarregar (PD-183): a conta guardada é a nova, e quem lê a sessão lê de novo.
  useEffect(() => quandoAEmpresaAbrir(() => setEu(contaGuardada())), [])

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
    // Fora da shell, só guardar. A página pública não abre empresa: trocar recarregaria a página sem fim, porque a carga
    // nova também não tem empresa aberta. A tela de conta leva ao destino quando termina (`abrirDepoisDeEntrar`):
    // recarregar no meio gastaria de novo o link do e-mail, que só vale uma vez, ou tiraria o convidado do convite.
    const caminho = window.location.pathname
    if (ROTA_PUBLICA.test(caminho) || ROTAS_DE_CONTA.test(caminho)) return
    const aberta = empresaAberta?.id
    const minhas = empresasDe(dados)
    // A empresa aberta é lida da conta guardada na carga: se o perfil, o nome ou o vocabulário dela mudaram desde então
    // (alguém promoveu ou rebaixou a pessoa), recarrega uma vez com a conta nova, para o acesso valer na hora (L-020).
    const agora = minhas.find((e) => e.id === aberta)
    if (agora && empresaAberta && (agora.perfil !== empresaAberta.perfil || agora.vocabulario !== empresaAberta.vocabulario || agora.nome !== empresaAberta.nome)) {
      window.location.reload()
      return
    }
    if (aberta && !minhas.some((e) => e.id === aberta)) {
      if (minhas.length) switchCompany(minhas[0].id, "/")
      else {
        try {
          localStorage.removeItem(COMPANY_KEY)
        } catch {
          /* nada a limpar */
        }
        window.location.assign("/onboarding")
      }
    } else if (!aberta && minhas.length && !caminho.startsWith("/onboarding")) {
      switchCompany(minhas[0].id, window.location.pathname + window.location.search)
    }
  }, [])

  const recarregar = useCallback(async () => {
    const r = await chamarApi<Eu>("/api/eu")
    if (!r.ok) {
      setFalhou(r.erro)
      return null
    }
    setFalhou(null)
    aplicar(r.dados)
    return r.dados
  }, [aplicar])

  const usuarioId = sessao?.user.id
  useEffect(() => {
    if (!usuarioId) return
    let vivo = true
    chamarApi<Eu>("/api/eu").then((r) => {
      if (!vivo) return
      setFalhou(r.ok ? null : r.erro)
      if (r.ok) aplicar(r.dados)
    })
    return () => {
      vivo = false
    }
  }, [usuarioId, aplicar])

  const sair = useCallback(async () => {
    await supabase?.auth.signOut()
    esquecerConta()
    window.location.assign("/entrar")
  }, [])

  const valor = useMemo<ContaValue>(() => {
    if (!supabase) return { modo: "sem_configuracao" }
    if (sessao === undefined) return { modo: "carregando" }
    if (sessao === null) return { modo: "fora" }
    // A conta guardada pode ser de outra pessoa que usou este navegador: só vale a da sessão.
    const minha = eu?.pessoa?.id === sessao.user.id ? eu : null
    return { modo: "dentro", usuario: { id: sessao.user.id, email: sessao.user.email ?? "" }, eu: minha, falhou, recarregar, sair }
  }, [sessao, eu, falhou, recarregar, sair])

  return <ContaContext.Provider value={valor}>{children}</ContaContext.Provider>
}
