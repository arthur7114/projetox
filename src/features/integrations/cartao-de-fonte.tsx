import { CircleAlert } from "lucide-react"
import type { ReactNode } from "react"

import { StatusBadge } from "@/components/domain/status-badge"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { MiniLinha } from "@/components/widgets/mini-linha"
import type { Conexao, ResumoDaFonte } from "@/features/integrations/conexoes-dados"
import { frescorDa, rotuloDoEstado } from "@/features/integrations/estado-da-fonte"
import type { FonteDoCatalogo } from "@/features/integrations/fontes"
import { LogoDaFonte } from "@/features/integrations/logo-da-fonte"
import { formatar } from "@/lib/conta/metricas"
import { hojeEmBrasilia } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// O cartão de uma fonte em Integrações (PD-122 · PD-179): o logotipo real, o nome e o estado no topo, o que a fonte traz;
// ligada, a conta, o frescor (ou a falha, PD-055) com o sincronizar agora, o número dos últimos 30 dias com a minilinha
// e o que ela liga nas outras áreas; as ações no rodapé. Fonte sem conector: o mesmo cartão, quieto, com o logotipo em
// cinza e "Em breve", sem botão (PD-095).

/** Quanto do histórico já veio (do início escolhido até hoje), em %, na primeira sincronização. */
function progresso(c: Conexao): number | null {
  if (c.estado !== "primeira_sincronizacao" || !c.historicoDesde) return null
  const inicio = Date.parse(c.historicoDesde)
  const fim = Date.parse(hojeEmBrasilia())
  const ate = c.sincronizadaAte ? Date.parse(c.sincronizadaAte) : inicio
  if (!(fim > inicio)) return null
  return Math.max(2, Math.min(100, Math.round(((ate - inicio) / (fim - inicio)) * 100)))
}

const idDoTitulo = (f: FonteDoCatalogo) => `fonte-${f.nome.toLowerCase().replace(/\W+/g, "-")}`

/** O topo comum: logotipo, nome, o que traz e o estado à direita. */
function Topo({ fonte, apagado, estado }: { fonte: FonteDoCatalogo; apagado?: boolean; estado: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <LogoDaFonte nome={fonte.nome} apagado={apagado} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id={idDoTitulo(fonte)} className={cn(TIPO.tituloDoCartao, "truncate")}>
            {fonte.nome}
          </h3>
          {estado}
        </div>
        <p className={cn(TIPO.secundario, "line-clamp-2 text-muted-foreground")}>{fonte.traz}</p>
      </div>
    </div>
  )
}

export function CartaoDeFonte({
  fonte,
  conexao,
  resumo,
  emBreve,
  acoes,
  sincronizar,
  largo = false,
}: {
  fonte: FonteDoCatalogo
  conexao?: Conexao
  resumo?: ResumoDaFonte
  emBreve?: boolean
  acoes?: ReactNode
  /** O botão de sincronizar agora, ao lado do frescor (só com a fonte ativa e para quem administra). */
  sincronizar?: ReactNode
  /**
   * Sozinho na linha (a única fonte conectada): na área larga, a fonte à esquerda e o número dos últimos 30 dias à
   * direita, com a minilinha maior, em vez de um cartão estreito com a linha vazia ao lado.
   */
  largo?: boolean
}) {
  if (emBreve)
    return (
      <Card size="sm" role="group" aria-labelledby={idDoTitulo(fonte)} data-fonte={fonte.id ?? fonte.nome} className="h-full bg-card/70 shadow-none">
        <div className="px-4">
          <Topo fonte={fonte} apagado estado={<span className={cn(TIPO.meta, "shrink-0 text-muted-foreground")}>Em breve</span>} />
        </div>
      </Card>
    )

  const f = frescorDa(fonte, conexao)
  const pct = conexao ? progresso(conexao) : null
  const ligada = !!conexao && !["desconectada", "autorizada"].includes(conexao.estado)
  const ativa = conexao?.estado === "ativa"
  const importando = conexao?.estado === "primeira_sincronizacao"
  const falha = conexao?.estado === "erro" || conexao?.estado === "autorizacao_expirada"
  const emDuas = largo && !!resumo && ligada
  return (
    <Card size="sm" role="group" aria-labelledby={idDoTitulo(fonte)} data-fonte={fonte.id} className="h-full gap-0 py-0 shadow-e1 ring-0">
      <div className={cn("flex flex-1 flex-col gap-4 p-4", emDuas && "@3xl:grid @3xl:grid-cols-2 @3xl:content-start @3xl:gap-x-8 @3xl:p-5")}>
        <Topo fonte={fonte} estado={<StatusBadge status={rotuloDoEstado(conexao)} className="shrink-0" />} />

        {ligada || falha ? (
          <div className="flex flex-col gap-1.5">
            {f.conta && <span className={cn(TIPO.secundario, "font-medium break-words")}>{f.conta}</span>}
            {falha ? (
              // A falha toma o lugar do frescor (PD-055), num poço do tom: o que houve em tinta, a marca em vermelho.
              <p className={cn(TIPO.secundario, "flex items-start gap-2 rounded-lg bg-bad-subtle px-2.5 py-2 text-foreground")}>
                <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0 text-bad-mark" />
                <span>{f.linha}</span>
              </p>
            ) : (
              <div className="flex min-h-6 items-center gap-2">
                {ativa && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-good-mark" />}
                {importando && <BarrasDaMarca className="size-3.5" />}
                <span className={cn(TIPO.meta, "text-muted-foreground")}>{f.linha}</span>
                {sincronizar}
              </div>
            )}
            {pct !== null && <Progress value={pct} aria-label={`Histórico importado: ${pct}%`} className="mt-1" />}
          </div>
        ) : (
          // Desconectada (ou autorizada sem conta): a linha diz o que falta, em tinta quando é um passo a terminar.
          <p className={cn(TIPO.meta, f.atencao ? "text-foreground" : "text-muted-foreground")}>{f.linha}</p>
        )}

        {resumo && ligada && (
          // O número principal dos últimos 30 dias, com a minilinha da biblioteca de widgets (PD-104): a fonte entregando.
          <div className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-end gap-4 rounded-lg bg-muted/60 px-3 py-2.5", emDuas && "@3xl:col-start-2 @3xl:row-span-3 @3xl:row-start-1 @3xl:items-center @3xl:gap-6 @3xl:px-5 @3xl:py-4")}>
            <div className="flex flex-col gap-0.5">
              <NumeroQueRola valor={formatar(resumo.unidade, resumo.valor, conexao?.moeda ?? "BRL")} decimaisMenores className={cn(TIPO.kpiCompacto, emDuas && "@3xl:text-2xl/7")} />
              <span className={cn(TIPO.meta, "text-muted-foreground")}>{resumo.rotulo} nos últimos 30 dias</span>
            </div>
            <MiniLinha valores={resumo.serie} cor="var(--primary)" className={emDuas ? "@3xl:h-16" : undefined} />
          </div>
        )}

        <p className={cn(TIPO.meta, ligada ? "text-ink-2" : "text-muted-foreground")}>
          <span className="font-medium text-foreground">{ligada ? "Liga" : "Com ela"}:</span> {fonte.liga}
        </p>
      </div>

      {acoes && <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-border/70 px-4 py-3">{acoes}</div>}
    </Card>
  )
}

/** O cartão enquanto as conexões carregam: a mesma geometria, sem estado. */
export function CartaoCarregando() {
  return (
    <Card size="sm" aria-hidden className="h-full gap-0 py-0 shadow-e1 ring-0">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-start gap-3">
          <Skeleton className="size-10 rounded-lg" />
          <div className="flex flex-1 flex-col gap-2 pt-1">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3.5 w-full" />
          </div>
        </div>
        <Skeleton className="h-3.5 w-2/3" />
      </div>
      <div className="border-t border-border/70 px-4 py-3">
        <Skeleton className="h-6 w-20" />
      </div>
    </Card>
  )
}
