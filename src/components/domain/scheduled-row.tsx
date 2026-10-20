import { Play } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

/**
 * Item agendado: relatório agendado e resumo da IA (os dois em Relatórios · PD-066) são o mesmo objeto e têm o mesmo
 * desenho (revisão de slop · 2026-09-23). Antes, uma tela usava colunas sem rótulo, "Gerar agora" e o
 * interruptor "agenda"; a outra, "ÚLTIMA/PRÓXIMA" em cada linha, "Executar agora" e o interruptor sem rótulo.
 *
 * Nome e agenda à esquerda; "Última" e "Próxima" em colunas com cabeçalho quando há largura (no celular o
 * rótulo vai na linha); interruptor rotulado; a ação da linha num botão ghost e o "⋯" no fim. As colunas
 * têm largura fixa: com `auto`, a linha pausada ("Ativar e executar") empurrava as datas das outras.
 * A largura é a do cartão (container query), não a da janela: com o Perguntar à IA aberto o cartão encolhe.
 */
const GRID = "grid grid-cols-2 gap-x-4 gap-y-2 @3xl:grid-cols-[minmax(0,1fr)_6rem_6rem_17rem] @3xl:items-center @3xl:gap-x-5"

export function ScheduledList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="@container">
      {/* O cabeçalho é visual; cada linha leva o próprio rótulo para o leitor de tela. */}
      <div aria-hidden className={cn(GRID, "hidden border-b border-border/70 pb-2 text-xs font-medium text-muted-foreground @3xl:grid")}>
        <span />
        <span>Última</span>
        <span>Próxima</span>
        <span />
      </div>
      <ul aria-label={label} className="divide-y divide-border/70">
        {children}
      </ul>
    </div>
  )
}

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs text-muted-foreground @3xl:sr-only">{label}</span>
      <span className="text-sm tabular-nums">{children}</span>
    </p>
  )
}

export function ScheduledRow({
  id,
  title,
  subject,
  badge,
  description,
  schedule,
  last,
  next,
  active,
  onActiveChange,
  activeLabel,
  action,
  menu,
}: {
  /** Base dos ids do interruptor e do rótulo. */
  id: string
  /** Nome visível (texto ou o botão que abre o item). */
  title: ReactNode
  /** Nome em texto, para os nomes acessíveis do interruptor e da ação. */
  subject: string
  badge?: ReactNode
  /** Segunda linha: o que o item cobre (escopo) ou faz (instrução), em até duas linhas. */
  description?: string
  /** Agenda e entrega. */
  schedule: ReactNode
  last: ReactNode
  /** Pausado, "—": o interruptor já diz o estado. */
  next: ReactNode
  active: boolean
  onActiveChange: () => void
  /** "Agenda ativa" · "Ativa". */
  activeLabel: string
  action: { label: string; onClick: () => void; /** "Abrir" a última versão: sem o ícone de executar. */ semIcone?: boolean }
  /** O "⋯" da linha (`RowActions`). */
  menu: ReactNode
}) {
  const switchId = `${id}-ativo`
  return (
    <li className={cn(GRID, "py-3 text-sm first:pt-0 last:pb-0 @3xl:first:pt-3")}>
      <div className="col-span-2 flex min-w-0 flex-col gap-0.5 @3xl:col-span-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold tracking-tight">
          {title}
          {badge}
        </div>
        {description && (
          <p className="line-clamp-2 text-xs text-muted-foreground" title={description}>
            {description}
          </p>
        )}
        <p className="text-xs text-muted-foreground">{schedule}</p>
      </div>
      <Cell label="Última">{last}</Cell>
      <Cell label="Próxima">{next}</Cell>
      <div className="col-span-2 flex items-center justify-between gap-2 @3xl:col-span-1 @3xl:justify-end">
        <span className="flex items-center gap-1.5">
          {/* Nome acessível = rótulo visível + item: com o rótulo só, todas as linhas se chamariam "Ativa". */}
          <Switch id={switchId} checked={active} onCheckedChange={onActiveChange} aria-labelledby={`${switchId}-rotulo ${switchId}-item`} />
          <Label id={`${switchId}-rotulo`} htmlFor={switchId} className="text-xs font-normal text-muted-foreground">
            {activeLabel}
          </Label>
          <span id={`${switchId}-item`} hidden>
            ({subject})
          </span>
        </span>
        <span className="flex items-center gap-1">
          <Button variant="ghost" size="xs" onClick={action.onClick} aria-label={`${action.label}: ${subject}`}>
            {action.semIcone ? null : <Play data-icon="inline-start" />}
            {action.label}
          </Button>
          {menu}
        </span>
      </div>
    </li>
  )
}
