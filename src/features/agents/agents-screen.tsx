import { ArrowRight, Waypoints } from "lucide-react"
import { Link } from "react-router"

import { useRuns } from "@/app/use-runs"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Separator } from "@/components/ui/separator"
import { agents } from "@/mocks/agents"

// Onde cada capacidade é invocada de verdade (PD-018): o Hub é índice, então essas entradas são links.
const ENTRY_LINKS: Record<string, { label: string; to: string }> = {
  "Detalhe da campanha": { label: "campanhas", to: "/performance" },
  "Detalhe do produto": { label: "produtos", to: "/commerce" },
  "Detalhe do achado": { label: "achados", to: "/intelligence" },
  Desempenho: { label: "Desempenho", to: "/performance" },
  Metas: { label: "metas", to: "/goals" },
  Biblioteca: { label: "Biblioteca", to: "/learn" },
  "Configurações › Conexões": { label: "conexões", to: "/settings" },
}

// 06 Agents Hub (screen-contracts.md › 06 · PD-005 · PD-018): acesso secundário; a entrada principal é contextual.
// O trabalho do índice é devolver o usuário ao ponto do problema, por isso "usado em" são links reais.
export function AgentsScreen() {
  const { runs: recentRuns } = useRuns()
  useAskScreenContext("Agentes", [`${agents.length} capacidades`, `${recentRuns.length} execuções recentes`])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Agentes</h1>
        <p className="max-w-[60ch] text-sm text-muted-foreground">
          Capacidades que produzem análise e material a partir dos seus dados. Elas aparecem onde o problema está — em
          campanhas, produtos e achados; aqui você vê todas e retoma execuções.
        </p>
      </header>

      <Separator />

      <section aria-labelledby="recent" className="flex flex-col gap-2">
        <h2 id="recent" className="font-sans text-sm font-medium text-muted-foreground">
          Execuções recentes · <span className="tabular-nums">{recentRuns.length}</span>
        </h2>
        {recentRuns.length === 0 ? (
          <p className="border-t py-6 text-sm text-muted-foreground">
            Nenhuma execução ainda. Abra uma campanha, produto ou insight e use o botão Agent na própria tela.
          </p>
        ) : (
          <ul className="divide-y divide-border/70 border-t border-b text-sm">
            {recentRuns.map((r) => {
              const a = agents.find((x) => x.id === r.agent)
              if (!a) return null
              return (
                <li key={r.id}>
                  <Link
                    to={`/agents/${a.id}${r.query ? `?${r.query}` : ""}`}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-0.5 py-2.5 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:grid-cols-[minmax(0,1fr)_auto_auto]"
                  >
                    <span className="min-w-0">
                      <span className="font-medium">{a.shortName}</span>
                      <span className="text-muted-foreground"> · {r.entity}</span>
                      <span className="block text-muted-foreground">
                        <span className="text-[11px] tracking-wide uppercase">IA · </span>
                        {r.summary}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">{r.when}</span>
                    <span className="col-start-2 inline-flex items-center gap-1 text-xs font-medium group-hover:underline sm:col-start-3">
                      {/* Sem entidade na query não há o que retomar: o rótulo não promete mais do que entrega. */}
                      {r.query ? "Retomar" : "Abrir capacidade"}
                      <ArrowRight aria-hidden className="size-3" />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="capabilities" className="flex flex-col gap-2">
        <h2 id="capabilities" className="font-sans text-sm font-medium text-muted-foreground">
          Capacidades · <span className="tabular-nums">{agents.length}</span>
        </h2>
        <ul className="divide-y divide-border/70 border-t border-b">
          {agents.map((a) => (
            // A linha não é um link: as entradas contextuais precisam ser links próprios (âncora dentro de
            // âncora é HTML inválido). O nome da capacidade é a afordância de abrir.
            <li
              key={a.id}
              className="grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-4 gap-y-1 py-3 hover:bg-muted/50 lg:grid-cols-[1.25rem_minmax(0,1fr)_auto]"
            >
              <Waypoints aria-hidden className="mt-0.5 size-4 text-muted-foreground" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <Link
                  to={`/agents/${a.id}`}
                  className="-mx-1 rounded-sm px-1 text-sm font-semibold tracking-tight outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {a.name}
                </Link>
                {/* O usuário escolhe pelo problema, não pelo nome da capacidade (Q5 segue sem decisão). */}
                <span className="text-sm text-muted-foreground">Resolve: {a.fixes}</span>
                <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                  <span>Aparece em</span>
                  {a.usedIn.map((u, i) => {
                    const link = ENTRY_LINKS[u]
                    return (
                      <span key={u} className="inline-flex items-center gap-1.5">
                        {i > 0 && <span aria-hidden>·</span>}
                        {link ? (
                          <Link
                            to={link.to}
                            className="rounded-sm underline decoration-dotted underline-offset-2 outline-none hover:text-foreground hover:decoration-solid focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {link.label}
                          </Link>
                        ) : (
                          <span>{u}</span>
                        )}
                      </span>
                    )
                  })}
                </span>
              </span>
              <Link
                to={`/agents/${a.id}`}
                aria-label={`Abrir ${a.name}`}
                className="col-start-2 -mx-2 inline-flex min-h-8 items-center gap-1 self-start rounded-md px-2 text-xs font-medium outline-none hover:bg-muted hover:underline focus-visible:ring-2 focus-visible:ring-ring lg:col-start-3 lg:self-center"
              >
                Abrir
                <ArrowRight aria-hidden className="size-3" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
