import { Check, Clock, MoreHorizontal, Undo2 } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { useConnections } from "@/app/use-connections"
import { useTriage } from "@/app/use-triage"
import { ExplorerControl } from "@/components/domain/explorer-controls"
import { StatusNote } from "@/components/domain/status-note"
import { PeriodGap } from "@/components/domain/period-gap"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { gapTitle, missingSources, sourcesFromItem } from "@/lib/sources"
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
const STATUS_TEXT: Record<ItemStatus, string> = { open: "aberto", decided: "decidido", seen: "ignorado", snoozed: "adiado 7d", resolved: "resolvido" }

function Row({
  item,
  status,
  followUp,
  fonteFora,
  onStatus,
  onUndo,
}: {
  item: IntelligenceItem
  status: ItemStatus
  followUp?: string | null
  /** Lacuna da fonte do achado ("Meta Ads desconectada" · "… em primeira sincronização"), ou nada (PD-030). */
  fonteFora?: string
  onStatus: (s: ItemStatus) => void
  onUndo?: () => void
}) {
  return (
    <li
      className={cn(
        "group grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1 px-4 py-3 hover:bg-muted/50 sm:grid-cols-[1.25rem_minmax(0,1fr)_auto]",
        // Sem opacidade: texto esmaecido cai abaixo de 4.5:1. O estado é dito em palavra, ao lado do título.
        status !== "open" && "bg-muted/30"
      )}
    >
      <span className="flex h-5 items-center justify-center">
        <SeverityMark severity={item.severity} />
      </span>
      <Link
        to={`/intelligence/${item.id}`}
        className="-mx-1 flex min-w-0 flex-col gap-0.5 rounded-md px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-semibold tracking-tight">{item.title}</span>
          {/* Um rótulo por item (critique 2ª rodada): o mesmo achado dizia MÉDIA no Início e ALERTA aqui.
              A severidade é o que ordena a fila; o tipo continua nos filtros e na marca à esquerda. */}
          <span className={cn("text-[11px] font-medium tracking-wide uppercase", item.severity === "high" ? "text-destructive" : item.severity === "medium" ? "text-amber-700" : "text-muted-foreground")}>
            {item.severity === "high" ? "alta" : item.severity === "medium" ? "média" : "info"}
          </span>
          {status === "decided" ? (
            <span className="text-[11px] font-medium text-brand-cobalt">· decidido{followUp ? ` · acompanhar até ${followUp}` : ""}</span>
          ) : (
            status !== "open" && <span className="text-[11px] text-muted-foreground">· {STATUS_TEXT[status]}</span>
          )}
        </span>
        <span className="text-xs text-muted-foreground">
          {item.entity.name} · {item.source} · {item.since}
          {/* Fonte fora do ar (PD-030): o achado não é de hoje, é o último que a regra conseguiu ver. */}
          {fonteFora && <span className="text-destructive"> · {fonteFora}, sem dado novo desde {period.dataUntil}</span>}
        </span>
        <span className="text-sm text-foreground/80">
          <span className="text-muted-foreground">dado: </span>
          {item.summary}
        </span>
      </Link>
      {/* Ações sempre presentes: no toque não existe hover, então elas nunca podem depender dele. */}
      <span className="col-start-2 flex items-center gap-1 sm:col-start-3 sm:self-center">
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
              <Undo2 data-icon="inline-start" />
              Desfazer
            </Button>
          )
        )}
        {/* Primária da linha; o título continua sendo o link principal, então este fica fora do
            leitor de tela para não anunciar dois links iguais por item. */}
        <Link
          to={`/intelligence/${item.id}`}
          tabIndex={-1}
          aria-hidden
          className="inline-flex min-h-7 items-center gap-1 rounded-full bg-secondary px-3 text-xs font-medium text-foreground outline-none hover:bg-accent"
        >
          Investigar
        </Link>
      </span>
    </li>
  )
}

// 04 Intelligence Feed (screen-contracts.md › 04 · PD-004 · PD-008 · PD-011). Agrupado por prioridade; tipo é badge/filtro.
export function IntelligenceScreen() {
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
  const { statusOf, setStatus, lastChange, undoLast, allItems, openItems, decidedItems, followUpOf } = useTriage()
  const { connections } = useConnections()

  const visible = useMemo(
    () => allItems.filter((i) => domains.includes(i.domain) && types.includes(i.type) && (statusFilter === "all" || statusOf(i.id) === statusFilter || (statusFilter === "open" && statusOf(i.id) === "decided"))),
    [allItems, domains, types, statusFilter, statusOf]
  )
  const high = openItems.filter((i) => i.severity === "high").length
  const opps = openItems.filter((i) => i.group === "opportunity").length
  const actionOpen = openItems.filter((i) => i.group === "action").length
  const filtersOn = domains.length < DOMAINS.length || types.length < TYPES.length || statusFilter !== "open"
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const reset = () => setParams(new URLSearchParams(), { replace: true })

  useAskScreenContext("Achados", [
    `${openItems.length} itens abertos · ${actionOpen} precisam de ação · ${high} de severidade alta · ${opps} oportunidades`,
    `Filtros: ${domains.length === DOMAINS.length ? "todos os domínios" : domains.join(" · ")} · ${STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label}`,
  ])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="relative flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          {/* Achados saiu do menu (PD-044): é o "ver todos" de Precisa de ação no Início, e o caminho de volta fica à vista.
              O breadcrumb, o título e o rodapé dizem "Achados": um nome para um lugar (critique 2ª rodada). */}
          <div className="flex flex-col gap-1">
            <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
              <Link to="/" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                Início
              </Link>
            </nav>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">Achados</h1>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums" data-slot="summary">
            <span className="font-medium text-foreground">{actionOpen} precisam de ação</span>
            {decidedItems.length > 0 && ` · ${decidedItems.length} em acompanhamento`} · {opps} {opps === 1 ? "oportunidade" : "oportunidades"}
            {filtersOn && <span> · exibindo {visible.length} com os filtros atuais</span>}
          </p>
        </div>
        <div className="rounded-xl bg-card px-2 py-1.5 shadow-sm ring-1 ring-foreground/5 flex flex-wrap items-center gap-1" role="toolbar" aria-label="Filtros do feed">
          <ExplorerControl label="Domínio" value={domains.length === DOMAINS.length ? "Todos" : domains.join(" · ") || "Nenhum"}>
            {DOMAINS.map((d) => (
              <DropdownMenuCheckboxItem key={d} checked={domains.includes(d)} onCheckedChange={() => setDomains(toggle(domains, d))}>
                {d}
              </DropdownMenuCheckboxItem>
            ))}
          </ExplorerControl>
          <ExplorerControl label="Tipo" value={types.length === TYPES.length ? "Todos" : types.map((t) => TYPE_LABEL[t]).join(" · ") || "Nenhum"}>
            {TYPES.map((t) => (
              <DropdownMenuCheckboxItem key={t} checked={types.includes(t)} onCheckedChange={() => setTypes(toggle(types, t))}>
                {TYPE_LABEL[t]}
              </DropdownMenuCheckboxItem>
            ))}
          </ExplorerControl>
          <ExplorerControl label="Status" value={STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label ?? ""}>
            <DropdownMenuRadioGroup value={statusFilter} onValueChange={(v) => setStatusFilter(v as ItemStatus | "all")}>
              {STATUS_OPTIONS.map((s) => (
                <DropdownMenuRadioItem key={s.value} value={s.value} closeOnClick>
                  {s.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </ExplorerControl>
          {filtersOn && (
            <Button variant="secondary" size="xs" onClick={reset} aria-label="Voltar aos filtros padrão">
              Limpar filtros
            </Button>
          )}
        </div>
        {/* Mesma confirmação das outras telas (DESIGN.md › Status Note); a linha some da lista, o desfazer não. */}
        <StatusNote message={lastChange ? `${lastChange.title} · ${STATUS_TEXT[lastChange.to]}` : null} action={lastChange ? { label: "Desfazer", onClick: undoLast } : null} />
      </header>

      <PeriodGap />

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-brand-slate bg-card/60 px-5 py-6 flex flex-col items-start gap-3">
          <p className="text-sm font-medium">
            {filtersOn ? "Nenhum item com os filtros atuais." : "Nada precisa de atenção agora."}
          </p>
          <p className="text-sm text-muted-foreground">
            {filtersOn
              ? "Os filtros de domínio, tipo ou status excluíram todos os itens."
              : "As regras de detecção continuam rodando; novos itens aparecem aqui."}
          </p>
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
            <section key={g} aria-labelledby={`group-${g}`} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between px-3">
                <h2 id={`group-${g}`} className={cn("font-sans text-[11px] font-medium tracking-wider uppercase", g === "action" ? "text-foreground" : "text-muted-foreground")}>
                  {g === FOLLOW_UP_GROUP ? "Em acompanhamento" : GROUP_LABEL[g]}
                </h2>
                <span className="text-xs text-muted-foreground tabular-nums">{list.length}</span>
              </div>
              <Card className="gap-0 py-0">
              <ul className="divide-y divide-border/70">
                {list.map((item) => (
                  <Row
                    key={item.id}
                    item={item}
                    status={statusOf(item.id)}
                    followUp={followUpOf(item.id)}
                    fonteFora={gapTitle(missingSources(connections, sourcesFromItem(item.source))) || undefined}
                    onStatus={(s) => setStatus(item, s)}
                    onUndo={statusOf(item.id) !== "open" ? () => setStatus(item, "open") : undefined}
                  />
                ))}
              </ul>
              </Card>
            </section>
          )
        })
      )}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          className="-mx-2 inline-flex min-h-8 items-center self-start rounded-md px-2 text-xs text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setShowResolved((v) => !v)}
          aria-expanded={showResolved}
          aria-controls="resolved-list"
        >
          Resolvidos nos últimos 30 dias ({resolvedRecent.length}) {showResolved ? "▾" : "▸"}
        </button>
        {showResolved && (
          <ul id="resolved-list" className="divide-y divide-border/70 rounded-xl bg-card text-sm shadow-sm ring-1 ring-foreground/5">
            {resolvedRecent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-3 py-2">
                <span className="text-foreground/80">{r.title}</span>
                <span className="text-xs text-muted-foreground">
                  {r.entity} · {r.source} · resolvido {r.at}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
