import { Link } from "react-router"

import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Área do menu que ainda não existe no produto (PD-044 · PRD › "recursos ainda não lançados são
 * identificados como Em breve"). Diz o que a área vai ter, pelo PRD, e aponta o que já resolve hoje —
 * nada de tela vazia fingindo funcionar, nem dado inventado. Texto direto no canvas: a moldura tracejada
 * fica só para lacuna de dado (Source Gap · Period Gap), e "Em breve" abre a frase em vez de virar
 * selo ao lado do título (a sidebar já marca o item).
 */
export function SoonArea({ title, lead, planned, today }: { title: string; lead: string; planned: string[]; today: { label: string; to: string }[] }) {
  useAskScreenContext(title, ["Em breve"])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Em breve.</span> {lead}
        </p>
      </header>

      <div className="flex max-w-3xl flex-col gap-8">
        <Panel flat title="Planejado" titleId="em-breve-planejado">
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm marker:text-muted-foreground">
            {planned.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Panel>
        <Panel flat title="Enquanto isso" titleId="em-breve-enquanto">
          <div className="flex flex-wrap gap-2">
            {today.map((t, i) => (
              <Link to={t.to} key={t.to} className={cn(buttonVariants({ variant: i === 0 ? "default" : "outline", size: "sm" }))}>
                {t.label}
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  )
}
