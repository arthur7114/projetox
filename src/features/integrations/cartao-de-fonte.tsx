import type { ReactNode } from "react"

import { StatusBadge } from "@/components/domain/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { MiniLinha } from "@/components/widgets/mini-linha"
import type { Conexao, ResumoDaFonte } from "@/features/integrations/conexoes-dados"
import { frescorDa, rotuloDoEstado } from "@/features/integrations/estado-da-fonte"
import type { FonteDoCatalogo } from "@/features/integrations/fontes"
import { formatar } from "@/lib/conta/metricas"
import { hojeEmBrasilia } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"

// O cartão de uma fonte em Integrações (PD-122): nome e estado no topo, o que a fonte traz, a conta e o frescor (ou a
// falha, PD-055), a barra da importação do histórico, o que ela liga nas outras áreas e as ações. Fonte sem conector:
// o mesmo cartão, quieto, com "Em breve" e sem botão (PD-095).

/** Quanto do histórico já veio (do início escolhido até hoje), em %, na primeira sincronização. */
function progresso(c: Conexao): number | null {
  if (c.estado !== "primeira_sincronizacao" || !c.historicoDesde) return null
  const inicio = Date.parse(c.historicoDesde)
  const fim = Date.parse(hojeEmBrasilia())
  const ate = c.sincronizadaAte ? Date.parse(c.sincronizadaAte) : inicio
  if (!(fim > inicio)) return null
  return Math.max(2, Math.min(100, Math.round(((ate - inicio) / (fim - inicio)) * 100)))
}

export function CartaoDeFonte({ fonte, conexao, resumo, emBreve, carregando, acoes }: { fonte: FonteDoCatalogo; conexao?: Conexao; resumo?: ResumoDaFonte; emBreve?: boolean; carregando?: boolean; acoes?: ReactNode }) {
  const titulo = `fonte-${fonte.nome.toLowerCase().replace(/\W+/g, "-")}`
  if (emBreve)
    return (
      <Card size="sm" role="group" className="h-full bg-muted/30 ring-foreground/5" aria-labelledby={titulo} data-fonte={fonte.id ?? fonte.nome}>
        <CardContent className="flex h-full flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id={titulo} className="font-medium">
              {fonte.nome}
            </h3>
            <span className="text-xs text-muted-foreground">Em breve</span>
          </div>
          <p className="text-xs text-muted-foreground">{fonte.traz}</p>
        </CardContent>
      </Card>
    )

  const f = frescorDa(fonte, conexao)
  const pct = conexao ? progresso(conexao) : null
  const ligada = !!conexao && !["desconectada", "autorizada"].includes(conexao.estado)
  return (
    <Card size="sm" role="group" className={cn("h-full", f.atencao && "ring-destructive/30")} aria-labelledby={titulo} data-fonte={fonte.id}>
      <CardContent className="flex h-full flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 id={titulo} className="font-medium">
              {fonte.nome}
            </h3>
            <p className="text-xs text-muted-foreground">{fonte.traz}</p>
          </div>
          {!carregando && <StatusBadge status={rotuloDoEstado(conexao)} className="shrink-0" />}
        </div>

        {!carregando && (
          <div className="flex flex-col gap-1.5 text-xs">
            {f.conta && <span className="font-medium break-words text-foreground">{f.conta}</span>}
            <span className={cn(f.atencao ? "text-foreground" : "text-muted-foreground")}>{f.linha}</span>
            {pct !== null && <Progress value={pct} aria-label={`Histórico importado: ${pct}%`} className="mt-1" />}
          </div>
        )}

        {resumo && ligada && (
          // O número principal dos últimos 30 dias, com a minilinha da biblioteca de widgets (PD-104): a fonte entregando.
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-4 rounded-lg bg-muted/40 px-3 py-2.5">
            <div className="flex flex-col">
              <span className="font-display text-lg leading-tight font-semibold tabular-nums">{formatar(resumo.unidade, resumo.valor, conexao?.moeda ?? "BRL")}</span>
              <span className="text-xs text-muted-foreground">{resumo.rotulo} nos últimos 30 dias</span>
            </div>
            <MiniLinha valores={resumo.serie} />
          </div>
        )}

        <p className={cn("text-xs", ligada ? "text-foreground" : "text-muted-foreground")}>
          <span className="font-medium">{ligada ? "Liga" : "Com ela"}:</span> {fonte.liga}
        </p>

        {acoes && <div className="mt-auto flex flex-wrap gap-1.5 pt-1">{acoes}</div>}
      </CardContent>
    </Card>
  )
}
