import { useEffect, useState } from "react"
import { Navigate, useSearchParams } from "react-router"

import { useConta } from "@/app/use-conta"
import { Button } from "@/components/ui/button"
import { ContaLayout } from "@/features/conta/conta-layout"
import { supabase } from "@/lib/conta/cliente"

// 21.1 Autorizar a IA (PD-132): a tela de consentimento do servidor OAuth do Supabase Auth. O Claude ou o ChatGPT da
// pessoa pede acesso; o Supabase manda para cá com `authorization_id` (o caminho fica configurado no projeto). Sem sessão,
// a pessoa entra e volta. Permitir dá ao app da IA uma sessão de leitura para o conector MCP (/api/mcp); recusar volta ao
// app com "acesso negado".

type Detalhes = { cliente: string; site: string | null; escopos: string[] }

export function AutorizarIaScreen() {
  const [params] = useSearchParams()
  const id = params.get("authorization_id") ?? ""
  const conta = useConta()
  const [detalhes, setDetalhes] = useState<Detalhes | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState<"permitir" | "recusar" | null>(null)

  const dentro = conta.modo === "dentro"
  useEffect(() => {
    if (!dentro || !supabase || !id) return
    let vivo = true
    supabase.auth.oauth.getAuthorizationDetails(id).then(({ data, error }) => {
      if (!vivo) return
      if (error || !data) {
        setErro("Este pedido de acesso venceu ou não existe. Comece de novo pelo app da IA.")
        return
      }
      // Já autorizado antes: o Supabase devolve direto o endereço de volta.
      if ("redirect_url" in data && !("authorization_id" in data)) {
        window.location.assign(data.redirect_url)
        return
      }
      const d = data as { client?: { name?: string; uri?: string }; scope?: string }
      setDetalhes({ cliente: d.client?.name?.trim() || "Um app de IA", site: d.client?.uri ?? null, escopos: (d.scope ?? "").split(" ").filter(Boolean) })
    })
    return () => {
      vivo = false
    }
  }, [dentro, id])

  if (!id) {
    return (
      <ContaLayout titulo="Autorizar acesso">
        <p className="text-sm">Este endereço não traz um pedido de acesso. Comece pelo app da IA, em Conectores.</p>
      </ContaLayout>
    )
  }
  if (conta.modo === "fora") return <Navigate to={`/entrar?${new URLSearchParams({ voltar: `/autorizar-ia?${new URLSearchParams({ authorization_id: id })}` })}`} replace />
  if (conta.modo === "sem_configuracao") {
    return (
      <ContaLayout titulo="Autorizar acesso">
        <p className="text-sm">O login ainda não está configurado neste endereço.</p>
      </ContaLayout>
    )
  }

  const decidir = async (permitir: boolean) => {
    if (!supabase) return
    setEnviando(permitir ? "permitir" : "recusar")
    setErro(null)
    const { data, error } = permitir
      ? await supabase.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true })
      : await supabase.auth.oauth.denyAuthorization(id, { skipBrowserRedirect: true })
    if (error || !data?.redirect_url) {
      setEnviando(null)
      setErro("Não foi possível concluir agora. Tente de novo.")
      return
    }
    window.location.assign(data.redirect_url)
  }

  return (
    <ContaLayout titulo="Autorizar acesso">
      {!detalhes && !erro && (
        <p role="status" className="text-sm text-muted-foreground">
          Abrindo o pedido…
        </p>
      )}
      {detalhes && (
        <div className="flex flex-col gap-4 text-sm">
          <p>
            <span className="font-medium">{detalhes.cliente}</span> quer ler os dados da The Growth OS com a sua conta
            {conta.modo === "dentro" && conta.usuario.email ? ` (${conta.usuario.email})` : ""}.
          </p>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
            <li>Vê as empresas em que você está, a mídia da Meta Ads, os criativos, as metas, os achados e o dossiê.</li>
            <li>Só lê: não muda campanha, meta, relatório nem configuração.</li>
            <li>Vale até você remover o conector no app da IA ou desconectar na The Growth OS, em Integrações › Claude e ChatGPT.</li>
          </ul>
          {detalhes.site && <p className="text-xs text-muted-foreground">Endereço do app: {detalhes.site}</p>}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void decidir(true)} disabled={enviando !== null}>
              {enviando === "permitir" ? "Permitindo…" : "Permitir"}
            </Button>
            <Button variant="ghost" onClick={() => void decidir(false)} disabled={enviando !== null}>
              Recusar
            </Button>
          </div>
        </div>
      )}
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </ContaLayout>
  )
}
