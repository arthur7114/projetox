import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react"
import { Link } from "react-router"

import { formatar, variacao } from "@shared/widgets/calculos"
import { resumoDoWidget } from "@shared/widgets/resumo"
import type { Tom, WidgetDo } from "@shared/widgets/esquema"
import { GoalMark } from "@/components/domain/goal-mark"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { Card, CardContent } from "@/components/ui/card"
import { MiniLinha } from "@/components/widgets/mini-linha"
import { effectiveTarget, goalStatus, goalStatusLabel, type GoalStatus } from "@/lib/goal-status"
import { TIPO } from "@/styles/tipo"
import { cn } from "@/lib/utils"

// Um número grande do Início (PD-136 · PD-164 · direção visual de 20/10 › 3.3): o rótulo, o valor em Poppins 28 que rola
// na entrada e ao trocar o período, a variação numa tag do tom (a cor pelo "melhor" da métrica, nunca pelo sinal), a
// minilinha dos dias e a meta numa linha própria, com a marca, a palavra e o alvo escrito (defeito 13 de 19/10). O
// cartão inteiro leva ao Desempenho na métrica: no hover sobe 2 px, ganha a sombra de nível 2 e mostra a seta.

const TAG: Record<Tom, string> = {
  bom: "bg-good-subtle text-good",
  ruim: "bg-bad-subtle text-bad",
  atencao: "bg-warn-subtle text-warn-strong",
  neutro: "bg-muted text-ink-2",
}
const TEXTO_DO_STATUS: Record<GoalStatus, string> = { "on-track": "text-good", "at-risk": "text-warn", below: "text-bad" }

/** A variação contra a comparação do topo, numa tag de 5,2 px com a seta; o leitor de tela ouve o sinal. */
export function TagDeVariacao({ v, className }: { v: NonNullable<ReturnType<typeof variacao>>; className?: string }) {
  const Seta = v.pct > 0 ? ArrowUp : ArrowDown
  return (
    <span className={cn("inline-flex h-5 shrink-0 items-center gap-0.5 rounded-md px-1.5 text-xs font-medium tabular-nums", TAG[v.tom], className)}>
      {v.texto !== "0%" && <Seta aria-hidden className="size-3" />}
      <span className="sr-only">{v.texto}</span>
      <span aria-hidden>{v.texto.replace(/^[+−]/, "")}</span>
    </span>
  )
}

/**
 * A meta lida como em Metas (a mesma regra de status · `lib/goal-status`): a palavra do status e o alvo escrito.
 * Resultado e taxa: "no ritmo · 55% da meta de 242"; custo: "acima do teto de R$ 8,00"; investimento: "dentro do ritmo
 * · 54% do orçamento de R$ 2.000".
 */
function leituraDaMeta(w: WidgetDo<"numero">, cumulativa: boolean, fracao: number) {
  const { valor, meta, melhor } = w.dados
  if (valor === null || meta === undefined || meta === null) return null
  const maior = melhor === "maior"
  const status = goalStatus(valor, effectiveTarget(meta, cumulativa, fracao), maior)
  const rotulo = goalStatusLabel(status, maior, cumulativa)
  const alvo = formatar(w.unidade, meta, w.moeda ?? "BRL")
  const pct = meta ? `${Math.round((100 * valor) / meta)}%` : null
  const texto = melhor === "menor" && !cumulativa ? `${rotulo} de ${alvo}` : melhor === "neutro" ? `${rotulo} · ${pct} do orçamento de ${alvo}` : `${rotulo} · ${pct} da meta de ${alvo}`
  return { status, rotulo, texto }
}

export function NumeroGrande({
  w,
  para,
  definirMeta,
  cumulativa,
  fracao,
  className,
}: {
  w: WidgetDo<"numero">
  para: string
  /** Sem meta no mês, o endereço de Metas para definir; fica por cima do link do cartão. */
  definirMeta: string | null
  /** A métrica acumula no mês (resultado, investimento): a meta é lida pelo ritmo. */
  cumulativa: boolean
  /** Quanto do mês passou (0 a 1). */
  fracao: number
  className?: string
}) {
  const moeda = w.moeda ?? "BRL"
  const v = w.comparacao ? variacao(w.dados.valor, w.dados.anterior, w.dados.melhor) : null
  const meta = leituraDaMeta(w, cumulativa, fracao)
  return (
    <Card
      size="sm"
      className={cn(
        "group/numero relative h-full gap-0 transition-[translate,box-shadow] duration-150 ease-out",
        "has-[a[data-cartao]:hover]:-translate-y-0.5 has-[a[data-cartao]:hover]:shadow-e2 has-[a[data-cartao]:active]:scale-[0.99] motion-reduce:has-[a[data-cartao]:hover]:translate-y-0",
        className,
      )}
      data-slot="numero-grande"
    >
      <CardContent className="@container flex h-full flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={para}
            data-cartao
            aria-label={`${resumoDoWidget(w)} Abrir no Desempenho`}
            className="min-w-0 truncate text-[13px]/[18px] font-medium text-muted-foreground outline-none after:absolute after:inset-0 after:rounded-[inherit] group-hover/numero:text-foreground focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            {w.titulo}
          </Link>
          <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover/numero:opacity-100" />
        </div>
        <NumeroQueRola valor={formatar(w.unidade, w.dados.valor, moeda)} className={cn(TIPO.kpi, "@max-[13rem]:text-2xl/7")} decimaisMenores={w.unidade === "brl"} />
        {v && (
          <span className="flex min-w-0 items-center gap-1.5 text-xs/4">
            <TagDeVariacao v={v} />
            <span className="truncate text-muted-foreground">{w.comparacao?.rotulo}</span>
          </span>
        )}
        {w.dados.sparkline && w.dados.sparkline.length > 1 && <MiniLinha valores={w.dados.sparkline} className="mt-1 h-7" />}
        {meta ? (
          <p className="mt-auto flex min-w-0 items-center gap-1.5 pt-1 text-xs/4">
            <GoalMark status={meta.status} decorative className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate">
              <span className={cn("font-medium", TEXTO_DO_STATUS[meta.status])}>{meta.rotulo}</span>
              <span className="text-muted-foreground tabular-nums">{meta.texto.slice(meta.rotulo.length)}</span>
            </span>
          </p>
        ) : definirMeta ? (
          <span className="relative z-10 mt-auto w-fit pt-1 text-xs/4">
            <Link to={definirMeta} className="rounded-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              Definir meta
            </Link>
          </span>
        ) : null}
      </CardContent>
    </Card>
  )
}
