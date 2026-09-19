import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { IntelligenceItem } from "@/mocks/intelligence"

type Adjust = NonNullable<IntelligenceItem["actions"]["adjust"]>

// Action Preview como camada sobre o Insight Detail (Decision log 04.1): estado atual → mudança proposta → confirmar → registro.
// Mock: nada é enviado às plataformas; a confirmação só registra no histórico local.
export function ActionPreview({ adjust, open, onOpenChange, onConfirm }: { adjust: Adjust; open: boolean; onOpenChange: (v: boolean) => void; onConfirm: (proposed: string) => void }) {
  const [proposed, setProposed] = useState(adjust.proposed)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Action Preview · {adjust.label}</DialogTitle>
          <DialogDescription>Nada muda na plataforma sem a sua confirmação. A ação fica registrada no histórico do item.</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-sm">
          <dt className="text-muted-foreground">Estado atual</dt>
          <dd className="font-medium tabular-nums">{adjust.current}</dd>
          <dt className="text-muted-foreground">Proposta</dt>
          <dd>
            {adjust.kind === "pause" ? (
              <span className="font-medium">{adjust.proposed}</span>
            ) : (
              <Input value={proposed} onChange={(e) => setProposed(e.target.value)} aria-label="Valor proposto" className="h-8 max-w-48 tabular-nums" />
            )}
          </dd>
          <dt className="text-muted-foreground">Impacto estimado</dt>
          <dd className="text-muted-foreground">{adjust.impact}</dd>
        </dl>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={() => { onConfirm(proposed); onOpenChange(false) }}>Confirmar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
