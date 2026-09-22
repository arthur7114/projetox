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
    <div className="@container flex flex-wrap items-center gap-1 rounded-xl bg-card px-2 py-1.5 shadow-sm ring-1 ring-foreground/5" role="toolbar" aria-label="Controles do Explorer">
      {presetControl}
      {onBackToPreset && (
        <Button variant="secondary" size="xs" onClick={onBackToPreset} aria-label={`Voltar ao preset ${backLabel ?? ""}`.trim()}>
          <RotateCcw data-icon="inline-start" />
          voltar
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
 * Sub-nav das áreas (Explorador · Campanhas / Explorador · Produtos). Sobre o canvas Cloud a pílula
 * Cloud sumia: a barra é branca com anel e o item ativo é navy (DESIGN.md › Tabs · painel).
 */
export function ExplorerSubNav({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <nav aria-label={label} className={cn("flex items-center gap-0.5 rounded-full bg-card p-0.5 text-sm shadow-xs ring-1 ring-foreground/5", className)}>
      {children}
    </nav>
  )
}

/** Item ativo da sub-nav. */
export const SUBNAV_ACTIVE = "rounded-full bg-foreground px-3 py-1 font-medium text-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"

export function ExplorerSubNavPending({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full px-3 py-1 text-muted-foreground" aria-disabled title="Contrato pendente">
      {children} <span className="sr-only">(em breve)</span>
    </span>
  )
}
