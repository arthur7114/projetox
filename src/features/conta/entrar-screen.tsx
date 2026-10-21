import { useEffect, useRef, useState, type FormEvent } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { useConta } from "@/app/use-conta"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CampoSenha, ContaLayout, MensagemDeErro } from "@/features/conta/conta-layout"
import { casoDoErro, linkDeConfirmacao, seguirComSessao, useEspera, type ErroDeLogin } from "@/features/conta/conta-util"
import { entrarNoApp } from "@/features/conta/entrada-no-app"
import { useConviteDaUrl } from "@/features/conta/use-convite"
import { supabase } from "@/lib/conta/cliente"
import { emailValido } from "@/lib/conta/links"

// 20 Entrar (PD-079). Um texto só para e-mail ou senha errados: a tela não diz se o e-mail tem conta.
const TEXTO: Partial<Record<ErroDeLogin, string>> = {
  credenciais: "E-mail ou senha incorretos.",
  "nao-confirmado": "Confirme o e-mail antes de entrar.",
  tentativas: "Muitas tentativas. Tente de novo em alguns minutos.",
  conexao: "Não foi possível entrar agora. Tente de novo.",
  outro: "Não foi possível entrar agora. Tente de novo.",
}

export function EntrarScreen() {
  const [params] = useSearchParams()
  const voltar = params.get("voltar")
  const convite = params.get("convite")
  const aviso = params.get("aviso")
  const conta = useConta()
  const { convite: dadosDoConvite } = useConviteDaUrl(convite)

  const [email, setEmail] = useState(params.get("email") ?? "")
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState<ErroDeLogin | "campos" | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [reenviado, setReenviado] = useState(false)
  const espera = useEspera()
  const navigate = useNavigate()
  // O login desta tela segue sozinho (com a transição): a sessão que abre no meio dele não dispara o "já com sessão".
  const entrando = useRef(false)

  // Já com sessão (voltou a /entrar pelo histórico): segue direto.
  const dentro = conta.modo === "dentro"
  useEffect(() => {
    if (dentro && !entrando.current) void seguirComSessao(voltar, convite)
  }, [dentro, voltar, convite])

  async function entrar(e: FormEvent) {
    e.preventDefault()
    if (!supabase || enviando) return
    if (!emailValido(email) || !senha) {
      setErro("campos")
      return
    }
    setEnviando(true)
    setErro(null)
    entrando.current = true
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
    if (error) {
      entrando.current = false
      setEnviando(false)
      setErro(casoDoErro(error))
      return
    }
    // Com empresa, o app abre sem recarregar e o painel vira a barra lateral (PD-183).
    const seguiu = await seguirComSessao(voltar, convite, (destino) => entrarNoApp(() => navigate(destino, { replace: true })))
    if (!seguiu) {
      entrando.current = false
      setEnviando(false)
      setErro("conexao")
    }
  }

  async function reenviar() {
    if (!supabase || espera.falta > 0) return
    espera.iniciar()
    const { error } = await supabase.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: linkDeConfirmacao(convite) } })
    setReenviado(!error)
    if (error) setErro(casoDoErro(error))
  }

  const extra = new URLSearchParams()
  if (convite) extra.set("convite", convite)
  if (email.trim()) extra.set("email", email.trim())
  const comParams = (rota: string) => (extra.size ? `${rota}?${extra}` : rota)

  return (
    <ContaLayout
      titulo="Entrar no The Growth OS"
      antes={
        <>
          {dadosDoConvite && <p className="text-sm">Entre para aceitar o convite da {dadosDoConvite.empresa}.</p>}
          {aviso === "link-vencido" && <p className="text-sm">Este link não vale mais. Entre para receber outro.</p>}
        </>
      }
    >
      <form onSubmit={entrar} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="entrar-email">E-mail</Label>
          <Input id="entrar-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus={!email} required aria-invalid={erro === "campos" && !emailValido(email) ? true : undefined} />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="entrar-senha">Senha</Label>
            <Link to={comParams("/recuperar-senha")} className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
              Esqueci a senha
            </Link>
          </div>
          <CampoSenha id="entrar-senha" value={senha} onChange={setSenha} autoComplete="current-password" autoFocus={Boolean(email)} invalido={erro === "campos" && !senha} />
        </div>
        {erro === "campos" && <MensagemDeErro>{!emailValido(email) ? "Digite um e-mail válido." : "Digite a senha."}</MensagemDeErro>}
        {erro && erro !== "campos" && (
          <div className="flex flex-col gap-2">
            <MensagemDeErro>{TEXTO[erro] ?? TEXTO.outro}</MensagemDeErro>
            {erro === "nao-confirmado" && (
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" size="sm" onClick={reenviar} disabled={espera.falta > 0}>
                  {espera.falta > 0 ? `Reenviar em ${espera.falta} s` : "Reenviar e-mail"}
                </Button>
                {reenviado && <p role="status" className="text-sm text-muted-foreground">Enviamos outro link para {email.trim()}.</p>}
              </div>
            )}
          </div>
        )}
        {/* Entrando: as barras da marca trabalham no lugar do texto, que fica para o leitor de tela. O botão segue azul
            (desabilitado ele viraria névoa); o segundo envio é ignorado em `entrar`. */}
        <Button type="submit" size="lg" aria-busy={enviando || undefined} className="mt-2">
          {enviando ? (
            <>
              <BarrasDaMarca className="size-5 fill-primary-foreground" />
              <span className="sr-only">Entrando…</span>
            </>
          ) : (
            "Entrar"
          )}
        </Button>
      </form>
      <p className="text-sm text-muted-foreground">
        Não tem conta?{" "}
        <Link to={comParams("/criar-conta")} className="font-medium text-link underline-offset-2 hover:underline">
          Criar conta
        </Link>
      </p>
    </ContaLayout>
  )
}
