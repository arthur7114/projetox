import { Play } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Relatório salvo, sem agenda (Q39 A): gera quando a pessoa pede. Mesma régua do item agendado (`ScheduledRow`),
 * sem o que só a agenda tem (próxima execução e interruptor): nome e o que cobre à esquerda, quando foi gerado
 * na coluna em que o agendado mostra "Última" e as ações no fim. No celular, a data e as ações dividem a linha.
 * As colunas somam as do agendado (6rem + vão + 6rem · 17rem) para as datas e os botões caírem no mesmo lugar.
 */
const GRID = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 @3xl:grid-cols-[minmax(0,1fr)_13.25rem_17rem] @3xl:gap-x-5"

export function SavedList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="@container">
      <ul aria-label={label} className="divide-y divide-border/70">
        {children}
      </ul>
    </div>
  )
}

export function SavedRow({
  title,
  subject,
  description,
  generated,
  action,
  menu,
}: {
  /** Nome visível (o botão que abre o relatório). */
  title: ReactNode
  /** Nome em texto, para o nome acessível da ação. */
  subject: string
  /** O que o relatório cobre ("Empresa, 1–30 set · 6 seções"). */
  description: string
  /** "gerado em 2 set" · "ainda não gerado". */
  generated: string
  action: { label: string; onClick: () => void; /** "Abrir" a última versão: sem o ícone de executar. */ semIcone?: boolean }
  /** O "⋯" da linha (`RowActions`). */
  menu: ReactNode
}) {
  return (
    <li className={cn(GRID, "py-3 text-sm first:pt-0 last:pb-0")}>
      <div className="col-span-2 flex min-w-0 flex-col gap-0.5 @3xl:col-span-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold tracking-tight">{title}</div>
        <p className="line-clamp-2 text-xs text-muted-foreground" title={description}>
          {description}
        </p>
      </div>
      <p className="text-xs text-muted-foreground tabular-nums @3xl:text-sm @3xl:text-foreground">{generated}</p>
      <span className="flex items-center justify-end gap-1">
        <Button variant="ghost" size="xs" onClick={action.onClick} aria-label={`${action.label}: ${subject}`}>
          {action.semIcone ? null : <Play data-icon="inline-start" />}
          {action.label}
        </Button>
        {menu}
      </span>
    </li>
  )
}
