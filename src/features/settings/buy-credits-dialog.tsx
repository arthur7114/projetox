import { useState } from "react"

import { useCredits } from "@/app/use-credits"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { creditos, PACOTES } from "@/mocks/credits"
import { PLANO } from "@/mocks/team"

const int = new Intl.NumberFormat("pt-BR")

/**
 * Comprar créditos (PD-057 · PRD § 22 "Permitir compra de créditos" e "Registrar recargas"): um pacote, sem preço
 * (o PRD deixa o preço dos pacotes em aberto). Entra na hora, vira recarga no histórico e passa para o mês seguinte.
 */
export function BuyCreditsDialog({ open, onOpenChange, onBought }: { open: boolean; onOpenChange: (v: boolean) => void; onBought: (pacote: number, saldo: number) => void }) {
  const { saldo, comprar } = useCredits()
  const [pacote, setPacote] = useState(String(PACOTES[0]))
  const n = Number(pacote)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Comprar créditos de IA</DialogTitle>
          <DialogDescription>
            Entram na hora e passam para o mês seguinte. Saldo atual: {creditos(saldo.total)}.
          </DialogDescription>
        </DialogHeader>
        <RadioGroup value={pacote} onValueChange={(v) => setPacote(String(v))} aria-label="Pacote de créditos" className="gap-0 divide-y divide-border/70 rounded-xl border">
          {PACOTES.map((p) => {
            const id = `pacote-${p}`
            return (
              <div key={p} className="flex items-start gap-3 px-4 py-3">
                <RadioGroupItem value={String(p)} id={id} aria-describedby={`${id}-nota`} className="mt-0.5" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <Label htmlFor={id} className="leading-snug">
                    {creditos(p)}
                  </Label>
                  <span id={`${id}-nota`} className="text-xs text-muted-foreground tabular-nums">
                    O saldo passa a {int.format(saldo.total + p)}.
                  </span>
                </span>
              </div>
            )
          })}
        </RadioGroup>
        <p className="text-xs text-muted-foreground">O valor entra na fatura do plano {PLANO.nome}.</p>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              comprar(n)
              onBought(n, saldo.total + n)
            }}
          >
            Comprar {creditos(n)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
