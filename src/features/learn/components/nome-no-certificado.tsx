import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { emitirCertificado, textoDoErro } from "@/lib/conta/conteudo"

/**
 * O certificado sai no nome do perfil, e a validação dele é pública: nunca com o e-mail (PD-094). Sem nome no perfil, a
 * pessoa escreve como o nome sai no certificado, e ele fica também no perfil.
 */
export function NomeNoCertificado({
  formacao,
  open,
  onOpenChange,
  onEmitido,
}: {
  formacao: { id: string; titulo: string }
  open: boolean
  onOpenChange: (v: boolean) => void
  onEmitido: () => Promise<void> | void
}) {
  const [nome, setNome] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const enviar = async () => {
    const n = nome.trim()
    if (!n) {
      setErro("Escreva o seu nome como deve sair no certificado.")
      return
    }
    setErro(null)
    setEnviando(true)
    const r = await emitirCertificado(formacao.id, n)
    setEnviando(false)
    if (!r.ok) {
      setErro(textoDoErro(r.erro))
      return
    }
    onOpenChange(false)
    await onEmitido()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v)
        if (!v) setErro(null)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Seu nome no certificado</DialogTitle>
          <DialogDescription>Você concluiu todas as aulas de {formacao.titulo}. O certificado sai com o nome que você escrever, e ele fica também no seu perfil.</DialogDescription>
        </DialogHeader>
        <form
          id="form-nome-certificado"
          noValidate
          className="flex flex-col gap-1.5 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            void enviar()
          }}
        >
          <Label htmlFor="nome-certificado">Nome completo</Label>
          <Input
            id="nome-certificado"
            value={nome}
            maxLength={120}
            autoComplete="name"
            autoFocus
            onChange={(e) => setNome(e.target.value)}
            aria-invalid={!!erro}
            aria-describedby={erro ? "nome-certificado-erro" : undefined}
          />
          {erro && (
            <span id="nome-certificado-erro" role="alert" className="text-xs text-destructive">
              {erro}
            </span>
          )}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Agora não
          </Button>
          <Button type="submit" form="form-nome-certificado" disabled={enviando}>
            Emitir certificado
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
