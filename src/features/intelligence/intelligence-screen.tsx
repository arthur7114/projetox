import { ArrowRight, ChevronDown } from "lucide-react"
import { useMemo, useState } from "react"
import { Link } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { cn } from "@/lib/utils"
import { GROUP_LABEL, TYPE_LABEL, items as seed, resolved30d, type Domain, type Group, type IntelligenceItem, type ItemStatus, type ItemType } from "@/mocks/intelligence"

const DOMAINS: Domain[] = ["Growth", "Commerce", "Data"]
const TYPES: ItemType[] = ["alert", "insight", "opportunity"]
const GROUPS: Group[] = ["action", "know", "opportunity"]
const STATUS_OPTIONS: { value: ItemStatus | "all"; label: string }[] = [{ value: "open", label: "Abertos" }, { value: "snoozed", label: "Snoozed" }, { value: "resolved", label: "Resolvidos" }, { value: "all", label: "Todos" }]

function Filter({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={label} className="gap-1 px-2" />}>
        <span className="text-muted-foreground">{label}</span>
        <span>{value}</span>
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">{children}</DropdownMenuContent>
    </DropdownMenu>
  )
}

function Row({ item, status, onStatus }: { item: IntelligenceItem; status: ItemStatus; onStatus: (s: ItemStatus) => void }) {
  return (
    <li className={cn("group grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-x-3 px-3 py-3 hover:bg-muted/50", status !== "open" && "opacity-70")}>
      <span className="flex h-5 items-center justify-center"><SeverityMark severity={item.severity} /></span>
      <Link to={`/intelligence/${item.id}`} className="flex min-w-0 flex-col gap-0.5 outline-none focus-visible:underline">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-semibold tracking-tight">{item.title}</span>
          <span className="text-[11px] text-muted-foreground uppercase tracking-wide">{TYPE_LABEL[item.type]}</span>
          {status !== "open" && <span className="text-[11px] text-muted-foreground">· {status === "snoozed" ? "snoozed 7d" : status === "resolved" ? "resolvido" : "visto"}</span>}
        </span>
        <span className="text-xs text-muted-foreground">{item.entity.name} · {item.source} · {item.since}</span>
        <span className="text-sm text-foreground/80"><span className="text-muted-foreground">dado: </span>{item.summary}</span>
      </Link>
      <span className="flex items-center gap-1 self-center">
        {status === "open" && (
          <>
            <Button variant="ghost" size="xs" className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => onStatus("snoozed")}>snooze</Button>
            <Button variant="ghost" size="xs" className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => onStatus("resolved")}>resolver</Button>
          </>
        )}
        <Link to={`/intelligence/${item.id}`} className="inline-flex items-center gap-1 text-xs font-medium hover:underline" aria-label={`Abrir ${item.title}`}>
          Detail
          <ArrowRight aria-hidden className="size-3" />
        </Link>
      </span>
    </li>
  )
}

// 04 Intelligence Feed (screen-contracts.md › 04 · PD-004 · PD-008 · PD-011). Agrupado por prioridade; tipo é badge/filtro.
export function IntelligenceScreen() {
  const [domains, setDomains] = useState<Domain[]>(DOMAINS)
  const [types, setTypes] = useState<ItemType[]>(TYPES)
  const [statusFilter, setStatusFilter] = useState<ItemStatus | "all">("open")
  const [statuses, setStatuses] = useState<Record<string, ItemStatus>>(() => Object.fromEntries(seed.map((i) => [i.id, i.status])))
  const [showResolved, setShowResolved] = useState(false)

  const visible = useMemo(
    () => seed.filter((i) => domains.includes(i.domain) && types.includes(i.type) && (statusFilter === "all" || statuses[i.id] === statusFilter)),
    [domains, types, statusFilter, statuses]
  )
  const open = seed.filter((i) => statuses[i.id] === "open")
  const high = open.filter((i) => i.severity === "high").length
  const opps = open.filter((i) => i.group === "opportunity").length
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  useAskScreenContext("Intelligence", [`${open.length} itens abertos · ${high} alta · ${opps} oportunidades`, `Filtros: ${domains.length === DOMAINS.length ? "todos os domínios" : domains.join(" · ")} · ${STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label}`])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">Intelligence</h1>
          <p className="text-sm text-muted-foreground tabular-nums" data-slot="summary">
            <span className="font-medium text-foreground">{open.length} abertos</span> · {high} alta · {opps} oportunidades · {resolved30d} resolvidos em 30d
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Filtros do feed">
          <Filter label="Domínio" value={domains.length === DOMAINS.length ? "Todos" : domains.join(" · ") || "Nenhum"}>
            {DOMAINS.map((d) => <DropdownMenuCheckboxItem key={d} checked={domains.includes(d)} onCheckedChange={() => setDomains(toggle(domains, d))}>{d}</DropdownMenuCheckboxItem>)}
          </Filter>
          <Filter label="Tipo" value={types.length === TYPES.length ? "Todos" : types.map((t) => TYPE_LABEL[t]).join(" · ") || "Nenhum"}>
            {TYPES.map((t) => <DropdownMenuCheckboxItem key={t} checked={types.includes(t)} onCheckedChange={() => setTypes(toggle(types, t))}>{TYPE_LABEL[t]}</DropdownMenuCheckboxItem>)}
          </Filter>
          <Filter label="Status" value={STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label ?? ""}>
            <DropdownMenuRadioGroup value={statusFilter} onValueChange={(v) => setStatusFilter(v as ItemStatus | "all")}>
              {STATUS_OPTIONS.map((s) => <DropdownMenuRadioItem key={s.value} value={s.value} closeOnClick>{s.label}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </Filter>
        </div>
      </header>

      <Separator />

      {visible.length === 0 ? (
        <p className="px-3 py-8 text-center text-sm text-muted-foreground">Nada precisa de atenção com os filtros atuais.</p>
      ) : (
        GROUPS.map((g) => {
          const list = visible.filter((i) => i.group === g)
          if (!list.length) return null
          return (
            <section key={g} aria-labelledby={`group-${g}`} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between px-3">
                <h2 id={`group-${g}`} className={cn("text-[11px] font-medium tracking-wider uppercase", g === "action" ? "text-foreground" : "text-muted-foreground")}>{GROUP_LABEL[g]}</h2>
                <span className="text-xs text-muted-foreground tabular-nums">{list.length}</span>
              </div>
              <ul className="divide-y divide-border/70 rounded-xl border">
                {list.map((item) => <Row key={item.id} item={item} status={statuses[item.id]} onStatus={(s) => setStatuses((m) => ({ ...m, [item.id]: s }))} />)}
              </ul>
            </section>
          )
        })
      )}

      <button type="button" className="self-start text-xs text-muted-foreground hover:text-foreground hover:underline" onClick={() => setShowResolved((v) => !v)} aria-expanded={showResolved}>
        Resolvidos ({resolved30d} nos últimos 30d) {showResolved ? "▾" : "▸"}
      </button>
      {showResolved && (
        <ul className="divide-y divide-border/70 rounded-xl border text-sm text-muted-foreground">
          {["ROAS abaixo da meta · Campanha V · resolvido 09 Set", "Sync Meta Ads atrasado 6h · resolvido 08 Set", "Produto K estoque zerado na loja · resolvido 03 Set"].map((t) => <li key={t} className="px-3 py-2">{t}</li>)}
        </ul>
      )}
    </div>
  )
}
