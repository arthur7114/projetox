import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TIPOS_DE_CAMPANHA, type TipoDeCampanha } from "@/lib/conta/dashboards"
import { salvarResultadosPorTipo, useResultadosPorTipo, type EventoDoTipo } from "@/lib/conta/metricas-da-empresa"
import { TIPO } from "@/styles/tipo"

// O resultado por tipo de campanha (PD-213 · L-022 · Dados da empresa › Resultado e conversões): o que cada tipo conta.
// O total da conta segue com o resultado da conta (somar compra com lead não fecha); a linha da campanha de um tipo com
// outro resultado, no Desempenho, mostra o dela numa nota e "—" no custo por resultado. Só o Administrador muda.

const EVENTOS: { id: EventoDoTipo; rotulo: string }[] = [
  { id: "conta", rotulo: "O da conta" },
  { id: "compra", rotulo: "Compra" },
  { id: "lead", rotulo: "Lead" },
  { id: "conversa", rotulo: "Conversa" },
  { id: "nenhum", rotulo: "Nenhum (não busca resultado)" },
]
const DA_CONTA = { compra: "a compra", lead: "o lead", conversa: "a conversa" } as const

export function ResultadoPorTipo({ empresa, administrador, avisar }: { empresa: string; administrador: boolean; avisar: (texto: string) => void }) {
  const { dados, erro, recarregar } = useResultadosPorTipo(empresa)
  const [rascunho, setRascunho] = useState<Partial<Record<TipoDeCampanha, EventoDoTipo>>>({})
  const [salvando, setSalvando] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const mudou = Object.keys(rascunho).length > 0

  const salvar = async () => {
    setSalvando(true)
    setFalha(null)
    const r = await salvarResultadosPorTipo(empresa, rascunho)
    setSalvando(false)
    if (!r.ok) return setFalha(r.erro === "sem_permissao" ? "Só o Administrador da empresa muda o resultado." : "Não foi possível salvar agora. Tente de novo.")
    setRascunho({})
    await recarregar()
    avisar("Resultado por tipo salvo. A tabela do Desempenho passa a mostrar o de cada campanha.")
  }

  return (
    <Card className="shadow-e1 ring-0">
      <CardContent className="flex flex-col gap-4">
        <div className="flex max-w-2xl flex-col gap-1">
          <h2 className={TIPO.secao}>Por tipo de campanha</h2>
          <p className="text-sm text-muted-foreground">
            O que cada tipo de campanha conta. O total da conta segue com {dados ? DA_CONTA[dados.conta] : "o resultado da conta"}; no Desempenho, a campanha de um tipo com outro resultado mostra o
            dela numa nota, e o custo por resultado fica em branco.
          </p>
        </div>
        {!dados ? (
          erro ? (
            <p role="alert" className="text-sm">
              Não foi possível ler o resultado por tipo agora.{" "}
              <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => void recarregar()}>
                Tentar de novo
              </button>
            </p>
          ) : (
            <Skeleton className="h-40 w-full rounded-xl" />
          )
        ) : (
          <Table aria-label="Resultado por tipo de campanha" className="table-fixed">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Tipo de campanha</TableHead>
                <TableHead className="w-64">Conta como resultado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {TIPOS_DE_CAMPANHA.map((t) => {
                const valor = rascunho[t.id] ?? dados.tipos[t.id]
                return (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.rotulo}</TableCell>
                    <TableCell>
                      <Select value={valor} disabled={!administrador} onValueChange={(v) => setRascunho((r) => ({ ...r, [t.id]: (v ?? "conta") as EventoDoTipo }))}>
                        <SelectTrigger size="sm" aria-label={`Resultado de ${t.rotulo}`} className="w-full">
                          <SelectValue>{(v: string) => EVENTOS.find((e) => e.id === v)?.rotulo ?? v}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {EVENTOS.map((e) => (
                            <SelectItem key={e.id} value={e.id}>
                              {e.rotulo}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
        {administrador ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={() => void salvar()} disabled={salvando || !mudou} aria-busy={salvando || undefined}>
              {salvando ? "Salvando…" : "Salvar o resultado por tipo"}
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Só o Administrador da empresa muda o resultado por tipo.</p>
        )}
        {falha && (
          <p role="alert" className="text-xs text-destructive">
            {falha}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
