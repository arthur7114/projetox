import { useEffect } from "react"
import { useSearchParams } from "react-router"

import { ContaLayout } from "@/features/conta/conta-layout"
import { conferirUmaVez, seguirComSessao } from "@/features/conta/conta-util"
import { supabase } from "@/lib/conta/cliente"

// Link de confirmação do e-mail (20.1 › Next). Sem tela própria: confirma o `token_hash`, que abre a sessão, e segue
// para o convite ou para a Configuração inicial; link vencido ou usado volta a Entrar com o aviso.
export function ConfirmarScreen() {
  const [params] = useSearchParams()
  const tokenHash = params.get("token_hash")
  const convite = params.get("convite")

  useEffect(() => {
    if (!supabase) return
    const auth = supabase.auth
    const falhou = () => window.location.replace(`/entrar?aviso=link-vencido${convite ? `&convite=${encodeURIComponent(convite)}` : ""}`)
    if (!tokenHash) {
      falhou()
      return
    }
    conferirUmaVez(tokenHash, () => auth.verifyOtp({ token_hash: tokenHash, type: "email" }).then(({ error }) => !error)).then(async (ok) => {
      if (!ok || !(await seguirComSessao(null, convite))) falhou()
    })
  }, [tokenHash, convite])

  return (
    <ContaLayout titulo="Confirme seu e-mail">
      <p role="status" className="text-sm text-muted-foreground">
        Confirmando o e-mail…
      </p>
    </ContaLayout>
  )
}
