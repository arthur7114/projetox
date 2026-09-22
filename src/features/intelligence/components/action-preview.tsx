import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { estimateImpact, parseDaily } from "@/lib/adjust-impact"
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
  const [tentouRegistrar, setTentouRegistrar] = useState(false)
  const numeric = adjust.kind !== "pause"
  const valor = numeric ? parseDaily(proposed) : null
  // O campo aceita "R$ 420/dia" ou "420"; o que invalida é não haver número, ou não sobrar orçamento.
  const erro = !numeric ? null : valor === null ? `Informe um valor com número (ex.: ${adjust.proposed}).` : valor < 0 ? "O orçamento não pode ser negativo." : null
  // O impacto é recalculado a cada tecla a partir do que a pessoa propõe (PD-034).
  const impacto = erro ? null : estimateImpact(adjust.model, valor ?? adjust.model.currentDaily, adjust.kind)

  return (
    <>
      <DialogHeader>
        <DialogTitle>{adjust.label} · prévia</DialogTitle>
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
              id="valor-proposto"
              value={proposed}
              onChange={(e) => setProposed(e.target.value)}
              inputMode="numeric"
              aria-label="Valor proposto"
              aria-invalid={!!erro && tentouRegistrar}
              aria-describedby={erro && tentouRegistrar ? "proposed-error" : undefined}
              className="h-8 max-w-48 tabular-nums"
            />
          ) : (
            <span className="font-medium">{adjust.proposed}</span>
          )}
          {erro && tentouRegistrar && (
            <span id="proposed-error" className="mt-1 block text-xs text-destructive">
              {erro}
            </span>
          )}
        </dd>
        {/* Duas naturezas, ditas separadamente: o investimento é conta, o resultado é projeção (PD-016). */}
        <dt className="text-muted-foreground">Investimento</dt>
        <dd className="font-medium tabular-nums">{impacto ? impacto.spend : "—"}</dd>
        {/* Ritmo da conta (B1): o fechamento do mês é conta, e diz se o ajuste resolve o estouro ou só reduz. */}
        {adjust.model.month && (
          <>
            <dt className="text-muted-foreground">Fechamento</dt>
            <dd className="tabular-nums">{impacto?.monthEnd ?? "—"}</dd>
          </>
        )}
        {impacto?.outcome && (
          <>
            <dt className="text-muted-foreground">Efeito estimado</dt>
            <dd className="flex flex-col gap-0.5">
              <span className="tabular-nums">{impacto.outcome}</span>
              <span className="text-xs text-muted-foreground">projeção da IA sobre o histórico, não um resultado medido</span>
            </dd>
          </>
        )}
      </dl>
      <DialogFooter>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        {/* Sempre habilitado: desabilitar tira o botão da ordem de Tab e não diz o que falta. */}
        <Button
          onClick={() => {
            setTentouRegistrar(true)
            if (erro) {
              document.getElementById("valor-proposto")?.focus()
              return
            }
            onConfirm(proposed)
          }}
        >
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
