import { Check, ChevronDown, ChevronRight, Clock, MoreHorizontal } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useTriage } from "@/app/use-triage"
import { ExplorerControl } from "@/components/domain/explorer-controls"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { PeriodGap } from "@/components/domain/period-gap"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { gapTitle, inFirstSync, missingSources, sourcesFromItem } from "@/lib/sources"
import { cn } from "@/lib/utils"
import {
  FOLLOW_UP_GROUP,
  GROUP_LABEL,
  TYPE_LABEL,
  items as allSeed,
  resolvedRecent,
  type Domain,
  type Group,
  type IntelligenceItem,
  type ItemStatus,
  type ItemType,
} from "@/mocks/intelligence"
import { period } from "@/mocks/seed"
import { empresaReal } from "@/mocks/companies"
import { AchadosDaEmpresaReal } from "@/features/intelligence/achados-empresa-real"

// Derivado do seed: oferecer "Data" quando nenhum item é Data é prometer um resultado vazio.
const DOMAINS: Domain[] = [...new Set(allSeed.map((i) => i.domain))]
const TYPES: ItemType[] = ["alert", "insight", "opportunity"]
const GROUPS: Group[] = ["action", "know", "opportunity"]
const STATUS_OPTIONS: { value: ItemStatus | "all"; label: string }[] = [
  { value: "open", label: "Abertos" },
  { value: "decided", label: "Em acompanhamento" },
  { value: "snoozed", label: "Adiados" },
  { value: "resolved", label: "Resolvidos" },
  { value: "all", label: "Todos" },
]
/** Estado da linha que não está aberta (o aberto não precisa de rótulo). */
const STATUS_TEXT: Record<Exclude<ItemStatus, "open" | "decided">, string> = { seen: "Ignorado", snoozed: "Adiado por 7 dias", resolved: "Resolvido" }
/** Confirmação da triagem, em frase. */
const NOTE: Record<ItemStatus, (t: string) => string> = {
  open: (t) => `“${t}” reaberto.`,
  decided: (t) => `Decisão registrada em “${t}”.`,
  seen: (t) => `“${t}” ignorado.`,
  snoozed: (t) => `“${t}” adiado por 7 dias.`,
  resolved: (t) => `“${t}” resolvido.`,
}
/** ["Mídia", "Dados"] → "Mídia e Dados". */
const lista = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`)

function Row({
  item,
  status,
  followUp,
  lacuna,
  onStatus,
  onUndo,
}: {
  item: IntelligenceItem
  status: ItemStatus
  followUp?: string | null
  /** Fonte do achado sem dado de hoje ("Meta Ads desconectada desde 19 set" · "Meta Ads sincronizando"), ou nada (PD-030). */
  lacuna?: string
  onStatus: (s: ItemStatus) => void
  onUndo?: () => void
}) {
  return (
    <li
      className={cn(
        // A linha inteira leva ao achado: o link do título se estende sobre ela (`after:inset-0`), e as ações
        // ficam acima dele. Sem link dentro de link, e o leitor de tela anuncia um link por achado.
        "group relative grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1 px-4 py-3 hover:bg-muted/50 sm:grid-cols-[1.25rem_minmax(0,1fr)_auto]",
        // Sem opacidade: texto esmaecido cai abaixo de 4.5:1. O estado é dito em palavra, ao lado do título.
        status !== "open" && "bg-muted/30"
      )}
    >
      <span className="flex h-5 items-center justify-center">
        <SeverityMark severity={item.severity} />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        {/* A severidade é a marca à esquerda (ícone e nome acessível) e o grupo; o rótulo em caixa alta repetia os dois. */}
        <span className="flex flex-wrap items-baseline gap-x-2">
          <Link
            to={`/intelligence/${item.id}`}
            className="rounded-sm text-sm font-semibold tracking-tight outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            {item.title}
          </Link>
          {status === "decided" ? (
            <span className="text-xs font-medium text-brand-cobalt">{followUp ? `Verificar em ${followUp}` : "Em acompanhamento"}</span>
          ) : (
            status !== "open" && <span className="text-xs text-muted-foreground">{STATUS_TEXT[status]}</span>
          )}
        </span>
        <span className="text-xs text-muted-foreground">
          {item.entity.name} · {item.since}
        </span>
        {/* Fonte fora do ar (PD-030): o achado não é de hoje, é o último que a regra conseguiu ver. */}
        {lacuna && <span className="text-xs text-destructive">{lacuna}</span>}
        <span className="text-sm text-foreground/80">
          <span className="text-muted-foreground">dado: </span>
          {item.summary}
        </span>
      </div>
      {/* Ações sempre presentes: no toque não existe hover, então elas nunca podem depender dele. */}
      <span className="relative z-10 col-start-2 flex items-center gap-1 sm:col-start-3 sm:self-center">
        {/* A ação da linha, no mesmo botão ghost das outras listas. Leva ao mesmo lugar que o título, então
            fica fora do leitor de tela e do Tab para não anunciar dois links iguais por achado. */}
        <Link to={`/intelligence/${item.id}`} tabIndex={-1} aria-hidden className={cn(buttonVariants({ variant: "ghost", size: "xs" }), "text-muted-foreground group-hover:bg-muted group-hover:text-foreground")}>
          Investigar
        </Link>
        {status === "open" || status === "decided" ? (
          // Uma primária por linha (critique 2ª rodada): "Investigar" é o verbo que abre; adiar e
          // resolver arquivam e ficam no "⋯", com o mesmo contrato de menu das telas de CRUD.
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Mais ações: ${item.title}`} />}>
              <MoreHorizontal />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {status === "open" && (
                <DropdownMenuItem onClick={() => onStatus("snoozed")}>
                  <Clock />
                  Adiar 7 dias
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => onStatus("resolved")}>
                <Check />
                Resolver
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          onUndo && (
            <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={onUndo} aria-label={`Desfazer: ${item.title} volta para abertos`}>
              Desfazer
            </Button>
          )
        )}
      </span>
    </li>
  )
}

// 04 Achados (screen-contracts.md › 04 · PD-004 · PD-008 · PD-011). Agrupado por prioridade; tipo é filtro.
function AchadosDeExemplo() {
  // Filtros na URL: voltar do Insight Detail — a jornada que a tela existe para servir — mantém a visão.
  const [params, setParams] = useSearchParams()
  const domains = (params.get("dom")?.split(",").filter((d): d is Domain => DOMAINS.includes(d as Domain)) ?? DOMAINS)
  const types = (params.get("tipo")?.split(",").filter((t): t is ItemType => TYPES.includes(t as ItemType)) ?? TYPES)
  // Padrão mostra abertos **e** em acompanhamento: uma decisão registrada não pode sumir da fila (PD-031).
  const statusFilter = (params.get("status") as ItemStatus | "all" | null) ?? "open"
  const patch = (next: { dom?: Domain[]; tipo?: ItemType[]; status?: ItemStatus | "all" }) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        const set = (key: string, value: string | undefined, isDefault: boolean) => (isDefault || !value ? p.delete(key) : p.set(key, value))
        if (next.dom) set("dom", next.dom.join(","), next.dom.length === DOMAINS.length)
        if (next.tipo) set("tipo", next.tipo.join(","), next.tipo.length === TYPES.length)
        if (next.status) set("status", next.status, next.status === "open")
        return p
      },
      { replace: true }
    )
  const setDomains = (d: Domain[]) => patch({ dom: d })
  const setTypes = (t: ItemType[]) => patch({ tipo: t })
  const setStatusFilter = (st: ItemStatus | "all") => patch({ status: st })
  const [showResolved, setShowResolved] = useState(false)
  // A triagem vive acima das rotas: snooze/resolver sobrevivem ao Feed → Detail → voltar e a Home vê a mesma fila.
  const { statusOf, setStatus, lastChange, undoLast, allItems, openItems, followUpOf } = useTriage()
  const { connections } = useConnections()

  const visible = useMemo(
    () => allItems.filter((i) => domains.includes(i.domain) && types.includes(i.type) && (statusFilter === "all" || statusOf(i.id) === statusFilter || (statusFilter === "open" && statusOf(i.id) === "decided"))),
    [allItems, domains, types, statusFilter, statusOf]
  )
  const opps = openItems.filter((i) => i.group === "opportunity").length
  const actionOpen = openItems.filter((i) => i.group === "action").length
  const filtersOn = domains.length < DOMAINS.length || types.length < TYPES.length || statusFilter !== "open"
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const reset = () => setParams(new URLSearchParams(), { replace: true })
  // Resumo em dois fatos, sem zero ("4 precisam de ação · 3 oportunidades").
  const resumo = [actionOpen > 0 && `${actionOpen} ${actionOpen === 1 ? "precisa" : "precisam"} de ação`, opps > 0 && `${opps} ${opps === 1 ? "oportunidade" : "oportunidades"}`].filter((s): s is string => !!s)
  const statusLabel = STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label ?? ""
  // Fonte do achado sem dado de hoje (PD-030 · PD-043): fora do ar para no último dado; importando, ainda não chegou.
  const lacunaDe = (item: IntelligenceItem) => {
    const faltam = missingSources(connections, sourcesFromItem(item.source))
    if (faltam.length === 0) return undefined
    return faltam.every(inFirstSync) ? gapTitle(faltam) : `${gapTitle(faltam)} desde ${period.dataUntil}`
  }

  useAskScreenContext("Achados", [
    resumo.join(" · ") || "Nada precisa de ação",
    `Filtros: ${domains.length === DOMAINS.length ? "todos os domínios" : lista(domains)}, ${statusLabel.toLowerCase()}`,
  ])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="relative flex flex-col gap-3">
        {/* Achados saiu do menu (PD-044): é o "ver todos" de Precisa de ação no Início. O caminho de volta é o
            breadcrumb dos detalhes, com chevron, e não um rótulo solto acima do título. */}
        <div className="flex flex-col gap-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
            <Link to="/" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              Início
            </Link>
            <ChevronRight aria-hidden className="size-3" />
            <span aria-current="page" className="text-foreground">
              Achados
            </span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <h1 className="font-display text-2xl font-semibold">Achados</h1>
            {resumo.length > 0 && (
              <p className="text-sm text-muted-foreground tabular-nums" data-slot="summary">
                {resumo.map((s, i) => (
                  <span key={s} className={i === 0 && actionOpen > 0 ? "font-medium text-foreground" : undefined}>
                    {i > 0 && " · "}
                    {s}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
        <div className="rounded-xl bg-card px-2 py-1.5 shadow-sm ring-1 ring-foreground/5 flex flex-wrap items-center gap-1" role="toolbar" aria-label="Filtros dos achados">
          <ExplorerControl label="Domínio" value={domains.length === DOMAINS.length ? "Todos" : lista(domains) || "Nenhum"}>
            {DOMAINS.map((d) => (
              <DropdownMenuCheckboxItem key={d} checked={domains.includes(d)} onCheckedChange={() => setDomains(toggle(domains, d))}>
                {d}
              </DropdownMenuCheckboxItem>
            ))}
          </ExplorerControl>
          <ExplorerControl label="Tipo" value={types.length === TYPES.length ? "Todos" : lista(types.map((t) => TYPE_LABEL[t])) || "Nenhum"}>
            {TYPES.map((t) => (
              <DropdownMenuCheckboxItem key={t} checked={types.includes(t)} onCheckedChange={() => setTypes(toggle(types, t))}>
                {TYPE_LABEL[t]}
              </DropdownMenuCheckboxItem>
            ))}
          </ExplorerControl>
          <ExplorerControl label="Status" value={statusLabel}>
            <DropdownMenuRadioGroup value={statusFilter} onValueChange={(v) => setStatusFilter(v as ItemStatus | "all")}>
              {STATUS_OPTIONS.map((s) => (
                <DropdownMenuRadioItem key={s.value} value={s.value} closeOnClick>
                  {s.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </ExplorerControl>
          {filtersOn && (
            <span className="ml-auto flex items-center gap-2">
              <span className="text-xs text-muted-foreground tabular-nums">
                {visible.length} de {allItems.length}
                <span className="sr-only"> achados</span>
              </span>
              <Button variant="secondary" size="xs" onClick={reset}>
                Limpar filtros
              </Button>
            </span>
          )}
        </div>
        {/* Mesma confirmação das outras telas (DESIGN.md › Status Note); a linha some da lista, o desfazer não. */}
        <StatusNote message={lastChange ? NOTE[lastChange.to](lastChange.title) : null} action={lastChange ? { label: "Desfazer", onClick: undoLast } : null} />
      </header>

      <PeriodGap />

      {visible.length === 0 ? (
        <div className="flex flex-col items-start gap-3 px-1 py-2">
          <p className="text-sm font-medium">{filtersOn ? "Nenhum achado com esses filtros." : "Nada precisa de ação agora."}</p>
          {filtersOn && (
            <Button variant="outline" size="sm" onClick={reset}>
              Limpar filtros
            </Button>
          )}
        </div>
      ) : (
        [...GROUPS, FOLLOW_UP_GROUP].map((g) => {
          // Decisão registrada sai de "Precisa de ação" e ganha grupo próprio: o achado continua na
          // fila, mas a contagem de ação só conta o que ainda não foi decidido (PD-031).
          const list = g === FOLLOW_UP_GROUP ? visible.filter((i) => statusOf(i.id) === "decided") : visible.filter((i) => i.group === g && statusOf(i.id) !== "decided")
          if (!list.length) return null
          return (
            // Título de seção como o do Início (Panel): antes era um h2 de 11px em caixa alta. A contagem fica
            // uma vez, no resumo do topo.
            <Panel key={g} flat title={g === FOLLOW_UP_GROUP ? "Em acompanhamento" : GROUP_LABEL[g]} titleId={`group-${g}`}>
              <Card className="gap-0 py-0">
                <ul className="divide-y divide-border/70">
                  {list.map((item) => (
                    <Row
                      key={item.id}
                      item={item}
                      status={statusOf(item.id)}
                      followUp={followUpOf(item.id)}
                      lacuna={lacunaDe(item)}
                      onStatus={(s) => setStatus(item, s)}
                      onUndo={statusOf(item.id) !== "open" ? () => setStatus(item, "open") : undefined}
                    />
                  ))}
                </ul>
              </Card>
            </Panel>
          )
        })
      )}

      {resolvedRecent.length > 0 && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            className="-mx-2 inline-flex min-h-8 items-center gap-1 self-start rounded-md px-2 text-xs text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setShowResolved((v) => !v)}
            aria-expanded={showResolved}
            aria-controls="resolved-list"
          >
            Resolvidos nos últimos 30 dias ({resolvedRecent.length})
            {showResolved ? <ChevronDown aria-hidden className="size-3.5" /> : <ChevronRight aria-hidden className="size-3.5" />}
          </button>
          {showResolved && (
            <ul id="resolved-list" className="divide-y divide-border/70 rounded-xl bg-card text-sm shadow-sm ring-1 ring-foreground/5">
              {resolvedRecent.map((r) => (
                <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-3 py-2">
                  <span className="text-foreground/80">{r.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.entity} · resolvido em {r.at}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

/** Na empresa real (fase 3 · PD-083), a versão que lê a Meta Ads de verdade; nos exemplos, a de sempre. */
export function IntelligenceScreen() {
  return empresaReal ? <AchadosDaEmpresaReal empresa={empresaReal} /> : <AchadosDeExemplo />
}
