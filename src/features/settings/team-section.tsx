import { UserPlus } from "lucide-react"
import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { TeamState } from "@/features/settings/use-team"
import { cn } from "@/lib/utils"
import { activeCompany } from "@/mocks/companies"
import { currentUser } from "@/mocks/misc"
import { HOJE, PERFIS, PLANO, mesmoEmail, perfilLabel, type Convite, type Equipe, type Perfil, type Pessoa } from "@/mocks/team"

// Uma grade só para pessoas e convites (subgrid), como a lista de Integrações: perfil e ações na mesma coluna em
// toda linha. No celular, nome e e-mail ocupam a linha inteira; perfil e ações dividem a de baixo.
const LIST = "grid grid-cols-1 divide-y divide-border/70 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto_auto] sm:gap-x-6"
const ROW = "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0 sm:col-span-4 sm:grid-cols-subgrid sm:gap-x-6"
const WIDE = "col-span-2 sm:col-span-1"

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/**
 * Usuários e perfis (Q40 A · PD-053 · PRD § 10): as pessoas da empresa ativa e os convites pendentes, com o limite
 * do plano contado nas duas empresas. Convidar por e-mail com perfil; reenviar e cancelar convite; trocar o perfil
 * e remover quem não é você. No limite, convidar dá lugar a "Solicitar pessoa adicional".
 */
export function TeamSection({ team, avisar }: { team: TeamState; avisar: (texto: string) => void }) {
  const { equipe, setEquipe, outras, noPlano, noLimite, pedidos, solicitar } = team
  const [convidando, setConvidando] = useState(0)
  const [removendo, setRemovendo] = useState<Pessoa | null>(null)
  // Quando a linha ou o botão de origem some (convite enviado, pessoa removida, pedido feito), o foco vai à ação do
  // cabeçalho que estiver na tela: Convidar pessoa · Solicitar pessoa adicional · a data do pedido.
  const convidarRef = useRef<HTMLButtonElement>(null)
  const solicitarRef = useRef<HTMLButtonElement>(null)
  const pedidoRef = useRef<HTMLSpanElement>(null)
  const removerDe = useRef<HTMLElement | null>(null)
  const focarAcao = () => requestAnimationFrame(() => (convidarRef.current ?? solicitarRef.current ?? pedidoRef.current)?.focus())

  const temConvite = equipe.convites.length > 0 || outras.some((o) => o.equipe.convites.length > 0)

  const convidar = (email: string, perfil: Perfil) => {
    setEquipe((q) => ({ ...q, convites: [...q.convites, { email, perfil, enviadoEm: HOJE }] }))
    avisar(`Convite enviado para ${email}.`)
    fecharConvite()
  }
  const fecharConvite = () => {
    setConvidando(0)
    focarAcao()
  }
  const reenviar = (c: Convite) => avisar(`Convite reenviado para ${c.email}.`)
  const cancelar = (c: Convite) => {
    setEquipe((q) => ({ ...q, convites: q.convites.filter((x) => !mesmoEmail(x.email, c.email)) }))
    avisar(`Convite para ${c.email} cancelado.`)
    focarAcao()
  }
  const trocarPerfil = (p: Pessoa, perfil: Perfil) => {
    if (p.perfil === perfil) return
    setEquipe((q) => ({ ...q, pessoas: q.pessoas.map((x) => (mesmoEmail(x.email, p.email) ? { ...x, perfil } : x)) }))
    avisar(`${p.name} agora é ${perfilLabel(perfil, p.feminino)}.`)
  }
  const pedirRemocao = (p: Pessoa, from: HTMLElement) => {
    removerDe.current = from
    setRemovendo(p)
  }
  const fecharRemocao = () => {
    setRemovendo(null)
    const el = removerDe.current
    requestAnimationFrame(() => el?.focus())
  }
  const remover = () => {
    if (!removendo) return
    setEquipe((q) => ({ ...q, pessoas: q.pessoas.filter((x) => !mesmoEmail(x.email, removendo.email)) }))
    avisar(`${removendo.name} não acessa mais a ${activeCompany.name}.`)
    setRemovendo(null)
    focarAcao()
  }
  const pedirPessoa = () => {
    solicitar("pessoa")
    avisar("Pedido de pessoa adicional registrado.")
    focarAcao()
  }

  // Quem sai daqui e segue na outra empresa continua no plano: a vaga só fica livre quando a pessoa sai de todas.
  const naOutra = removendo ? outras.find((o) => o.equipe.pessoas.some((x) => mesmoEmail(x.email, removendo.email))) : undefined
  const convidadaNaOutra = removendo ? outras.some((o) => o.equipe.convites.some((x) => mesmoEmail(x.email, removendo.email))) : false

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p className="max-w-prose text-muted-foreground">
            {noPlano} de {PLANO.pessoas} pessoas do plano, somando as duas empresas{temConvite ? " e os convites pendentes" : ""}.
          </p>
          {!noLimite ? (
            <Button ref={convidarRef} size="sm" onClick={() => setConvidando((n) => n + 1)}>
              <UserPlus data-icon="inline-start" />
              Convidar pessoa
            </Button>
          ) : pedidos.pessoa ? (
            <span ref={pedidoRef} tabIndex={-1} className="rounded-sm text-xs text-muted-foreground">
              Pessoa adicional solicitada em {pedidos.pessoa}
            </span>
          ) : (
            <Button ref={solicitarRef} variant="outline" size="sm" onClick={pedirPessoa}>
              Solicitar pessoa adicional
            </Button>
          )}
        </div>

        <ul className={LIST} aria-label={`Pessoas e convites da ${activeCompany.name}`}>
          {equipe.pessoas.map((p) => {
            const voce = mesmoEmail(p.email, currentUser.email)
            return (
              <li key={p.email} className={ROW}>
                <span className={cn(WIDE, "font-medium")}>
                  {p.name}
                  {voce && <span className="font-normal text-muted-foreground"> (você)</span>}
                </span>
                <span className={cn(WIDE, "min-w-0 text-xs break-all text-muted-foreground")}>{p.email}</span>
                {voce ? (
                  // O próprio perfil e a própria saída não se mudam aqui: a empresa não fica sem quem a administre.
                  <span className="py-1">{perfilLabel(p.perfil, p.feminino)}</span>
                ) : (
                  <Select value={p.perfil} onValueChange={(v) => trocarPerfil(p, v as Perfil)}>
                    <SelectTrigger size="sm" aria-label={`Perfil de ${p.name}`}>
                      <SelectValue>{(v: Perfil) => perfilLabel(v, p.feminino)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {PERFIS.map((x) => (
                        <SelectItem key={x.id} value={x.id}>
                          {perfilLabel(x.id, p.feminino)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <span className="justify-self-start sm:justify-self-end">
                  {!voce && (
                    <Button variant="ghost" size="xs" onClick={(e) => pedirRemocao(p, e.currentTarget)} aria-label={`Remover ${p.name}`}>
                      Remover
                    </Button>
                  )}
                </span>
              </li>
            )
          })}
          {equipe.convites.map((c) => (
            <li key={c.email} className={ROW}>
              <span className={cn(WIDE, "min-w-0 font-medium break-all")}>{c.email}</span>
              <span className={cn(WIDE, "text-xs text-muted-foreground")}>convidado em {c.enviadoEm}</span>
              <span className="py-1">{c.perfil}</span>
              <span className="flex flex-wrap gap-1.5 justify-self-start sm:justify-self-end">
                <Button variant="ghost" size="xs" onClick={() => reenviar(c)} aria-label={`Reenviar convite para ${c.email}`}>
                  Reenviar
                </Button>
                <Button variant="ghost" size="xs" onClick={() => cancelar(c)} aria-label={`Cancelar convite para ${c.email}`}>
                  Cancelar convite
                </Button>
              </span>
            </li>
          ))}
        </ul>

        {/* Os dois perfis do PRD (§ 10), com o que cada um pode: é o que a troca de perfil decide. */}
        <p className="max-w-prose text-xs text-muted-foreground">{PERFIS.map((p) => `${p.id} ${minuscula(p.faz)}`).join(" ")}</p>
      </CardContent>

      {convidando > 0 && <InviteDialog key={convidando} equipe={equipe} onInvite={convidar} onClose={fecharConvite} />}

      <Dialog open={!!removendo} onOpenChange={(v) => { if (!v) fecharRemocao() }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remover {removendo?.name}?</DialogTitle>
            <DialogDescription>
              {removendo?.name} deixa de acessar a {activeCompany.name}
              {naOutra ? ` e segue na ${naOutra.name}.` : convidadaNaOutra ? "." : ", e a vaga no plano fica livre."}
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

/** Convidar por e-mail com perfil. Remonta a cada abertura (`key`): o formulário sempre começa vazio. */
function InviteDialog({ equipe, onInvite, onClose }: { equipe: Equipe; onInvite: (email: string, perfil: Perfil) => void; onClose: () => void }) {
  const [email, setEmail] = useState("")
  const [perfil, setPerfil] = useState<Perfil>("Membro")
  const [erro, setErro] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const validar = (valor: string): string | null => {
    if (!EMAIL_VALIDO.test(valor)) return "Digite um e-mail válido, como nome@empresa.com.br."
    const pessoa = equipe.pessoas.find((p) => mesmoEmail(p.email, valor))
    if (pessoa) return `${pessoa.name} já está na ${activeCompany.name}.`
    if (equipe.convites.some((c) => mesmoEmail(c.email, valor))) return "Este e-mail já tem um convite pendente."
    return null
  }
  // Botão sempre habilitado e validação no envio, como nos outros formulários: `disabled` não diria o que falta.
  const enviar = () => {
    const valor = email.trim().toLowerCase()
    const e = validar(valor)
    setErro(e)
    if (e) {
      inputRef.current?.focus()
      return
    }
    onInvite(valor, perfil)
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Convidar pessoa</DialogTitle>
          <DialogDescription>
            O convite chega por e-mail e vale para a {activeCompany.name}. Enquanto pendente, ocupa uma vaga do plano.
          </DialogDescription>
        </DialogHeader>
        <form
          id="form-convite"
          noValidate
          className="flex flex-col gap-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            enviar()
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="convite-email">E-mail</Label>
            <Input
              ref={inputRef}
              id="convite-email"
              type="email"
              autoComplete="off"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@empresa.com.br"
              aria-invalid={!!erro}
              aria-describedby={erro ? "convite-email-erro" : undefined}
            />
            {erro && (
              <span id="convite-email-erro" className="text-xs text-destructive">
                {erro}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <span id="convite-perfil" className="text-sm font-medium">
              Perfil
            </span>
            <RadioGroup value={perfil} onValueChange={(v) => setPerfil(v as Perfil)} aria-labelledby="convite-perfil" className="gap-0 divide-y divide-border/70 rounded-xl border">
              {PERFIS.map((p) => (
                <div key={p.id} className="flex items-start gap-3 px-4 py-3">
                  <RadioGroupItem value={p.id} id={`perfil-${p.id}`} aria-describedby={`perfil-${p.id}-faz`} className="mt-0.5" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <Label htmlFor={`perfil-${p.id}`} className="leading-snug">
                      {p.id}
                    </Label>
                    <span id={`perfil-${p.id}-faz`} className="text-xs text-muted-foreground">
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
          <Button type="submit" form="form-convite">
            Enviar convite
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
