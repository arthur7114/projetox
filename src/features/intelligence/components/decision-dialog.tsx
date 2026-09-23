import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { verificationOf } from "@/lib/verification"
import { platformOf, type IntelligenceItem } from "@/mocks/intelligence"

/**
 * "Registrar decisão" para qualquer achado com recomendação (PD-031 ampliada · 2026-09-22).
 * Antes só os achados com ajuste de orçamento ou pausa chegavam a "decidido"; o de maior severidade
 * do seed (CVR do Vestido Midi Linho, fricção no pagamento) só podia ser ignorado, adiado ou
 * resolvido — a decisão real ("vou revisar o frete") não tinha onde ficar.
 */
function Body({ item, followUp, onCancel, onConfirm }: { item: IntelligenceItem; followUp: string; onCancel: () => void; onConfirm: (text: string) => void }) {
  const [text, setText] = useState(item.recommendation?.text ?? "")
  const [erro, setErro] = useState(false)
  return (
    <>
      <DialogHeader>
        <DialogTitle>Registrar decisão</DialogTitle>
        {/* A mesma frase da prévia do ajuste: uma garantia, onde ela decide algo. */}
        <DialogDescription>
          Registrar guarda a decisão no histórico do achado. Nada muda em <strong className="font-medium text-foreground">{platformOf(item.source)}</strong>.
        </DialogDescription>
      </DialogHeader>
      <form
        id="form-decisao"
        noValidate
        className="flex flex-col gap-4 text-sm"
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim()) {
            setErro(true)
            document.getElementById("decisao-texto")?.focus()
            return
          }
          onConfirm(text.trim())
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="decisao-texto">O que foi decidido</Label>
          <Textarea
            id="decisao-texto"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            autoFocus
            aria-invalid={erro && !text.trim()}
            aria-describedby={erro && !text.trim() ? "decisao-erro" : "decisao-dica"}
          />
          {erro && !text.trim() ? (
            <span id="decisao-erro" className="text-xs text-destructive">
              Escreva o que foi decidido.
            </span>
          ) : (
            <span id="decisao-dica" className="text-xs text-muted-foreground">
              Preenchido com a recomendação. Ajuste para o que você vai fazer.
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1 rounded-lg bg-muted/60 px-3 py-2.5">
          <span className="text-xs font-medium text-muted-foreground">Verificação em {followUp}</span>
          <span className="font-medium tabular-nums">{verificationOf(item)}</span>
          <span className="text-xs text-muted-foreground">Dentro do limite, o achado se resolve. Fora dele, volta para Precisa de ação.</span>
        </div>
      </form>
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" form="form-decisao">
          Registrar decisão
        </Button>
      </DialogFooter>
    </>
  )
}

export function DecisionDialog({
  item,
  followUp,
  open,
  onOpenChange,
  onConfirm,
}: {
  item: IntelligenceItem
  followUp: string
  open: boolean
  onOpenChange: (v: boolean) => void
  onConfirm: (text: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {open && (
          <Body
            item={item}
            followUp={followUp}
            onCancel={() => onOpenChange(false)}
            onConfirm={(t) => {
              onConfirm(t)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
