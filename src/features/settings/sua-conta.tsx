import { useEffect, useState, type FormEvent } from "react"

import { useConta } from "@/app/use-conta"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CampoSenha } from "@/features/conta/conta-layout"
import { DL } from "@/features/settings/layout"
import { chamarApi } from "@/lib/conta/api"
import { supabase } from "@/lib/conta/cliente"
import { esquecerConta } from "@/lib/conta/destino"
import { emailValido, REGRA_DA_SENHA, senhaValida } from "@/lib/conta/links"

// Sua conta (12 · PD-099): trocar senha e e-mail, sair de todos os aparelhos e excluir a conta. Senha, e-mail e sessões
// são do Supabase Auth, chamados com a sessão da pessoa; a exclusão passa pela API, que apaga no banco (`excluir_conta`).

type Espaco = { id: string; nome: string; empresas: number; pessoas: number }

const ERRO_DA_EXCLUSAO: Record<string, string> = {
  email_diferente: "O e-mail digitado não é o da sua conta.",
  espaco_com_pessoas: "Confirme que os espaços de trabalho abaixo também serão excluídos.",
}

/** Depois de a conta sair do banco ou de todos os aparelhos: sem sessão, sem conta guardada, de volta ao login. */
async function terminar(escopo: "global" | "local") {
  await supabase?.auth.signOut({ scope: escopo })
  esquecerConta()
  window.location.assign("/entrar")
}

export function SuaConta({ avisar }: { avisar: (texto: string) => void }) {
  const conta = useConta()
  const email = conta.modo === "dentro" ? conta.usuario.email : ""
  const [senha, setSenha] = useState(0)
  const [trocaEmail, setTrocaEmail] = useState(0)
  const [excluindo, setExcluindo] = useState(0)
  const [saindo, setSaindo] = useState(false)

  const sairDeTodos = async () => {
    setSaindo(true)
    await terminar("global")
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-6 text-sm">
        <dl className={DL}>
          <dt className="text-muted-foreground">E-mail</dt>
          <dd className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="min-w-0 font-medium break-all">{email}</span>
            <Button variant="outline" size="xs" onClick={() => setTrocaEmail((n) => n + 1)}>
              Trocar e-mail
            </Button>
          </dd>
          <dt className="text-muted-foreground">Senha</dt>
          <dd>
            <Button variant="outline" size="xs" onClick={() => setSenha((n) => n + 1)}>
              Trocar senha
            </Button>
          </dd>
          <dt className="text-muted-foreground">Aparelhos</dt>
          <dd className="flex flex-col items-start gap-1.5">
            <span className="text-muted-foreground">Encerra a sessão aqui e em todos os outros navegadores e celulares.</span>
            <Button variant="outline" size="xs" disabled={saindo} onClick={() => void sairDeTodos()}>
              {saindo ? "Saindo…" : "Sair de todos os aparelhos"}
            </Button>
          </dd>
        </dl>

        <section aria-labelledby="excluir-conta-titulo" className="flex flex-col gap-2 border-t border-border/70 pt-4">
          <h2 id="excluir-conta-titulo" className="font-medium">
            Excluir a conta
          </h2>
          <p className="max-w-prose text-muted-foreground">Apaga você e os seus dados pessoais, e não dá para desfazer. O que é das empresas continua com elas.</p>
          <div>
            <Button variant="destructive" size="sm" onClick={() => setExcluindo((n) => n + 1)}>
              Excluir minha conta
            </Button>
          </div>
        </section>
      </CardContent>

      {senha > 0 && (
        <TrocarSenhaDialog
          key={senha}
          email={email}
          onTrocada={() => {
            setSenha(0)
            avisar("Senha trocada.")
          }}
          onClose={() => setSenha(0)}
        />
      )}
      {trocaEmail > 0 && (
        <TrocarEmailDialog
          key={trocaEmail}
          atual={email}
          onEnviado={(novo) => {
            setTrocaEmail(0)
            avisar(`Enviamos um link para ${novo} e outro para ${email}. A troca vale depois de confirmar nos dois.`)
          }}
          onClose={() => setTrocaEmail(0)}
        />
      )}
      {excluindo > 0 && <ExcluirContaDialog key={excluindo} email={email} onClose={() => setExcluindo(0)} />}
    </Card>
  )
}

/** Pede a senha atual (entra de novo com ela, o que o Supabase pede para trocar a senha) e grava a nova. */
function TrocarSenhaDialog({ email, onTrocada, onClose }: { email: string; onTrocada: () => void; onClose: () => void }) {
  const [atual, setAtual] = useState("")
  const [nova, setNova] = useState("")
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    setTentou(true)
    if (!supabase || !atual || !senhaValida(nova)) return
    setSalvando(true)
    setErro(null)
    const conferiu = await supabase.auth.signInWithPassword({ email, password: atual })
    if (conferiu.error) {
      setSalvando(false)
      setErro(conferiu.error.code === "invalid_credentials" ? "A senha atual não confere." : "Não foi possível conferir a senha agora. Tente de novo.")
      return
    }
    const { error } = await supabase.auth.updateUser({ password: nova })
    if (!error) return onTrocada()
    setSalvando(false)
    setErro(error.code === "same_password" ? "A nova senha precisa ser diferente da atual." : error.code === "weak_password" ? REGRA_DA_SENHA : "Não foi possível trocar a senha agora. Tente de novo.")
  }

  const foraDaRegra = tentou && !senhaValida(nova)
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Trocar senha</DialogTitle>
          <DialogDescription>Você continua conectado neste aparelho.</DialogDescription>
        </DialogHeader>
        <form id="form-trocar-senha" noValidate className="flex flex-col gap-4 text-sm" onSubmit={(e) => void salvar(e)}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="senha-atual">Senha atual</Label>
            <CampoSenha id="senha-atual" value={atual} onChange={setAtual} autoComplete="current-password" autoFocus invalido={tentou && !atual} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="senha-nova">Senha nova</Label>
            <CampoSenha id="senha-nova" value={nova} onChange={setNova} autoComplete="new-password" invalido={foraDaRegra} descricao="senha-nova-regra" />
            <p id="senha-nova-regra" className={foraDaRegra ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {REGRA_DA_SENHA}
            </p>
          </div>
          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-trocar-senha" disabled={salvando}>
            {salvando ? "Salvando…" : "Trocar senha"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** O Supabase manda um link para o endereço atual e outro para o novo; o e-mail só muda quando os dois são confirmados. */
function TrocarEmailDialog({ atual, onEnviado, onClose }: { atual: string; onEnviado: (novo: string) => void; onClose: () => void }) {
  const [novo, setNovo] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const valor = novo.trim().toLowerCase()
    if (!emailValido(valor)) return setErro("Digite um e-mail válido, como nome@empresa.com.br.")
    if (valor === atual.toLowerCase()) return setErro("Este já é o e-mail da sua conta.")
    if (!supabase) return
    setEnviando(true)
    setErro(null)
    const { error } = await supabase.auth.updateUser({ email: valor }, { emailRedirectTo: `${window.location.origin}/settings?secao=account` })
    if (!error) return onEnviado(valor)
    setEnviando(false)
    setErro(
      error.code === "email_exists" ? "Já existe uma conta com este e-mail." : error.code === "over_email_send_rate_limit" ? "Muitos pedidos seguidos. Tente de novo em alguns minutos." : "Não foi possível pedir a troca agora. Tente de novo."
    )
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Trocar e-mail</DialogTitle>
          <DialogDescription>Enviamos um link para o endereço novo e outro para {atual}. O e-mail só muda depois de confirmar nos dois.</DialogDescription>
        </DialogHeader>
        <form id="form-trocar-email" noValidate className="flex flex-col gap-1.5 text-sm" onSubmit={(e) => void enviar(e)}>
          <Label htmlFor="email-novo">E-mail novo</Label>
          <Input id="email-novo" type="email" autoComplete="email" value={novo} onChange={(e) => setNovo(e.target.value)} maxLength={254} autoFocus aria-invalid={!!erro} aria-describedby={erro ? "email-novo-erro" : undefined} />
          {erro && (
            <p id="email-novo-erro" role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-trocar-email" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar links"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Confirma digitando o e-mail. Se a pessoa é a única que administra um espaço com outras pessoas, avisa e pede o aceite. */
function ExcluirContaDialog({ email, onClose }: { email: string; onClose: () => void }) {
  const [espacos, setEspacos] = useState<Espaco[] | null>(null)
  const [falhouAoLer, setFalhouAoLer] = useState(false)
  const [digitado, setDigitado] = useState("")
  const [aceitou, setAceitou] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  useEffect(() => {
    let vivo = true
    chamarApi<{ espacos: Espaco[] }>("/api/conta/exclusao").then((r) => {
      if (!vivo) return
      if (r.ok) setEspacos(r.dados.espacos)
      else setFalhouAoLer(true)
    })
    return () => {
      vivo = false
    }
  }, [])

  const caem = espacos ?? []
  const confere = digitado.trim().toLowerCase() === email.toLowerCase()
  const pronto = espacos !== null && confere && (caem.length === 0 || aceitou)

  const excluir = async (e: FormEvent) => {
    e.preventDefault()
    if (!pronto) return
    setExcluindo(true)
    setErro(null)
    const r = await chamarApi("/api/conta/excluir", { method: "POST", corpo: { email: digitado.trim(), comEspacos: aceitou } })
    if (r.ok) return void terminar("local")
    setExcluindo(false)
    setErro(ERRO_DA_EXCLUSAO[r.erro] ?? "Não foi possível excluir a conta agora. Tente de novo.")
  }

  return (
    <Dialog open onOpenChange={(v) => !v && !excluindo && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Excluir a conta?</DialogTitle>
          <DialogDescription>Apagamos você e os seus dados pessoais. Isso não dá para desfazer.</DialogDescription>
        </DialogHeader>
        <form id="form-excluir-conta" noValidate className="flex flex-col gap-4 text-sm" onSubmit={(e) => void excluir(e)}>
          {falhouAoLer && (
            <p role="alert" className="text-sm text-destructive">
              Não foi possível conferir o que a exclusão apaga. Feche e tente de novo.
            </p>
          )}
          {caem.length > 0 && (
            <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3">
              <p className="font-medium">Você é quem responde por {caem.length === 1 ? "este espaço de trabalho" : "estes espaços de trabalho"}, e há outras pessoas nele:</p>
              <ul className="flex flex-col gap-0.5">
                {caem.map((s) => (
                  <li key={s.id}>
                    {s.nome}: {s.empresas} {s.empresas === 1 ? "empresa" : "empresas"} e {s.pessoas} {s.pessoas === 1 ? "pessoa" : "pessoas"} que perdem o acesso.
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground">Para evitar, cancele e promova outra pessoa a Administradora em Usuários e perfis. Ou exclua tudo junto:</p>
              <div className="flex items-start gap-2">
                <Checkbox id="excluir-espacos" checked={aceitou} onCheckedChange={(v) => setAceitou(v === true)} className="mt-0.5" />
                <Label htmlFor="excluir-espacos" className="font-normal">
                  Excluir também {caem.length === 1 ? "este espaço" : "estes espaços"}, com as empresas e os dados.
                </Label>
              </div>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="excluir-email">
              Para confirmar, digite <span className="font-semibold break-all">{email}</span>
            </Label>
            <Input id="excluir-email" type="email" autoComplete="off" value={digitado} onChange={(e) => setDigitado(e.target.value)} maxLength={254} autoFocus />
          </div>
          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="ghost" disabled={excluindo} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-excluir-conta" variant="destructive" disabled={!pronto || excluindo}>
            {excluindo ? "Excluindo…" : "Excluir a conta"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
