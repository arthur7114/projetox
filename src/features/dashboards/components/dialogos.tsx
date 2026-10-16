import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { textoDoErro } from "@/features/dashboards/textos"
import { excluirDashboard, renomearDashboard } from "@/lib/conta/dashboards"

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
