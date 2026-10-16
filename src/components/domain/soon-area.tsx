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
        <h1 className="font-display text-2xl font-semibold">{title}</h1>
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

/**
 * Faixa das áreas em Beta (PD-087, exceção: Análise competitiva e Monitor de GEO). A área mostra dados de exemplo para
 * a pessoa conhecer o que vem, e a faixa no topo diz isso antes de qualquer número: marca fictícia, nada da empresa.
 */
export function FaixaBeta() {
  return (
    <p role="note" className="flex flex-wrap items-baseline gap-x-2 gap-y-1 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">
      <span className="font-medium">Beta · dados de exemplo para você conhecer a área.</span>
      <span className="text-muted-foreground">O monitoramento da sua marca ainda não está ligado.</span>
    </p>
  )
}
