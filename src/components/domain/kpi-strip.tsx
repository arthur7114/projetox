import { Link } from "react-router"

import { KpiCell, type GoalStatus, type KpiTone } from "@/components/domain/kpi-cell"
import { useComparison } from "@/components/shell/use-comparison"

export type KpiItem = {
  id: string
  label: string
  value: string
  delta: string
  deltaTone: KpiTone
  goal?: { label: string; status: GoalStatus; statusLabel?: string }
  to?: string
  /** Sem meta possível em Metas (ex.: Cliques no WhatsApp): o cartão não oferece "Definir meta". */
  semMeta?: boolean
}

// Faixa de KPIs compartilhada (Desempenho · E-commerce · detalhes), PD-017 — cada KPI é um cartão
// do painel. Container query em três passos: 2 colunas no estreito, 3 no intermediário e uma
// coluna por KPI só quando há espaço. Pular direto de 2 para N espremia 6 KPIs em 77px cada.
export function KpiStrip({
  items,
  note,
  /** `false` esconde "definir meta" (faixas onde a meta não é da entidade). */
  goalsTo = "/goals?nova=1",
}: {
  items: KpiItem[]
  /** Linha única sob a faixa (ex.: "sem metas próprias desta campanha"). */
  note?: { text: string; link?: { label: string; to: string } }
  goalsTo?: string | false
}) {
  // "sem comparação" no header esconde o Δ aqui também (PD-033).
  const { comparando } = useComparison()
  return (
    <section aria-label="Indicadores" className="@container">
      <div
        className="grid grid-cols-2 gap-4 @max-md:gap-3 @md:grid-cols-3 @3xl:grid-cols-[repeat(var(--n),minmax(0,1fr))]"
        style={{ "--n": Math.max(items.length, 1) } as React.CSSProperties}
      >
        {items.map((k) => (
          <KpiCell
            key={k.id}
            label={k.label}
            value={k.value}
            delta={comparando ? k.delta : ""}
            deltaTone={k.deltaTone}
            goal={k.goal}
            to={k.to}
            goalsTo={goalsTo === false ? false : `${goalsTo}${goalsTo.includes("?") ? "&" : "?"}metrica=${encodeURIComponent(k.label)}`}
            // Com nota (a meta é de outro escopo) ou sem dado ("—", filtro vazio), "Definir meta" em cada cartão só repetiria o vazio.
            hideEmptyGoal={Boolean(note) || k.value === "—" || k.semMeta}
          />
        ))}
      </div>
      {note && (
        <p className="mt-3 text-xs text-muted-foreground">
          {note.text}
          {note.link && (
            <>
              {" "}
              <Link
                to={note.link.to}
                className="rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {note.link.label}
              </Link>
            </>
          )}
        </p>
      )}
    </section>
  )
}
