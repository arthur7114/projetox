import { useEffect, useState, type FormEvent } from "react"
import { Link, useSearchParams } from "react-router"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CampoSenha, ContaLayout, MensagemDeErro } from "@/features/conta/conta-layout"
import { casoDoErro, conferirUmaVez, useEspera, type ErroDeLogin } from "@/features/conta/conta-util"
import { chamarApi } from "@/lib/conta/api"
import { supabase } from "@/lib/conta/cliente"
import { abrirDepoisDeEntrar } from "@/lib/conta/destino"
import { emailValido, REGRA_DA_SENHA, senhaValida } from "@/lib/conta/links"
import type { Eu } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"
import { enderecoDoApp } from "@/lib/endereco-do-app"

// 20.2 Recuperar senha (PD-079): o pedido do link e, aberta pelo link do e-mail, a senha nova. A resposta ao pedido é
// a mesma com ou sem conta.

const linkDaSenhaNova = () => `${enderecoDoApp()}/nova-senha?de=email`

export function RecuperarSenhaScreen() {
  const [params] = useSearchParams()
  const [email, setEmail] = useState(params.get("email") ?? "")
  const [tentou, setTentou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null)
  const [erro, setErro] = useState<ErroDeLogin | null>(null)
  const espera = useEspera()

  async function pedir(destino: string) {
    if (!supabase) return false
    setErro(null)
    espera.iniciar()
    const { error } = await supabase.auth.resetPasswordForEmail(destino, { redirectTo: linkDaSenhaNova() })
    if (error) setErro(casoDoErro(error))
    return !error
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    if (!emailValido(email)) return
    setEnviando(true)
    if (await pedir(email.trim())) setEnviadoPara(email.trim())
    setEnviando(false)
  }

  const mostraErroDoCampo = tentou && !emailValido(email)
  const textoDoErro = erro === "tentativas" ? "Muitas tentativas. Tente de novo em alguns minutos." : erro ? "Não foi possível enviar agora. Tente de novo." : null

  return (
    <ContaLayout titulo="Recuperar senha">
      {enviadoPara ? (
        <div className="flex flex-col gap-3">
          <p role="status" className="text-sm">
            Se houver conta com <span className="font-medium">{enviadoPara}</span>, o link chega em alguns minutos.
          </p>
          <Button type="button" variant="outline" onClick={() => void pedir(enviadoPara)} disabled={espera.falta > 0} className="self-start">
            {espera.falta > 0 ? `Reenviar em ${espera.falta} s` : "Reenviar"}
          </Button>
          {textoDoErro && <MensagemDeErro>{textoDoErro}</MensagemDeErro>}
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="recuperar-email">E-mail</Label>
            <Input id="recuperar-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus required aria-invalid={mostraErroDoCampo || undefined} aria-describedby={mostraErroDoCampo ? "recuperar-email-erro" : undefined} />
            {mostraErroDoCampo && <MensagemDeErro id="recuperar-email-erro">Digite um e-mail válido.</MensagemDeErro>}
          </div>
          {textoDoErro && <MensagemDeErro>{textoDoErro}</MensagemDeErro>}
          <Button type="submit" size="lg" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar link"}
          </Button>
        </form>
      )}
      <Link to={`/entrar${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ""}`} className="text-sm font-medium text-link underline-offset-2 hover:underline">
        Voltar para Entrar
      </Link>
    </ContaLayout>
  )
}

/** Nova senha (20.2), aberta pelo link do e-mail: confirma o `token_hash`, que abre a sessão, e troca a senha. */
export function NovaSenhaScreen() {
  const [params] = useSearchParams()
  const tokenHash = params.get("token_hash")
  const [link, setLink] = useState<"conferindo" | "valido" | "invalido">("conferindo")
  const [senha, setSenha] = useState("")
  const [tentou, setTentou] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<ErroDeLogin | null>(null)

  useEffect(() => {
    if (!supabase) return
    let vivo = true
    const auth = supabase.auth
    // Só pelo link do e-mail: trocar a senha com a sessão aberta é outra tela (Configurações, contrato à parte).
    const conferir = tokenHash ? conferirUmaVez(tokenHash, () => auth.verifyOtp({ token_hash: tokenHash, type: "recovery" }).then(({ error }) => !error)) : Promise.resolve(false)
    conferir.then((ok) => {
      if (vivo) setLink(ok ? "valido" : "invalido")
    })
    return () => {
      vivo = false
    }
  }, [tokenHash])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    if (!supabase || !senhaValida(senha)) return
    setSalvando(true)
    setErro(null)
    const { error } = await supabase.auth.updateUser({ password: senha })
    if (error) {
      setSalvando(false)
      setErro(casoDoErro(error))
      return
    }
    const r = await chamarApi<Eu>("/api/eu")
    if (r.ok) abrirDepoisDeEntrar(r.dados, "/?aviso=senha-alterada")
    else window.location.assign("/?aviso=senha-alterada")
  }

  if (link === "invalido") {
    return (
      <ContaLayout titulo="Nova senha">
        <p className="text-sm">Este link não vale mais.</p>
        <Link to="/recuperar-senha" className="text-sm font-medium text-link underline-offset-2 hover:underline">
          Enviar outro
        </Link>
      </ContaLayout>
    )
  }

  const foraDaRegra = (tentou && !senhaValida(senha)) || erro === "senha-fraca"
  return (
    <ContaLayout titulo="Nova senha">
      {link === "conferindo" ? (
        <p role="status" className="text-sm text-muted-foreground">
          Conferindo o link…
        </p>
      ) : (
        <form onSubmit={salvar} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nova-senha">Nova senha</Label>
            <CampoSenha id="nova-senha" value={senha} onChange={setSenha} autoComplete="new-password" autoFocus invalido={foraDaRegra} descricao="nova-senha-regra" />
            <p id="nova-senha-regra" className={cn("text-xs", foraDaRegra ? "text-destructive" : "text-muted-foreground")}>
              {REGRA_DA_SENHA}
            </p>
          </div>
          {erro && erro !== "senha-fraca" && <MensagemDeErro>{erro === "mesma-senha" ? "A senha nova precisa ser diferente da atual." : "Não foi possível salvar agora. Tente de novo."}</MensagemDeErro>}
          <Button type="submit" size="lg" disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar senha"}
          </Button>
        </form>
      )}
    </ContaLayout>
  )
}
