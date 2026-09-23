import { useState } from "react"

import { useCredits } from "@/app/use-credits"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { fmt } from "@/lib/format"
import { creditos, PACOTES, precoPorCredito, type Pacote } from "@/mocks/credits"
import { PLANO } from "@/mocks/team"

const int = new Intl.NumberFormat("pt-BR")

/**
 * Comprar créditos (PD-057 · PRD § 22 "Permitir compra de créditos" e "Registrar recargas"): um pacote, com o preço
 * da PD-059 (R$ 0,50 o crédito no pacote de 100, mais barato nos maiores). Entra na hora, vira recarga no histórico
 * com o valor pago e passa para o mês seguinte.
 */
export function BuyCreditsDialog({ open, onOpenChange, onBought }: { open: boolean; onOpenChange: (v: boolean) => void; onBought: (pacote: Pacote, saldo: number) => void }) {
  const { saldo, comprar } = useCredits()
  const [escolha, setEscolha] = useState(String(PACOTES[0].creditos))
  const pacote = PACOTES.find((p) => String(p.creditos) === escolha) ?? PACOTES[0]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Comprar créditos de IA</DialogTitle>
          <DialogDescription>
            Entram na hora e passam para o mês seguinte. Saldo atual: {creditos(saldo.total)}.
          </DialogDescription>
        </DialogHeader>
        <RadioGroup value={escolha} onValueChange={(v) => setEscolha(String(v))} aria-label="Pacote de créditos" className="gap-0 divide-y divide-border/70 rounded-xl border">
          {PACOTES.map((p) => {
            const id = `pacote-${p.creditos}`
            return (
              <div key={p.creditos} className="flex items-start gap-3 px-4 py-3">
                <RadioGroupItem value={String(p.creditos)} id={id} aria-describedby={`${id}-nota`} className="mt-0.5" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  {/* O preço fica no rótulo, à direita: o nome acessível da opção já diz quanto custa. */}
                  <Label htmlFor={id} className="flex items-baseline justify-between gap-4 leading-snug">
                    {creditos(p.creditos)}
                    <span className="tabular-nums">{fmt.brl(p.preco)}</span>
                  </Label>
                  <span id={`${id}-nota`} className="text-xs text-muted-foreground tabular-nums">
                    {fmt.brlCentavos(precoPorCredito(p))} por crédito. O saldo passa a {int.format(saldo.total + p.creditos)}.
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
              comprar(pacote)
              onBought(pacote, saldo.total + pacote.creditos)
            }}
          >
            Comprar {creditos(pacote.creditos)} por {fmt.brl(pacote.preco)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
