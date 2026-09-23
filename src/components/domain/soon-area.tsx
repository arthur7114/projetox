import { Link } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

/**
 * Área do menu que ainda não existe no produto (PD-044 · PRD › "recursos ainda não lançados são
 * identificados como Em breve"). Diz o que a área vai ter, pelo PRD, e aponta o que já resolve hoje —
 * nada de tela vazia fingindo funcionar, nem dado inventado. O contrato vem antes de construir.
 */
export function SoonArea({ title, lead, planned, today }: { title: string; lead: string; planned: string[]; today: { label: string; to: string }[] }) {
  useAskScreenContext(title, ["Área em breve: ainda sem dado nem tela no protótipo"])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
          <Badge variant="outline" className="font-normal">
            Em breve
          </Badge>
        </div>
        <p className="max-w-prose text-sm text-muted-foreground">{lead}</p>
      </header>

      <section aria-labelledby="em-breve-vem" className="flex max-w-3xl flex-col gap-5 rounded-xl border border-dashed border-brand-slate bg-card/60 px-5 py-6">
        <div className="flex flex-col gap-2">
          <h2 id="em-breve-vem" className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            O que vem
          </h2>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm">
            {planned.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Hoje, use</h2>
          <div className="flex flex-wrap gap-2">
            {today.map((t, i) => (
              <Button key={t.to} size="sm" variant={i === 0 ? "default" : "outline"} nativeButton={false} render={<Link to={t.to} />}>
                {t.label}
              </Button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
