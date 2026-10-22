import { useRef, useState } from "react"

import { useConta } from "@/app/use-conta"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import type { ConviteReal, EquipeReal as Equipe, MembroReal } from "@/features/settings/equipe-real-dados"
import { chamarApi } from "@/lib/conta/api"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { emailValido } from "@/lib/conta/links"
import { PERFIL_LABEL, type Perfil } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Usuários e perfis (12 · PD-053 · PD-080): as pessoas e os convites do banco (`GET /api/empresas/:id/equipe`). O banco
// confere perfil e limite; a tela escolhe o texto de cada código de erro.

const LIST = "grid grid-cols-1 divide-y divide-border/70 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto_auto] sm:gap-x-6"
const ROW = "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0 sm:col-span-4 sm:grid-cols-subgrid sm:gap-x-6"
const WIDE = "col-span-2 sm:col-span-1"
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
const dia = (iso: string) => {
  const d = new Date(iso)
  return `${d.getDate()} ${MESES[d.getMonth()]}`
}
const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
/** O que cada perfil faz (PD-053); plano e créditos são de quem criou o espaço de trabalho (PD-078). */
const PERFIS_REAIS: { id: Perfil; faz: string }[] = [
  { id: "administrador", faz: "Gerencia pessoas, convites, integrações e configurações desta empresa." },
  { id: "membro", faz: "Usa o que a empresa tem." },
]

const ERRO_DO_CONVITE: Record<string, string> = {
  email_invalido: "Digite um e-mail válido, como nome@empresa.com.br.",
  dados_invalidos: "Digite um e-mail válido, como nome@empresa.com.br.",
  ja_convidado: "Este e-mail já tem um convite pendente.",
  sem_permissao: "Só o Administrador convida pessoas.",
  email_sem_configuracao: "O envio de e-mail não está ativo. O convite não foi criado.",
}

export function EquipeReal({ empresa, equipe, recarregar, avisar }: { empresa: EmpresaReal; equipe: Equipe | null; recarregar: () => Promise<void>; avisar: (texto: string) => void }) {
  const [convidando, setConvidando] = useState(0)
  const conta = useConta()
  const [removendo, setRemovendo] = useState<MembroReal | null>(null)
  const [saindo, setSaindo] = useState(false)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const convidarRef = useRef<HTMLButtonElement>(null)
  const removerDe = useRef<HTMLElement | null>(null)
  const admin = empresa.perfil === "administrador"

  if (!equipe) {
    return (
      <Card className="shadow-e1 ring-0">
        <CardContent className="flex flex-col gap-3" aria-busy>
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    )
  }

  const { membros, convites, vagas } = equipe
  const noLimite = vagas.pessoas >= vagas.limitePessoas

  const acao = async (id: string, fazer: () => Promise<{ ok: boolean; erro?: string }>, ok: string, falhou: Record<string, string> = {}) => {
    setOcupado(id)
    setErro(null)
    const r = await fazer()
    await recarregar()
    setOcupado(null)
    if (r.ok) avisar(ok)
    else setErro(falhou[r.erro ?? ""] ?? "Não foi possível concluir agora. Tente de novo.")
  }
  const reenviar = (c: ConviteReal) =>
    acao(c.id, () => chamarApi(`/api/convites/${c.id}/reenviar`, { method: "POST" }).then((r) => (r.ok ? { ok: true } : { ok: false, erro: r.erro })), `Convite reenviado para ${c.email}.`, {
      limite_pessoas: "O convite venceu e o plano não tem vaga para reenviar.",
      email_sem_configuracao: ERRO_DO_CONVITE.email_sem_configuracao,
      email_nao_enviado: "O e-mail não saiu. Tente de novo.",
      reenvio_recente: "Reenviado há pouco. Tente de novo em um minuto.",
    })
  const cancelar = (c: ConviteReal) => acao(c.id, () => chamarApi(`/api/convites/${c.id}/cancelar`, { method: "POST" }).then((r) => (r.ok ? { ok: true } : { ok: false, erro: r.erro })), `Convite para ${c.email} cancelado.`)
  const trocarPerfil = (m: MembroReal, perfil: Perfil) => {
    if (m.perfil === perfil) return
    void acao(m.pessoa, () => chamarApi(`/api/empresas/${empresa.id}/membros/${m.pessoa}`, { method: "PATCH", corpo: { perfil } }).then((r) => (r.ok ? { ok: true } : { ok: false, erro: r.erro })), `${m.nome || m.email} agora é ${PERFIL_LABEL[perfil]}.`)
  }
  const fecharRemocao = () => {
    setRemovendo(null)
    const el = removerDe.current
    requestAnimationFrame(() => el?.focus())
  }
  const remover = () => {
    if (!removendo) return
    const m = removendo
    setRemovendo(null)
    void acao(m.pessoa, () => chamarApi(`/api/empresas/${empresa.id}/membros/${m.pessoa}`, { method: "DELETE" }).then((r) => (r.ok ? { ok: true } : { ok: false, erro: r.erro })), `${m.nome || m.email} não acessa mais a ${empresa.nome}.`).then(() =>
      requestAnimationFrame(() => convidarRef.current?.focus())
    )
  }

  const ultimoAdmin = admin && membros.filter((m) => m.perfil === "administrador").length === 1
  const sair = async () => {
    setSaindo(false)
    setOcupado("sair")
    setErro(null)
    const r = await chamarApi(`/api/empresas/${empresa.id}/sair`, { method: "POST" })
    if (!r.ok) {
      await recarregar()
      setOcupado(null)
      setErro(r.erro === "ultimo_administrador" ? "Você é a única pessoa que administra. Promova outra pessoa a Administradora antes de sair." : "Não foi possível sair agora. Tente de novo.")
      return
    }
    // A conta recarregada já não traz a empresa: se era a aberta, o app abre outra (ContaProvider.aplicar).
    if (conta.modo === "dentro") await conta.recarregar()
    setOcupado(null)
    avisar(`Você saiu da ${empresa.nome}.`)
  }

  return (
    <Card className="shadow-e1 ring-0">
      <CardContent className="flex flex-col gap-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="max-w-prose text-ink-2">
              {vagas.pessoas} de {vagas.limitePessoas} pessoas do plano, somando as empresas do espaço{convites.length > 0 ? " e os convites pendentes" : ""}.
            </p>
            <Vagas usadas={vagas.pessoas} limite={vagas.limitePessoas} />
          </div>
          {admin && !noLimite && (
            <Button ref={convidarRef} size="sm" onClick={() => setConvidando((n) => n + 1)}>
              Convidar pessoa
            </Button>
          )}
          {admin && noLimite && <span className="text-xs text-muted-foreground">No limite do plano</span>}
        </div>
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}

        <ul className={LIST} aria-label={`Pessoas e convites da ${empresa.nome}`}>
          {/* O cabeçalho das colunas, na mesma grade (subgrid) das linhas; o leitor de tela lê o rótulo de cada controle. */}
          <li aria-hidden className={cn(ROW, "py-2 max-sm:hidden")}>
            <span className={cn(TIPO.meta, "font-medium text-muted-foreground")}>Pessoa</span>
            <span className={cn(TIPO.meta, "font-medium text-muted-foreground")}>E-mail</span>
            <span className={cn(TIPO.meta, "font-medium text-muted-foreground")}>Perfil</span>
            <span />
          </li>
          {membros.map((m) => (
            <li key={m.pessoa} className={ROW}>
              <span className={cn(WIDE, "font-medium")}>
                {m.nome || m.email}
                {m.voce && <span className="font-normal text-muted-foreground"> (você)</span>}
              </span>
              <span className={cn(WIDE, "min-w-0 text-xs break-all text-muted-foreground")}>{m.email}</span>
              {m.voce || !admin ? (
                // O próprio perfil e a própria saída não se mudam aqui: a empresa não fica sem quem a administre.
                <span className="py-1">{PERFIL_LABEL[m.perfil]}</span>
              ) : (
                <Select value={m.perfil} onValueChange={(v) => trocarPerfil(m, v as Perfil)} disabled={ocupado === m.pessoa}>
                  <SelectTrigger size="sm" aria-label={`Perfil de ${m.nome || m.email}`}>
                    <SelectValue>{(v: Perfil) => PERFIL_LABEL[v]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {PERFIS_REAIS.map((x) => (
                      <SelectItem key={x.id} value={x.id}>
                        {PERFIL_LABEL[x.id]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <span className="justify-self-start sm:justify-self-end">
                {m.voce && (
                  <Button variant="ghost" size="xs" disabled={ultimoAdmin || ocupado === "sair"} aria-describedby={ultimoAdmin ? "sair-aviso" : undefined} onClick={() => setSaindo(true)}>
                    Sair da empresa
                  </Button>
                )}
                {admin && !m.voce && (
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={ocupado === m.pessoa}
                    onClick={(e) => {
                      removerDe.current = e.currentTarget
                      setRemovendo(m)
                    }}
                    aria-label={`Remover ${m.nome || m.email}`}
                  >
                    Remover
                  </Button>
                )}
              </span>
            </li>
          ))}
          {convites.map((c) => (
            <li key={c.id} className={ROW}>
              <span className={cn(WIDE, "min-w-0 font-medium break-all")}>{c.email}</span>
              <span className={cn(WIDE, "text-xs text-muted-foreground")}>{c.vencido ? `convite vencido, enviado em ${dia(c.enviadoEm)}` : `convidado em ${dia(c.enviadoEm)}`}</span>
              <span className="py-1">{PERFIL_LABEL[c.perfil]}</span>
              <span className="flex flex-wrap gap-1.5 justify-self-start sm:justify-self-end">
                <Button variant="ghost" size="xs" disabled={ocupado === c.id} onClick={() => void reenviar(c)} aria-label={`Reenviar convite para ${c.email}`}>
                  Reenviar
                </Button>
                <Button variant="ghost" size="xs" disabled={ocupado === c.id} onClick={() => void cancelar(c)} aria-label={`Cancelar convite para ${c.email}`}>
                  Cancelar convite
                </Button>
              </span>
            </li>
          ))}
        </ul>

        {ultimoAdmin && (
          <p id="sair-aviso" className="max-w-prose text-xs text-muted-foreground">
            Você é a única pessoa que administra a {empresa.nome}. Para sair, promova outra pessoa a Administradora antes.
          </p>
        )}
        <p className="max-w-prose text-xs text-muted-foreground">
          {PERFIS_REAIS.map((p) => `${PERFIL_LABEL[p.id]} ${minuscula(p.faz)}`).join(" ")} Plano e créditos de IA ficam com quem criou o espaço de trabalho.
        </p>
      </CardContent>

      {convidando > 0 && (
        <ConviteDialog
          key={convidando}
          empresa={empresa}
          equipe={equipe}
          onEnviado={async (email, criadoSemEmail) => {
            setConvidando(0)
            await recarregar()
            if (criadoSemEmail) setErro(`O convite para ${email} foi criado, mas o e-mail não saiu. Use Reenviar.`)
            else avisar(`Convite enviado para ${email}.`)
            requestAnimationFrame(() => convidarRef.current?.focus())
          }}
          onClose={() => {
            setConvidando(0)
            requestAnimationFrame(() => convidarRef.current?.focus())
          }}
        />
      )}

      <Dialog open={saindo} onOpenChange={(v) => !v && setSaindo(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sair da {empresa.nome}?</DialogTitle>
            <DialogDescription>
              Você deixa de acessar a {empresa.nome}
              {admin ? ". Para voltar, um Administrador precisa convidar você de novo." : ", e para voltar um Administrador precisa convidar você de novo."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSaindo(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => void sair()}>
              Sair da empresa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!removendo} onOpenChange={(v) => { if (!v) fecharRemocao() }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remover {removendo?.nome || removendo?.email}?</DialogTitle>
            <DialogDescription>
              {removendo?.nome || removendo?.email} deixa de acessar a {empresa.nome}
              {removendo?.emOutraEmpresa ? " e segue em outra empresa do espaço." : ", e a vaga no plano fica livre."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={fecharRemocao}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={remover}>
              Remover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

/**
 * As vagas do plano em segmentos, um por pessoa (até 12; acima disso, uma barra só): as ocupadas em azul. Decorativo, a
 * frase ao lado diz o número.
 */
function Vagas({ usadas, limite }: { usadas: number; limite: number }) {
  if (limite <= 0) return null
  if (limite > 12)
    return (
      <span aria-hidden className="block h-1.5 w-48 overflow-hidden rounded-full bg-muted">
        <span className="block h-full origin-left rounded-full bg-primary" style={{ transform: `scaleX(${Math.min(1, usadas / limite)})` }} />
      </span>
    )
  return (
    <span aria-hidden className="flex w-48 gap-1">
      {Array.from({ length: limite }, (_, i) => (
        <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < usadas ? "bg-primary" : "bg-muted")} />
      ))}
    </span>
  )
}

/** Convidar por e-mail com perfil, pela API: o banco cria o convite e a API manda o e-mail (Resend). */
function ConviteDialog({ empresa, equipe, onEnviado, onClose }: { empresa: EmpresaReal; equipe: Equipe; onEnviado: (email: string, criadoSemEmail: boolean) => void; onClose: () => void }) {
  const [email, setEmail] = useState("")
  const [perfil, setPerfil] = useState<Perfil>("membro")
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const enviar = async () => {
    const valor = email.trim().toLowerCase()
    const membro = equipe.membros.find((m) => m.email === valor)
    const local = !emailValido(valor) ? ERRO_DO_CONVITE.email_invalido : membro ? `${membro.nome || membro.email} já está na ${empresa.nome}.` : equipe.convites.some((c) => c.email === valor) ? ERRO_DO_CONVITE.ja_convidado : null
    if (local) {
      setErro(local)
      inputRef.current?.focus()
      return
    }
    setEnviando(true)
    setErro(null)
    const r = await chamarApi(`/api/empresas/${empresa.id}/convites`, { method: "POST", corpo: { email: valor, perfil } })
    if (r.ok) return onEnviado(valor, false)
    if (r.erro === "email_nao_enviado") return onEnviado(valor, true)
    setEnviando(false)
    setErro(r.erro === "limite_pessoas" ? `O plano chegou a ${equipe.vagas.limitePessoas} pessoas.` : r.erro === "ja_e_membro" ? `Esta pessoa já está na ${empresa.nome}.` : (ERRO_DO_CONVITE[r.erro] ?? "Não foi possível enviar o convite agora. Tente de novo."))
    inputRef.current?.focus()
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Convidar pessoa</DialogTitle>
          <DialogDescription>O convite chega por e-mail, vale 7 dias e é para a {empresa.nome}. Enquanto pendente, ocupa uma vaga do plano.</DialogDescription>
        </DialogHeader>
        <form
          id="form-convite-real"
          noValidate
          className="flex flex-col gap-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            void enviar()
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="convite-real-email">E-mail</Label>
            <Input ref={inputRef} id="convite-real-email" type="email" autoComplete="off" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@empresa.com.br" aria-invalid={!!erro} aria-describedby={erro ? "convite-real-erro" : undefined} />
            {erro && (
              <span id="convite-real-erro" className="text-xs text-destructive">
                {erro}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <span id="convite-real-perfil" className="text-sm font-medium">
              Perfil
            </span>
            <RadioGroup value={perfil} onValueChange={(v) => setPerfil(v as Perfil)} aria-labelledby="convite-real-perfil" className="gap-0 divide-y divide-border/70 rounded-xl border">
              {PERFIS_REAIS.map((p) => (
                <div key={p.id} className="flex items-start gap-3 px-4 py-3">
                  <RadioGroupItem value={p.id} id={`perfil-real-${p.id}`} aria-describedby={`perfil-real-${p.id}-faz`} className="mt-0.5" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <Label htmlFor={`perfil-real-${p.id}`} className="leading-snug">
                      {PERFIL_LABEL[p.id]}
                    </Label>
                    <span id={`perfil-real-${p.id}-faz`} className="text-xs text-muted-foreground">
                      {p.faz}
                    </span>
                  </span>
                </div>
              ))}
            </RadioGroup>
          </div>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-convite-real" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar convite"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
