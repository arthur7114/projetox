import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { textoDoErro } from "@/features/dashboards/textos"
import { excluirDashboard, renomearDashboard, restaurarVersao, useVersoesDoDashboard } from "@/lib/conta/dashboards"

// Renomear e Excluir um personalizado (contratos 16 e 16.1): os dois são da empresa (PD-091), então a mudança vale
// para todos que abrem. Excluir pede confirmação: os links do dashboard param de abrir e não há volta.

export type Alvo = { id: string; titulo: string; links: number }

export function RenomearDialog({ empresa, alvo, onClose, onDone }: { empresa: string; alvo: Alvo | null; onClose: () => void; onDone: (titulo: string) => void }) {
  return (
    <Dialog open={!!alvo} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">{alvo && <FormularioDeNome key={alvo.id} empresa={empresa} alvo={alvo} onClose={onClose} onDone={onDone} />}</DialogContent>
    </Dialog>
  )
}

function FormularioDeNome({ empresa, alvo, onClose, onDone }: { empresa: string; alvo: Alvo; onClose: () => void; onDone: (titulo: string) => void }) {
  const [nome, setNome] = useState(alvo.titulo)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const titulo = nome.trim()
  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!titulo || enviando) return
    if (titulo === alvo.titulo) return onClose()
    setEnviando(true)
    const r = await renomearDashboard(empresa, alvo.id, titulo)
    setEnviando(false)
    if (!r.ok) return setErro(textoDoErro(r.erro))
    onDone(titulo)
  }
  return (
    <form onSubmit={salvar} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Renomear dashboard</DialogTitle>
        <DialogDescription>O nome muda para todos da empresa e na página de quem tem o link.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="nome-do-dashboard">Nome</Label>
        <Input id="nome-do-dashboard" value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} autoFocus aria-invalid={!titulo || undefined} />
        {erro && (
          <p role="alert" className="text-xs text-destructive">
            {erro}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!titulo || enviando}>
          {enviando ? "Salvando…" : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ExcluirDialog({ empresa, alvo, onClose, onDone }: { empresa: string; alvo: Alvo | null; onClose: () => void; onDone: () => void }) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const excluir = async () => {
    if (!alvo || enviando) return
    setEnviando(true)
    const r = await excluirDashboard(empresa, alvo.id)
    setEnviando(false)
    if (!r.ok && r.erro !== "nao_encontrado") return setErro(textoDoErro(r.erro))
    setErro(null)
    onDone()
  }
  return (
    <Dialog
      open={!!alvo}
      onOpenChange={(o) => {
        if (!o) {
          setErro(null)
          onClose()
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Excluir “{alvo?.titulo}”?</DialogTitle>
          <DialogDescription>
            O dashboard sai para todos da empresa
            {alvo?.links ? `, e ${alvo.links === 1 ? "o link compartilhado para" : `os ${alvo.links} links compartilhados param`} de abrir` : ""}. Não dá para desfazer.
          </DialogDescription>
        </DialogHeader>
        {erro && (
          <p role="alert" className="text-xs text-destructive">
            {erro}
          </p>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={excluir} disabled={enviando}>
            {enviando ? "Excluindo…" : "Excluir"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * As versões de um personalizado (PD-210): cada salvar guarda a anterior, e as 10 últimas voltam com Restaurar. A de
 * agora vira versão, então dá para voltar atrás da restauração também.
 */
export function VersoesDialog({ empresa, alvo, onClose, onDone }: { empresa: string; alvo: Alvo | null; onClose: () => void; onDone: () => void }) {
  return (
    <Dialog open={!!alvo} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">{alvo && <ListaDeVersoes key={alvo.id} empresa={empresa} alvo={alvo} onClose={onClose} onDone={onDone} />}</DialogContent>
    </Dialog>
  )
}

const QUANDO = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })

function ListaDeVersoes({ empresa, alvo, onClose, onDone }: { empresa: string; alvo: Alvo; onClose: () => void; onDone: () => void }) {
  const { dados, erro, recarregar } = useVersoesDoDashboard(empresa, alvo.id)
  const [restaurando, setRestaurando] = useState<string | null>(null)
  const [falha, setFalha] = useState<string | null>(null)
  const restaurar = async (versao: string) => {
    setRestaurando(versao)
    setFalha(null)
    const r = await restaurarVersao(empresa, alvo.id, versao)
    setRestaurando(null)
    if (!r.ok) return setFalha(textoDoErro(r.erro, "Não foi possível restaurar agora. Tente de novo."))
    onDone()
  }
  return (
    <div className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Versões de {alvo.titulo}</DialogTitle>
        <DialogDescription>Cada vez que alguém salva, a versão anterior fica aqui (as 10 últimas). Restaurar troca o dashboard para todos e guarda a de agora.</DialogDescription>
      </DialogHeader>
      {erro ? (
        <p role="alert" className="text-sm">
          {textoDoErro(erro, "Não foi possível ler as versões agora.")}{" "}
          <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => void recarregar()}>
            Tentar de novo
          </button>
        </p>
      ) : !dados ? (
        <p className="text-sm text-muted-foreground" aria-busy>
          Lendo as versões…
        </p>
      ) : dados.versoes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ainda não há versão anterior: ela aparece depois da primeira vez que alguém salvar uma mudança.</p>
      ) : (
        <ul className="flex max-h-80 flex-col divide-y overflow-y-auto rounded-lg border" aria-label="Versões guardadas">
          {dados.versoes.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{v.titulo}</span>
                <span className="text-xs text-muted-foreground">
                  {QUANDO.format(new Date(v.salvaEm)).replace(".", "")} · {v.pecas} {v.pecas === 1 ? "peça" : "peças"}
                  {v.por ? ` · trocada por ${v.por}` : ""}
                </span>
              </span>
              <Button variant="outline" size="xs" disabled={!!restaurando} aria-busy={restaurando === v.id || undefined} onClick={() => void restaurar(v.id)}>
                {restaurando === v.id ? "Restaurando…" : "Restaurar"}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {falha && (
        <p role="alert" className="text-xs text-destructive">
          {falha}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose}>
          Fechar
        </Button>
      </DialogFooter>
    </div>
  )
}
