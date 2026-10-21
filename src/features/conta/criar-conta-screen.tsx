import { useState, type FormEvent } from "react"
import { Link, useSearchParams } from "react-router"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CampoSenha, ContaLayout, MensagemDeErro, TermosNaFrase } from "@/features/conta/conta-layout"
import { casoDoErro, linkDeConfirmacao, seguirComSessao, useEspera, type ErroDeLogin } from "@/features/conta/conta-util"
import { useConviteDaUrl } from "@/features/conta/use-convite"
import { supabase } from "@/lib/conta/cliente"
import { emailValido, REGRA_DA_SENHA, senhaValida, VERSAO_DOS_TERMOS } from "@/lib/conta/links"
import { cn } from "@/lib/utils"

// 20.1 Criar conta (PD-079). Nome e aceite dos termos vão nos metadados do cadastro; o banco grava a hora do aceite
// (`interno.nova_pessoa`). Com convite, o e-mail vem dele e não muda. E-mail que já tem conta cai no mesmo
// "Confirme seu e-mail": a tela não revela quem tem conta.

type Campo = "nome" | "email" | "senha" | "termos"

export function CriarContaScreen() {
  const [params] = useSearchParams()
  const convite = params.get("convite")
  const { convite: dadosDoConvite } = useConviteDaUrl(convite)

  const [nome, setNome] = useState("")
  const [emailDigitado, setEmail] = useState(params.get("email") ?? "")
  const email = dadosDoConvite?.email ?? emailDigitado
  const [senha, setSenha] = useState("")
  const [termos, setTermos] = useState(false)
  const [tocados, setTocados] = useState<Set<Campo>>(new Set())
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<ErroDeLogin | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null)
  const [reenviado, setReenviado] = useState(false)
  const espera = useEspera()

  const invalido: Record<Campo, boolean> = { nome: !nome.trim(), email: !emailValido(email), senha: !senhaValida(senha), termos: !termos }
  const mostra = (c: Campo) => (tentou || tocados.has(c)) && invalido[c]
  // Ao sair do campo, o erro só aparece se a pessoa digitou algo: o campo vazio só acusa no envio. Senão o erro do
  // campo vazio empurra o botão no meio do clique e o primeiro "Criar conta" não chega a enviar.
  const tocar = (c: Campo, valor: string) => {
    if (valor.trim()) setTocados((t) => new Set(t).add(c))
  }

  async function criar(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    if (!supabase || Object.values(invalido).some(Boolean)) return
    setEnviando(true)
    setErro(null)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome: nome.trim(), termos_versao: VERSAO_DOS_TERMOS }, emailRedirectTo: linkDeConfirmacao(convite) },
    })
    if (error) {
      setEnviando(false)
      // Com a confirmação desligada o Supabase avisa que o e-mail já existe; a tela segue sem dizer isso.
      if (error.code === "user_already_exists" || error.code === "email_exists") {
        setEnviadoPara(email.trim())
        return
      }
      setErro(casoDoErro(error))
      return
    }
    if (data.session && (await seguirComSessao(null, convite))) return
    setEnviando(false)
    setEnviadoPara(email.trim())
  }

  async function reenviar() {
    if (!supabase || !enviadoPara || espera.falta > 0) return
    espera.iniciar()
    const { error } = await supabase.auth.resend({ type: "signup", email: enviadoPara, options: { emailRedirectTo: linkDeConfirmacao(convite) } })
    setReenviado(!error)
    if (error) setErro(casoDoErro(error))
  }

  const entrarHref = `/entrar${convite ? `?convite=${encodeURIComponent(convite)}` : ""}`

  if (enviadoPara) {
    return (
      <ContaLayout titulo="Confirme seu e-mail">
        <p className="text-sm">
          Enviamos um link para <span className="font-medium">{enviadoPara}</span>. Abra o link para ativar a conta.
        </p>
        <div className="flex flex-col gap-2">
          <Button type="button" variant="outline" onClick={reenviar} disabled={espera.falta > 0} className="self-start">
            {espera.falta > 0 ? `Reenviar em ${espera.falta} s` : "Reenviar e-mail"}
          </Button>
          {reenviado && <p role="status" className="text-sm text-muted-foreground">Enviamos outro link.</p>}
          {erro && <MensagemDeErro>{erro === "tentativas" ? "Muitas tentativas. Tente de novo em alguns minutos." : "Não foi possível reenviar agora. Tente de novo."}</MensagemDeErro>}
        </div>
        <div className="flex flex-col gap-1 text-sm text-muted-foreground">
          <p>
            E-mail errado?{" "}
            <button type="button" onClick={() => { setEnviadoPara(null); setReenviado(false); setErro(null) }} className="font-medium text-link underline-offset-2 hover:underline">
              Voltar
            </button>
          </p>
          <p>
            Já tem conta?{" "}
            <Link to={entrarHref} className="font-medium text-link underline-offset-2 hover:underline">
              Entrar
            </Link>
          </p>
        </div>
      </ContaLayout>
    )
  }

  return (
    <ContaLayout titulo="Criar conta">
      <form onSubmit={criar} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="conta-nome">Nome</Label>
          <Input id="conta-nome" value={nome} onChange={(e) => setNome(e.target.value)} onBlur={() => tocar("nome", nome)} autoComplete="name" autoFocus required aria-invalid={mostra("nome") || undefined} aria-describedby={mostra("nome") ? "conta-nome-erro" : undefined} />
          {mostra("nome") && <MensagemDeErro id="conta-nome-erro">Digite seu nome.</MensagemDeErro>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="conta-email">E-mail</Label>
          <Input id="conta-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => tocar("email", email)} readOnly={Boolean(dadosDoConvite)} autoComplete="email" required aria-invalid={mostra("email") || undefined} aria-describedby={dadosDoConvite ? "conta-email-nota" : mostra("email") ? "conta-email-erro" : undefined} />
          {dadosDoConvite && <p id="conta-email-nota" className="text-xs text-muted-foreground">O convite é para este e-mail.</p>}
          {mostra("email") && <MensagemDeErro id="conta-email-erro">Digite um e-mail válido.</MensagemDeErro>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="conta-senha">Senha</Label>
          <CampoSenha id="conta-senha" value={senha} onChange={setSenha} onBlur={() => tocar("senha", senha)} autoComplete="new-password" invalido={mostra("senha") || erro === "senha-fraca"} descricao="conta-senha-regra" />
          <p id="conta-senha-regra" className={cn("text-xs", mostra("senha") || erro === "senha-fraca" ? "text-destructive" : "text-muted-foreground")}>
            {REGRA_DA_SENHA}
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label className="items-start gap-2.5 text-sm leading-snug font-normal">
            <Checkbox checked={termos} onCheckedChange={(v) => setTermos(v === true)} className="mt-0.5" aria-invalid={(tentou && !termos) || undefined} />
            <span>
              <TermosNaFrase />
            </span>
          </Label>
        </div>
        {tentou && !termos && <MensagemDeErro>Aceite os termos para continuar.</MensagemDeErro>}
        {erro && erro !== "senha-fraca" && (
          <MensagemDeErro>
            {erro === "email" ? "Digite um e-mail válido." : erro === "tentativas" ? "Muitas tentativas. Tente de novo em alguns minutos." : "Não foi possível criar a conta agora. Tente de novo."}
          </MensagemDeErro>
        )}
        <Button type="submit" size="lg" disabled={enviando}>
          {enviando ? "Criando…" : "Criar conta"}
        </Button>
      </form>
      <p className="text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Link to={entrarHref} className="font-medium text-link underline-offset-2 hover:underline">
          Entrar
        </Link>
      </p>
    </ContaLayout>
  )
}
