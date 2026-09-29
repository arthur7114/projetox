import { Lock, Search, Star, Unplug } from "lucide-react"
import { useMemo, useState, useSyncExternalStore } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { useAgents } from "@/app/use-agents"
import { useCredits } from "@/app/use-credits"
import { CreditsNote } from "@/components/domain/credits-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { planLocked, semFonte } from "@/features/agents/agent-access"
import { AgentAbout } from "@/features/agents/components/agent-about"
import { AREAS, KIND_LABEL, type AgentArea, type AgentKind } from "@/mocks/agent-catalog"
import { agents, findAgent, type Agent } from "@/mocks/agents"
import { CUSTO_AGENTE, creditos } from "@/mocks/credits"
import { cn } from "@/lib/utils"

// Onde cada agente também é chamado (PD-018): o Hub é índice, então essas entradas são links.
const ENTRY_LINKS: Record<string, { label: string; to: string }> = {
  "Detalhe da campanha": { label: "campanhas", to: "/performance" },
  "Detalhe do produto": { label: "produtos", to: "/commerce" },
  "Detalhe do achado": { label: "achados", to: "/intelligence" },
  Desempenho: { label: "Desempenho", to: "/performance" },
  Metas: { label: "Metas", to: "/goals" },
  Playbooks: { label: "Processos", to: "/processes" },
  Processos: { label: "Processos", to: "/processes" },
  Integrações: { label: "Integrações", to: "/integrations" },
  Relatórios: { label: "Relatórios", to: "/reports" },
  "E-commerce": { label: "E-commerce", to: "/commerce" },
  CRM: { label: "CRM", to: "/integrations?categoria=crm" },
  Início: { label: "Início", to: "/" },
}

type KindFilter = "todos" | AgentKind
type AreaFilter = "todas" | AgentArea

/** O relógio do protótipo está parado em 21 set: conversa da sessão é "agora", como no histórico de créditos e nas rotinas. */
const whenOf = (t: { when?: string }) => t.when ?? "agora"
/** Separador de lista em prosa: "campanhas, produtos e achados" (PD-046). */
const sep = (i: number, n: number) => (i === 0 ? "" : i === n - 1 ? " e " : ", ")
/** Busca sem acento: "orcamento" acha "orçamento". */
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

/** A partir de lg o catálogo tem o painel do agente ao lado; abaixo, o cartão abre a conversa. */
const LG = "(min-width: 1024px)"
const onLg = (cb: () => void) => {
  const m = window.matchMedia(LG)
  m.addEventListener("change", cb)
  return () => m.removeEventListener("change", cb)
}
const useLg = () => useSyncExternalStore(onLg, () => window.matchMedia(LG).matches, () => true)

/** Linha do catálogo (Geist · PD-076): nome, o que resolve e o custo, sem ladrilho de ícone. Selecionada = fundo muted. */
const ROW = "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 px-4 py-3 text-left outline-none transition-colors hover:bg-muted/60 @2xl:grid-cols-[14rem_minmax(0,1fr)_auto]"

/** O miolo da linha: nome com as marcas (favorito, plano, fonte que falta), o que o agente resolve e o custo de uma entrega. */
function RowBody({ a, fav }: { a: Agent; fav: boolean }) {
  // Nas apresentações e nas imagens a categoria repetia o tipo ("Apresentações"): a linha diz o problema que o agente resolve.
  const sub = a.category === KIND_LABEL[a.kind] ? a.fixes : a.category
  const falta = semFonte(a)
  return (
    <>
      <span className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5">
        <span className="truncate text-sm font-medium">{a.name}</span>
        {fav && <Star aria-hidden className="size-3 shrink-0 fill-current" />}
        {planLocked(a) && <Lock aria-hidden className="size-3 shrink-0 text-muted-foreground" />}
        {falta && <Unplug aria-hidden className="size-3 shrink-0 text-amber-700" />}
        {(fav || planLocked(a)) && <span className="sr-only">{[fav && "Favorito", planLocked(a) && `Plano ${a.minPlan}`].filter(Boolean).join(". ")}.</span>}
      </span>
      {/* Sem a fonte, o agente não entrega nem cobra nesta empresa: a linha diz o que falta, não o preço (PD-057). */}
      <span className="col-start-2 row-start-1 text-right text-[13px] whitespace-nowrap text-muted-foreground tabular-nums @2xl:col-start-3">{falta ? "Precisa de loja" : creditos(CUSTO_AGENTE[a.id])}</span>
      <span className="col-span-2 col-start-1 row-start-2 truncate text-[13px] text-muted-foreground @2xl:col-span-1 @2xl:col-start-2 @2xl:row-start-1">{sub}</span>
    </>
  )
}

// 06 Marketing OS (screen-contracts.md › 06 · PD-044 · PD-058): catálogo do PRD em cartões + o agente
// selecionado ao lado (Entrada → Processo → Saída), como no mock do site. Conversas recentes no topo:
// a chamada contextual segue sendo o acesso principal (PD-018) e quem chega aqui quase sempre volta.
export function AgentsScreen() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const lg = useLg()
  const { threads, favorites, toggleFavorite } = useAgents()
  const { saldo } = useCredits()
  const [q, setQ] = useState("")
  const [kind, setKind] = useState<KindFilter>("todos")
  const [area, setArea] = useState<AreaFilter>("todas")
  const [onlyFav, setOnlyFav] = useState(false)

  const list = useMemo(() => {
    const n = norm(q.trim())
    return agents.filter(
      (a) =>
        (kind === "todos" || a.kind === kind) &&
        (area === "todas" || a.area === area) &&
        (!onlyFav || favorites.includes(a.id)) &&
        (!n || [a.name, a.tagline, a.fixes, a.category, a.area].some((s) => norm(s).includes(n)))
    )
  }, [q, kind, area, onlyFav, favorites])

  // O painel mostra um agente da lista: o escolhido, se o filtro o mantém, ou o primeiro visível. Lista vazia, sem painel
  // (antes o painel seguia com um agente que o filtro tinha tirado, ou com um qualquer no vazio).
  const escolhido = findAgent(params.get("agente") ?? undefined)
  const selected: Agent | undefined = escolhido && list.includes(escolhido) ? escolhido : list[0]
  // Quatro recentes; "Ver todas" abre a lista inteira (abaixo de xl é o único caminho para as antigas).
  const [todas, setTodas] = useState(false)
  const recent = todas ? threads : threads.slice(0, 4)
  useAskScreenContext("Marketing OS", [`${agents.length} agentes`, `Saldo de créditos de IA: ${saldo.total}`, selected ? `Selecionado: ${selected.name}` : "Nenhum agente na busca"])

  const pick = (id: string) => setParams((p) => (p.set("agente", id), p), { replace: true })
  const fav = !!selected && favorites.includes(selected.id)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Marketing OS</h1>
        {/* Saldo de créditos no catálogo (PRD › Marketing OS "Saldo de créditos" · PD-057): leva ao consumo e à compra. */}
        <p className="text-sm text-muted-foreground">
          {agents.length} agentes ·{" "}
          <Link to="/settings?secao=creditos" className="font-medium text-link underline-offset-4 hover:underline">
            {creditos(saldo.total)} de IA
          </Link>
        </p>
      </header>

      <CreditsNote />

      {recent.length > 0 && (
        <section aria-labelledby="recentes" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="recentes" className="text-base font-semibold">
              Conversas recentes
            </h2>
            {threads.length > 4 && (
              <Button variant="ghost" size="sm" className="-mr-2" onClick={() => setTodas(!todas)} aria-expanded={todas}>
                {todas ? "Mostrar menos" : `Ver todas (${threads.length})`}
              </Button>
            )}
          </div>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {recent.map((t) => {
              const a = findAgent(t.agentId)
              if (!a) return null
              return (
                <li key={t.id}>
                  <Link to={`/agents/${a.id}?conversa=${t.id}`} className="group flex items-center gap-4 px-4 py-3 outline-none hover:bg-muted/60 focus-visible:bg-muted/60">
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                      <span className="truncate text-sm font-medium">{t.title}</span>
                      <span className="truncate text-[13px] text-muted-foreground">
                        {a.name} · {whenOf(t)}
                      </span>
                    </span>
                    <span className="text-[13px] text-muted-foreground group-hover:text-foreground">Retomar</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="catalogo" className="flex flex-col gap-3">
        <h2 id="catalogo" className="sr-only">
          Catálogo de agentes
        </h2>
        {/* Os quatro tipos somam ~450px: abaixo disso a fileira rola na horizontal, em vez de estourar a página a 390px. */}
        <Tabs value={kind} onValueChange={(v) => setKind(v as KindFilter)}>
          <TabsList aria-label="Tipo de agente">
            <TabsTrigger value="todos">Todos</TabsTrigger>
            {(Object.keys(KIND_LABEL) as AgentKind[]).map((k) => (
              <TabsTrigger key={k} value={k}>
                {KIND_LABEL[k]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar agente ou problema…" aria-label="Buscar agente" className="bg-background pl-8" />
          </div>
          <Select value={area} onValueChange={(v) => setArea((v ?? "todas") as AreaFilter)}>
            <SelectTrigger aria-label="Área" className="w-44 bg-background">
              <SelectValue>{(v: string) => (v === "todas" ? "Todas as áreas" : v)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as áreas</SelectItem>
              {AREAS.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant={onlyFav ? "secondary" : "outline"} aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)}>
            <Star data-icon="inline-start" className={cn(onlyFav && "fill-current")} />
            Favoritos
          </Button>
        </div>

        {/* overflow-clip e não overflow-hidden: hidden faz do contêiner um contexto de rolagem, e o painel não grudava no topo. */}
        <div className={cn("grid grid-cols-1 overflow-clip rounded-xl border bg-card", selected && "lg:grid-cols-[minmax(0,1fr)_24rem]")}>
          <div className="@container min-w-0">
            {list.length === 0 ? (
              <div className="flex flex-col items-start gap-2 p-5 py-10 text-sm text-muted-foreground">
                Nenhum agente para esta busca.
                <Button variant="outline" size="sm" onClick={() => (setQ(""), setKind("todos"), setArea("todas"), setOnlyFav(false))}>
                  Limpar filtros
                </Button>
              </div>
            ) : lg && selected ? (
              // Escolha de um entre vários, com o painel ao lado: grupo de rádio. As setas passam de agente em agente, Enter
              // abre a conversa do escolhido e o Tab sai do grupo direto para "Conversar com o agente" (antes, 24 paradas).
              <RadioGroup
                value={selected.id}
                onValueChange={(v) => pick(String(v))}
                onKeyDown={(e) => e.key === "Enter" && navigate(`/agents/${selected.id}`)}
                aria-label={`${list.length} agentes`}
                className="flex flex-col gap-0 divide-y"
              >
                {list.map((a) => (
                  <label key={a.id} className={cn(ROW, "relative cursor-pointer has-focus-visible:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-inset", a.id === selected.id && "bg-muted hover:bg-muted")}>
                    <RadioGroupItem value={a.id} className="sr-only absolute" />
                    <RowBody a={a} fav={favorites.includes(a.id)} />
                  </label>
                ))}
              </RadioGroup>
            ) : (
              // Sem painel ao lado, a linha é um link para a conversa, que mostra o mesmo "como trabalha".
              <ul className="divide-y" aria-label={`${list.length} agentes`}>
                {list.map((a) => (
                  <li key={a.id}>
                    <Link to={`/agents/${a.id}`} className={cn(ROW, "focus-visible:bg-muted")}>
                      <RowBody a={a} fav={favorites.includes(a.id)} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {selected && (
            <aside aria-label={`Agente selecionado: ${selected.name}`} className="hidden border-l lg:block">
              <div className="sticky top-0 flex flex-col gap-6 p-6">
                {/* A ação principal logo abaixo do que o agente resolve: antes ficava depois da linha do tempo, fora da primeira dobra. */}
                <AgentAbout
                  agent={selected}
                  actions={
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/agents/${selected.id}`} className={cn(buttonVariants())}>
                        Conversar com o agente
                      </Link>
                      <Button variant="outline" size="icon" onClick={() => toggleFavorite(selected.id)} aria-pressed={fav} aria-label={fav ? "Tirar dos favoritos" : "Favoritar agente"}>
                        <Star className={cn(fav && "fill-current")} />
                      </Button>
                    </div>
                  }
                />
                <div className="flex flex-col gap-2 text-xs text-muted-foreground">
                  <span>
                    Também aparece em{" "}
                    {selected.usedIn.map((u, i) => {
                      const link = ENTRY_LINKS[u]
                      return (
                        <span key={u}>
                          {sep(i, selected.usedIn.length)}
                          {link ? (
                            <Link to={link.to} className="rounded-sm underline decoration-dotted underline-offset-2 outline-none hover:text-foreground hover:decoration-solid focus-visible:ring-2 focus-visible:ring-ring">
                              {link.label}
                            </Link>
                          ) : (
                            u
                          )}
                        </span>
                      )
                    })}
                  </span>
                </div>
              </div>
            </aside>
          )}
        </div>

      </section>
    </div>
  )
}
