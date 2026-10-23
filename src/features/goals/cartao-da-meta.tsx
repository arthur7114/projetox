import { m } from "motion/react"
import { MoreHorizontal, Star } from "lucide-react"

import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { atrasoDaCascata, CURVA, DURACAO } from "@/components/movimento/tokens"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { formatar, type DefinicaoDaMetrica, type LeituraDaMeta } from "@/lib/conta/metricas"
import type { GoalStatus } from "@/lib/goal-status"
import { TIPO } from "@/styles/tipo"

// O cartão de uma meta (direção visual › Metas · PD-171): o nome, o valor do mês em Poppins (rolando na entrada), o
// alvo, a régua (Goal Ruler, DESIGN.md) e o status em cor, forma e palavra. Na entrada a barra cresce da esquerda e o
// número rola (600 ms, PD-163). Substitui a tabela e o widget de progresso: o cartão diz as duas coisas.

/** A marca do status na régua (≥ 3:1 no papel · PD-162). */
const MARCA: Record<GoalStatus, string> = { "on-track": "var(--good-mark)", "at-risk": "var(--warn-mark)", below: "var(--bad-mark)" }

/** O alvo fica a 2/3 do trilho; o que passa dele vai à direita do traço, até 1,5× (DESIGN.md › Goal Ruler). */
const ALVO = 2 / 3
const naRegua = (razao: number) => Math.max(0, Math.min(1.5, razao)) * ALVO * 100

/**
 * A régua da meta: o trilho, o traço do alvo e a barra do valor na mesma escala para toda métrica (valor ÷ alvo · PD-047).
 * Nas cumulativas, a barra cheia é o que já acumulou e a pontilhada vai até a projeção do mês (o ritmo).
 */
function Regua({ i, atual, projecao, alvo, status, rotulo }: { i: number; atual: number | null; projecao: number | null; alvo: number; status: GoalStatus | null; rotulo: string }) {
  const cor = status ? MARCA[status] : "var(--neutral-mark)"
  const feito = atual === null ? 0 : naRegua(atual / alvo)
  const ate = projecao === null ? null : naRegua(projecao / alvo)
  const entrada = { duration: DURACAO.dado, ease: CURVA.chegada, delay: atrasoDaCascata(i) + 0.1 }
  return (
    <div role="img" aria-label={rotulo} className="relative h-1.5 w-full rounded-full bg-muted">
      {ate !== null && ate > feito && (
        <m.div
          aria-hidden
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${ate}%`, originX: 0, backgroundImage: `repeating-linear-gradient(90deg, ${cor} 0 3px, transparent 3px 6px)` }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ ...entrada, delay: entrada.delay + 0.2 }}
        />
      )}
      {feito > 0 && (
        <m.div aria-hidden className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(feito, 2)}%`, originX: 0, backgroundColor: cor }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={entrada} />
      )}
      <span aria-hidden className="absolute -top-1 h-3.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground/70" style={{ left: `${ALVO * 100}%` }} />
    </div>
  )
}

export function CartaoDaMeta({
  i,
  def,
  alvo,
  atual,
  leitura,
  moeda,
  onEditar,
  onExcluir,
  principal = false,
  onTornarPrincipal,
  onVerNoDesempenho,
}: {
  /** A posição na grade (a cascata da entrada). */
  i: number
  def: DefinicaoDaMetrica
  alvo: number
  atual: number | null
  leitura: LeituraDaMeta | null
  moeda: string
  onEditar: () => void
  onExcluir: () => void
  /** A meta Principal do mês (PD-213): a estrela ao lado do nome; é ela que puxa a cascata. */
  principal?: boolean
  /** Sem a função, o cartão não oferece (a meta por recorte não puxa visual). */
  onTornarPrincipal?: () => void
  onVerNoDesempenho?: () => void
}) {
  const nome = def.meta ?? def.rotulo
  const valor = formatar(def.unidade, atual, moeda)
  const alvoTexto = formatar(def.unidade, alvo, moeda)
  return (
    <m.li className="min-w-0" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DURACAO.enfase, ease: CURVA.chegada, delay: atrasoDaCascata(i) }}>
      <Card size="sm" className="h-full">
        <CardContent className="flex h-full flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[13px]/[18px] font-medium text-muted-foreground">
              <span className="truncate">{nome}</span>
              {principal && (
                <span className="flex shrink-0 items-center gap-1 text-foreground">
                  <Star aria-hidden className="size-3 fill-current" />
                  <span className="text-xs">Principal</span>
                </span>
              )}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" className="-mt-1 -mr-1.5 text-muted-foreground" aria-label={`Ações da meta de ${nome}`} />}>
                <MoreHorizontal />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onEditar}>Editar</DropdownMenuItem>
                {onTornarPrincipal && !principal && <DropdownMenuItem onClick={onTornarPrincipal}>Tornar principal</DropdownMenuItem>}
                {onVerNoDesempenho && <DropdownMenuItem onClick={onVerNoDesempenho}>Ver no Desempenho</DropdownMenuItem>}
                <DropdownMenuItem onClick={onExcluir}>Excluir</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="flex flex-col gap-1">
            <NumeroQueRola valor={valor} className={TIPO.kpi} decimaisMenores={def.unidade === "brl"} />
            <span className="text-xs text-muted-foreground tabular-nums">{leitura?.alvo ?? `${def.id === "spend" ? "orçamento" : "meta"} ${alvoTexto}`}</span>
          </div>
          <Regua i={i} atual={atual} projecao={leitura?.projecao ?? null} alvo={alvo} status={leitura?.status ?? null} rotulo={`${valor} de ${alvoTexto}`} />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            {leitura ? (
              <>
                <GoalStatusPill status={leitura.status} label={leitura.rotulo} />
                <span className="text-ink-2 tabular-nums">{leitura.leitura}</span>
              </>
            ) : (
              <span className="text-muted-foreground">Sem dado ainda</span>
            )}
          </div>
        </CardContent>
      </Card>
    </m.li>
  )
}

/** A grade dos cartões: 4 colunas a partir de 1280 px, 2 no tablet, 1 no celular. */
export const GRADE_DAS_METAS = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"

/** O esqueleto da grade, na geometria do cartão. */
export function EsqueletoDasMetas() {
  return (
    <div className={GRADE_DAS_METAS} aria-busy aria-label="Carregando as metas">
      {[0, 1, 2, 3].map((n) => (
        <Card key={n} size="sm" className="h-44 px-4">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-1.5 w-full rounded-full" />
          <Skeleton className="h-3 w-32" />
        </Card>
      ))}
    </div>
  )
}
