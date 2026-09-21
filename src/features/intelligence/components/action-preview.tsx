import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { IntelligenceItem } from "@/mocks/intelligence"

type Adjust = NonNullable<IntelligenceItem["actions"]["adjust"]>

function PreviewBody({
  adjust,
  source,
  onCancel,
  onConfirm,
}: {
  adjust: Adjust
  source: string
  onCancel: () => void
  onConfirm: (proposed: string) => void
}) {
  // Estado local remontado a cada abertura (ver `key` abaixo): cancelar descarta a edição,
  // em vez de guardar um valor abandonado para o próximo registro.
  const [proposed, setProposed] = useState(adjust.proposed)
  const numeric = adjust.kind !== "pause"
  const invalid = numeric && !/\d/.test(proposed)

  return (
    <>
      <DialogHeader>
        <DialogTitle>{adjust.label} · preview</DialogTitle>
        <DialogDescription>
          Esta ação <strong className="font-medium text-foreground">não é enviada ao {source}</strong>. Confirmar registra a decisão no histórico do item.
        </DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-sm">
        <dt className="text-muted-foreground">Estado atual</dt>
        <dd className="font-medium tabular-nums">{adjust.current}</dd>
        <dt className="text-muted-foreground">Proposta</dt>
        <dd>
          {numeric ? (
            <Input
              value={proposed}
              onChange={(e) => setProposed(e.target.value)}
              inputMode="numeric"
              aria-label="Valor proposto"
              aria-invalid={invalid}
              aria-describedby={invalid ? "proposed-error" : undefined}
              className="h-8 max-w-48 tabular-nums"
            />
          ) : (
            <span className="font-medium">{adjust.proposed}</span>
          )}
          {invalid && (
            <span id="proposed-error" className="mt-1 block text-xs text-destructive">
              Informe um valor com número (ex.: {adjust.proposed}).
            </span>
          )}
        </dd>
        <dt className="text-muted-foreground">Impacto estimado</dt>
        <dd className="flex flex-col gap-0.5">
          <span className="text-muted-foreground">{adjust.impact}</span>
          {/* Impacto é projeção, não medição: dizer isso é parte da honestidade do produto (PD-016). */}
          <span className="text-xs text-muted-foreground">projeção da IA sobre o histórico, não um resultado medido</span>
        </dd>
      </dl>
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button disabled={invalid} onClick={() => onConfirm(proposed)}>
          Registrar decisão
        </Button>
      </DialogFooter>
    </>
  )
}

// Action Preview como camada sobre o Insight Detail (Decision log 04.1).
// Regra do produto: **nada é enviado à plataforma**, nem antes nem depois de confirmar — a confirmação
// registra a decisão no histórico do item. A copy diz isso ANTES do clique, não depois.
export function ActionPreview({
  adjust,
  source,
  open,
  onOpenChange,
  onConfirm,
}: {
  adjust: Adjust
  /** Plataforma citada na frase de honestidade (Meta Ads · Google Ads · Shopify). */
  source: string
  open: boolean
  onOpenChange: (v: boolean) => void
  onConfirm: (proposed: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" aria-modal="true">
        {open && (
          <PreviewBody
            key={String(open)}
            adjust={adjust}
            source={source}
            onCancel={() => onOpenChange(false)}
            onConfirm={(p) => {
              onConfirm(p)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
