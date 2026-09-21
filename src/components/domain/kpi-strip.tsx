import { Link } from "react-router"

import { KpiCell, type GoalStatus, type KpiTone } from "@/components/domain/kpi-cell"

export type KpiItem = {
  id: string
  label: string
  value: string
  delta: string
  deltaTone: KpiTone
  goal?: { label: string; status: GoalStatus }
  to?: string
}

// Faixa de KPIs compartilhada (Início · Desempenho · E-commerce · detalhe da campanha), PD-017.
// Container query em três passos: 2 colunas no estreito, 3 no intermediário e uma coluna por KPI
// só quando há espaço. Pular direto de 2 para N espremia 6 KPIs em 77px cada e a faixa vazava
// da página com os rótulos em pt-BR ("Taxa de conversão", "Ticket médio").
export function KpiStrip({
  items,
  note,
}: {
  items: KpiItem[]
  /** Linha única sob a faixa (ex.: "sem metas próprias desta campanha"). */
  note?: { text: string; link?: { label: string; to: string } }
}) {
  return (
    <section aria-label="Indicadores" className="@container">
      <div
        className="grid grid-cols-2 gap-6 @max-md:gap-3 @md:grid-cols-3 @3xl:grid-cols-[repeat(var(--n),minmax(0,1fr))]"
        style={{ "--n": Math.max(items.length, 1) } as React.CSSProperties}
      >
        {items.map((k) => (
          <KpiCell
            key={k.id}
            label={k.label}
            value={k.value}
            delta={k.delta}
            deltaTone={k.deltaTone}
            goal={k.goal}
            to={k.to}
            goalsTo={false}
            hideEmptyGoal={Boolean(note)}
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
