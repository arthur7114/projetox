import { Link } from "react-router"

import { useCredits } from "@/app/use-credits"
import { useRuns } from "@/app/use-runs"
import { CreditsNote } from "@/components/domain/credits-note"
import { Panel } from "@/components/domain/panel"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { agents } from "@/mocks/agents"
import { CUSTO_AGENTE, creditos } from "@/mocks/credits"

// Onde cada capacidade é invocada de verdade (PD-018): o Hub é índice, então essas entradas são links.
const ENTRY_LINKS: Record<string, { label: string; to: string }> = {
  "Detalhe da campanha": { label: "campanhas", to: "/performance" },
  "Detalhe do produto": { label: "produtos", to: "/commerce" },
  "Detalhe do achado": { label: "achados", to: "/intelligence" },
  Desempenho: { label: "Desempenho", to: "/performance" },
  Metas: { label: "metas", to: "/goals" },
  Playbooks: { label: "Playbooks", to: "/playbooks" },
  Integrações: { label: "integrações", to: "/integrations" },
}

/** Separador de lista em prosa: "campanhas, produtos e achados". */
const sep = (i: number, n: number) => (i === 0 ? "" : i === n - 1 ? " e " : ", ")

// 06 Marketing OS (screen-contracts.md › 06 · PD-005 · PD-018 · PD-044): item do menu do print; a entrada
// principal de um agente segue contextual (botão Agente na campanha, no produto, no achado).
// O trabalho do índice é devolver o usuário ao ponto do problema, por isso "Aparece em" são links reais.
export function AgentsScreen() {
  const { runs: recentRuns } = useRuns()
  const { saldo } = useCredits()
  useAskScreenContext("Marketing OS", [`${agents.length} agentes`, `Saldo de créditos de IA: ${saldo.total}`, ...(recentRuns.length ? [`${recentRuns.length} ${recentRuns.length === 1 ? "execução recente" : "execuções recentes"}`] : [])])
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Marketing OS</h1>
        {/* Saldo de créditos no catálogo (PRD › Marketing OS "Saldo de créditos" · PD-057): leva ao consumo e à compra. */}
        <p className="text-sm text-muted-foreground">
          {agents.length} agentes ·{" "}
          <Link to="/settings?secao=creditos" className="font-medium text-primary underline-offset-4 hover:underline">
            {creditos(saldo.total)} de IA
          </Link>
        </p>
      </header>

      <CreditsNote />

      {/* Uma atribuição para o bloco: o resumo de cada execução é da IA (PD-016), sem "IA ·" em cada linha. */}
      <Panel title={recentRuns.length ? <>Execuções recentes · <span className="tabular-nums">{recentRuns.length}</span></> : "Execuções recentes"} titleId="recent" meta={recentRuns.length ? "Resumos gerados por IA" : undefined}>
        {recentRuns.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            Nenhuma execução ainda. Abra uma campanha, um produto ou um achado e use o botão Agente na própria tela.
          </p>
        ) : (
          <ul className="-mx-2 divide-y divide-border/70 text-sm">
            {recentRuns.map((r) => {
              const a = agents.find((x) => x.id === r.agent)
              if (!a) return null
              return (
                <li key={r.id}>
                  <Link
                    to={`/agents/${a.id}${r.query ? `?${r.query}` : ""}`}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-0.5 rounded-xl px-2 py-2.5 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:grid-cols-[minmax(0,1fr)_auto_auto]"
                  >
                    <span className="min-w-0">
                      <span className="font-medium">{a.shortName}</span>
                      <span className="text-muted-foreground"> · {r.entity}</span>
                      <span className="block text-muted-foreground">{r.summary}</span>
                    </span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">{r.when}</span>
                    <span className="col-start-2 inline-flex items-center gap-1 text-xs font-medium group-hover:underline sm:col-start-3">
                      {/* Sem entidade na query não há o que retomar: o rótulo não promete mais do que entrega. */}
                      {r.query ? "Retomar" : "Abrir agente"}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      <Panel flat title="Agentes" titleId="agentes">
        <ul className="-mx-2 divide-y divide-border/70">
          {agents.map((a) => (
            // A linha inteira abre o agente pelo link estendido do nome (`after:inset-0`, DESIGN.md › cartão que
            // é link e tem link interno); os links de "Aparece em" ficam acima dele (`relative z-10`), porque
            // âncora dentro de âncora é HTML inválido.
            <li key={a.id} className="relative flex flex-col gap-0.5 rounded-xl px-2 py-3 hover:bg-muted/50">
              {/* Consumo estimado de cada agente (PRD § 10), na linha do nome: é o custo de uma execução. */}
              <span className="flex items-baseline justify-between gap-4">
                <Link
                  to={`/agents/${a.id}`}
                  className="rounded-sm text-sm font-semibold tracking-tight outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] hover:underline focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                >
                  {a.name}
                </Link>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{creditos(CUSTO_AGENTE[a.id])} por execução</span>
              </span>
              {/* O usuário escolhe pelo problema, não pelo nome do agente (PD-039: taxonomia é ponto de partida). */}
              <span className="text-sm text-muted-foreground">{a.fixes}</span>
              <span className="text-xs text-muted-foreground">
                Aparece em{" "}
                {a.usedIn.map((u, i) => {
                  const link = ENTRY_LINKS[u]
                  return (
                    <span key={u}>
                      {sep(i, a.usedIn.length)}
                      {link ? (
                        <Link
                          to={link.to}
                          className="relative z-10 rounded-sm underline decoration-dotted underline-offset-2 outline-none hover:text-foreground hover:decoration-solid focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {link.label}
                        </Link>
                      ) : (
                        u
                      )}
                    </span>
                  )
                })}
              </span>
            </li>
          ))}
        </ul>
        {/* O que o PRD põe no Marketing OS e ainda não abre (Q45 A · PRD § 21): uma linha, sem cartão falso nem pílula. */}
        <p className="mt-3 text-xs text-muted-foreground">Também: apresentações, imagens e design, em breve</p>
      </Panel>
    </div>
  )
}
