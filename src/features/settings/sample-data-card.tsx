import { RotateCcw } from "lucide-react"
import { useState } from "react"

import type { FailureKind } from "@/app/connections-context"
import { useConnections } from "@/app/use-connections"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { clearState } from "@/lib/persist"
import { activeCompany } from "@/mocks/companies"

const TIPOS: { id: FailureKind; label: string }[] = [
  { id: "Autorização expirada", label: "Autorização expirada" },
  { id: "Erro", label: "Erro de sincronização" },
]
const tipoLabel = (id: FailureKind) => TIPOS.find((t) => t.id === id)?.label ?? id

/**
 * Dados de exemplo (PD-036 · PD-046): o único lugar da interface que diz que os dados são de exemplo. Restaurar volta
 * ao seed; Simular falha (Q43 B · PD-055) tira do ar uma fonte ativa da empresa, e a plataforma reage como a qualquer
 * fonte fora do ar: lacunas nas telas, aviso no sino e, em Integrações, a explicação com a ação que resolve.
 */
export function SampleDataCard() {
  const { connections, simulateFailure } = useConnections()
  // Restaurar é a única ação sem volta do protótipo: confirma dizendo o que se perde (DESIGN.md › Row actions).
  const [restaurar, setRestaurar] = useState(false)
  const restaurarAgora = () => {
    clearState()
    window.location.assign("/")
  }

  const ativas = connections.filter((c) => c.status === "Ativa")
  const [fonte, setFonte] = useState("")
  // A fonte que falhou sai da lista; a escolha passa à primeira que segue ativa.
  const escolhida = ativas.find((c) => c.id === fonte) ?? ativas[0]
  const [tipo, setTipo] = useState<FailureKind>("Autorização expirada")
  const simular = () => {
    if (!escolhida) return
    simulateFailure(escolhida.id, tipo)
    // Sem outra fonte ativa o formulário some com o botão: o foco fica no título da seção.
    if (ativas.length === 1) requestAnimationFrame(() => document.getElementById("simular-falha")?.focus())
  }

  return (
    <>
      <Card className="mt-4">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="flex max-w-prose flex-col gap-1">
              <h2 className="text-sm font-semibold tracking-tight">Dados de exemplo</h2>
              <p className="text-muted-foreground">O que você cria e altera fica salvo neste navegador. Restaurar volta aos dados de exemplo das duas empresas.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setRestaurar(true)}>
              <RotateCcw data-icon="inline-start" />
              Restaurar dados de exemplo
            </Button>
          </div>

          <Separator />

          <section aria-labelledby="simular-falha" className="flex flex-col gap-3">
            <div className="flex max-w-prose flex-col gap-1">
              <h3 id="simular-falha" tabIndex={-1} className="rounded-sm text-sm font-semibold tracking-tight">
                Simular falha
              </h3>
              <p className="text-muted-foreground">
                Uma fonte da {activeCompany.name} sai do ar como numa falha real. Integrações mostra como resolver.
              </p>
            </div>
            {escolhida ? (
              <form
                className="flex flex-wrap items-end gap-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  simular()
                }}
              >
                <div className="flex w-full flex-col gap-1.5 sm:w-auto">
                  <Label htmlFor="falha-fonte" className="text-muted-foreground">
                    Fonte
                  </Label>
                  <Select value={escolhida.id} onValueChange={(v) => setFonte(String(v ?? ""))}>
                    <SelectTrigger id="falha-fonte" className="w-full sm:w-44">
                      <SelectValue>{(v: string) => ativas.find((c) => c.id === v)?.name ?? v}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {ativas.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex w-full flex-col gap-1.5 sm:w-auto">
                  <Label htmlFor="falha-tipo" className="text-muted-foreground">
                    Tipo
                  </Label>
                  <Select value={tipo} onValueChange={(v) => setTipo((v as FailureKind) ?? "Autorização expirada")}>
                    <SelectTrigger id="falha-tipo" className="w-full sm:w-56">
                      <SelectValue>{(v: FailureKind) => tipoLabel(v)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {TIPOS.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" variant="outline">
                  Simular
                </Button>
              </form>
            ) : (
              <p className="text-muted-foreground">Nenhuma fonte ativa na {activeCompany.name}.</p>
            )}
          </section>
        </CardContent>
      </Card>

      <Dialog open={restaurar} onOpenChange={setRestaurar}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Restaurar dados de exemplo?</DialogTitle>
            <DialogDescription>Apaga o que foi criado ou alterado nas duas empresas, inclusive o progresso nas formações. Não dá para desfazer.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRestaurar(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={restaurarAgora}>
              Restaurar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
