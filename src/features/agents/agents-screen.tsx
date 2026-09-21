import { ArrowRight, Waypoints } from "lucide-react"
import { Link } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Separator } from "@/components/ui/separator"
import { agents, recentRuns } from "@/mocks/agents"

// 06 Agents Hub (screen-contracts.md › 06 · PD-005 · PD-018): acesso secundário; a entrada principal é contextual.
export function AgentsScreen() {
  useAskScreenContext("Agents", [`${agents.length} capacidades`])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Agents</h1>
        <p className="max-w-[60ch] text-sm text-muted-foreground">Capacidades que agem no ponto do problema — em campanhas, produtos e insights. Aqui você acessa todas e retoma execuções.</p>
      </header>
      <Separator />
      <section aria-labelledby="capabilities" className="flex flex-col gap-2">
        <h2 id="capabilities" className="text-sm font-medium text-muted-foreground">Capacidades · {agents.length}</h2>
        <ul className="divide-y divide-border/70 border-t">
          {agents.map((a) => (
            <li key={a.id}>
              <Link to={`/agents/${a.id}`} className="group grid grid-cols-[1.25rem_minmax(0,1fr)_auto_auto] items-center gap-x-4 py-3 outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
                <Waypoints aria-hidden className="size-4 text-muted-foreground" />
                <span className="flex min-w-0 flex-col"><span className="text-sm font-semibold tracking-tight">{a.name}</span><span className="text-sm text-muted-foreground">{a.tagline}</span></span>
                <span className="text-xs text-muted-foreground">usado em: {a.usedIn.join(" · ")}</span>
                <span className="inline-flex items-center gap-1 text-xs font-medium group-hover:underline">Abrir<ArrowRight aria-hidden className="size-3" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="recent" className="flex flex-col gap-2">
        <h2 id="recent" className="text-sm font-medium text-muted-foreground">Execuções recentes</h2>
        <ul className="divide-y divide-border/70 border-t text-sm">
          {recentRuns.map((r) => {
            const a = agents.find((x) => x.id === r.agent)!
            return (
              <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-6 py-2">
                <span><span className="font-medium">{a.name}</span> <span className="text-muted-foreground">· {r.entity} · {r.summary}</span></span>
                <span className="text-xs text-muted-foreground">{r.when}</span>
                <Link to={`/agents/${a.id}`} className="inline-flex items-center gap-1 text-xs font-medium hover:underline">Retomar<ArrowRight aria-hidden className="size-3" /></Link>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
