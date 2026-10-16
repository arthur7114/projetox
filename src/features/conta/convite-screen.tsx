import { useState } from "react"
import { Link, useParams } from "react-router"

import { useConta } from "@/app/use-conta"
import { Button, buttonVariants } from "@/components/ui/button"
import { ContaLayout, MensagemDeErro } from "@/features/conta/conta-layout"
import { useConviteDaUrl } from "@/features/conta/use-convite"
import { chamarApi } from "@/lib/conta/api"
import { supabase } from "@/lib/conta/cliente"
import { abrirDepoisDeEntrar, esquecerConta } from "@/lib/conta/destino"
import { empresasDe, PERFIL_LABEL, type Eu } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"

// 20.3 Aceitar convite (PRD § 10 · PD-053 · PD-079). O convite é lido pelo token antes do login; aceitar é da conta
// do e-mail convidado, já confirmado (o banco confere). Aceito, a empresa do convite passa a ser a aberta.

const ERRO_AO_ACEITAR: Record<string, string> = {
  convite_vencido: "Este convite venceu.",
  convite_encerrado: "Este convite não está mais disponível.",
  convite_invalido: "Este convite não está mais disponível.",
  outro_email: "Este convite é para outro e-mail.",
}

export function ConviteScreen() {
  const { token = "" } = useParams()
  const conta = useConta()
  const { carregando, convite } = useConviteDaUrl(token)
  const [aceitando, setAceitando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const comToken = (rota: string, extra?: Record<string, string>) => `${rota}?${new URLSearchParams({ convite: token, ...extra })}`

  if (carregando || conta.modo === "carregando") {
    return (
      <ContaLayout titulo="Convite">
        <p role="status" className="text-sm text-muted-foreground">
          Abrindo o convite…
        </p>
      </ContaLayout>
    )
  }

  if (!convite || convite.estado === "cancelado") {
    return (
      <ContaLayout titulo="Convite">
        <p className="text-sm">Este convite não está mais disponível.</p>
      </ContaLayout>
    )
  }

  const perfil = PERFIL_LABEL[convite.perfil]
  const titulo = convite.convidado_por ? `${convite.convidado_por} convidou você para a ${convite.empresa} como ${perfil}.` : `Há um convite para você entrar na ${convite.empresa} como ${perfil}.`

  if (convite.estado === "vencido") {
    return (
      <ContaLayout titulo="Convite">
        <p className="text-sm">Este convite venceu. Peça {convite.convidado_por ? `a ${convite.convidado_por}` : "a quem convidou"} um convite novo.</p>
      </ContaLayout>
    )
  }

  const dentro = conta.modo === "dentro" ? conta : null
  const empresaNaConta = dentro ? empresasDe(dentro.eu).find((e) => e.nome === convite.empresa) : undefined

  if (convite.estado === "aceito") {
    return (
      <ContaLayout titulo="Convite">
        {dentro && empresaNaConta ? (
          <>
            <p className="text-sm">Você já está na {convite.empresa}.</p>
            {/* Aceitar de novo o mesmo convite só devolve a empresa, e só para quem aceitou (banco). */}
            <Button type="button" className="self-start" onClick={aceitar} disabled={aceitando}>
              Abrir a {convite.empresa}
            </Button>
            {erro && <MensagemDeErro>{erro}</MensagemDeErro>}
          </>
        ) : (
          <p className="text-sm">Este convite não está mais disponível.</p>
        )}
      </ContaLayout>
    )
  }

  async function aceitar() {
    setAceitando(true)
    setErro(null)
    const r = await chamarApi<{ empresa: string }>("/api/convites/aceitar", { method: "POST", corpo: { token } })
    if (!r.ok) {
      setAceitando(false)
      setErro(ERRO_AO_ACEITAR[r.erro] ?? "Não foi possível aceitar agora. Tente de novo.")
      return
    }
    const eu = await chamarApi<Eu>("/api/eu")
    if (eu.ok) abrirDepoisDeEntrar(eu.dados, null, r.dados.empresa)
    else window.location.assign("/")
  }

  async function trocarDeConta() {
    await supabase?.auth.signOut()
    // Como Sair: a conta e a empresa guardadas são de quem saiu. Sem isso, o convidado chegava ao convite com a empresa
    // de quem saiu aberta e era levado à Configuração inicial antes de aceitar.
    esquecerConta()
    window.location.assign(comToken("/entrar", { email: convite?.email ?? "" }))
  }

  const outroEmail = dentro && dentro.usuario.email.toLowerCase() !== convite.email

  return (
    <ContaLayout titulo={titulo}>
      <p className="text-sm text-muted-foreground">Convite para {convite.email}</p>
      {!dentro && (
        <div className="flex flex-wrap gap-2">
          <Link to={comToken("/criar-conta")} className={cn(buttonVariants())}>
            Criar conta
          </Link>
          <Link to={comToken("/entrar", { email: convite.email })} className={cn(buttonVariants({ variant: "outline" }))}>
            Entrar
          </Link>
        </div>
      )}
      {dentro && outroEmail && (
        <>
          <p className="text-sm">
            Você entrou como {dentro.usuario.email}. Este convite é para {convite.email}.
          </p>
          <Button type="button" variant="outline" className="self-start" onClick={trocarDeConta}>
            Sair e entrar com outro e-mail
          </Button>
        </>
      )}
      {dentro && !outroEmail && (
        <Button type="button" className="self-start" onClick={aceitar} disabled={aceitando}>
          {aceitando ? "Aceitando…" : "Aceitar convite"}
        </Button>
      )}
      {erro && <MensagemDeErro>{erro}</MensagemDeErro>}
    </ContaLayout>
  )
}
