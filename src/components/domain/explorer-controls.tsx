import { SUBNAV_ITEM } from "@/components/domain/subnav"
import { cn } from "@/lib/utils"
import { ChevronDown, FilePlus2, RotateCcw } from "lucide-react"
import type { ReactNode } from "react"
import { useNavigate } from "react-router"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"

// Gramática de controles do Explorer, compartilhada por Performance e Commerce (PD-017).
// Sem `aria-label` no gatilho: o texto visível (rótulo + valor) já é o nome acessível — um
// aria-label apagaria o valor selecionado para quem usa leitor de tela.

export function ExplorerControl({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="min-w-0 max-w-full gap-1 px-2" />}>
        <span className="text-muted-foreground">{label}</span>
        <span className="max-w-64 truncate @max-md:max-w-32">{value}</span>
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Barra do Explorer: preset (+ voltar) · controles · Relatório — uma barra branca sobre o canvas Cloud. */
export function ExplorerToolbarShell({
  presetControl,
  onBackToPreset,
  backLabel,
  children,
}: {
  presetControl: ReactNode
  /** Presente = a visão saiu do preset ("Personalizado"). */
  onBackToPreset?: () => void
  backLabel?: string
  children: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <div className="@container flex flex-wrap items-center gap-1 rounded-xl bg-card px-2 py-1.5 shadow-sm ring-1 ring-foreground/5" role="toolbar" aria-label="Controles do Explorador">
      {presetControl}
      {onBackToPreset && (
        <Button variant="secondary" size="xs" onClick={onBackToPreset} aria-label={backLabel ? `Voltar para ${backLabel}` : undefined}>
          <RotateCcw data-icon="inline-start" />
          Voltar
        </Button>
      )}
      <Separator orientation="vertical" className="mx-1 h-4" />
      {children}
      <div className="ml-auto">
        <Button variant="outline" size="sm" onClick={() => navigate("/reports")}>
          <FilePlus2 data-icon="inline-start" />
          Relatório
        </Button>
      </div>
    </div>
  )
}

/**
 * Sub-nav das áreas (Explorador · Campanhas / Produtos), visões do Início e filtros de Integrações.
 * Abas sublinhadas (decisão do usuário, 2026-09-22): texto quieto, ativo navy com sublinhado cobalto,
 * hairline sob a faixa — o mesmo desenho das abas do Rhea em `globals.css`.
 */
export function ExplorerSubNav({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    // Uma linha só: quebrar linha afastava o sublinhado da hairline (29–90px na critique de 2026-09-22).
    // Abaixo de `sm` a faixa rola na horizontal, com esmaecimento na borda e padding para o último item.
    <nav aria-label={label} className={cn("flex max-w-full snap-x items-end gap-x-4 overflow-x-auto border-b border-border text-sm [scrollbar-width:none] max-sm:pr-8 max-sm:[mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)]", className)}>
      {children}
    </nav>
  )
}

/** Aba de uma área que ainda não existe: "em breve" à vista, como no menu (PRD › recursos não lançados). */
export function ExplorerSubNavPending({ children }: { children: ReactNode }) {
  return (
    <span className={cn(SUBNAV_ITEM, "cursor-default gap-1.5 hover:text-muted-foreground")} aria-disabled>
      {children}
      <span className="text-[11px] font-normal text-muted-foreground">em breve</span>
    </span>
  )
}
