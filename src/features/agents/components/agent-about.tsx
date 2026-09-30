import { ChevronRight, Lock } from "lucide-react"
import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { TOOLS, consultas, emFrase, readTools } from "@/features/agents/runtime/tools"
import { planLocked, semFonte, sourceMissing } from "@/features/agents/agent-access"
import { KIND_LABEL } from "@/mocks/agent-catalog"
import type { Agent } from "@/mocks/agents"
import { CUSTO_AGENTE, CUSTO_RESPOSTA, creditos } from "@/mocks/credits"

/** Uma etapa de Entrada → Processo → Saída: rótulo à esquerda, conteúdo à direita (Geist · PD-076), sem marcador desenhado. */
function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1.5 border-t py-3 first:border-t-0 first:pt-0 @sm:grid-cols-[5.5rem_minmax(0,1fr)] @sm:gap-3">
      <dt className="text-sm font-medium">{title}</dt>
      <dd className="min-w-0 text-sm text-muted-foreground">{children}</dd>
    </div>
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
          <H className="mb-1 text-base font-semibold">{heading}</H>
        ) : (
          <>
            {/* Um degrau abaixo do h1 da tela (24px): o nome do agente não disputa com "Marketing OS". */}
            <H className="font-display text-xl font-semibold">{agent.name}</H>
            {/* A categoria vai na linha de meta, nunca como eyebrow acima do título (PD-046). */}
            <span className="text-sm text-muted-foreground">
              {[...new Set([agent.kind === "copiloto" ? agent.area : KIND_LABEL[agent.kind], agent.category])].join(" · ")}
            </span>
            <p className="text-sm">{agent.tagline}</p>
            {/* O problema que o agente resolve, sob o nome e sem o molde "Resolve:" (PD-039 · nota PD-046). */}
            <p className="text-sm text-muted-foreground">{agent.fixes}</p>
          </>
        )}
      </div>

      {actions}

      <dl className="@container flex flex-col" aria-label="Como o agente trabalha">
        {/* Na gaveta da conversa o que o agente faz já está sob o nome; aqui fica quando usar, com rótulo. */}
        {heading && <Step title="Quando usar">{agent.fixes}</Step>}
        <Step title="Entrada">
          <ul className="flex list-disc flex-col gap-0.5 pl-4 text-foreground marker:text-muted-foreground">
            {agent.entrada.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          <p className="mt-1.5">Lê sozinho: {emFrase(agent.contexto)}.</p>
        </Step>
        <Step title="Processo">
          <p className="text-foreground">{agent.processo}</p>
        </Step>
        <Step title="Saída">
          <ol className="flex list-decimal flex-col gap-0.5 pl-4 text-foreground marker:text-muted-foreground marker:tabular-nums">
            {agent.outputSections.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ol>
        </Step>
      </dl>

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
