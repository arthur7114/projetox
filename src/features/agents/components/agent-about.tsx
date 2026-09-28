import { Check, ChevronRight, Database, Layers, Lock, Workflow } from "lucide-react"
import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { TOOLS, consultas, readTools } from "@/features/agents/runtime/tools"
import { planLocked, semFonte, sourceMissing } from "@/features/agents/agent-access"
import { KIND_LABEL } from "@/mocks/agent-catalog"
import type { Agent } from "@/mocks/agents"
import { CUSTO_AGENTE, CUSTO_RESPOSTA, creditos } from "@/mocks/credits"
import { cn } from "@/lib/utils"

function Step({ icon, title, last = false, children }: { icon: ReactNode; title: string; last?: boolean; children: ReactNode }) {
  return (
    <li className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3">
      <span aria-hidden className="relative z-10 inline-flex size-9 items-center justify-center rounded-xl border bg-background text-brand-navy">
        {icon}
      </span>
      {!last && <span aria-hidden className="absolute top-9 bottom-0 left-[1.125rem] w-px bg-primary/40" />}
      <div className={cn("flex min-w-0 flex-col gap-2 pt-1.5", !last && "pb-5")}>
        <span className="text-sm font-medium text-primary">{title}</span>
        {children}
      </div>
    </li>
  )
}

/**
 * O agente por dentro, no formato do mock do site (PD-058): Entrada → Processo → Saída. Entrada mostra
 * o que a pessoa informa e, em destaque, o que o agente lê sozinho da empresa. É a estrutura que o PRD
 * pede de cada agente (§ 21): entradas · fontes de contexto · resultado esperado · consumo estimado.
 *
 * `heading`: na conversa o nome já é o h1 da página, então o painel ganha um título próprio ("Como trabalha")
 * em vez de repetir nome e categoria. `actions`: a ação principal logo abaixo do que o agente resolve.
 */
export function AgentAbout({ agent, headingLevel = 2, compact = false, heading, actions }: { agent: Agent; headingLevel?: 2 | 3; compact?: boolean; heading?: string; actions?: ReactNode }) {
  const H = headingLevel === 2 ? "h2" : "h3"
  const locked = planLocked(agent)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        {heading ? (
          <H className="mb-1 font-heading text-base font-semibold tracking-tight">{heading}</H>
        ) : (
          <>
            <H className={cn("font-heading font-semibold tracking-tight", compact ? "text-xl" : "text-2xl")}>{agent.name}</H>
            {/* A categoria vai na linha de meta, nunca como eyebrow acima do título (PD-046). */}
            <span className="text-sm text-muted-foreground">
              {[...new Set([agent.kind === "copiloto" ? agent.area : KIND_LABEL[agent.kind], agent.category])].join(" · ")}
            </span>
          </>
        )}
        <p className="text-sm">{agent.tagline}</p>
        {/* O problema que o agente resolve, sob o nome e sem o molde "Resolve:" (PD-039 · nota PD-046). */}
        <p className="text-sm text-muted-foreground">{agent.fixes}</p>
      </div>

      {actions}

      <ol className="flex flex-col" aria-label="Como o agente trabalha">
        <Step icon={<Database className="size-4" />} title="Entrada">
          <ul className="flex flex-wrap gap-1.5">
            {agent.entrada.map((e) => (
              <li key={e} className="rounded-full bg-muted px-3 py-1 text-xs">
                {e}
              </li>
            ))}
            <li className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs text-brand-navy">
              <Layers aria-hidden className="size-3.5 text-primary" />
              <span className="sr-only">Lê sozinho: </span>
              {agent.contexto}
            </li>
          </ul>
        </Step>
        <Step icon={<Workflow className="size-4" />} title="Processo">
          <p className="text-sm leading-snug">{agent.processo}</p>
        </Step>
        <Step icon={<Check className="size-4" />} title="Saída" last>
          <ul className="flex flex-col gap-1.5">
            {agent.outputSections.map((s) => (
              <li key={s} className="flex items-center gap-2 text-sm">
                <ChevronRight aria-hidden className="size-4 text-primary" />
                {s}
              </li>
            ))}
          </ul>
        </Step>
      </ol>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {/* Sem a fonte, o agente não entrega nem cobra nesta empresa: o preço sairia contra o selo "Precisa de loja conectada". */}
        {!semFonte(agent) && (
          <span className="tabular-nums">
            {creditos(CUSTO_AGENTE[agent.id])} por entrega. Pedir não gasta; depois da entrega, cada resposta com dado custa {CUSTO_RESPOSTA}.
          </span>
        )}
        {locked && (
          <Badge variant="outline" className="gap-1">
            <Lock aria-hidden className="size-3" />
            Plano {agent.minPlan}
          </Badge>
        )}
        {sourceMissing(agent) && <Badge variant="outline">{agent.requires === "crm" ? "Precisa de CRM (adicional) · entrega modelo" : "Precisa de loja conectada"}</Badge>}
      </div>

      {!compact && (
        <Collapsible>
          <CollapsibleTrigger className="group inline-flex items-center gap-1 rounded-sm text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <ChevronRight aria-hidden className="size-3.5 transition-transform in-data-panel-open:rotate-90" />
            Instruções e ferramentas
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 flex flex-col gap-2 text-xs text-muted-foreground">
            <p className="leading-relaxed">{agent.instructions}</p>
            {/* Só o que o agente lê: montar a apresentação ou compor as peças é a própria entrega, não fonte. */}
            <p>Consulta {consultas(readTools(agent).map((t) => TOOLS[t].label))}.</p>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  )
}
